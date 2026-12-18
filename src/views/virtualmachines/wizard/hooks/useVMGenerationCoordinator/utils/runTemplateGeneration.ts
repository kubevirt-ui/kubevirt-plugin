import { type UseFormSetValue } from 'react-hook-form';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { logTemplateFlowEvent } from '@kubevirt-utils/extensions/telemetry/telemetry';
import {
  CUSTOMIZE_VM_BUTTON_CLICKED,
  CUSTOMIZE_VM_FAILED,
} from '@kubevirt-utils/extensions/telemetry/utils/constants';
import { logVMCreationFailedFromTemplate } from '@kubevirt-utils/extensions/telemetry/vm-creation';
import { type VMWizardFormValues } from '@virtualmachines/wizard/form/types';
import {
  applyBootSourceOverrideToVM,
  getVMObjectFromTemplate,
  resolveVMFromTemplate,
} from '@virtualmachines/wizard/steps/TemplateStep/hooks/utils';

import { type TemplateGeneratedDraftSource } from './getTemplateGeneratedDraftSource';
import { type TemplateGenerationSource } from './getTemplateGenerationSource';

type RunTemplateGenerationArgs = {
  bootSourceOverride?: VMWizardFormValues['template']['bootSourceOverride'];
  failTemplateGeneration: (message: string) => false;
  generatedDraftKey: TemplateGeneratedDraftSource;
  isRequestCurrent: () => boolean;
  namespace: string;
  publishGeneratedVM: (
    vm: V1VirtualMachine,
    generatedDraftKey: TemplateGeneratedDraftSource,
  ) => void;
  requestSnapshot: TemplateGenerationSource;
  setValue: UseFormSetValue<VMWizardFormValues>;
};

export const runTemplateGeneration = async ({
  bootSourceOverride,
  failTemplateGeneration,
  generatedDraftKey,
  isRequestCurrent,
  namespace,
  publishGeneratedVM,
  requestSnapshot,
  setValue,
}: RunTemplateGenerationArgs): Promise<boolean> => {
  const { selectedTemplate: processingTemplate } = requestSnapshot;

  logTemplateFlowEvent(CUSTOMIZE_VM_BUTTON_CLICKED, processingTemplate);

  try {
    const { additionalObjects, vm } = await resolveVMFromTemplate(
      processingTemplate,
      namespace,
      requestSnapshot.cluster,
      requestSnapshot.vmName,
    );

    const generatedVM = applyBootSourceOverrideToVM(
      getVMObjectFromTemplate({
        description: requestSnapshot.description,
        folder: requestSnapshot.folder,
        namespace,
        selectedTemplate: processingTemplate,
        sshSecretName: requestSnapshot.authorizedSSHKey,
        vm,
      }),
      bootSourceOverride,
    );

    if (!isRequestCurrent()) return false;

    publishGeneratedVM(generatedVM, generatedDraftKey);
    setValue('customization.templateAdditionalObjects', additionalObjects);

    return true;
  } catch (error) {
    if (!isRequestCurrent()) return false;

    logTemplateFlowEvent(CUSTOMIZE_VM_FAILED, processingTemplate);
    logVMCreationFailedFromTemplate(processingTemplate, error);
    return failTemplateGeneration((error as Error)?.message ?? String(error));
  }
};
