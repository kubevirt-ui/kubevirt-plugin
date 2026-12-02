export type CheckupsSelfValidationFormActionsProps = {
  checkupImage: string;
  isDryRun: boolean;
  isEulaConfirmed: boolean;
  name: string;
  pvcSize: string;
  selectedTestSuites: string[];
  storageCapabilities?: string[];
  storageClass?: string;
  testSkips?: string;
  windowsServerTesting: boolean;
  winImageDownloadUrl?: string;
};

export type RunButtonWithTooltipProps = {
  configMapInfo: { cluster: string; name: string; namespace: string } | null;
  eulaPendingConfirmation: boolean;
  isSubmitDisabled: boolean;
  isSubmitting: boolean;
  onClick: () => void;
  showRunningCheckupTooltip: boolean;
  showTooltip: boolean;
};

export type WindowsValidationSettingsProps = {
  isEulaConfirmed: boolean;
  isTier2Selected: boolean;
  pipelinesInstalled: boolean;
  pipelinesLoaded: boolean;
  setIsEulaConfirmed: (checked: boolean) => void;
  setWindowsServerTesting: (checked: boolean) => void;
  setWinImageDownloadUrl: (url: string) => void;
  windowsServerTesting: boolean;
  winImageDownloadUrl: string;
};
