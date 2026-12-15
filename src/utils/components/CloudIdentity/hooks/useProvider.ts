import useFeaturesConfigMap from '@kubevirt-utils/hooks/useFeatures/useFeaturesConfigMap';

import { type CloudIdentityProvider } from '../types/types';
import { getProvider } from '../utils/getProvider';

const useProvider = (cluster?: string): CloudIdentityProvider | undefined => {
  const { featuresConfigMapData } = useFeaturesConfigMap(cluster);
  const [configMap] = featuresConfigMapData;

  return getProvider(configMap);
};

export default useProvider;
