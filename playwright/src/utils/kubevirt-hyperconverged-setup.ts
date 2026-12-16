import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

import { clusterKubernetesJson } from '@/utils/cluster-kubernetes-api';
import { canRunOc } from '@/utils/cluster-oc';
import {
  type ConsoleProxyRequestOptions,
  getConsoleKubernetesProxyHeaders,
} from '@/utils/console-kubernetes-proxy';
import { EnvVariables } from '@/utils/env-variables';
import { KUBEVIRT_HYPERCONVERGED_NAME } from '@/utils/kubevirt-ui-features';
import { MINUTE, TestTimeouts } from '@/utils/test-config';
import type { APIRequestContext } from '@playwright/test';

/** HCO annotation — Preview: **Enable Passt binding for primary user-defined networks** (`usePasstFeatureFlag`). */
export const DEPLOY_PASST_NETWORK_BINDING_ANNOTATION = 'hco.kubevirt.io/deployPasstNetworkBinding';

/** HCO feature gate — Preview: **Enable advanced CD-ROM features** (`useAdvancedCDROMFeatureFlag`). */
export const DECLARATIVE_HOTPLUG_VOLUMES_FEATURE_GATE = 'declarativeHotplugVolumes';

const DEPLOY_PASST_JSON_PATCH_PATH = `/metadata/annotations/${DEPLOY_PASST_NETWORK_BINDING_ANNOTATION.replace(
  '/',
  '~1',
)}`;

const DECLARATIVE_HOTPLUG_VOLUMES_JSON_PATCH_PATH = `/spec/featureGates/${DECLARATIVE_HOTPLUG_VOLUMES_FEATURE_GATE}`;

/** HCO reconcile often mutates the underlying KubeVirt CR between consecutive patches. */
const HCO_CONFLICT_MAX_ATTEMPTS = 5;

type JsonPatchOp =
  | { op: 'add'; path: string; value: boolean | Record<string, string> | string }
  | { op: 'remove'; path: string }
  | { op: 'replace'; path: string; value: boolean | string };

function hyperConvergedApiPath(cnvNamespace: string): string {
  return `/apis/hco.kubevirt.io/v1beta1/namespaces/${cnvNamespace}/hyperconvergeds/${KUBEVIRT_HYPERCONVERGED_NAME}`;
}

function cnvNamespace(options: { cnvNamespace?: string } = {}): string {
  return options.cnvNamespace ?? process.env.CNV_NAMESPACE ?? 'openshift-cnv';
}

function isConflictStatus(status: number): boolean {
  return status === 409;
}

function isConflictErrorMessage(message: string): boolean {
  return message.includes('(409)') || /object has been modified/i.test(message);
}

/**
 * kube-apiserver maps failed JSON-patch apply (missing path, lost race) to a causeless
 * 422 — same text HCO webhook dry-run races return while KubeVirt is redeploying.
 */
function isTransientHcoPatchError(message: string): boolean {
  return (
    isConflictErrorMessage(message) ||
    (message.includes('(422)') &&
      /the server rejected our request due to an error in our request/i.test(message))
  );
}

/**
 * Playwright APIRequestContext keep-alive reuse against console/router often surfaces as
 * `socket hang up` / ECONNRESET (idempotent GETs; also dropped PATCH before status).
 */
function isTransientNetworkError(message: string): boolean {
  return /socket hang up|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|network\s*error|ns_error_net_reset/i.test(
    message,
  );
}

function isRetryableHcoSetupError(message: string): boolean {
  return isTransientHcoPatchError(message) || isTransientNetworkError(message);
}

/** Playwright retries ECONNRESET on the wire; keep modest — outer HCO loop also retries. */
const CONSOLE_PROXY_GET_MAX_RETRIES = 3;

async function withHcoSetupRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= HCO_CONFLICT_MAX_ATTEMPTS; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      if (!isRetryableHcoSetupError(message) || attempt === HCO_CONFLICT_MAX_ATTEMPTS) {
        throw error;
      }
      await sleep(TestTimeouts.RETRY_DELAY);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function withHcoConflictRetry(operation: () => Promise<void>): Promise<void> {
  await withHcoSetupRetry(operation);
}

async function patchHyperConvergedOnCluster(
  namespace: string,
  patchOps: JsonPatchOp[],
  kubeconfigPath: string | undefined,
  context: string,
): Promise<void> {
  const response = await clusterKubernetesJson(
    'PATCH',
    hyperConvergedApiPath(namespace),
    patchOps,
    { 'Content-Type': 'application/json-patch+json' },
    kubeconfigPath,
  );
  if (response.ok) {
    return;
  }
  throw new Error(`Patch ${context} failed (${response.status}): ${response.text.slice(0, 500)}`);
}

async function applyReplaceWithAddFallbackOnCluster(
  namespace: string,
  path: string,
  value: boolean | string,
  kubeconfigPath: string | undefined,
  context: string,
): Promise<void> {
  await withHcoConflictRetry(async () => {
    try {
      await patchHyperConvergedOnCluster(
        namespace,
        [{ op: 'replace', path, value }],
        kubeconfigPath,
        context,
      );
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('(422)')) {
        throw error;
      }
    }
    await patchHyperConvergedOnCluster(
      namespace,
      [{ op: 'add', path, value }],
      kubeconfigPath,
      context,
    );
  });
}

async function applyReplaceWithAddFallbackViaConsole(
  request: APIRequestContext,
  consoleOrigin: string,
  namespace: string,
  path: string,
  value: boolean | string,
  proxyOptions: ConsoleProxyRequestOptions,
  on403Fallback: () => Promise<void>,
): Promise<void> {
  const origin = consoleOrigin.replace(/\/$/, '');
  const headers = {
    ...getConsoleKubernetesProxyHeaders(origin, proxyOptions),
    'Content-Type': 'application/json-patch+json',
  };
  const url = `${origin}/api/kubernetes${hyperConvergedApiPath(namespace)}`;

  await withHcoConflictRetry(async () => {
    const replace = await request.patch(url, {
      data: [{ op: 'replace', path, value }],
      headers,
    });
    if (replace.ok()) {
      return;
    }
    if (replace.status() === 422) {
      const add = await request.patch(url, {
        data: [{ op: 'add', path, value }],
        headers,
      });
      if (add.ok()) {
        return;
      }
      if (isConflictStatus(add.status())) {
        const addBody = await add.text();
        throw new Error(
          `JSON Patch HyperConverged via console proxy failed (${add.status()}): ${addBody.slice(
            0,
            500,
          )}`,
        );
      }
    }
    if (replace.status() === 403 && canRunOc()) {
      await on403Fallback();
      return;
    }
    const body = await replace.text();
    throw new Error(
      `JSON Patch HyperConverged via console proxy failed (${replace.status()}): ${body.slice(
        0,
        500,
      )}`,
    );
  });
}

/** Preview feature: Enable Passt binding for primary user-defined networks (HCO annotation). */
export async function enableDeployPasstNetworkBindingOnCluster(
  options: { cnvNamespace?: string; kubeconfigPath?: string } = {},
): Promise<void> {
  const namespace = cnvNamespace(options);
  try {
    const hco = await getHyperConvergedOnCluster(namespace, options.kubeconfigPath);
    if (hco?.metadata?.annotations?.[DEPLOY_PASST_NETWORK_BINDING_ANNOTATION] === 'true') {
      return;
    }
    await applyReplaceWithAddFallbackOnCluster(
      namespace,
      DEPLOY_PASST_JSON_PATCH_PATH,
      'true',
      options.kubeconfigPath,
      DEPLOY_PASST_NETWORK_BINDING_ANNOTATION,
    );
  } catch {
    // Token JSON-patch often 422s while HCO validates related KubeVirt dry-runs; oc annotate is stable.
    enableDeployPasstNetworkBindingViaOc({
      cnvNamespace: namespace,
      kubeconfigPath: options.kubeconfigPath,
    });
  }
}

/**
 * Enable Passt via `oc annotate` (works with cert-based CI kubeconfigs / SKIP_OC_LOGIN=1).
 */
export function enableDeployPasstNetworkBindingViaOc(
  options: { cnvNamespace?: string; kubeconfigPath?: string } = {},
): void {
  const namespace = cnvNamespace(options);
  const kubeconfigPath = resolveTeardownKubeconfigForOc(options.kubeconfigPath);
  if (!kubeconfigPath) {
    throw new Error(
      'No kubeconfig available to enable Passt via oc (set KUBECONFIG or provide /tmp/kubeconfig)',
    );
  }
  runOcForTeardown(
    `oc annotate hyperconverged ${KUBEVIRT_HYPERCONVERGED_NAME} -n ${namespace} ${DEPLOY_PASST_NETWORK_BINDING_ANNOTATION}=true --overwrite`,
    kubeconfigPath,
  );
}

export async function enableDeployPasstNetworkBindingViaConsoleApi(
  request: APIRequestContext,
  consoleOrigin: string,
  options: { cnvNamespace?: string } & ConsoleProxyRequestOptions = {},
): Promise<void> {
  const namespace = options.cnvNamespace ?? EnvVariables.cnvNamespace;
  await applyReplaceWithAddFallbackViaConsole(
    request,
    consoleOrigin,
    namespace,
    DEPLOY_PASST_JSON_PATCH_PATH,
    'true',
    options,
    () => enableDeployPasstNetworkBindingOnCluster({ cnvNamespace: namespace }),
  );
}

/** Preview feature: Enable advanced CD-ROM features (`declarativeHotplugVolumes` gate). */
export async function enableDeclarativeHotplugVolumesOnCluster(
  options: { cnvNamespace?: string; kubeconfigPath?: string } = {},
): Promise<void> {
  const namespace = cnvNamespace(options);
  await applyReplaceWithAddFallbackOnCluster(
    namespace,
    DECLARATIVE_HOTPLUG_VOLUMES_JSON_PATCH_PATH,
    true,
    options.kubeconfigPath,
    DECLARATIVE_HOTPLUG_VOLUMES_FEATURE_GATE,
  );
}

export async function enableDeclarativeHotplugVolumesViaConsoleApi(
  request: APIRequestContext,
  consoleOrigin: string,
  options: { cnvNamespace?: string } & ConsoleProxyRequestOptions = {},
): Promise<void> {
  const namespace = options.cnvNamespace ?? EnvVariables.cnvNamespace;
  await applyReplaceWithAddFallbackViaConsole(
    request,
    consoleOrigin,
    namespace,
    DECLARATIVE_HOTPLUG_VOLUMES_JSON_PATCH_PATH,
    true,
    options,
    () => enableDeclarativeHotplugVolumesOnCluster({ cnvNamespace: namespace }),
  );
}

/** Pending KubeVirt patches on HyperConverged (matches `useVMTemplateFeatureFlag`). */
export const KUBEVIRT_JSONPATCH_ANNOTATION = 'kubevirt.kubevirt.io/jsonpatch';

/** Feature gate for native VirtualMachine templates (Settings → User → preview). */
export const TEMPLATE_FEATURE_GATE = 'Template';

const ADD_TEMPLATE_FEATURE_GATE_PATCH = {
  op: 'add' as const,
  path: '/spec/configuration/developerConfiguration/featureGates/-',
  value: TEMPLATE_FEATURE_GATE,
};

type HyperConvergedCondition = {
  reason?: string;
  status?: string;
  type?: string;
};

type HyperConvergedResource = {
  metadata?: { annotations?: Record<string, string> };
  spec?: {
    configuration?: { developerConfiguration?: { featureGates?: string[] } };
    featureGates?: Record<string, boolean>;
  };
  status?: { conditions?: HyperConvergedCondition[] };
};

function escapeJsonPointerToken(token: string): string {
  return token.replace(/~/g, '~0').replace(/\//g, '~1');
}

function parseJsonPatchAnnotation(annotationValue: string | undefined): JsonPatchOp[] {
  if (!annotationValue) {
    return [];
  }
  try {
    const parsed = JSON.parse(annotationValue) as unknown;
    return Array.isArray(parsed) ? (parsed as JsonPatchOp[]) : [];
  } catch {
    return [];
  }
}

function isTemplateFeatureGatePatch(patch: JsonPatchOp): boolean {
  return (
    patch.op === ADD_TEMPLATE_FEATURE_GATE_PATCH.op &&
    patch.path === ADD_TEMPLATE_FEATURE_GATE_PATCH.path &&
    patch.value === ADD_TEMPLATE_FEATURE_GATE_PATCH.value
  );
}

function templateFeatureAlreadyEnabled(hco: HyperConvergedResource): boolean {
  const gates = hco.spec?.configuration?.developerConfiguration?.featureGates ?? [];
  return gates.includes(TEMPLATE_FEATURE_GATE);
}

function buildNativeVmTemplatesPreviewPatchOps(hco: HyperConvergedResource): JsonPatchOp[] {
  if (templateFeatureAlreadyEnabled(hco)) {
    return [];
  }
  const annotations = hco.metadata?.annotations ?? {};
  const operations = parseJsonPatchAnnotation(annotations[KUBEVIRT_JSONPATCH_ANNOTATION]);
  if (operations.some(isTemplateFeatureGatePatch)) {
    return [];
  }
  const nextOperations = [...operations, ADD_TEMPLATE_FEATURE_GATE_PATCH];
  const annotationJson = JSON.stringify(nextOperations);
  const annotPath = `/metadata/annotations/${escapeJsonPointerToken(
    KUBEVIRT_JSONPATCH_ANNOTATION,
  )}`;
  const patchOps: JsonPatchOp[] = [];
  if (!hco.metadata?.annotations) {
    patchOps.push({ op: 'add', path: '/metadata/annotations', value: {} });
  }
  patchOps.push(
    KUBEVIRT_JSONPATCH_ANNOTATION in annotations
      ? { op: 'replace', path: annotPath, value: annotationJson }
      : { op: 'add', path: annotPath, value: annotationJson },
  );
  return patchOps;
}

async function getHyperConvergedOnCluster(
  namespace: string,
  kubeconfigPath: string | undefined,
): Promise<HyperConvergedResource | null> {
  const response = await clusterKubernetesJson(
    'GET',
    hyperConvergedApiPath(namespace),
    undefined,
    undefined,
    kubeconfigPath,
  );
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(
      `GET HyperConverged failed (${response.status}): ${response.text.slice(0, 500)}`,
    );
  }
  return JSON.parse(response.text) as HyperConvergedResource;
}

async function getHyperConvergedViaConsole(
  request: APIRequestContext,
  consoleOrigin: string,
  namespace: string,
  proxyOptions: ConsoleProxyRequestOptions,
): Promise<HyperConvergedResource | null> {
  const origin = consoleOrigin.replace(/\/$/, '');
  const headers = getConsoleKubernetesProxyHeaders(origin, proxyOptions);
  const url = `${origin}/api/kubernetes${hyperConvergedApiPath(namespace)}`;
  const get = await request.get(url, { headers, maxRetries: CONSOLE_PROXY_GET_MAX_RETRIES });
  if (get.status() === 404) {
    return null;
  }
  if (!get.ok()) {
    const body = await get.text();
    throw new Error(
      `GET HyperConverged via console proxy failed (${get.status()}): ${body.slice(0, 500)}`,
    );
  }
  return (await get.json()) as HyperConvergedResource;
}

/** Preview: **Enable native VirtualMachine templates** (user templates in VM wizard). */
export async function enableNativeVmTemplatesPreviewOnCluster(
  options: { cnvNamespace?: string; kubeconfigPath?: string } = {},
): Promise<void> {
  const namespace = cnvNamespace(options);
  const hco = await getHyperConvergedOnCluster(namespace, options.kubeconfigPath);
  if (!hco) {
    return;
  }
  const patchOps = buildNativeVmTemplatesPreviewPatchOps(hco);
  if (patchOps.length === 0) {
    return;
  }
  await withHcoConflictRetry(async () => {
    // Re-read inside retries so resourceVersion/annotation races do not 409 forever.
    const latest = await getHyperConvergedOnCluster(namespace, options.kubeconfigPath);
    if (!latest) {
      return;
    }
    const latestOps = buildNativeVmTemplatesPreviewPatchOps(latest);
    if (latestOps.length === 0) {
      return;
    }
    await patchHyperConvergedOnCluster(
      namespace,
      latestOps,
      options.kubeconfigPath,
      KUBEVIRT_JSONPATCH_ANNOTATION,
    );
  });
}

export async function enableNativeVmTemplatesPreviewViaConsoleApi(
  request: APIRequestContext,
  consoleOrigin: string,
  options: { cnvNamespace?: string } & ConsoleProxyRequestOptions = {},
): Promise<void> {
  const namespace = options.cnvNamespace ?? EnvVariables.cnvNamespace;
  const origin = consoleOrigin.replace(/\/$/, '');
  const headers = {
    ...getConsoleKubernetesProxyHeaders(origin, options),
    'Content-Type': 'application/json-patch+json',
  };
  const url = `${origin}/api/kubernetes${hyperConvergedApiPath(namespace)}`;

  let hco: HyperConvergedResource | null;
  try {
    hco = await withHcoSetupRetry(() =>
      getHyperConvergedViaConsole(request, consoleOrigin, namespace, options),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('(403)') && canRunOc()) {
      await enableNativeVmTemplatesPreviewOnCluster({ cnvNamespace: namespace });
      return;
    }
    throw error;
  }
  if (!hco) {
    return;
  }
  await withHcoConflictRetry(async () => {
    const latest = await getHyperConvergedViaConsole(request, consoleOrigin, namespace, options);
    if (!latest) {
      return;
    }
    const latestOps = buildNativeVmTemplatesPreviewPatchOps(latest);
    if (latestOps.length === 0) {
      return;
    }
    const patch = await request.patch(url, { data: latestOps, headers });
    if (patch.ok()) {
      return;
    }
    if (patch.status() === 403 && canRunOc()) {
      await enableNativeVmTemplatesPreviewOnCluster({ cnvNamespace: namespace });
      return;
    }
    if (isConflictStatus(patch.status())) {
      const conflictBody = await patch.text();
      throw new Error(
        `Patch native VM templates preview on HyperConverged failed (${patch.status()}): ${conflictBody.slice(
          0,
          500,
        )}`,
      );
    }
    const body = await patch.text();
    throw new Error(
      `Patch native VM templates preview on HyperConverged failed (${patch.status()}): ${body.slice(
        0,
        500,
      )}`,
    );
  });
}

const KUBEVIRT_JSONPATCH_JSON_PATCH_PATH = `/metadata/annotations/${escapeJsonPointerToken(
  KUBEVIRT_JSONPATCH_ANNOTATION,
)}`;

function teardownKubeconfigCandidates(explicit?: string): string[] {
  return [
    explicit,
    '/tmp/kubeconfig',
    process.env.KUBECONFIG,
    path.join(process.cwd(), '.kubeconfigs', 'test-config'),
  ].filter((candidate): candidate is string => Boolean(candidate));
}

function isExistingSingleKubeconfig(candidate: string): boolean {
  return !candidate.includes(path.delimiter) && fs.existsSync(candidate);
}

/** True for a single existing file, or a colon-delimited KUBECONFIG list oc can merge. */
function isOcUsableKubeconfig(candidate: string): boolean {
  if (!candidate.includes(path.delimiter)) {
    return fs.existsSync(candidate);
  }
  return candidate.split(path.delimiter).some((entry) => Boolean(entry) && fs.existsSync(entry));
}

/**
 * Single-file kubeconfig for token HTTP API (skips `resolveKubeconfig` oc-skip gate).
 * Prefer `/tmp/kubeconfig` (CI `oc login` refresh) over the raw cluster-dirs copy in `KUBECONFIG`.
 * Does not accept colon-delimited multi-file lists (cannot be opened as one path).
 */
export function resolveTeardownKubeconfigPath(explicit?: string): string | undefined {
  return teardownKubeconfigCandidates(explicit).find(isExistingSingleKubeconfig);
}

/**
 * Kubeconfig for `oc` teardown/setup. Same preference order as the token resolver, but also
 * accepts a colon-delimited `KUBECONFIG` list that the CLI merges.
 */
export function resolveTeardownKubeconfigForOc(explicit?: string): string | undefined {
  return teardownKubeconfigCandidates(explicit).find(isOcUsableKubeconfig);
}

function isTaintedConfigurationActive(hco: HyperConvergedResource | null): boolean {
  const condition = hco?.status?.conditions?.find((item) => item.type === 'TaintedConfiguration');
  return condition?.status === 'True';
}

function buildUnsupportedFeatureAnnotationCleanupOps(hco: HyperConvergedResource): JsonPatchOp[] {
  const annotations = hco.metadata?.annotations ?? {};
  const patchOps: JsonPatchOp[] = [];

  if (DEPLOY_PASST_NETWORK_BINDING_ANNOTATION in annotations) {
    patchOps.push({ op: 'remove', path: DEPLOY_PASST_JSON_PATCH_PATH });
  }

  if (KUBEVIRT_JSONPATCH_ANNOTATION in annotations) {
    const operations = parseJsonPatchAnnotation(annotations[KUBEVIRT_JSONPATCH_ANNOTATION]);
    const remaining = operations.filter((operation) => !isTemplateFeatureGatePatch(operation));
    if (remaining.length === 0) {
      patchOps.push({ op: 'remove', path: KUBEVIRT_JSONPATCH_JSON_PATCH_PATH });
    } else if (remaining.length !== operations.length) {
      patchOps.push({
        op: 'replace',
        path: KUBEVIRT_JSONPATCH_JSON_PATCH_PATH,
        value: JSON.stringify(remaining),
      });
    }
  }

  return patchOps;
}

async function waitForTaintedConfigurationClearedOnCluster(
  namespace: string,
  kubeconfigPath: string | undefined,
): Promise<boolean> {
  const deadline = Date.now() + TestTimeouts.CLUSTER_OPERATION;
  while (Date.now() < deadline) {
    const hco = await getHyperConvergedOnCluster(namespace, kubeconfigPath);
    if (!isTaintedConfigurationActive(hco)) {
      return true;
    }
    await sleep(TestTimeouts.RETRY_DELAY);
  }
  return false;
}

async function waitForTaintedConfigurationClearedViaConsole(
  request: APIRequestContext,
  consoleOrigin: string,
  namespace: string,
  proxyOptions: ConsoleProxyRequestOptions,
): Promise<boolean> {
  const deadline = Date.now() + TestTimeouts.CLUSTER_OPERATION;
  while (Date.now() < deadline) {
    const hco = await getHyperConvergedViaConsole(request, consoleOrigin, namespace, proxyOptions);
    if (!isTaintedConfigurationActive(hco)) {
      return true;
    }
    await sleep(TestTimeouts.RETRY_DELAY);
  }
  return false;
}

function assertTaintedConfigurationCleared(cleared: boolean, via: string): void {
  if (cleared) {
    return;
  }
  throw new Error(
    `HCO annotations removed via ${via}, but TaintedConfiguration remained True (timeout)`,
  );
}

/**
 * Privileged CI kubeconfigs are often client-cert based (no bearer token), so
 * `clusterKubernetesJson` cannot use them. `oc` still works — use it for teardown
 * even when `SKIP_OC_LOGIN=1` (browser-only privileged lanes).
 */
function runOcForTeardown(cmd: string, kubeconfigPath: string): string {
  return execSync(`KUBECONFIG="${kubeconfigPath}" ${cmd}`, {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: MINUTE,
  });
}

function getHyperConvergedViaOc(
  namespace: string,
  kubeconfigPath: string,
): HyperConvergedResource | null {
  try {
    const raw = runOcForTeardown(
      `oc get hyperconverged ${KUBEVIRT_HYPERCONVERGED_NAME} -n ${namespace} -o json`,
      kubeconfigPath,
    );
    return JSON.parse(raw) as HyperConvergedResource;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    // Only treat Kubernetes NotFound as missing HCO — not shell "command not found".
    if (/Error from server \(NotFound\)|\(NotFound\)/i.test(message)) {
      return null;
    }
    throw error;
  }
}

async function waitForTaintedConfigurationClearedViaOc(
  namespace: string,
  kubeconfigPath: string,
): Promise<boolean> {
  const deadline = Date.now() + TestTimeouts.CLUSTER_OPERATION;
  while (Date.now() < deadline) {
    const hco = getHyperConvergedViaOc(namespace, kubeconfigPath);
    if (!isTaintedConfigurationActive(hco)) {
      return true;
    }
    await sleep(TestTimeouts.RETRY_DELAY);
  }
  return false;
}

/**
 * Remove preview annotations via `oc patch` (works with cert-based CI kubeconfigs).
 */
export async function clearHcoUnsupportedFeatureAnnotationsViaOc(
  options: { cnvNamespace?: string; kubeconfigPath?: string } = {},
): Promise<void> {
  const namespace = cnvNamespace(options);
  const kubeconfigPath = resolveTeardownKubeconfigForOc(options.kubeconfigPath);
  if (!kubeconfigPath) {
    throw new Error(
      'No kubeconfig available to clear HCO unsupported feature annotations via oc (set KUBECONFIG)',
    );
  }

  await withHcoConflictRetry(async () => {
    const latest = getHyperConvergedViaOc(namespace, kubeconfigPath);
    if (!latest) {
      return;
    }
    const patchOps = buildUnsupportedFeatureAnnotationCleanupOps(latest);
    if (patchOps.length === 0) {
      return;
    }
    const patchJson = JSON.stringify(patchOps).replace(/'/g, `'\\''`);
    runOcForTeardown(
      `oc patch hyperconverged ${KUBEVIRT_HYPERCONVERGED_NAME} -n ${namespace} --type=json -p '${patchJson}'`,
      kubeconfigPath,
    );
  });

  assertTaintedConfigurationCleared(
    await waitForTaintedConfigurationClearedViaOc(namespace, kubeconfigPath),
    'oc',
  );
}

/**
 * Remove preview annotations applied in global setup that leave HCO `TaintedConfiguration`
 * (`hco.kubevirt.io/deployPasstNetworkBinding`, Template gate in `kubevirt.kubevirt.io/jsonpatch`).
 * Prefers bearer-token kubeconfig HTTP; callers should fall back to `…ViaOc` for cert kubeconfigs.
 */
export async function clearHcoUnsupportedFeatureAnnotationsOnCluster(
  options: { cnvNamespace?: string; kubeconfigPath?: string } = {},
): Promise<void> {
  const namespace = cnvNamespace(options);
  const kubeconfigPath = resolveTeardownKubeconfigPath(options.kubeconfigPath);
  if (!kubeconfigPath) {
    throw new Error(
      'No kubeconfig available to clear HCO unsupported feature annotations (set KUBECONFIG)',
    );
  }

  await withHcoConflictRetry(async () => {
    const latest = await getHyperConvergedOnCluster(namespace, kubeconfigPath);
    if (!latest) {
      return;
    }
    const patchOps = buildUnsupportedFeatureAnnotationCleanupOps(latest);
    if (patchOps.length === 0) {
      return;
    }
    await patchHyperConvergedOnCluster(
      namespace,
      patchOps,
      kubeconfigPath,
      'clear HCO unsupported feature annotations',
    );
  });

  assertTaintedConfigurationCleared(
    await waitForTaintedConfigurationClearedOnCluster(namespace, kubeconfigPath),
    'cluster API',
  );
}

export async function clearHcoUnsupportedFeatureAnnotationsViaConsoleApi(
  request: APIRequestContext,
  consoleOrigin: string,
  options: { cnvNamespace?: string } & ConsoleProxyRequestOptions = {},
): Promise<void> {
  const namespace = options.cnvNamespace ?? EnvVariables.cnvNamespace;
  const origin = consoleOrigin.replace(/\/$/, '');
  const headers = {
    ...getConsoleKubernetesProxyHeaders(origin, options),
    'Content-Type': 'application/json-patch+json',
  };
  const url = `${origin}/api/kubernetes${hyperConvergedApiPath(namespace)}`;

  const fallbackToClusterApi = async (): Promise<boolean> => {
    const kubeconfigPath = resolveTeardownKubeconfigPath();
    if (!kubeconfigPath) {
      return false;
    }
    await clearHcoUnsupportedFeatureAnnotationsOnCluster({
      cnvNamespace: namespace,
      kubeconfigPath,
    });
    return true;
  };

  let usedClusterFallback = false;
  try {
    await withHcoConflictRetry(async () => {
      const latest = await getHyperConvergedViaConsole(request, consoleOrigin, namespace, options);
      if (!latest) {
        return;
      }
      const patchOps = buildUnsupportedFeatureAnnotationCleanupOps(latest);
      if (patchOps.length === 0) {
        return;
      }
      const patch = await request.patch(url, { data: patchOps, headers });
      if (patch.ok()) {
        return;
      }
      if (patch.status() === 403 && (await fallbackToClusterApi())) {
        usedClusterFallback = true;
        return;
      }
      if (isConflictStatus(patch.status())) {
        const conflictBody = await patch.text();
        throw new Error(
          `Clear HCO unsupported feature annotations via console proxy failed (${patch.status()}): ${conflictBody.slice(
            0,
            500,
          )}`,
        );
      }
      const body = await patch.text();
      throw new Error(
        `Clear HCO unsupported feature annotations via console proxy failed (${patch.status()}): ${body.slice(
          0,
          500,
        )}`,
      );
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      (message.includes('(403)') || message.includes('(401)')) &&
      (await fallbackToClusterApi())
    ) {
      return;
    }
    throw error;
  }

  if (usedClusterFallback) {
    return;
  }

  assertTaintedConfigurationCleared(
    await waitForTaintedConfigurationClearedViaConsole(request, consoleOrigin, namespace, options),
    'console API',
  );
}
