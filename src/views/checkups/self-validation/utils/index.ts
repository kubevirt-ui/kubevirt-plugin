// Re-export all utilities from the consolidated files

// Constants
export * from './constants';
export type {
  JobResults,
  JobResultsTimestamps,
  TEST_STATUS,
  ValidatedJobParameters,
} from './constants';
export { downloadResults, getDefaultErrorMessage, validateDownloadInputs } from './downloadResults';

// Download results utilities
export type { DownloadInputValidationResult, DownloadResultsReturn } from './downloadResults';

// Job lifecycle and helpers
export {
  addOwnerReference,
  createResultsResourcesJob,
  createSelfValidationCheckup,
  deleteSelfValidationCheckup,
  deleteSelfValidationJob,
  getAcceptWindowsEulaFromJob,
  getAllRunningSelfValidationJobs,
  getCheckupImageFromJob,
  getDryRunFromJob,
  getPVCNameFromJob,
  getStorageCapabilitiesFromJob,
  getStorageClassFromJob,
  getTestSkipsFromJob,
  getTestSuitesFromJob,
  getTimestampFromJob,
  getWinImageDownloadUrlFromJob,
  isJobRunning,
  rerunSelfValidationCheckup,
  selfValidationJob,
  selfValidationPVC,
} from './selfValidationJob';
// Messages and UI helpers
export { getRunningCheckupErrorMessage } from './selfValidationMessages';
export {
  installPermissions as installSelfValidationPermissions,
  uninstallPermissions as removeSelfValidationPermissions,
} from './selfValidationPermissions';

// RBAC permissions
export type { PermissionOperationResult } from './selfValidationPermissions';
// Results parsing and status
export { getCheckupsSelfValidationListFilters } from './filters';
export { parseFailedTestGroups } from './parseFailedTestGroups';
export {
  formatGoDuration,
  formatStatusTimestamp,
  getCompletedSummaryText,
  getInProgressSummaryText,
  getOverallProgressFromJob,
  getResultsConfigMapName,
  groupJobsByConfigMapName,
  parseResults,
} from './selfValidationResults';
export {
  claimPropertySetsToCapabilities,
  mergeProfileDerivedCapabilities,
  STORAGE_CAPABILITIES_FROM_PROFILE,
  stripProfileDerivedCapabilities,
} from './storageProfileMapping';
