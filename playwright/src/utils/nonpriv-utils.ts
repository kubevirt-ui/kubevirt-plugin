/**
 * Utilities for non-privileged user test setup and teardown.
 *
 * Centralises logic referenced from multiple rule-engine rules so the
 * rules themselves stay concise.
 */

import type RequestContextClient from '@/clients/request-context-client';
import type { JsonPatchOp } from '@/data-models/kubernetes-types';

import {
  CONSOLE_USER_SETTINGS_NAMESPACE,
  consoleUserSettingsConfigMapName,
  consoleUserSettingsKey,
} from './kubevirt-user-preferences';
import { logger } from './logger';
import { MINUTE } from './test-config';

/**
 * Waits for the OpenShift OAuth server pods to finish rolling out after the
 * OAuth cluster resource has been patched (e.g. to add the htpasswd IDP).
 *
 * Records the current pod UIDs before waiting so it can detect the rollout
 * cycle: first waits until all pre-patch pods are gone, then waits for at
 * least one new Running+Ready pod. This prevents a false-positive where old
 * pods are already Ready before the new deployment starts.
 *
 * @param client - authenticated admin client
 * @param timeoutMs - how long to wait (default 3 min — typical OAuth rollout)
 */
export async function waitForOAuthRollout(
  client: RequestContextClient,
  timeoutMs = 3 * MINUTE,
): Promise<void> {
  const NAMESPACE = 'openshift-authentication';
  const deadline = Date.now() + timeoutMs;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  /** Poll with exponential backoff, returning the first interval for the next call. */
  const nextBackoff = (current: number, min = 500, max = 10_000) =>
    Math.min(current * 2, max) + Math.random() * min;

  logger.info(
    `⏳ Waiting for OAuth pods in ${NAMESPACE} to be Ready (timeout: ${timeoutMs / 1000}s)...`,
  );

  // Snapshot UIDs of pods that exist right now (pre-rollout).
  let preRolloutUids = new Set<string>();
  try {
    const podList = await client.getPods(NAMESPACE);
    preRolloutUids = new Set(
      (podList.items ?? []).map((p) => p.metadata?.uid ?? '').filter(Boolean),
    );
  } catch {
    // If we can't snapshot, fall through to the ready-pod check below.
  }

  // Phase 1: wait until at least one pre-rollout pod is gone (rollout started).
  if (preRolloutUids.size > 0) {
    let delay = 500;
    while (Date.now() < deadline) {
      try {
        const podList = await client.getPods(NAMESPACE);
        const currentUids = new Set(
          (podList.items ?? []).map((p) => p.metadata?.uid ?? '').filter(Boolean),
        );
        if (![...preRolloutUids].some((uid) => currentUids.has(uid))) break;
      } catch {
        // Transient — keep polling
      }
      await sleep(delay);
      delay = nextBackoff(delay, 500, 5_000);
    }
  }

  // Phase 2: wait until at least one new (post-rollout) Running+Ready pod exists.
  let delay = 1_000;
  while (Date.now() < deadline) {
    try {
      const podList = await client.getPods(NAMESPACE);
      const newReadyPods = (podList.items ?? []).filter((pod) => {
        if (preRolloutUids.has(pod.metadata?.uid ?? '')) return false;
        const status = pod.status as Record<string, unknown> | undefined;
        if (status?.phase !== 'Running') return false;
        const conditions = (status?.conditions as Array<{ type?: string; status?: string }>) ?? [];
        const ready = conditions.find((c) => c.type === 'Ready');
        return ready?.status === 'True';
      });

      if (newReadyPods.length > 0) {
        logger.success(
          `✓ OAuth pod(s) ready: ${newReadyPods.map((p) => p.metadata?.name).join(', ')}`,
        );
        return;
      }
    } catch {
      // Transient API error — keep polling
    }

    await sleep(delay);
    delay = nextBackoff(delay, 1_000, 10_000);
  }

  logger.warn(
    `⚠️ OAuth rollout did not complete within ${timeoutMs / 1000}s. ` +
      `Login may fail if the IDP was newly added — re-run after pods stabilise.`,
  );
}

/**
 * Revokes the cluster-level ClusterRoleBinding that `grantUserClusterViewAccess`
 * created for the non-priv test user.
 *
 * The binding name follows the same deterministic pattern as the grant method
 * so the two are always in sync.
 *
 * Safe to call even if the binding does not exist (404 is silently ignored).
 *
 * @param client - authenticated admin client
 * @param username  - non-priv username (default: 'test')
 */
export async function revokeNonPrivClusterViewAccess(
  client: RequestContextClient,
  username: string,
): Promise<void> {
  const bindingName = `test-user-cluster-view-${username
    .replace(/[^a-z0-9]/gi, '-')
    .toLowerCase()}`;
  try {
    await client.deleteResourceByKind('clusterrolebinding', bindingName);
  } catch {
    // 404 / not found — already gone
  }
  logger.info(`✓ Revoked ClusterRoleBinding "${bindingName}" for non-priv user "${username}"`);

  const cdiBindingName = `test-user-cdi-reader-${username
    .replace(/[^a-z0-9]/gi, '-')
    .toLowerCase()}`;
  try {
    await client.deleteResourceByKind('clusterrolebinding', cdiBindingName);
  } catch {
    // 404 / not found — already gone
  }
  logger.info(
    `✓ Revoked CDI ClusterRoleBinding "${cdiBindingName}" for non-priv user "${username}"`,
  );
}

const HTPASSWD_SECRET = 'htpasswd-secret';
const OPENSHIFT_CONFIG_NS = 'openshift-config';
export const NONPRIV_IDP_NAME = 'test-users';
const IDP_NAME = NONPRIV_IDP_NAME;

/** Silently swallow 404 errors — the resource is already gone. */
function ignore404(err: unknown): void {
  const e = err as {
    body?: { code?: number };
    code?: number;
    response?: { statusCode?: number };
    statusCode?: number;
  };
  const code = e.statusCode ?? e.response?.statusCode ?? e.code ?? e.body?.code;
  if (code === 404) return;
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('not found') || msg.includes('NotFound') || msg.includes('404')) return;
  throw err;
}

/**
 * Full teardown of the non-priv test user and its supporting cluster resources.
 *
 * Removes (in order):
 *   1. Namespace RoleBindings created by setup (`test-user-admin`, `test-user-kubevirt-edit`)
 *   2. Cluster-level ClusterRoleBindings (via `revokeNonPrivClusterViewAccess`)
 *   3. OpenShift Identity and User objects
 *   4. The user's console user-settings ConfigMap (SDK user preferences, incl. `kubevirt.*` keys)
 *   5. The htpasswd secret in `openshift-config`
 *   6. The `test-users` HTPasswd IDP from the OAuth cluster resource
 *
 * Every step is idempotent — safe to call even if the user was partially or
 * never provisioned. Errors on individual steps are logged and do not abort
 * the remaining cleanup.
 */
export async function removeNonPrivUser(
  client: RequestContextClient,
  username: string,
  testNamespace: string,
): Promise<void> {
  // The console user-settings ConfigMap is named after the sha256 hash of the user name (same as the
  // plugin's hashUsernameForSettings): resolve it before deleting the user.
  const userSettingsKeys = new Set<string>();
  const usernameKey = consoleUserSettingsKey({ metadata: { name: username } });
  if (usernameKey) userSettingsKeys.add(usernameKey);
  try {
    const user = await client.getResource('user.openshift.io', 'v1', 'users', username);
    const key = consoleUserSettingsKey(user ?? undefined);
    if (key) userSettingsKeys.add(key);
  } catch {
    // user may not exist (partially provisioned) — fall back to the key derived from the username
  }

  // 1. Namespace RoleBindings
  const nsBindings = ['test-user-admin', 'test-user-kubevirt-edit'];
  for (const name of nsBindings) {
    try {
      await client.deleteResourceByKind('rolebinding', name, testNamespace);
      logger.info(`✓ Deleted RoleBinding ${name} in ${testNamespace}`);
    } catch (err) {
      try {
        ignore404(err);
      } catch {
        logger.warn(`⚠️ Failed to delete RoleBinding ${name}: ${err}`);
      }
    }
  }

  // 2. Cluster-level ClusterRoleBindings
  try {
    await revokeNonPrivClusterViewAccess(client, username);
  } catch (err) {
    logger.warn(`⚠️ Failed to revoke cluster view access: ${err}`);
  }

  // 3. Identity + User
  try {
    await client.deleteResourceByKind('identity', `${IDP_NAME}:${username}`);
    logger.info(`✓ Deleted Identity ${IDP_NAME}:${username}`);
  } catch (err) {
    try {
      ignore404(err);
    } catch {
      logger.warn(`⚠️ Failed to delete Identity: ${err}`);
    }
  }

  try {
    await client.deleteResourceByKind('user', username);
    logger.info(`✓ Deleted User ${username}`);
  } catch (err) {
    try {
      ignore404(err);
    } catch {
      logger.warn(`⚠️ Failed to delete User: ${err}`);
    }
  }

  // 4. Console user-settings ConfigMap(s) — holds the SDK user preferences (incl. kubevirt.* keys)
  for (const key of userSettingsKeys) {
    const configMapName = consoleUserSettingsConfigMapName(key);
    try {
      await client.deleteResourceByKind(
        'configmap',
        configMapName,
        CONSOLE_USER_SETTINGS_NAMESPACE,
      );
      logger.info(`✓ Deleted ConfigMap ${configMapName} in ${CONSOLE_USER_SETTINGS_NAMESPACE}`);
    } catch (err) {
      try {
        ignore404(err);
      } catch {
        logger.warn(`⚠️ Failed to delete ConfigMap ${configMapName}: ${err}`);
      }
    }
  }

  // 5. htpasswd secret
  try {
    await client.deleteSecret(OPENSHIFT_CONFIG_NS, HTPASSWD_SECRET);
    logger.info(`✓ Deleted secret ${HTPASSWD_SECRET} in ${OPENSHIFT_CONFIG_NS}`);
  } catch (err) {
    try {
      ignore404(err);
    } catch {
      logger.warn(`⚠️ Failed to delete htpasswd secret: ${err}`);
    }
  }

  // 6. Remove the test-users IDP from the OAuth cluster resource
  try {
    interface OAuthSpec {
      spec?: { identityProviders?: Array<{ name: string; type: string }> };
    }
    const oauthRaw = (await client.getResourceByKind('oauth', 'cluster')) as unknown as OAuthSpec;

    const idps = oauthRaw?.spec?.identityProviders ?? [];
    const filtered = idps.filter((idp) => idp.name !== IDP_NAME);

    if (filtered.length < idps.length) {
      const patchOp: JsonPatchOp[] =
        filtered.length > 0
          ? [{ op: 'replace', path: '/spec/identityProviders', value: filtered }]
          : [{ op: 'remove', path: '/spec/identityProviders' }];

      await client.patchResourceByKind('oauth', 'cluster', patchOp, undefined, 'json');
      logger.info(`✓ Removed "${IDP_NAME}" IDP from OAuth cluster config`);
    }
  } catch (err) {
    logger.warn(`⚠️ Failed to remove IDP from OAuth: ${err}`);
  }
}
