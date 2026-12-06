import * as fs from 'fs';

import { deleteLabeledE2eNamespaces, deletePwMigrationPolicies } from '@/utils/cluster-oc';
import { EnvVariables } from '@/utils/env-variables';
import {
  clearHcoUnsupportedFeatureAnnotationsOnCluster,
  clearHcoUnsupportedFeatureAnnotationsViaConsoleApi,
  clearHcoUnsupportedFeatureAnnotationsViaOc,
  resolveTeardownKubeconfigForOc,
  resolveTeardownKubeconfigPath,
} from '@/utils/kubevirt-hyperconverged-setup';
import { logger } from '@/utils/logger';
import { getStorageStatePath } from '@/utils/storage-state';
import { request as playwrightRequest } from '@playwright/test';

import type { TeardownRule } from './types';
import { TeardownScope } from './types';

function safeWarn(message: string, err: unknown): void {
  const detail = err instanceof Error ? err.message : String(err);
  logger.warn(`${message}: ${detail}`);
}

function hasKubeconfigOnDisk(ctx: { kubeConfigPath?: string }): boolean {
  const path = ctx.kubeConfigPath;
  return Boolean(path && fs.existsSync(path));
}

async function clearHcoPreviewAnnotationsViaConsole(): Promise<boolean> {
  const storageStatePath = getStorageStatePath();
  const consoleOrigin = EnvVariables.webConsoleUrl;
  if (!fs.existsSync(storageStatePath) || !consoleOrigin || EnvVariables.isLocalMode) {
    return false;
  }

  logger.info(
    '🧹 Removing HCO unsupported feature annotations via console /api/kubernetes (Passt + jsonpatch)...',
  );
  const apiContext = await playwrightRequest.newContext({
    baseURL: consoleOrigin,
    ignoreHTTPSErrors: true,
    storageState: storageStatePath,
  });
  try {
    await clearHcoUnsupportedFeatureAnnotationsViaConsoleApi(apiContext, consoleOrigin, {
      cnvNamespace: EnvVariables.cnvNamespace,
    });
    logger.success('HCO unsupported feature annotations cleared; TaintedConfiguration checked');
    return true;
  } finally {
    await apiContext.dispose();
  }
}

async function clearHcoPreviewAnnotationsViaTokenApi(): Promise<boolean> {
  const kubeconfigPath = resolveTeardownKubeconfigPath();
  if (!kubeconfigPath) {
    return false;
  }

  logger.info(
    `🧹 Removing HCO unsupported feature annotations via cluster API (${kubeconfigPath})...`,
  );
  await clearHcoUnsupportedFeatureAnnotationsOnCluster({
    cnvNamespace: EnvVariables.cnvNamespace,
    kubeconfigPath,
  });
  logger.success('HCO unsupported feature annotations cleared; TaintedConfiguration checked');
  return true;
}

async function clearHcoPreviewAnnotationsViaOc(): Promise<boolean> {
  const kubeconfigPath = resolveTeardownKubeconfigForOc();
  if (!kubeconfigPath) {
    return false;
  }

  logger.info(`🧹 Removing HCO unsupported feature annotations via oc (${kubeconfigPath})...`);
  await clearHcoUnsupportedFeatureAnnotationsViaOc({
    cnvNamespace: EnvVariables.cnvNamespace,
    kubeconfigPath,
  });
  logger.success(
    'HCO unsupported feature annotations cleared via oc; TaintedConfiguration checked',
  );
  return true;
}

async function clearHcoPreviewAnnotations(): Promise<void> {
  try {
    if (await clearHcoPreviewAnnotationsViaConsole()) {
      return;
    }
  } catch (error: unknown) {
    safeWarn('Console API HCO annotation cleanup failed; trying cluster API', error);
  }

  try {
    if (await clearHcoPreviewAnnotationsViaTokenApi()) {
      return;
    }
  } catch (error: unknown) {
    safeWarn('Token cluster API HCO annotation cleanup failed; trying oc', error);
  }

  if (await clearHcoPreviewAnnotationsViaOc()) {
    return;
  }

  logger.warn(
    '⚠️ Skipping HCO annotation cleanup — no storage state and no kubeconfig (KUBECONFIG)',
  );
}

/**
 * HCO preview cleanup must run on the final shard (not shard 1). Every shard may apply
 * Passt/jsonpatch in setup; cleaning on shard 1 can race other shards or leave later
 * shards' annotations behind.
 */
function shouldCleanupHcoPreviewAnnotations(ctx: {
  shardIndex?: string;
  useSharding: boolean;
}): boolean {
  if (EnvVariables.isHcE2e) {
    return false;
  }
  // EnvVariables.isSharded honors IS_SHARDED (not only PW_SHARDS).
  if (!EnvVariables.isSharded) {
    return true;
  }
  const total = EnvVariables.shardTotal;
  const index = ctx.shardIndex ?? EnvVariables.shardIndex;
  return Boolean(total && index && index === total);
}

export function getClusterTeardownRules(): TeardownRule[] {
  return [
    {
      guard: (ctx) => shouldCleanupHcoPreviewAnnotations(ctx),
      id: 'cleanup-hco-preview-annotations',
      name: 'Remove HCO preview annotations (Passt / jsonpatch) and clear TaintedConfiguration',
      onError: 'warn',
      run: async () => {
        try {
          await clearHcoPreviewAnnotations();
        } catch (error: unknown) {
          safeWarn('Failed to clear HCO unsupported feature annotations', error);
        }
      },
      scope: TeardownScope.CLUSTER,
    },
    {
      guard: (ctx) =>
        ctx.shouldCleanupClusterResources &&
        !EnvVariables.skipOcInvocations &&
        hasKubeconfigOnDisk(ctx),
      id: 'cleanup-migration-policies',
      name: 'Clean up cluster-scoped migration policies',
      onError: 'warn',
      run: async (ctx) => {
        try {
          deletePwMigrationPolicies(ctx.kubeConfigPath);
        } catch (error: unknown) {
          safeWarn('Failed to clean up migration policies', error);
        }
      },
      scope: TeardownScope.CLUSTER,
    },
    {
      guard: (ctx) =>
        ctx.shouldCleanupClusterResources &&
        !EnvVariables.skipOcInvocations &&
        hasKubeconfigOnDisk(ctx),
      id: 'cleanup-test-namespaces',
      name: 'Delete test namespaces by label',
      onError: 'warn',
      run: async (ctx) => {
        try {
          logger.info('🧹 Deleting namespaces labeled kubevirt-plugin-e2e=true...');
          deleteLabeledE2eNamespaces(ctx.kubeConfigPath);
        } catch (error: unknown) {
          safeWarn('Failed to delete test namespaces', error);
        }
      },
      scope: TeardownScope.CLUSTER,
    },
  ];
}
