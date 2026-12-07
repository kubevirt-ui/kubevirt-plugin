import { useMemo, useState } from 'react';

import {
  type V1CloudInitNoCloudSource,
  type V1VirtualMachine,
  type V1Volume,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { InterfaceTypes } from '@kubevirt-utils/components/DiskModal/utils/types';
import { produceVMDisks } from '@kubevirt-utils/components/DiskModal/utils/vmProducers';
import { getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { isEqualObject } from '@kubevirt-utils/utils/isEqualObject';
import { safeYAMLToJS } from '@kubevirt-utils/utils/yaml';

import {
  type CloudInitNetworkData,
  type CloudInitUserData,
  convertNetworkDataObjectToYAML,
  convertUserDataObjectToYAML,
  convertYAMLToNetworkDataObject,
  convertYAMLUserDataObject,
  createDefaultCloudInitYAML,
  getCloudInitData,
  getCloudInitVolume,
} from './cloudinit-utils';

export const useCloudInit = (vm: V1VirtualMachine): UseCloudInitValues => {
  const cloudInitVol = useMemo(() => getCloudInitVolume(vm), [vm]);
  const cloudInit = useMemo(
    () => <V1CloudInitNoCloudSource>getCloudInitData(cloudInitVol) || createDefaultCloudInitYAML(),
    [cloudInitVol],
  );

  const [yamlJSObject, setYamlJSObject] = useState<V1CloudInitNoCloudSource>(cloudInit);

  const [userData, setUserData] = useState<CloudInitUserData>(() =>
    !isEmpty(cloudInit?.userData) ? convertYAMLUserDataObject(cloudInit?.userData) : undefined,
  );

  const [networkData, setNetworkData] = useState<CloudInitNetworkData>(() =>
    !isEmpty(cloudInit?.networkData)
      ? convertYAMLToNetworkDataObject(cloudInit?.networkData)
      : undefined,
  );
  const [latestNetworkData, setLatestNetworkData] = useState<CloudInitNetworkData>();
  const [enableNetworkData, setEnableNetworkData] = useState<boolean>(
    () => !isEmpty(cloudInit?.networkData),
  );

  const wrappedSetEnableNetworkData = (checked: boolean): void => {
    setLatestNetworkData(networkData);
    setYamlJSObject((yaml) => {
      const { networkData: _unused, ...restYaml } = yaml || {};
      const ntData = convertNetworkDataObjectToYAML(latestNetworkData ?? networkData);
      return checked
        ? {
            ...yaml,
            ...(ntData && { networkData: ntData }),
          }
        : restYaml;
    });

    setEnableNetworkData(checked);
  };

  const updateUserField = (key: keyof CloudInitUserData, value: string): void => {
    setUserData((prevUserData) => {
      setYamlJSObject((yamlObj) => {
        return {
          ...yamlObj,
          userData: convertUserDataObjectToYAML({ ...prevUserData, [key]: value }, true),
        };
      });
      return { ...prevUserData, [key]: value };
    });
  };
  const updateNetworkField = (key: keyof CloudInitNetworkData, value: string): void => {
    setNetworkData((prevNetworkData) => {
      setYamlJSObject((yamlObj) => {
        const ntData = convertNetworkDataObjectToYAML({
          ...prevNetworkData,
          [key]: value,
        });
        const { networkData: _unused, ...restYaml } = yamlObj || {};
        return {
          ...restYaml,
          ...(ntData && { networkData: ntData }),
        };
      });
      return { ...prevNetworkData, [key]: value };
    });
  };

  const updateFromYAML = (yaml: string): void => {
    const cloudData = safeYAMLToJS<undefined | V1CloudInitNoCloudSource>(yaml, undefined);
    if (!cloudData) return;

    setYamlJSObject(cloudData);
    const networkDataObj =
      cloudData?.networkData && convertYAMLToNetworkDataObject(cloudData?.networkData);

    networkDataObj && setEnableNetworkData(true);
    setNetworkData(networkDataObj);

    const userDataObj = cloudData?.userData && convertYAMLUserDataObject(cloudData?.userData);

    setUserData(userDataObj);
  };

  const cloudInitVolume: V1Volume = useMemo(
    () => ({
      cloudInitNoCloud: yamlJSObject,
      name: 'cloudinitdisk',
    }),
    [yamlJSObject],
  );

  const updatedVM = useMemo(
    () =>
      produceVMDisks(vm, (vmDraft) => {
        const cloudInitDiskName = cloudInitVol?.name || 'cloudinitdisk';

        const cloudInitDisk = vmDraft.spec.template.spec.domain.devices.disks.find(
          (disk) => disk.name === cloudInitDiskName,
        );

        // cloudinitdisk deleted or doesn't exist, we need to re-create it
        if (!cloudInitDisk) {
          vmDraft.spec.template.spec.domain.devices.disks.push({
            disk: {
              bus: InterfaceTypes.VIRTIO,
            },
            name: cloudInitDiskName,
          });
        }

        const otherVolumes = getVolumes(vmDraft).filter(
          (vol) => !vol.cloudInitNoCloud && !vol.cloudInitConfigDrive,
        );
        vmDraft.spec.template.spec.volumes = [...otherVolumes, cloudInitVolume];
      }),
    [vm, cloudInitVol?.name, cloudInitVolume],
  );

  const hasChanges = !isEqualObject(yamlJSObject, cloudInit);

  return {
    cloudInitVolume,
    enableNetworkData,
    hasChanges,
    networkData,
    setEnableNetworkData: wrappedSetEnableNetworkData,
    updatedVM,
    updateFromYAML,
    updateNetworkField,
    updateUserField,
    userData,
  };
};

type UseCloudInitValues = {
  cloudInitVolume: V1Volume;
  enableNetworkData: boolean;
  hasChanges: boolean;
  networkData: CloudInitNetworkData;
  setEnableNetworkData: (enableNetwork: boolean) => void;
  updatedVM: V1VirtualMachine;
  updateFromYAML: (yaml: string) => void;
  updateNetworkField: (key: keyof CloudInitNetworkData, value: string) => void;
  updateUserField: (key: keyof CloudInitUserData, value: string) => void;
  userData: CloudInitUserData;
};
