import React, { FC } from 'react';
import classnames from 'classnames';

import { FLAG_LIGHTSPEED_PLUGIN } from '@kubevirt-utils/flags/consts';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { useFlag } from '@openshift-console/dynamic-plugin-sdk';
import { useWizardContext, WizardFooter } from '@patternfly/react-core';
import useCloseWizard from '@virtualmachines/creation-wizard/hooks/useCloseWizard';
import useVMWizardStore from '@virtualmachines/creation-wizard/state/vm-wizard-store/useVMWizardStore';
import useCreateVMFromTemplate from '@virtualmachines/creation-wizard/steps/TemplateStep/hooks/useCreateVMFromTemplate';

const TemplateStepFooter: FC = ({}) => {
  const hasOLSConsole = useFlag(FLAG_LIGHTSPEED_PLUGIN);
  const { activeStep, goToNextStep, goToPrevStep } = useWizardContext();
  const { createVMFromTemplate, isProcessing } = useCreateVMFromTemplate();
  const closeWizard = useCloseWizard();
  const { selectedTemplate, setTemplatesDrawerIsOpen } = useVMWizardStore();

  const handleGoToNextStep = async (): Promise<void> => {
    if (!(await createVMFromTemplate())) return;

    setTemplatesDrawerIsOpen(false);
    goToNextStep();
  };

  return (
    <WizardFooter
      cancelButtonProps={{
        className: classnames({ 'pf-v6-u-mr-4xl': hasOLSConsole }),
        isDisabled: isProcessing,
      }}
      activeStep={activeStep}
      isBackDisabled={activeStep.index === 1 || isProcessing}
      isNextDisabled={isEmpty(selectedTemplate) || isProcessing}
      nextButtonProps={{ isLoading: isProcessing }}
      onBack={goToPrevStep}
      onClose={closeWizard}
      onNext={handleGoToNextStep}
    />
  );
};

export default TemplateStepFooter;
