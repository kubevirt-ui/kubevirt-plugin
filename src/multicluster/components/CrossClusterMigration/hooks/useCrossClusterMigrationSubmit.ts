import { useCallback, useRef, useState } from 'react';
import { type Updater } from 'use-immer';

import {
  MigrationModel,
  NetworkMapModel,
  PlanModel,
  StorageMapModel,
  type V1beta1NetworkMap,
  type V1beta1Plan,
  type V1beta1StorageMap,
} from '@forklift-ui/types';
import { logMigrationPlanCreated } from '@kubevirt-utils/extensions/telemetry/mtv';
import { getMtvSourceTelemetry } from '@kubevirt-utils/extensions/telemetry/utils/mtv-provider';
import { getSourceProviderName } from '@kubevirt-utils/resources/plan/selectors';
import { getName, getNamespace, getUID } from '@kubevirt-utils/resources/shared/metadata';
import { getRandomChars } from '@kubevirt-utils/utils/utils';
import { kubevirtK8sCreate } from '@multicluster/k8sRequests';

import { MTV_MIGRATION_NAMESPACE } from '../constants';

import useProviders from './useProviders';
import { cleanupPartialResources, getCreateMigration } from './utils';

const useCrossClusterMigrationSubmit = (
  migrationPlan: V1beta1Plan,
  setMigrationPlan: Updater<V1beta1Plan>,
  storageMap: V1beta1StorageMap | null,
  networkMap: V1beta1NetworkMap | null,
  startMigrationImmediately: boolean,
): {
  error: Error | null;
  isSubmitting: boolean;
  migrationStarted: boolean;
  onSubmit: () => Promise<void>;
  success: boolean;
} => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [migrationStarted, setMigrationStarted] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Ref guard prevents duplicate submissions from rapid/concurrent clicks
  // before the React state update re-render can disable the button.
  const isSubmittingRef = useRef(false);
  const [providers] = useProviders();

  const onSubmit = useCallback(async (): Promise<void> => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    setIsSubmitting(true);
    setError(null);
    setSuccess(false);
    setMigrationStarted(false);

    if (!storageMap || !networkMap) {
      setError(
        new Error('Storage and network maps must be ready before creating a migration plan.'),
      );
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    let createdStorageMap: undefined | V1beta1StorageMap;
    let createdNetworkMap: undefined | V1beta1NetworkMap;
    let createdMigrationPlan: undefined | V1beta1Plan;

    try {
      const finalStorageMap = {
        ...storageMap,
        metadata: {
          ...storageMap.metadata,
          name: `${getName(migrationPlan)}-${getRandomChars()}`,
        },
        spec: {
          ...storageMap.spec,
          provider: migrationPlan.spec.provider,
        },
      };

      const finalNetworkMap = {
        ...networkMap,
        metadata: {
          ...networkMap.metadata,
          name: `${getName(migrationPlan)}-${getRandomChars()}`,
        },
        spec: {
          ...networkMap.spec,
          provider: migrationPlan.spec.provider,
        },
      };

      createdStorageMap = await kubevirtK8sCreate({
        data: finalStorageMap,
        model: StorageMapModel,
      });
      createdNetworkMap = await kubevirtK8sCreate({
        data: finalNetworkMap,
        model: NetworkMapModel,
      });

      const finalMigrationPlan: V1beta1Plan = {
        ...migrationPlan,
        metadata: {
          ...migrationPlan.metadata,
          name: `cross-cluster-migration-${getRandomChars()}`,
        },
        spec: {
          ...migrationPlan.spec,
          map: {
            network: {
              apiVersion: networkMap.apiVersion,
              kind: networkMap.kind,
              name: getName(createdNetworkMap),
              namespace: getNamespace(createdNetworkMap),
              uid: getUID(createdNetworkMap),
            },
            storage: {
              apiVersion: storageMap.apiVersion,
              kind: storageMap.kind,
              name: getName(createdStorageMap),
              namespace: getNamespace(createdStorageMap),
              uid: getUID(createdStorageMap),
            },
          },
        },
      };

      createdMigrationPlan = await kubevirtK8sCreate({
        data: finalMigrationPlan,
        model: PlanModel,
        ns: MTV_MIGRATION_NAMESPACE,
      });

      if (startMigrationImmediately) {
        await kubevirtK8sCreate({
          data: getCreateMigration(createdMigrationPlan),
          model: MigrationModel,
          ns: MTV_MIGRATION_NAMESPACE,
        });
        setMigrationStarted(true);
      }
      setMigrationPlan(createdMigrationPlan);

      const sourceProviderName = getSourceProviderName(migrationPlan);
      const sourceProviderResource = providers?.find(
        (provider) => getName(provider) === sourceProviderName,
      );

      logMigrationPlanCreated({
        ...getMtvSourceTelemetry(sourceProviderResource),
        networkMappingCount: networkMap?.spec?.map?.length ?? 0,
        storageMappingCount: storageMap?.spec?.map?.length ?? 0,
        vmCount: migrationPlan?.spec?.vms?.length,
      });
      setSuccess(true);
    } catch (apiError: unknown) {
      cleanupPartialResources({ createdMigrationPlan, createdNetworkMap, createdStorageMap });
      setError(apiError instanceof Error ? apiError : new Error(String(apiError)));
    } finally {
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  }, [
    migrationPlan,
    networkMap,
    providers,
    setMigrationPlan,
    startMigrationImmediately,
    storageMap,
  ]);

  return {
    error,
    isSubmitting,
    migrationStarted,
    onSubmit,
    success,
  };
};

export default useCrossClusterMigrationSubmit;
