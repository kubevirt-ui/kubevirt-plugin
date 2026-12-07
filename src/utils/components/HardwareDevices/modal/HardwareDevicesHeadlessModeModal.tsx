import { type FC, useMemo, useState } from 'react';
import produce from 'immer';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import ModalPendingChangesAlert from '@kubevirt-utils/components/PendingChanges/ModalPendingChangesAlert/ModalPendingChangesAlert';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { isHeadlessMode } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { ensurePath } from '@kubevirt-utils/utils/utils';
import { Checkbox, FormGroup } from '@patternfly/react-core';

type HardwareDevicesHeadlessModeModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine | void>;
  vm: V1VirtualMachine;
  vmi?: V1VirtualMachineInstance;
};

const HardwareDevicesHeadlessModeModal: FC<HardwareDevicesHeadlessModeModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  vm,
  vmi,
}) => {
  const { t } = useKubevirtTranslation();
  const [checked, setChecked] = useState<boolean>(() => isHeadlessMode(vm));

  const updatedVirtualMachine = useMemo(() => {
    const updatedVM = produce<V1VirtualMachine>(vm, (vmDraft: V1VirtualMachine) => {
      if (vm) {
        ensurePath(vmDraft, ['spec.template.spec.domain.devices']);
        if (checked) {
          vmDraft.spec.template.spec.domain.devices.autoattachGraphicsDevice = !checked;
          return vmDraft;
        }
        delete vmDraft.spec.template.spec.domain.devices.autoattachGraphicsDevice;
        return vmDraft;
      }
    });
    return updatedVM;
  }, [vm, checked]);

  return (
    <TabModal
      headerText={'Headless mode'}
      isOpen={isOpen}
      obj={updatedVirtualMachine}
      onClose={onClose}
      onSubmit={onSubmit}
      shouldWrapInForm
    >
      {vmi && <ModalPendingChangesAlert />}
      <FormGroup fieldId="headless-mode-modal" isInline>
        <Checkbox
          id="headless-mode-checkbox"
          isChecked={checked}
          label={t('Enable headless mode')}
          onChange={(_event, val) => setChecked(val)}
        />
        <FormGroupHelperText>
          {t(
            'Applying the headless mode to this virtual machine will cause the VNC not be available if checked.',
          )}
        </FormGroupHelperText>
      </FormGroup>
    </TabModal>
  );
};

export default HardwareDevicesHeadlessModeModal;
