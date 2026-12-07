import { ConfigMapModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiCoreV1ConfigMap } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import {
  type V1Disk,
  type V1VirtualMachine,
  type V1Volume,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getDisks, getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { generatePrettyName } from '@kubevirt-utils/utils/nameGenerators';

import { InterfaceTypes } from '../DiskModal/utils/types';
import { SYSPREP } from './consts';

export const AUTOUNATTEND = 'autounattend.xml';
export const UNATTEND = 'unattend.xml';
export const WINDOWS = 'windows';
export const SYSPREP_CONFIG_MAP_NAME_PREFIX = 'sysprep-config-';

const checkEqualCaseInsensitive = (a: string, b: string): boolean =>
  a.localeCompare(b, 'en', { sensitivity: 'base' }) === 0;

export const isSysprepConfigMap = (configmap: IoK8sApiCoreV1ConfigMap): boolean => {
  const dataKeys = Object.keys(configmap?.data ?? {});

  if (
    dataKeys.some(
      (key) =>
        checkEqualCaseInsensitive(key, UNATTEND) || checkEqualCaseInsensitive(key, AUTOUNATTEND),
    )
  ) {
    return true;
  }

  const name = getName(configmap) ?? '';

  return name.startsWith(SYSPREP_CONFIG_MAP_NAME_PREFIX);
};

export type SysprepData = { autounattend?: string; unattended?: string };

export const sysprepDisk = (): V1Disk => ({ cdrom: { bus: InterfaceTypes.SATA }, name: SYSPREP });

export const sysprepVolume = (sysprepName: string): V1Volume => ({
  name: SYSPREP,
  sysprep: {
    configMap: { name: sysprepName },
  },
});

export const addSysprepConfig = (vm: V1VirtualMachine, newSysprepName: string): void => {
  getVolumes(vm).push({
    name: SYSPREP,
    sysprep: {
      configMap: { name: newSysprepName },
    },
  });
  (getDisks(vm) ?? []).push(sysprepDisk());
};

export const removeSysprepConfig = (vm: V1VirtualMachine, sysprepVolumeName: string): void => {
  vm.spec.template.spec.volumes = getVolumes(vm).filter(
    (volume) => sysprepVolumeName !== volume.name,
  );
  vm.spec.template.spec.domain.devices.disks = getDisks(vm).filter(
    (disk) => sysprepVolumeName !== disk.name,
  );
};

export const generateSysprepConfigMapName = (): string => generatePrettyName('sysprep-config');

type GenerateNewSysprepConfig = {
  data: IoK8sApiCoreV1ConfigMap['data'];
  sysprepName?: string;
};

export const generateNewSysprepConfig = ({
  data,
  sysprepName,
}: GenerateNewSysprepConfig): IoK8sApiCoreV1ConfigMap => ({
  apiVersion: ConfigMapModel.apiVersion,
  data,
  kind: ConfigMapModel.kind,
  metadata: {
    name: sysprepName ?? generateSysprepConfigMapName(),
  },
});

export const getSysprepConfigMapName = (volume: V1Volume): string | undefined =>
  volume?.sysprep?.configMap?.name;
