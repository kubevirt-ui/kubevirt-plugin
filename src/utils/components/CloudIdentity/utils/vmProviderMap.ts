import { CLOUD_IDENTITY_INJECT_LABEL } from '../constants/constants';
import { type CloudIdentityProvider } from '../types/types';

type VMProviderConfig = {
  templateLabels: Record<string, string>;
};

export const vmProviderMap: Record<CloudIdentityProvider, VMProviderConfig> = {
  aws: {
    templateLabels: {
      [CLOUD_IDENTITY_INJECT_LABEL]: 'true',
    },
  },
};
