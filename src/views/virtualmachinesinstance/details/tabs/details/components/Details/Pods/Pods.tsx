import type { FC } from 'react';

import type { V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { usePods } from '@kubevirt-utils/hooks/usePods';
import { modelToGroupVersionKind, PodModel } from '@kubevirt-utils/models';
import { getName, getNamespace, getUID } from '@kubevirt-utils/resources/shared/metadata';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { getVMIPod } from '@kubevirt-utils/resources/vmi/utils/pod';
import MulticlusterResourceLink from '@multicluster/components/MulticlusterResourceLink/MulticlusterResourceLink';
import { getCluster } from '@multicluster/helpers/selectors';

type PodsProps = {
  vmi: V1VirtualMachineInstance;
};

const Pods: FC<PodsProps> = ({ vmi }) => {
  const [pods] = usePods(getNamespace(vmi), getCluster(vmi));
  const vmiPod = getVMIPod(vmi, pods);
  return vmiPod ? (
    <MulticlusterResourceLink
      cluster={getCluster(vmi)}
      groupVersionKind={modelToGroupVersionKind(PodModel)}
      key={getUID(vmiPod)}
      name={getName(vmiPod)}
      namespace={getNamespace(vmiPod)}
    />
  ) : (
    <>{NO_DATA_DASH}</>
  );
};

export default Pods;
