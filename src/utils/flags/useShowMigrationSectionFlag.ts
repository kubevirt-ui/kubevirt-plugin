/**
 * Early MF flag expose: keep this module free of shared barrels and cross-expose imports.
 * Side effects that need heavy deps must use dynamic import() only.
 */
import { useMemo } from 'react';

import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import {
  isNavSection,
  type SetFeatureFlag,
  useResolvedExtensions,
} from '@openshift-console/dynamic-plugin-sdk';

import { FLAG_SHOW_MIGRATION_SECTION, KUBEVIRT_PLUGIN_NAME, MIGRATION_SECTION_ID } from './consts';

/** Export name keeps historical spelling expected by console codeRefs. */
export const useShowMigrationSectionFLag = (setFeatureFlag: SetFeatureFlag): void => {
  const [navSectionExtensions, navSectionResolved] = useResolvedExtensions(isNavSection);

  const noMigrationSectionExtension = useMemo(
    () =>
      isEmpty(
        navSectionExtensions?.find(
          (extension) =>
            extension.properties.id === MIGRATION_SECTION_ID &&
            extension.pluginName !== KUBEVIRT_PLUGIN_NAME,
        ),
      ),
    [navSectionExtensions],
  );

  if (navSectionResolved) {
    setFeatureFlag(FLAG_SHOW_MIGRATION_SECTION, noMigrationSectionExtension);
  }
};
