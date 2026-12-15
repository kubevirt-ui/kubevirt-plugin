import { type IoK8sApiCoreV1ConfigMap } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';

import { CLOUD_IDENTITY_PROVIDER_KEY, CLOUD_IDENTITY_PROVIDERS } from '../constants/constants';
import { type CloudIdentityProvider } from '../types/types';

export const getProvider = (
  configMap?: IoK8sApiCoreV1ConfigMap,
): CloudIdentityProvider | undefined => {
  const configuredProvider = configMap?.data?.[CLOUD_IDENTITY_PROVIDER_KEY];

  return CLOUD_IDENTITY_PROVIDERS.find((provider) => provider === configuredProvider);
};
