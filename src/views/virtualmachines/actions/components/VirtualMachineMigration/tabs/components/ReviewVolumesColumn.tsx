import type { FC } from 'react';

import type { IoK8sApiCoreV1PersistentVolumeClaim } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';

import { getVolumeFromPVC } from '../../utils/utils';

type ReviewVolumesColumnProps = {
  pvcsToMigrate: IoK8sApiCoreV1PersistentVolumeClaim[];
  vms: V1VirtualMachine[];
};

const ReviewVolumesColumn: FC<ReviewVolumesColumnProps> = ({ pvcsToMigrate, vms }) => {
  const rows = vms
    .map((vm) => {
      const volumesToMigrate = getVolumeFromPVC(getVolumes(vm), pvcsToMigrate);

      return volumesToMigrate.map((volume) => (
        <div key={volume.name}>
          {vms.length > 1 ? `${getName(vm)}, ` : ''} {volume.name}
        </div>
      ));
    })
    ?.flat();

  return <>{rows}</>;
};

export default ReviewVolumesColumn;
