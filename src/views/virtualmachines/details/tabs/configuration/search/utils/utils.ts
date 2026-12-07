import type { SearchItem } from '@kubevirt-utils/components/ConfigurationSearch/types';
import { VirtualMachineDetailsTab } from '@kubevirt-utils/constants/tabs-constants';

export const createConfigurationSearchURL = (
  tab: string,
  elementId: string,
  pathname: string,
): string => {
  const index = pathname?.lastIndexOf(VirtualMachineDetailsTab.Configurations);
  const substr = pathname.slice(0, index);
  return substr + `${VirtualMachineDetailsTab.Configurations}/${tab}#${elementId}`;
};

export const getSearchItemsIds = (searchItems: SearchItem[]): string[] =>
  searchItems.map((item) => item.id);
