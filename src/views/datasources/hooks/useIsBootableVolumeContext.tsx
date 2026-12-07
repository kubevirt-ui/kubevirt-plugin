import { createContext, type FC, type PropsWithChildren, useContext, useState } from 'react';
import { useSearchParams } from 'react-router';

import {
  appendBootableVolumeContext,
  BOOTABLE_VOLUMES_CONTEXT_PARAM,
  FROM_QUERY_PARAM,
} from '@kubevirt-utils/resources/bootableresources/constants';

export { appendBootableVolumeContext, BOOTABLE_VOLUMES_CONTEXT_PARAM };

const BootableVolumeContext = createContext<boolean | null>(null);

export const BootableVolumeContextProvider: FC<PropsWithChildren> = ({ children }) => {
  const [searchParams] = useSearchParams();
  const [fromBootableVolumes] = useState(
    () => searchParams.get(FROM_QUERY_PARAM) === BOOTABLE_VOLUMES_CONTEXT_PARAM,
  );

  return (
    <BootableVolumeContext.Provider value={fromBootableVolumes}>
      {children}
    </BootableVolumeContext.Provider>
  );
};

const useIsBootableVolumeContext = (): boolean => {
  const context = useContext(BootableVolumeContext);
  const [searchParams] = useSearchParams();

  if (context !== null) {
    return context;
  }

  return searchParams.get(FROM_QUERY_PARAM) === BOOTABLE_VOLUMES_CONTEXT_PARAM;
};

export default useIsBootableVolumeContext;
