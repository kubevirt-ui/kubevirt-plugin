import type { FC } from 'react';

import type { V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getCPU } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';

type DedicatedResourcesProps = {
  vmi: V1VirtualMachineInstance;
};

const DedicatedResources: FC<DedicatedResourcesProps> = ({ vmi }) => {
  const { t } = useKubevirtTranslation();
  const isDedicatedResources = getCPU(vmi)?.dedicatedCpuPlacement;

  return isDedicatedResources
    ? t('Workload scheduled with dedicated resources (guaranteed policy)')
    : t('No dedicated resources applied');
};

export default DedicatedResources;
