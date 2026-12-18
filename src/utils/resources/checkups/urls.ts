import { getFleetCheckupsURL } from '@multicluster/urls/fleetPageUrls';

import { CHECKUP_URLS } from '../../../views/checkups/utils/constants';

export const getStorageCheckupURL = (name: string, namespace: string, cluster?: string): string =>
  cluster
    ? `${getFleetCheckupsURL(cluster, namespace)}/${CHECKUP_URLS.STORAGE}/${name}`
    : `/k8s/ns/${namespace}/checkups/${CHECKUP_URLS.STORAGE}/${name}`;

export const getSelfValidationCheckupURL = (
  name: string,
  namespace: string,
  cluster?: string,
): string =>
  cluster
    ? `${getFleetCheckupsURL(cluster, namespace)}/${CHECKUP_URLS.SELF_VALIDATION}/${name}`
    : `/k8s/ns/${namespace}/checkups/${CHECKUP_URLS.SELF_VALIDATION}/${name}`;
