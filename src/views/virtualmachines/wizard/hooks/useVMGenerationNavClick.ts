import { useState } from 'react';

import { type WizardStepType } from '@patternfly/react-core';
import { useVMWizard } from '@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext';
import { CREATE_VM_FORM_FIELDS_VM_DATA } from '@virtualmachines/wizard/state/vm-wizard-form/consts';
import useCreateVMFromTemplate from '@virtualmachines/wizard/steps/TemplateStep/hooks/useCreateVMFromTemplate';
import {
  VM_GENERATION_STEPS,
  type VMCreationMethod,
} from '@virtualmachines/wizard/utils/constants';
import { publishGeneratedVM } from '@virtualmachines/wizard/utils/publishGeneratedVM';
import {
  isInstanceTypeCreationMethod,
  isTemplateCreationMethod,
} from '@virtualmachines/wizard/utils/utils';

import useGenerateVM from '../steps/InstanceTypesSteps/hooks/useGenerateVM/useGenerateVM';
import { type WizardStepNavItemConfig } from '../utils/types';

// useGenerateVM must have a single long-lived owner: each instance memoizes its own cloud-init
// password and pretty VM name, so mounting another one regenerates them.
const useVMGenerationNavClick = (creationMethod: VMCreationMethod): WizardStepNavItemConfig => {
  const { getValues } = useVMWizard();
  const { generatedVM, loaded } = useGenerateVM();
  const { createVMFromTemplate } = useCreateVMFromTemplate();
  const [isGeneratingVM, setIsGeneratingVM] = useState(false);

  const publishInstanceTypeDraft = (): void => {
    const { cluster, project } = getValues(CREATE_VM_FORM_FIELDS_VM_DATA.ROOT);

    publishGeneratedVM(generatedVM, { cluster, creationMethod, project });
  };

  const handleNavItemClick = async (
    step: WizardStepType,
    activeStep: WizardStepType,
    goToStepByIndex: (index: number) => void,
  ): Promise<void> => {
    const isLeavingGenerationStep = VM_GENERATION_STEPS.has(activeStep?.id);

    if (isLeavingGenerationStep && isInstanceTypeCreationMethod(creationMethod)) {
      publishInstanceTypeDraft();
    }

    if (isLeavingGenerationStep && isTemplateCreationMethod(creationMethod)) {
      setIsGeneratingVM(true);
      try {
        const success = await createVMFromTemplate();
        if (!success) return;
      } finally {
        setIsGeneratingVM(false);
      }
    }
    goToStepByIndex(step.index);
  };

  return { handleNavItemClick, isGeneratingVM, loaded, publishInstanceTypeDraft };
};

export default useVMGenerationNavClick;
