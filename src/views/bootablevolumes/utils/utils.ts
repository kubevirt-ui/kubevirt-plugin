import { PersistentVolumeClaimModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { DataSourceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1beta1VirtualMachineClusterPreference } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  DEFAULT_INSTANCETYPE_LABEL,
  DEFAULT_PREFERENCE_LABEL,
} from '@kubevirt-utils/constants/instancetypes-and-preferences';
import { isBootableVolumePVCKind } from '@kubevirt-utils/resources/bootableresources/helpers';
import { type BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { ANNOTATIONS } from '@kubevirt-utils/resources/template/utils/annotations';
import { OS_NAME_TYPES } from '@kubevirt-utils/resources/template/utils/constants';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { getCluster } from '@multicluster/helpers/selectors';
import { k8sPatch } from '@openshift-console/dynamic-plugin-sdk';

import { type BootableResource, type BootableVolumeMetadata } from './types';

export const getSourcePreferenceLabelValue = (obj: BootableVolume): string =>
  obj?.metadata?.labels?.[DEFAULT_PREFERENCE_LABEL] ?? '';

export const getPreferenceReadableOS = (
  obj: BootableVolume,
  preferences: V1beta1VirtualMachineClusterPreference[],
  effectiveCluster?: string | null,
): string => {
  const preferenceLabelValue = getSourcePreferenceLabelValue(obj); // preference name
  const objCluster = effectiveCluster ?? getCluster(obj);
  const preferenceObject = preferences?.find(
    (preference) =>
      preference?.metadata?.name === preferenceLabelValue && getCluster(preference) === objCluster,
  );

  return preferenceObject?.metadata?.annotations?.[ANNOTATIONS.displayName] ?? NO_DATA_DASH;
};

export const getPreferenceOSType = (obj: BootableVolume): OS_NAME_TYPES => {
  const preferenceLabelValue = getSourcePreferenceLabelValue(obj);

  return (
    Object.values(OS_NAME_TYPES).find((osName) => preferenceLabelValue?.includes(osName)) ??
    OS_NAME_TYPES.Other
  );
};

export const deleteBootableVolumeMetadata = (obj: BootableResource): (() => Promise<void>) => {
  // labels object without default preference and instancetype labels
  const originalLabelsObject = Object.keys(obj?.metadata?.labels)
    .filter((key) => ![DEFAULT_INSTANCETYPE_LABEL, DEFAULT_PREFERENCE_LABEL].includes(key))
    .reduce((acc, key) => {
      return Object.assign(acc, {
        [key]: obj?.metadata?.labels?.[key],
      });
    }, {});

  const annotationsWithoutDescription = Object.keys(obj?.metadata?.annotations ?? {})
    .filter((key) => key !== 'description')
    .reduce((acc, key) => {
      return Object.assign(acc, {
        [key]: obj?.metadata?.annotations?.[key],
      });
    }, {});

  return async (): Promise<void> => {
    await k8sPatch({
      data: [
        {
          op: 'replace',
          path: '/metadata/labels',
          value: originalLabelsObject,
        },
        {
          op: 'replace',
          path: '/metadata/annotations',
          value: annotationsWithoutDescription,
        },
      ],
      model: isBootableVolumePVCKind(obj) ? PersistentVolumeClaimModel : DataSourceModel,
      resource: obj,
    });
  };
};

export const changeBootableVolumeMetadata =
  (obj: BootableResource, metadata: BootableVolumeMetadata): (() => Promise<void>) =>
  async (): Promise<void> => {
    const initialMetadata = {
      annotations: obj?.metadata?.annotations,
      labels: obj?.metadata?.labels,
    };

    initialMetadata !== metadata &&
      (await k8sPatch({
        data: [
          {
            op: 'replace',
            path: '/metadata/labels',
            value: metadata.labels,
          },
          {
            op: 'replace',
            path: '/metadata/annotations',
            value: metadata.annotations,
          },
        ],
        model: isBootableVolumePVCKind(obj) ? PersistentVolumeClaimModel : DataSourceModel,
        resource: obj,
      }));
  };
