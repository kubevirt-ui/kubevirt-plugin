import { type V1VirtualMachine, type V1Volume } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getDisks, getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';

import { ENVIRONMENT_DISK_PREFIX, EnvironmentKind, type EnvironmentVariable } from './constants';

const getKindFromEnvVolume = (volume: V1Volume): EnvironmentKind | null => {
  if (volume.configMap) {
    return EnvironmentKind.ConfigMap;
  }
  if (volume.secret) {
    return EnvironmentKind.Secret;
  }
  if (volume.serviceAccount) {
    return EnvironmentKind.ServiceAccount;
  }

  return null;
};

export const getVMEnvironmentsVariables = (vm: V1VirtualMachine): EnvironmentVariable[] => {
  const disks = getDisks(vm) ?? [];

  return (getVolumes(vm) ?? []).reduce<EnvironmentVariable[]>((acc, volume) => {
    const kind = getKindFromEnvVolume(volume);
    const isDraft = !kind && volume.name?.startsWith(ENVIRONMENT_DISK_PREFIX);
    if (!kind && !isDraft) return acc;

    const matchingDisk = disks.find((disk) => disk.name === volume.name);

    acc.push({
      diskName: volume.name,
      kind,
      name:
        volume?.configMap?.name ??
        volume?.secret?.secretName ??
        volume?.serviceAccount?.serviceAccountName,
      serial: matchingDisk?.serial,
    });

    return acc;
  }, []);
};

export const getRandomSerial = (len = 6): string => {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, len);
};

const getConfigMapVolume = (diskName: string, name: string): V1Volume => ({
  configMap: {
    name,
  },
  name: diskName,
});

const getSecretVolume = (diskName: string, secretName: string): V1Volume => ({
  name: diskName,
  secret: {
    secretName,
  },
});

const getServiceAccountVolume = (diskName: string, serviceAccountName: string): V1Volume => ({
  name: diskName,
  serviceAccount: {
    serviceAccountName,
  },
});

const MapGettersForKind = {
  [EnvironmentKind.ConfigMap]: getConfigMapVolume,
  [EnvironmentKind.Secret]: getSecretVolume,
  [EnvironmentKind.ServiceAccount]: getServiceAccountVolume,
};

export const updateVolumeForKind = (
  envVolume: V1Volume,
  resourceName: string,
  kind: EnvironmentKind,
): V1Volume => MapGettersForKind[kind](envVolume.name, resourceName);

export const areEnvironmentsChanged = (
  environments: EnvironmentVariable[],
  initialEnvironments: EnvironmentVariable[],
): boolean => {
  const allEnvsInInitial = environments.every(({ name, serial }) =>
    initialEnvironments.find((env) => env.name === name && env.serial === serial),
  );
  return !allEnvsInInitial || environments.length !== initialEnvironments.length;
};

export const getEnvironmentOptionValue = (name: string, kind: EnvironmentKind): null | string =>
  !name ? null : `${kind}:${name}`;

export const getEnvironmentOptionName = (value: string): string => value.split(':').slice(1).join();
export const getEnvironmentOptionKind = (value: string): EnvironmentKind =>
  value.split(':')[0] as EnvironmentKind;
