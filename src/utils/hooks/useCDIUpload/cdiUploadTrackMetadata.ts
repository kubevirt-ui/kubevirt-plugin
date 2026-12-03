import { type ReactNode } from 'react';

/**
 * Leaf metadata type for CDI uploads.
 * Keep this free of useInFlightToast / urls imports so early MF entries
 * (useCDIUpload context provider) do not pull those graphs at init.
 */
export type CdiUploadTrackMetadata = {
  abortTooltip?: string;
  contextLinks?: {
    label: ReactNode;
    url: string;
  }[];
  dvCluster?: string;
  dvName?: string;
  dvNamespace?: string;
  onCancelCleanup?: () => Promise<void>;
  resourceName?: string;
};
