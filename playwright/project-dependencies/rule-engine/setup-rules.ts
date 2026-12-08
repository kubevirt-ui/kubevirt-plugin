import * as fs from 'fs';
import * as path from 'path';

import { setTimeout as sleep } from 'node:timers/promises';

import { runAdminOcConfigMapSetup } from '@/auth/admin-oc-config-setup';
import {
  loginToOpenShiftConsole,
  saveStorageState,
  waitForConsoleReady,
} from '@/auth/console-login';
import { runConsolePostLoginSetup } from '@/auth/console-post-login-setup';
import { dismissConsoleObstructions } from '@/utils/console-modals';
import { ensureNonPrivAdministratorPerspective } from '@/utils/console-perspective';
import { AllureEnvironment } from '@/utils/allure';
import { kubeconfigMatchesClusterUrl } from '@/utils/cluster-kubernetes-api';
import {
  ensureKubeconfigAuthenticated,
  isKubeconfigAuthenticated,
  ocLoginToCluster,
  pinKubeconfigToProcess,
} from '@/utils/cluster-oc';
import { EnvVariables } from '@/utils/env-variables';
import {
  enableDeclarativeHotplugVolumesOnCluster,
  enableDeployPasstNetworkBindingOnCluster,
  enableDeployPasstNetworkBindingViaOc,
  enableNativeVmTemplatesPreviewOnCluster,
  resolveTeardownKubeconfigForOc,
  resolveTeardownKubeconfigPath,
} from '@/utils/kubevirt-hyperconverged-setup';
import {
  ensureKubevirtUiFeaturesReaderRbac,
  KUBEVIRT_UI_FEATURES_NAMESPACE,
} from '@/utils/kubevirt-ui-features';
import { ensureConsoleCliDownloadReaderRbac } from '@/utils/console-cli-download-rbac';
import { ensureKubevirtUserSettingsReaderRbac } from '@/utils/kubevirt-user-settings';
import { logger } from '@/utils/logger';
import {
  ensureNonPrivUserExists,
  NONPRIV_IDP_NAME,
  waitForOAuthRollout,
} from '@/utils/nonpriv-user-setup';
import { storageStateExists } from '@/utils/storage-state';
import { getTestResultsDir } from '@/utils/test-results-dir';
import { type Browser, type BrowserContext, chromium, type Page } from '@playwright/test';

import type { SetupRule } from './types';
import { SetupPhase } from './types';

const TMP_CI_KUBECONFIG = '/tmp/kubeconfig';

function shouldRunBrowserLogin(): boolean {
  if (process.env.REUSE_STORAGE_STATE === '1' && storageStateExists()) {
    return false;
  }
  return true;
}

async function disposeAuthBrowser(
  state: { browser: Browser; context: BrowserContext; page: Page } | null,
): Promise<void> {
  if (!state) {
    return;
  }
  await state.context.close().catch(() => undefined);
  await state.browser.close().catch(() => undefined);
}

/**
 * Global setup rules for release-4.13 (pruned from kubevirt-ui main).
 * AUTH → CLUSTER (optional oc) → BROWSER (login + storage state + console prefs) → REPORTING.
 */
export function getSetupRules(): SetupRule[] {
  let browserState: { browser: Browser; context: BrowserContext; page: Page } | null = null;

  return [
    {
      id: 'ensure-storage-dirs',
      name: 'Ensure storage state and kubeconfig directories exist',
      onError: 'throw',
      phase: SetupPhase.AUTH,
      run: async (ctx) => {
        for (const dir of [path.dirname(ctx.storageStatePath), path.dirname(ctx.kubeConfigPath)]) {
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
          }
        }
      },
    },
    {
      // HC_E2E / auth-disabled console: no kubeadmin password is provisioned.
      guard: () =>
        shouldRunBrowserLogin() && !EnvVariables.isLocalMode && !EnvVariables.isSkipBrowserLogin,
      id: 'validate-credentials',
      name: 'Validate console login credentials',
      onError: 'throw',
      phase: SetupPhase.AUTH,
      run: async () => {
        if (EnvVariables.isNonPrivUser) {
          if (!EnvVariables.testUserPassword) {
            throw new Error('TEST_PASSWORD (or TEST_USER_PASSWORD) is required when NON_PRIV=1');
          }
          return;
        }
        if (!EnvVariables.loginPassword) {
          throw new Error(
            'OPENSHIFT_PASSWORD or BRIDGE_KUBEADMIN_PASSWORD is required for global auth setup',
          );
        }
      },
    },
    {
      guard: () => !EnvVariables.skipOcInvocations && Boolean(EnvVariables.clusterUrl),
      id: 'adopt-workspace-kubeconfig',
      name: 'Use workspace kubeconfig when it matches CLUSTER_URL',
      onError: 'warn',
      phase: SetupPhase.AUTH,
      run: async (ctx) => {
        const clusterUrl = EnvVariables.clusterUrl;
        if (!fs.existsSync(ctx.kubeConfigPath)) {
          return;
        }
        if (kubeconfigMatchesClusterUrl(ctx.kubeConfigPath, clusterUrl)) {
          if (isKubeconfigAuthenticated(ctx.kubeConfigPath)) {
            ctx.effectiveKubeConfigPath = ctx.kubeConfigPath;
            logger.success(`Using kubeconfig at ${ctx.kubeConfigPath} for ${clusterUrl}`);
          } else {
            logger.warn(
              `Kubeconfig at ${ctx.kubeConfigPath} matches ${clusterUrl} but is not authenticated; will refresh via oc login`,
            );
          }
        }
      },
    },
    {
      guard: (ctx) => !ctx.effectiveKubeConfigPath && !EnvVariables.skipOcInvocations,
      id: 'copy-ci-kubeconfig',
      name: 'Copy CI kubeconfig from /tmp/kubeconfig',
      onError: 'warn',
      phase: SetupPhase.AUTH,
      run: async (ctx) => {
        if (!fs.existsSync(TMP_CI_KUBECONFIG)) {
          return;
        }
        const clusterUrl = EnvVariables.clusterUrl;
        if (clusterUrl && !kubeconfigMatchesClusterUrl(TMP_CI_KUBECONFIG, clusterUrl)) {
          logger.warn(
            `Skipping ${TMP_CI_KUBECONFIG}: API server does not match CLUSTER_URL (${clusterUrl})`,
          );
          return;
        }
        logger.info(
          `📋 Found kubeconfig at ${TMP_CI_KUBECONFIG} (containerized environment), copying...`,
        );
        const content = fs.readFileSync(TMP_CI_KUBECONFIG, 'utf8').trim();
        if (content.length > 0) {
          fs.copyFileSync(TMP_CI_KUBECONFIG, ctx.kubeConfigPath);
          if (isKubeconfigAuthenticated(ctx.kubeConfigPath)) {
            ctx.effectiveKubeConfigPath = ctx.kubeConfigPath;
            logger.success(`Kubeconfig copied to ${ctx.kubeConfigPath}`);
          } else {
            logger.warn(
              `Copied kubeconfig from ${TMP_CI_KUBECONFIG} is not authenticated; will refresh via oc login`,
            );
          }
        }
      },
    },
    {
      guard: (ctx) => !ctx.effectiveKubeConfigPath && !EnvVariables.skipOcInvocations,
      id: 'oc-login',
      name: 'Generate kubeconfig via oc login',
      onError: 'throw',
      phase: SetupPhase.AUTH,
      run: async (ctx) => {
        logger.info(`🔐 Authenticating to cluster: ${EnvVariables.clusterUrl}`);
        ocLoginToCluster(ctx.kubeConfigPath);
        ctx.effectiveKubeConfigPath = ctx.kubeConfigPath;
        pinKubeconfigToProcess(ctx.kubeConfigPath);
        logger.success('Kubeconfig generated via kubeadmin oc login');
      },
    },
    {
      guard: () => !EnvVariables.skipOcInvocations && Boolean(EnvVariables.clusterUrl),
      id: 'ensure-kubeconfig-session',
      name: 'Refresh kubeconfig when token expired',
      onError: 'throw',
      phase: SetupPhase.AUTH,
      run: async (ctx) => {
        const kubePath = ctx.effectiveKubeConfigPath ?? ctx.kubeConfigPath;
        const clusterUrl = EnvVariables.clusterUrl;
        if (!fs.existsSync(kubePath)) {
          throw new Error(
            `No kubeconfig at ${kubePath}. Set OPENSHIFT_PASSWORD and CLUSTER_URL or provide a valid .kubeconfigs/test-config`,
          );
        }
        if (clusterUrl && !kubeconfigMatchesClusterUrl(kubePath, clusterUrl)) {
          logger.warn(
            `Kubeconfig at ${kubePath} does not match CLUSTER_URL — kubeadmin oc login will refresh it`,
          );
          ocLoginToCluster(kubePath);
        } else {
          ensureKubeconfigAuthenticated(kubePath);
        }
        ctx.effectiveKubeConfigPath = kubePath;
        pinKubeconfigToProcess(kubePath);
      },
    },
    {
      guard: (ctx) =>
        EnvVariables.isNonPrivUser &&
        !EnvVariables.skipOcInvocations &&
        Boolean(ctx.effectiveKubeConfigPath) &&
        process.env.SKIP_NONPRIV_IDP_SETUP !== '1',
      id: 'ensure-nonpriv-idp-user',
      name: 'Ensure test-users htpasswd IDP and test user exist',
      onError: 'throw',
      phase: SetupPhase.CLUSTER,
      run: async (ctx) => {
        const kubeconfig = ctx.effectiveKubeConfigPath;
        if (!kubeconfig) {
          throw new Error('Kubeconfig path missing before non-priv IDP setup');
        }
        const username = EnvVariables.testUsername;
        const password = EnvVariables.testUserPassword;
        logger.info(
          `Ensuring non-priv user "${username}" on htpasswd IDP "${NONPRIV_IDP_NAME}"...`,
        );
        const changed = ensureNonPrivUserExists(username, password, kubeconfig);
        if (changed) {
          await waitForOAuthRollout(kubeconfig);
          await sleep(30_000);
        } else {
          // OAuth pods may still be rolling after long admin tiers; stabilize before browser login.
          await waitForOAuthRollout(kubeconfig, 90_000);
          await sleep(5_000);
        }
        logger.success(`Non-priv user "${username}" is available via IDP "${NONPRIV_IDP_NAME}"`);
      },
    },
    {
      guard: (ctx) =>
        EnvVariables.isNonPrivUser &&
        !EnvVariables.skipOcInvocations &&
        Boolean(ctx.effectiveKubeConfigPath),
      id: 'ensure-kubevirt-ui-features-rbac',
      name: 'Ensure kubevirt-ui-features reader RoleBinding (non-priv console proxy GET)',
      onError: 'throw',
      phase: SetupPhase.CLUSTER,
      run: async (ctx) => {
        const kubeconfig = ctx.effectiveKubeConfigPath;
        if (!kubeconfig) {
          throw new Error('Kubeconfig path missing before kubevirt-ui-features RBAC setup');
        }
        pinKubeconfigToProcess(kubeconfig);
        await ensureKubevirtUiFeaturesReaderRbac({
          cnvNamespace: KUBEVIRT_UI_FEATURES_NAMESPACE,
          kubeconfigPath: kubeconfig,
        });
        logger.success('kubevirt-ui-features reader RBAC is present');
      },
    },
    {
      guard: (ctx) =>
        EnvVariables.isNonPrivUser &&
        !EnvVariables.skipOcInvocations &&
        Boolean(ctx.effectiveKubeConfigPath),
      id: 'ensure-kubevirt-user-settings-rbac',
      name: 'Ensure kubevirt-user-settings reader RoleBinding (non-priv InstanceTypes catalog)',
      onError: 'throw',
      phase: SetupPhase.CLUSTER,
      run: async (ctx) => {
        const kubeconfig = ctx.effectiveKubeConfigPath;
        if (!kubeconfig) {
          throw new Error('Kubeconfig path missing before kubevirt-user-settings RBAC setup');
        }
        pinKubeconfigToProcess(kubeconfig);
        await ensureKubevirtUserSettingsReaderRbac({
          cnvNamespace: ctx.cnvNamespace,
          kubeconfigPath: kubeconfig,
        });
        logger.success('kubevirt-user-settings reader RBAC is present');
      },
    },
    {
      guard: (ctx) =>
        EnvVariables.isNonPrivUser &&
        !EnvVariables.skipOcInvocations &&
        Boolean(ctx.effectiveKubeConfigPath),
      id: 'ensure-console-cli-download-rbac',
      name: 'Ensure ConsoleCLIDownload reader ClusterRole (non-priv CONSOLE_CLI_DOWNLOAD flag)',
      onError: 'throw',
      phase: SetupPhase.CLUSTER,
      run: async (ctx) => {
        const kubeconfig = ctx.effectiveKubeConfigPath;
        if (!kubeconfig) {
          throw new Error('Kubeconfig path missing before ConsoleCLIDownload RBAC setup');
        }
        pinKubeconfigToProcess(kubeconfig);
        await ensureConsoleCliDownloadReaderRbac({ kubeconfigPath: kubeconfig });
        logger.success('ConsoleCLIDownload reader RBAC is present');
      },
    },
    {
      guard: (ctx) =>
        EnvVariables.isNonPrivUser &&
        !EnvVariables.skipOcInvocations &&
        !EnvVariables.isLocalMode &&
        Boolean(ctx.effectiveKubeConfigPath),
      id: 'nonpriv-admin-configmap-setup',
      name: 'Patch kubevirt-ui-features and test user console settings (kubeadmin oc, before UI login)',
      onError: 'throw',
      phase: SetupPhase.CLUSTER,
      run: async (ctx) => {
        const kubeconfig = ctx.effectiveKubeConfigPath;
        if (!kubeconfig) {
          throw new Error('Kubeconfig path missing before non-priv ConfigMap setup');
        }
        logger.info(
          'ConfigMap setup via kubeadmin oc (instanceTypes + user-settings for test user)...',
        );
        await runAdminOcConfigMapSetup(kubeconfig, {
          cnvNamespace: ctx.cnvNamespace,
          userSettingsKey: EnvVariables.testUsername,
        });
        logger.success(
          'Preview features on (VM tree folders, Passt UDN, advanced CD-ROM, native VM templates); instanceTypesEnabled; user-settings patched for test user',
        );
      },
    },
    {
      // Privileged CI: console post-login also enables these, but apply via /tmp/kubeconfig first
      // so teardown can clear TaintedConfiguration even when browser login fails.
      guard: () =>
        !EnvVariables.isNonPrivUser &&
        !EnvVariables.isLocalMode &&
        !EnvVariables.isHcE2e &&
        Boolean(resolveTeardownKubeconfigPath() || resolveTeardownKubeconfigForOc()),
      id: 'privileged-hco-preview-setup',
      name: 'Enable HCO preview annotations via cluster API (Passt / native templates / CD-ROM)',
      onError: 'warn',
      phase: SetupPhase.CLUSTER,
      run: async (ctx) => {
        const tokenKubeconfigPath = resolveTeardownKubeconfigPath();
        const ocKubeconfigPath = resolveTeardownKubeconfigForOc();
        if (!tokenKubeconfigPath && !ocKubeconfigPath) {
          return;
        }
        const kubeconfigPath = tokenKubeconfigPath ?? ocKubeconfigPath!;
        logger.info(
          `HCO preview setup via cluster API (${kubeconfigPath}): Passt UDN + native templates + CD-ROM...`,
        );
        try {
          if (!tokenKubeconfigPath) {
            throw new Error('Cluster API auth unavailable (single-file kubeconfig required)');
          }
          await enableDeployPasstNetworkBindingOnCluster({
            cnvNamespace: ctx.cnvNamespace,
            kubeconfigPath: tokenKubeconfigPath,
          });
        } catch (error: unknown) {
          const detail = error instanceof Error ? error.message : String(error);
          logger.warn(`Token cluster API Passt enable failed; using oc: ${detail}`);
          enableDeployPasstNetworkBindingViaOc({
            cnvNamespace: ctx.cnvNamespace,
            kubeconfigPath: ocKubeconfigPath,
          });
        }
        if (tokenKubeconfigPath) {
          try {
            await enableDeclarativeHotplugVolumesOnCluster({
              cnvNamespace: ctx.cnvNamespace,
              kubeconfigPath: tokenKubeconfigPath,
            });
            await enableNativeVmTemplatesPreviewOnCluster({
              cnvNamespace: ctx.cnvNamespace,
              kubeconfigPath: tokenKubeconfigPath,
            });
          } catch (error: unknown) {
            const detail = error instanceof Error ? error.message : String(error);
            logger.warn(
              `Skipping CD-ROM / native-templates cluster API enable (console post-login may apply): ${detail}`,
            );
          }
        }
        logger.success(
          'HCO Passt preview annotation applied (native templates / CD-ROM best-effort via cluster API)',
        );
      },
    },
    {
      guard: () => shouldRunBrowserLogin(),
      id: 'browser-login',
      name: 'Launch browser and perform console login',
      onError: 'throw',
      phase: SetupPhase.BROWSER,
      run: async (ctx) => {
        const baseURL = EnvVariables.webConsoleUrl;
        logger.info('🌐 Setting up browser state...');
        if (EnvVariables.isLocalMode || EnvVariables.isSkipBrowserLogin) {
          logger.info(
            `🔄 ${
              EnvVariables.isHcE2e ? 'HC E2E' : 'Local'
            } console: opening ${baseURL} (no OAuth login)`,
          );
        } else {
          logger.info(
            `🔄 Logging in to ${baseURL} as ${EnvVariables.loginUsername} (${EnvVariables.idp})`,
          );
        }
        const browser = await chromium.launch({
          args: [
            '--ignore-certificate-errors',
            '--disable-dev-shm-usage',
            '--no-sandbox',
            '--disable-setuid-sandbox',
          ],
        });
        const context = await browser.newContext({
          baseURL,
          ignoreHTTPSErrors: true,
          viewport: { height: 1080, width: 1920 },
        });
        const page = await context.newPage();
        browserState = { browser, context, page };
        try {
          await loginToOpenShiftConsole(page, baseURL);
          if (!EnvVariables.isLocalMode) {
            logger.info(
              EnvVariables.isNonPrivUser
                ? 'Post-login console API setup skipped (non-priv ConfigMaps patched via kubeadmin oc)...'
                : 'Post-login setup: instanceTypes + Preview features (VM tree folders, Passt UDN, advanced CD-ROM) + user-settings via /api/kubernetes...',
            );
            await runConsolePostLoginSetup(context, baseURL, {
              cnvNamespace: ctx.cnvNamespace,
              userSettingsKey: EnvVariables.isNonPrivUser
                ? EnvVariables.testUsername
                : 'kube-admin',
            });
            if (EnvVariables.isNonPrivUser) {
              await page.reload({ waitUntil: 'domcontentloaded' });
              await waitForConsoleReady(page, baseURL);
              await ensureNonPrivAdministratorPerspective(page);
              // Settings load after shell ready — dismiss Welcome if CM patch/RBAC raced.
              await dismissConsoleObstructions(page);
            }
            logger.success(
              EnvVariables.isNonPrivUser
                ? 'Non-priv browser session ready (user-settings patched; Administrator perspective)'
                : 'Preview features on (VM tree folders, Passt UDN, advanced CD-ROM, native VM templates); instanceTypesEnabled; user-settings patched',
            );
          }
          await saveStorageState(context, ctx.storageStatePath);
          logger.success(`Saved console storage state to ${ctx.storageStatePath}`);
        } finally {
          await disposeAuthBrowser(browserState);
          browserState = null;
        }
      },
    },
    {
      guard: () => shouldRunBrowserLogin(),
      id: 'save-storage-state',
      name: 'Close browser after login',
      onError: 'throw',
      phase: SetupPhase.BROWSER,
      run: async () => {
        await disposeAuthBrowser(browserState);
        browserState = null;
        logger.success('Browser closed');
      },
    },
    {
      id: 'log-setup-summary',
      name: 'Write setup summary',
      onError: 'skip',
      phase: SetupPhase.REPORTING,
      run: async (ctx) => {
        logger.info(`📍 Web console: ${EnvVariables.webConsoleUrl}`);
        logger.info(`📍 Storage state: ${ctx.storageStatePath}`);
        if (ctx.effectiveKubeConfigPath) {
          logger.info(`📍 Kubeconfig: ${ctx.effectiveKubeConfigPath}`);
        }
      },
    },
    {
      guard: () => !EnvVariables.isDebugMode,
      id: 'allure-environment',
      name: 'Write Allure environment metadata',
      onError: 'warn',
      phase: SetupPhase.REPORTING,
      run: async (ctx) => {
        const allureResultsDir = getTestResultsDir(ctx.projectRoot);
        const shardTotal = EnvVariables.shardTotal;
        const shardIndex = EnvVariables.shardIndex;
        let shardingInfo: { currentShard: number; totalShards: number } | undefined;
        if (ctx.useSharding && shardIndex && shardTotal) {
          const totalShards = parseInt(shardTotal, 10);
          const currentShard = parseInt(shardIndex, 10);
          if (!Number.isNaN(totalShards) && !Number.isNaN(currentShard)) {
            shardingInfo = { currentShard, totalShards };
          }
        }
        await AllureEnvironment.setupAllureEnvironment(
          EnvVariables.testNamespace,
          allureResultsDir,
          ctx.effectiveKubeConfigPath,
          shardingInfo,
        );
      },
    },
  ];
}
