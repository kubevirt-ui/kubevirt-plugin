import type { FC } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Label } from '@patternfly/react-core';
import { isLiveMigratable } from '@virtualmachines/utils/utils';
import { printableVMStatus } from '@virtualmachines/utils/virtualMachineStatuses';

import './VMNotMigratableLabel.scss';

type VMNotMigratableLabelProps = {
  vm: V1VirtualMachine;
};

const VMNotMigratableLabel: FC<VMNotMigratableLabelProps> = ({ vm }) => {
  const { t } = useKubevirtTranslation();
  const isMigratable = isLiveMigratable(vm);
  const isRunning = vm?.status?.printableStatus === printableVMStatus.Running;

  if (!isRunning || isMigratable) return null;

  return (
    <Label className="migratable-label" key="not-migratable" status="info" variant="outline">
      {t('Not migratable')}
    </Label>
  );
};

export default VMNotMigratableLabel;
