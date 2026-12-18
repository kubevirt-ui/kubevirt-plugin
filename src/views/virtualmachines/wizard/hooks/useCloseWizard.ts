import { useNavigate } from 'react-router';

import useWizardVMListURL from './useWizardVMListURL';

type UseCloseWizard = () => () => void;

const useCloseWizard: UseCloseWizard = () => {
  const navigate = useNavigate();
  const vmListURL = useWizardVMListURL();

  const navigateToVMList = (): void => {
    navigate(vmListURL);
  };

  return navigateToVMList;
};

export default useCloseWizard;
