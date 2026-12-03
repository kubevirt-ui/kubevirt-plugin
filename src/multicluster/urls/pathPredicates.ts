import { FLEET_BASE_PATH, FLEET_WIZARD_PATH } from '../constants';

/**
 * Path predicates used by early-loading Module Federation entries (flags).
 * Keep this module free of imports into `@multicluster/urls` barrels so flag
 * init cannot pull the exposed `urls` graph and hit a TDZ under MF load order.
 */

const isPathUnderPrefix = (path: string, prefix: string): boolean => {
  if (!path.startsWith(prefix)) {
    return false;
  }
  if (path.length === prefix.length) {
    return true;
  }
  const boundary = path[prefix.length];
  return boundary === '/' || boundary === '?' || boundary === '#';
};

export const isACMPath = (pathname: string): boolean => pathname.startsWith(FLEET_BASE_PATH);

export const isVMWizardURL = (path: string = ''): boolean =>
  isPathUnderPrefix(path, '/vm-wizard') || isPathUnderPrefix(path, FLEET_WIZARD_PATH);
