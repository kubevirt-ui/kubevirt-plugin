import type { SkipTeardownOption } from '../../utils/storageResources';

export type StorageCheckupAdvancedSettings = {
  numOfVMs: string;
  skipTeardown: SkipTeardownOption;
  storageClass: string;
  vmiTimeout: string;
};
