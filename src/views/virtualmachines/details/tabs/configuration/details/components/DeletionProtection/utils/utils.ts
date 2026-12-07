import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { t } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getLabel, getLabels } from '@kubevirt-utils/resources/shared/metadata';
import { updateLabels } from '@virtualmachines/details/tabs/configuration/details/utils/vmPatchUtils';

import { VM_DELETION_PROTECTION_LABEL } from './constants';

export const isDeletionProtectionEnabled = (vm: V1VirtualMachine): boolean =>
  getLabel(vm, VM_DELETION_PROTECTION_LABEL, 'false') === 'true';

export const getDeletionProtectionPrintableStatus = (vm: V1VirtualMachine): string => {
  const deletionProtectionEnabled = isDeletionProtectionEnabled(vm);
  return deletionProtectionEnabled ? t('Enabled') : t('Disabled');
};

export const setDeletionProtectionForVM = (
  vm: V1VirtualMachine,
  enableDeletionProtection: boolean,
): Promise<V1VirtualMachine> => {
  const vmLabels = getLabels(vm, {});
  vmLabels[VM_DELETION_PROTECTION_LABEL] = enableDeletionProtection.toString();
  return updateLabels(vm, vmLabels);
};
