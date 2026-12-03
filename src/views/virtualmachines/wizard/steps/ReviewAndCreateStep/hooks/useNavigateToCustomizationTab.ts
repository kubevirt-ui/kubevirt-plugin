import { useLocation, useNavigate } from 'react-router';

import { VirtualMachineDetailsTab } from '@kubevirt-utils/constants/tabs-constants';
import { useWizardContext } from '@patternfly/react-core';
import { getWizardTabUrlPath } from '@virtualmachines/wizard/steps/CustomizationStep/components/CustomizeVirtualMachine/components/CustomizeVMTabs/utils/utils';
import { VMWizardStep } from '@virtualmachines/wizard/utils/constants';

const useNavigateToCustomizationTab = (): {
  goToNetwork: () => void;
  goToStorage: () => void;
} => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { goToStepByIndex, steps } = useWizardContext();

  const navigateToTab = (tab: VirtualMachineDetailsTab): void => {
    const customizationStep = steps.find((step) => step.id === VMWizardStep.CUSTOMIZATION);
    if (!customizationStep) {
      return;
    }

    navigate(getWizardTabUrlPath(tab, pathname), { replace: true });
    goToStepByIndex(customizationStep.index);
  };

  return {
    goToNetwork: (): void => navigateToTab(VirtualMachineDetailsTab.Network),
    goToStorage: (): void => navigateToTab(VirtualMachineDetailsTab.Storage),
  };
};

export default useNavigateToCustomizationTab;
