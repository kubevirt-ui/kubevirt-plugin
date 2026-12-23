import { useMemo } from 'react';
import { useWatch } from 'react-hook-form';

import { getVMListURL } from '@multicluster/urls';

import { useVMWizardForm } from '../form/VMWizardFormProvider';

const useWizardVMListURL = (): string => {
  const { control } = useVMWizardForm();
  const [cluster, namespace] = useWatch({
    control,
    name: ['deployment.cluster', 'deployment.project'],
  });

  return useMemo(() => getVMListURL(cluster ?? '', namespace), [cluster, namespace]);
};

export default useWizardVMListURL;
