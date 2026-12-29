import React, { type FC } from 'react';

import useWizardFooterProps from '@kubevirt-utils/hooks/useWizardFooterProps';
import { type ButtonProps, useWizardContext, WizardFooter } from '@patternfly/react-core';
import useCloseWizard from '@virtualmachines/wizard/hooks/useCloseWizard';

type DefaultWizardFooterProps = {
  isNextDisabled?: boolean;
};

const DefaultWizardFooter: FC<DefaultWizardFooterProps> = ({ isNextDisabled }) => {
  const { activeStep, goToNextStep, goToPrevStep } = useWizardContext();
  const closeWizard = useCloseWizard();
  const { backButtonText, cancelButtonText, nextButtonText } = useWizardFooterProps();

  return (
    <WizardFooter
      activeStep={activeStep}
      backButtonProps={{ 'data-test': 'wizard-back-button' } as Omit<ButtonProps, 'children'>}
      backButtonText={backButtonText}
      cancelButtonProps={{ 'data-test': 'wizard-cancel-button' } as Omit<ButtonProps, 'children'>}
      cancelButtonText={cancelButtonText}
      isBackDisabled={activeStep.index === 1}
      isNextDisabled={isNextDisabled}
      nextButtonProps={{ 'data-test': 'wizard-next-button' } as Omit<ButtonProps, 'children'>}
      nextButtonText={nextButtonText}
      onBack={goToPrevStep}
      onClose={closeWizard}
      onNext={goToNextStep}
    />
  );
};

export default DefaultWizardFooter;
