import { useMemo } from 'react';

import { PersistentVolumeClaimModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getCluster } from '@multicluster/helpers/selectors';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import {
  type DiskPresentation,
  type DiskRaw,
  diskStructureCreator,
} from './../utils/virtualMachinesInstancePageDisksTabUtils';

type UseDisksTableDisks = (
  vmi: V1VirtualMachineInstance,
) => [DiskPresentation[], boolean, Error | undefined];

const useDisksTableDisks: UseDisksTableDisks = (vmi) => {
  const vmiDisks = vmi?.spec?.domain?.devices?.disks;
  const vmiVolumes = vmi?.spec?.volumes;

  const [pvcs, loaded, loadingError] = useK8sWatchData<K8sResourceCommon[]>({
    cluster: getCluster(vmi),
    isList: true,
    kind: PersistentVolumeClaimModel.kind,
    namespace: getNamespace(vmi),
    namespaced: true,
  });

  const disks = useMemo(() => {
    const diskDevices: DiskRaw[] = vmiVolumes?.map((volume) => {
      const disk = vmiDisks?.find(({ name }) => name === volume.name);
      const pvc = pvcs?.find(
        ({ metadata }) =>
          metadata.name === volume?.persistentVolumeClaim?.claimName ||
          metadata.name === volume?.dataVolume?.name,
      );
      return { ...disk, pvc };
    });

    return diskStructureCreator(diskDevices);
  }, [pvcs, vmiDisks, vmiVolumes]);

  return [disks ?? [], loaded, loadingError];
};
export default useDisksTableDisks;
