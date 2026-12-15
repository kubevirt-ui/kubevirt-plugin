// @ai-rules:
// 1. [Constraint]: The VM resolved from a template must be written to the wizard draft through
//    publishGeneratedVM, never by assigning customizeWizardVMSignal directly. A direct write
//    discards Customization-only edits (e.g. Description) when the user switches templates.
// 2. [Gotcha]: createVMFromTemplate returns early when the selected template was already processed
//    (LAST_PROCESSED_TEMPLATE_KEY), so a republish only happens on a real template switch.
import { useState } from 'react';
import { useWatch } from 'react-hook-form';

import { DEFAULT_NAMESPACE } from '@kubevirt-utils/constants/constants';
import { logTemplateFlowEvent } from '@kubevirt-utils/extensions/telemetry/telemetry';
import {
  CUSTOMIZE_VM_BUTTON_CLICKED,
  CUSTOMIZE_VM_FAILED,
} from '@kubevirt-utils/extensions/telemetry/utils/constants';
import { logVMCreationFailedFromTemplate } from '@kubevirt-utils/extensions/telemetry/vm-creation';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtUserSettings from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings';
import { USER_SETTINGS_KEYS } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/const';
import { getResourceKey } from '@kubevirt-utils/resources/shared';
import { useVMWizard } from '@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext';
import {
  CREATE_VM_FORM_FIELDS_UI_STATE,
  CREATE_VM_FORM_FIELDS_VM_DATA,
} from '@virtualmachines/wizard/state/vm-wizard-form/consts';
import { getFirstUnfulfilledRequiredParameter } from '@virtualmachines/wizard/steps/TemplateStep/components/TemplatesCatalogDrawer/utils/utils';
import {
  getVMObjectFromTemplate,
  resolveVMFromTemplate,
} from '@virtualmachines/wizard/steps/TemplateStep/hooks/utils';
import { publishGeneratedVM } from '@virtualmachines/wizard/utils/publishGeneratedVM';

type UseCreateVMFromTemplate = () => {
  createVMFromTemplate: () => Promise<boolean>;
  isProcessing: boolean;
};

const useCreateVMFromTemplate: UseCreateVMFromTemplate = () => {
  const { t } = useKubevirtTranslation();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, getValues, setValue } = useVMWizard();
  const cluster = useWatch({ control, name: CREATE_VM_FORM_FIELDS_VM_DATA.CLUSTER });
  const [authorizedSSHKeys] = useKubevirtUserSettings(USER_SETTINGS_KEYS.ssh, cluster);

  const failWithProcessError = (message: string): false => {
    setValue(CREATE_VM_FORM_FIELDS_UI_STATE.TEMPLATE_PROCESS_ERROR, message);
    setValue(CREATE_VM_FORM_FIELDS_UI_STATE.IS_TEMPLATES_DRAWER_OPEN, true);
    return false;
  };

  const createVMFromTemplate = async (): Promise<boolean> => {
    const {
      creationMethod,
      description,
      folder,
      name: vmName,
      project,
      selectedTemplate,
    } = getValues(CREATE_VM_FORM_FIELDS_VM_DATA.ROOT);
    const namespace = project || DEFAULT_NAMESPACE;
    const lastProcessedTemplateKey = getValues(
      CREATE_VM_FORM_FIELDS_UI_STATE.LAST_PROCESSED_TEMPLATE_KEY,
    );
    setValue(CREATE_VM_FORM_FIELDS_UI_STATE.TEMPLATE_PROCESS_ERROR, null);

    const selectedKey = getResourceKey(selectedTemplate);
    if (selectedKey === lastProcessedTemplateKey) return true;

    const missingParam = getFirstUnfulfilledRequiredParameter(selectedTemplate);
    if (missingParam) {
      return failWithProcessError(
        t('{{name}} must be filled in to continue.', { name: missingParam.name }),
      );
    }

    logTemplateFlowEvent(CUSTOMIZE_VM_BUTTON_CLICKED, selectedTemplate);

    setIsProcessing(true);
    try {
      const { additionalObjects, vm } = await resolveVMFromTemplate(
        selectedTemplate,
        namespace,
        cluster,
        vmName,
      );

      publishGeneratedVM(
        getVMObjectFromTemplate({
          description,
          folder,
          namespace,
          selectedTemplate,
          sshSecretName: authorizedSSHKeys?.[namespace],
          vm,
        }),
        { cluster, creationMethod, project },
      );
      setValue(CREATE_VM_FORM_FIELDS_UI_STATE.LAST_PROCESSED_TEMPLATE_KEY, selectedKey);
      setValue(CREATE_VM_FORM_FIELDS_UI_STATE.TEMPLATE_ADDITIONAL_OBJECTS, additionalObjects);
      return true;
    } catch (error) {
      const message = (error as Error)?.message ?? String(error);
      logTemplateFlowEvent(CUSTOMIZE_VM_FAILED, selectedTemplate);
      logVMCreationFailedFromTemplate(selectedTemplate, error);
      return failWithProcessError(message);
    } finally {
      setIsProcessing(false);
    }
  };

  return { createVMFromTemplate, isProcessing };
};

export default useCreateVMFromTemplate;
