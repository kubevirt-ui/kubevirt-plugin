import { type FC, useState } from 'react';
import produce from 'immer';

import { type V1CPU } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import CPUInput from '@kubevirt-utils/components/CPUMemoryModal/components/CPUInput/CPUInput';
import { getCPULimitsFromTemplate } from '@kubevirt-utils/components/CPUMemoryModal/components/CPUInput/utils/utils';
import MemoryInput from '@kubevirt-utils/components/CPUMemoryModal/components/MemoryInput/MemoryInput';
import { applyCPUMemoryToVMDraft } from '@kubevirt-utils/components/CPUMemoryModal/utils/CpuMemoryUtils';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { type QuantityUnit } from '@kubevirt-utils/utils/unitConstants';
import {
  Alert,
  AlertVariant,
  Button,
  ButtonVariant,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
} from '@patternfly/react-core';

import useEditTemplateAccessReview from '../../../../hooks/useIsTemplateEditable';
import { getDefaultCPUMemoryValues } from './utils';

import '@kubevirt-utils/components/CPUMemoryModal/cpu-memory-modal.scss';

type CPUMemoryModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (updatedVMTemplate: Template) => Promise<Template | void>;
  template: Template;
};

const CPUMemoryModal: FC<CPUMemoryModalProps> = ({ isOpen, onClose, onSubmit, template }) => {
  const { t } = useKubevirtTranslation();

  const { isTemplateEditable } = useEditTemplateAccessReview(template);

  const { defaultCPU, defaultMemory } = getDefaultCPUMemoryValues(template);
  const { unit: defaultMemoryUnit, value: defaultMemorySize } = defaultMemory ?? {};

  const [cpu, setCPU] = useState<undefined | V1CPU>(defaultCPU);
  const [memory, setMemory] = useState<number | undefined>(defaultMemorySize);
  const [memoryUnit, setMemoryUnit] = useState<QuantityUnit | undefined>(defaultMemoryUnit);

  const [updateInProcess, setUpdateInProcess] = useState<boolean>(false);
  const [updateError, setUpdateError] = useState<string>();

  const handleSubmit = async (): Promise<void> => {
    setUpdateInProcess(true);
    setUpdateError(undefined);

    const updatedTemplate = produce<Template>(template, (templateDraft: Template) => {
      const draftVM = getTemplateVirtualMachineObject(templateDraft);

      applyCPUMemoryToVMDraft(draftVM, cpu, memory, memoryUnit);
    });

    try {
      await onSubmit(updatedTemplate);

      setUpdateInProcess(false);
      onClose();
    } catch (error) {
      setUpdateInProcess(false);
      setUpdateError(
        (error as Error)?.message ?? t('An error occurred while updating the template'),
      );
    }
  };

  const cpuLimits = getCPULimitsFromTemplate(template);

  return (
    <Modal
      className="cpu-memory-modal"
      isOpen={isOpen}
      onClose={onClose}
      variant={ModalVariant.small}
      width="650px"
    >
      <ModalHeader title={t('Edit CPU | Memory')} />
      <ModalBody>
        <div className="inputs">
          <CPUInput
            cpuLimits={cpuLimits}
            currentCPU={defaultCPU}
            setUserEnteredCPU={setCPU}
            userEnteredCPU={cpu}
          />
          <MemoryInput
            memory={memory}
            memoryUnit={memoryUnit}
            setMemory={setMemory}
            setMemoryUnit={setMemoryUnit}
          />
        </div>
        {updateError && (
          <Alert isInline title={t('Error')} variant={AlertVariant.danger}>
            {updateError}
          </Alert>
        )}
      </ModalBody>
      <ModalFooter>
        <Button
          data-test="save-button"
          isDisabled={updateInProcess}
          isLoading={updateInProcess}
          key="confirm"
          onClick={handleSubmit}
        >
          {t('Save')}
        </Button>
        <Button
          data-test="restore-button"
          isDisabled={!isTemplateEditable || updateInProcess}
          key="default"
          onClick={() => {
            setCPU(defaultCPU);
            setMemory(defaultMemorySize);
            setMemoryUnit(defaultMemoryUnit);
          }}
          variant={ButtonVariant.secondary}
        >
          {t('Restore template settings')}
        </Button>
        <Button
          data-test="cancel-button"
          key="cancel"
          onClick={onClose}
          variant={ButtonVariant.link}
        >
          {t('Cancel')}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default CPUMemoryModal;
