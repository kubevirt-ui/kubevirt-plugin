export { getFleetTemplateURL, getFleetVMTemplateURL } from './urls/fleetDetailsPageUrls';
export {
  extractClusterFromPath,
  getFleetBootableVolumesURL,
  getFleetCheckupsURL,
  getFleetMigrationPoliciesListURL,
  getFleetSettingsURL,
  getFleetTemplatesURL,
  isVMDetailsPage,
} from './urls/fleetPageUrls';
export {
  getClusterResourceRoute,
  getFleetClusterResourceRoute,
  getFleetNamespacedResourceRoute,
  getFleetResourceRoute,
  type GetFleetResourceRouteProps,
} from './urls/fleetResourceRoutes';
export { isACMPath, isVMWizardURL } from './urls/pathPredicates';
export {
  buildSpokeConsoleUrl,
  getACMTextSearchURL,
  getACMVMListNamespacesURL,
  getACMVMListURL,
  getACMVMURL,
  getConsoleStandaloneURL,
  getMulticlusterSearchURL,
  getVMListNamespacesURL,
  getVMListURL,
  getVMURL,
  getVMWizardURL,
  isAllClusters,
  navigateToVMWizard,
} from './urls/vmUrls';
