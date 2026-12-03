import { type CDIConfig } from './types';

export const getUploadProxyURL = (config: CDIConfig): string | undefined =>
  config?.status?.uploadProxyURL;

export const getUploadURL = (uploadProxyURL: string): string =>
  `https://${uploadProxyURL}/v1beta1/upload-form-async`;
