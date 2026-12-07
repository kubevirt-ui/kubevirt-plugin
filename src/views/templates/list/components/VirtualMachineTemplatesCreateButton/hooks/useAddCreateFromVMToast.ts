import { useCallback } from 'react';

import { default as useKubevirtToast } from '@kubevirt-utils/hooks/useKubevirtToast/useKubevirtToast';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';

const useAddCreateFromVMToast = (): (() => string) => {
  const { t } = useKubevirtTranslation();
  const { addInfoToast } = useKubevirtToast();

  const addCreateFromVMToast = useCallback(
    () =>
      addInfoToast({
        persistInDrawer: false,
        title: t(
          'To create a template from a VM, select a VM and choose "Save as template" from the Actions menu.',
        ),
      }),
    [addInfoToast, t],
  );

  return addCreateFromVMToast;
};

export default useAddCreateFromVMToast;
