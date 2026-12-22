// @ai-rules:
// 1. [Constraint]: useGenerateVM must have a single long-lived owner (this hook). Each instance
//    memoizes its own cloud-init password and pretty VM name, so mounting another one regenerates
//    them and the generated VM never equals the published baseline.
// 2. [Pattern]: handleNavItemClick is only wired to the Customization and Review nav items (see
//    utils/displaySteps.ts), so every click is a jump from activeStep to one of those two steps.
// 3. [Gotcha]: InstanceType publishing is gated on INSTANCE_TYPE_GENERATION_INPUT_STEPS, not only
//    on the Compute Resources step, because a sidebar jump from any generation-input step must
//    publish the regenerated VM. Customization <-> Review must not publish: the draft is
//    user-owned there.
// 4. [Constraint]: publishInstanceTypeDraft never throws. If reconciling the draft fails it resets
//    the baseline and writes the generated VM, so Next and sidebar navigation are never blocked.
import { useState } from 'react';

import { setCustomizeWizardVMSignal } from '@kubevirt-utils/signals/customizeWizardVMSignal';
import { type WizardStepType } from '@patternfly/react-core';
import { useVMWizard } from '@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext';
import { CREATE_VM_FORM_FIELDS_VM_DATA } from '@virtualmachines/wizard/state/vm-wizard-form/consts';
import useCreateVMFromTemplate from '@virtualmachines/wizard/steps/TemplateStep/hooks/useCreateVMFromTemplate';
import {
  INSTANCE_TYPE_GENERATION_INPUT_STEPS,
  VM_GENERATION_STEPS,
  type VMCreationMethod,
} from '@virtualmachines/wizard/utils/constants';
import {
  publishGeneratedVM,
  resetGeneratedVMBaseline,
} from '@virtualmachines/wizard/utils/publishGeneratedVM';
import {
  isInstanceTypeCreationMethod,
  isTemplateCreationMethod,
} from '@virtualmachines/wizard/utils/utils';

import useGenerateVM from '../steps/InstanceTypesSteps/hooks/useGenerateVM/useGenerateVM';
import { type WizardStepNavItemConfig } from '../utils/types';

const useVMGenerationNavClick = (creationMethod: VMCreationMethod): WizardStepNavItemConfig => {
  const { getValues } = useVMWizard();
  const { generatedVM, loaded } = useGenerateVM();
  const { createVMFromTemplate } = useCreateVMFromTemplate();
  const [isGeneratingVM, setIsGeneratingVM] = useState(false);

  const publishInstanceTypeDraft = (): void => {
    const { cluster, project } = getValues(CREATE_VM_FORM_FIELDS_VM_DATA.ROOT);

    try {
      publishGeneratedVM(generatedVM, { cluster, creationMethod, project });
    } catch {
      // A malformed draft must not block navigation: fall back to the freshly generated VM.
      resetGeneratedVMBaseline();
      setCustomizeWizardVMSignal(generatedVM);
    }
  };

  const handleNavItemClick = async (
    step: WizardStepType,
    activeStep: WizardStepType,
    goToStepByIndex: (index: number) => void,
  ): Promise<void> => {
    if (
      isInstanceTypeCreationMethod(creationMethod) &&
      INSTANCE_TYPE_GENERATION_INPUT_STEPS.has(activeStep?.id)
    ) {
      publishInstanceTypeDraft();
    }

    if (isTemplateCreationMethod(creationMethod) && VM_GENERATION_STEPS.has(activeStep?.id)) {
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
