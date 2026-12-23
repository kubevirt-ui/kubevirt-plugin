import { useNavigate } from 'react-router';

import useWizardExitURL from './useWizardExitURL';

type UseCloseWizard = () => () => void;

const useCloseWizard: UseCloseWizard = () => {
  const navigate = useNavigate();
  const { url: wizardExitURL } = useWizardExitURL();

  const navigateToVMList = (): void => {
    navigate(wizardExitURL);
  };

  return navigateToVMList;
};

export default useCloseWizard;
