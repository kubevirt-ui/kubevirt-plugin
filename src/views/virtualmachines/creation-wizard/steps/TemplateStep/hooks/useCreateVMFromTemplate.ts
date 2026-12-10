import { useState } from 'react';

import { DYNAMIC_CREDENTIALS_SUPPORT } from '@kubevirt-utils/components/DynamicSSHKeyInjection/constants/constants';
import { initializeRunStrategyFromTemplateSpec } from '@kubevirt-utils/components/RunStrategyModal/utils';
import { addSecretToVM } from '@kubevirt-utils/components/SSHSecretModal/utils/utils';
import { logTemplateFlowEvent } from '@kubevirt-utils/extensions/telemetry/telemetry';
import {
  CUSTOMIZE_VM_BUTTON_CLICKED,
  CUSTOMIZE_VM_FAILED,
} from '@kubevirt-utils/extensions/telemetry/utils/constants';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtUserSettings from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings';
import { getLabel, getLabels, getResourceKey } from '@kubevirt-utils/resources/shared';
import {
  LABEL_USED_TEMPLATE_NAME,
  LABEL_USED_TEMPLATE_NAMESPACE,
} from '@kubevirt-utils/resources/template';
import { vmSignal } from '@kubevirt-utils/store/customizeInstanceType';
import useVMWizardStore from '@virtualmachines/creation-wizard/state/vm-wizard-store/useVMWizardStore';
import {
  getFirstInvalidRequiredPasswordParameter,
  getFirstUnfulfilledRequiredParameter,
  getPasswordParameterValueError,
} from '@virtualmachines/creation-wizard/steps/TemplateStep/components/TemplatesCatalogDrawer/utils/utils';
import { resolveVMFromTemplate } from '@virtualmachines/creation-wizard/steps/TemplateStep/hooks/utils';
import { VM_FOLDER_LABEL } from '@virtualmachines/tree/utils/constants';

type UseCreateVMFromTemplate = () => {
  createVMFromTemplate: () => Promise<boolean>;
  isProcessing: boolean;
};

const useCreateVMFromTemplate: UseCreateVMFromTemplate = () => {
  const { t } = useKubevirtTranslation();
  const [isProcessing, setIsProcessing] = useState(false);
  const cluster = useVMWizardStore((state) => state.cluster);
  const [authorizedSSHKeys] = useKubevirtUserSettings('ssh', cluster);

  const failWithProcessError = (message: string): false => {
    const { setTemplateProcessError, setTemplatesDrawerIsOpen } = useVMWizardStore.getState();
    setTemplateProcessError(message);
    setTemplatesDrawerIsOpen(true);
    return false;
  };

  const createVMFromTemplate = async (): Promise<boolean> => {
    // Read the store fresh: parameter edits may have been committed right before Next was clicked.
    const {
      folder,
      lastProcessedTemplateKey,
      project: namespace,
      selectedTemplate,
      setLastProcessedTemplateKey,
      setTemplateAdditionalObjects,
      setTemplateProcessError,
      vmDescription,
      vmName,
    } = useVMWizardStore.getState();

    setTemplateProcessError(null);

    const selectedKey = getResourceKey(selectedTemplate);
    if (selectedKey === lastProcessedTemplateKey) return true;

    // Clear objects from a previously processed template so a failed re-process leaves none behind.
    setTemplateAdditionalObjects([]);

    const missingParam = getFirstUnfulfilledRequiredParameter(selectedTemplate);
    if (missingParam) {
      return failWithProcessError(
        t('{{name}} must be filled in to continue.', { name: missingParam.name }),
      );
    }

    const invalidPasswordParam = getFirstInvalidRequiredPasswordParameter(selectedTemplate, t);
    if (invalidPasswordParam) {
      return failWithProcessError(getPasswordParameterValueError(t, invalidPasswordParam.value));
    }

    logTemplateFlowEvent(CUSTOMIZE_VM_BUTTON_CLICKED, selectedTemplate);

    setIsProcessing(true);
    try {
      const { additionalObjects, vm: vmObject } = await resolveVMFromTemplate(
        selectedTemplate,
        namespace,
        cluster,
        vmName,
      );

      vmObject.metadata.namespace = namespace;
      vmObject.metadata.labels = {
        ...getLabels(vmObject),
        [LABEL_USED_TEMPLATE_NAME]: selectedTemplate.metadata.name,
        [LABEL_USED_TEMPLATE_NAMESPACE]: selectedTemplate.metadata.namespace,
        ...(folder ? { [VM_FOLDER_LABEL]: folder } : {}),
      };
      if (vmDescription) {
        vmObject.metadata.annotations = {
          ...vmObject.metadata.annotations,
          description: vmDescription,
        };
      }
      initializeRunStrategyFromTemplateSpec(vmObject.spec);

      const sshSecretName = authorizedSSHKeys?.[namespace];
      if (sshSecretName) {
        const isDynamic = getLabel(vmObject, DYNAMIC_CREDENTIALS_SUPPORT) === 'true';
        vmSignal.value = addSecretToVM(vmObject, sshSecretName, isDynamic);
      } else {
        vmSignal.value = vmObject;
      }
      setTemplateAdditionalObjects(additionalObjects);
      setLastProcessedTemplateKey(selectedKey);
      return true;
    } catch (error) {
      logTemplateFlowEvent(CUSTOMIZE_VM_FAILED, selectedTemplate);
      return failWithProcessError((error as Error)?.message ?? String(error));
    } finally {
      setIsProcessing(false);
    }
  };

  return { createVMFromTemplate, isProcessing };
};

export default useCreateVMFromTemplate;
