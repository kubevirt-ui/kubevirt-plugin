import { type FC } from 'react';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { vmiStatuses } from '@kubevirt-utils/resources/vmi/utils/status';
import { CheckCircleIcon } from '@patternfly/react-icons';

import { isAppliedToVMI } from './utils/isAppliedToVMI';
import { getVMServiceAccountName } from './utils/vm';

type IndicatorProps = {
  vm: V1VirtualMachine;
  vmi?: V1VirtualMachineInstance;
};

const Indicator: FC<IndicatorProps> = ({ vm, vmi }) => {
  const { t } = useKubevirtTranslation();

  if (
    vmi?.status?.phase !== vmiStatuses.Running ||
    !getVMServiceAccountName(vm) ||
    !isAppliedToVMI(vm, vmi)
  ) {
    return null;
  }

  return (
    <div>
      <CheckCircleIcon color="var(--pf-t--global--icon--color--status--success--default)" />{' '}
      {t('Applied to the running VM')}
    </div>
  );
};

export default Indicator;
