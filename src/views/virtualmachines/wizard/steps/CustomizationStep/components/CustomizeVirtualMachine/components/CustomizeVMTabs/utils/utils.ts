import { type Location } from 'react-router';

import { type SearchItemWithTab } from '@kubevirt-utils/components/ConfigurationSearch/types';
import { COLON, HASH } from '@kubevirt-utils/constants/constants';

import { type TabConfig } from './constants';

export const getTargetTab = (location: Location): string => location.hash?.slice(1); // Remove '#'

export const getActiveTabFromLocation = (
  location: Location,
  searchItems: SearchItemWithTab[],
  tabs: TabConfig[],
): string | undefined => {
  const hash = getTargetTab(location);
  if (!hash) return undefined;

  // #tab:elementId — search deep-link that may highlight a section
  if (hash.includes(COLON)) {
    const [tabFromHash] = hash.split(COLON);
    if (tabFromHash && tabs.some((tab) => tab.name === tabFromHash)) {
      return tabFromHash;
    }
    return undefined;
  }

  // #tab — select tab without highlighting a section
  if (tabs.some((tab) => tab.name === hash)) {
    return hash;
  }

  // #elementId — legacy element-only deep-link
  const targetTab = searchItems.find((item) => item.element.id === hash)?.tab;
  if (!targetTab || !tabs.some((tab) => tab.name === targetTab)) {
    return undefined;
  }

  return targetTab;
};

export const getWizardSearchUrlPath = (tab: string, elementId: string, pathname: string): string =>
  `${pathname}${HASH}${tab}${COLON}${elementId}`;

/** Tab-only deep-link with no section id, so SearchItem titles are not highlighted. */
export const getWizardTabUrlPath = (tab: string, pathname: string): string =>
  `${pathname}${HASH}${tab}${COLON}`;
