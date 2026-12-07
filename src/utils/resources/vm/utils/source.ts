import { PersistentVolumeClaimModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { DataSourceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import {
  type V1beta1DataVolumeSourcePVC,
  type V1beta1DataVolumeSourceRef,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { ROOTDISK } from '@kubevirt-utils/constants/constants';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { type TemplateBootSource } from '@kubevirt-utils/resources/template/hooks/useVmTemplateSource/utils';
import {
  BOOT_SOURCE,
  BOOT_SOURCE_LABELS,
  DATA_SOURCE_CRONJOB_LABEL,
} from '@kubevirt-utils/resources/template/utils/constants';
import {
  getDataVolumeTemplates,
  getRootDataVolumeTemplateSpec,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';

import { getBootDisk, getVolumes } from './selectors/deviceSelectors';

/**
 * A function to get the data source from a vm and its name and namespace
 * @param {V1VirtualMachine} vm - the vm to get the data source from.
 * @returns {V1beta1DataVolumeSourcePVC | V1beta1DataVolumeSourceRef} - The vms data volume source.
 */
export const getPVCSourceOrSourceRef = (
  vm: V1VirtualMachine,
): V1beta1DataVolumeSourcePVC | V1beta1DataVolumeSourceRef => {
  const bootDisk = getBootDisk(vm);
  const volume = getVolumes(vm)?.find(
    (vol) => vol.name === bootDisk?.name || vol.name === ROOTDISK,
  );
  const dataVolumeTemplate = getDataVolumeTemplates(vm)?.find(
    (dvTemplate) => getName(dvTemplate) === volume?.dataVolume?.name,
  );
  const sourceRef = dataVolumeTemplate?.spec?.sourceRef;
  const pvc = dataVolumeTemplate?.spec?.source?.pvc;

  if (sourceRef && sourceRef?.kind === DataSourceModel.kind) {
    return sourceRef;
  }

  if (pvc) {
    return {
      kind: PersistentVolumeClaimModel?.kind,
      name: pvc?.name,
      namespace: pvc?.namespace,
    };
  }

  return {} as V1beta1DataVolumeSourcePVC;
};

/**
 * a function to get the boot source from a vm and its status
 * @param {V1VirtualMachine} vm - the vm to get the boot source from
 * @returns the vm's boot source and its status
 */
export const getVMBootSourceType = (vm: V1VirtualMachine): TemplateBootSource => {
  const bootDisk = getBootDisk(vm);
  const volume = getVolumes(vm)?.find((vol) => vol.name === bootDisk?.name);
  const dataVolumeTemplate = vm?.spec?.dataVolumeTemplates?.find(
    (dvTemplate) => dvTemplate.metadata?.name === volume?.dataVolume?.name,
  );

  if (dataVolumeTemplate?.spec?.sourceRef) {
    const sourceRef = dataVolumeTemplate?.spec?.sourceRef;

    if (sourceRef?.kind === DataSourceModel.kind) {
      return {
        source: { sourceRef },
        type: BOOT_SOURCE.DATA_SOURCE,
      };
    }
  }

  if (dataVolumeTemplate?.spec?.source) {
    const source = dataVolumeTemplate?.spec?.source;

    if (source?.http) {
      return {
        source: { http: source?.http },
        type: BOOT_SOURCE.URL,
      };
    }
    if (source?.registry) {
      return {
        source: { registry: source?.registry },
        type: BOOT_SOURCE.REGISTRY,
      };
    }
    if (source?.pvc) {
      return {
        source: { pvc: source?.pvc },
        type: BOOT_SOURCE.PVC,
      };
    }
    if (source?.snapshot) {
      return {
        source: { snapshot: source?.snapshot },
        type: BOOT_SOURCE.SNAPSHOT,
      };
    }
  }

  if (volume?.containerDisk) {
    return {
      source: {
        containerDisk: volume?.containerDisk,
      },
      type: BOOT_SOURCE.CONTAINER_DISK,
    };
  }

  if (volume?.persistentVolumeClaim) {
    return {
      source: {
        pvc: { name: volume?.persistentVolumeClaim.claimName, namespace: vm?.metadata?.namespace },
      },
      type: BOOT_SOURCE.PVC,
    };
  }

  return { source: {}, type: BOOT_SOURCE.NONE };
};

/**
 * Function to get a human comprehensive label to describe the vm boot source
 * @param {BOOT_SOURCE} bootSourceType - vm boot source type
 * @param {V1beta1DataSource} dataSource - if any, the vm boot data source
 * @returns label representing the boot source type
 */
export const getVMBootSourceLabel = (
  bootSourceType: BOOT_SOURCE,
  dataSource?: V1beta1DataSource,
): string => {
  if (BOOT_SOURCE.DATA_SOURCE && dataSource?.metadata?.labels?.[DATA_SOURCE_CRONJOB_LABEL])
    return BOOT_SOURCE_LABELS[BOOT_SOURCE.DATA_SOURCE_AUTO_IMPORT] || 'N/A';

  return BOOT_SOURCE_LABELS[bootSourceType] ?? 'N/A';
};

export const vmBootDiskSourceIsRegistry = (vm: V1VirtualMachine): boolean => {
  const rootDataVolumeTemplateSpec = getRootDataVolumeTemplateSpec(vm);
  return Boolean(rootDataVolumeTemplateSpec?.spec?.source?.registry);
};

export const getVMPVCNames = (vm: V1VirtualMachine): string[] | undefined =>
  getVolumes(vm)?.reduce((acc, volume) => {
    const pvcName = volume.persistentVolumeClaim?.claimName ?? volume.dataVolume?.name;
    if (pvcName) {
      acc.push(pvcName);
    }
    return acc;
  }, [] as string[]);
