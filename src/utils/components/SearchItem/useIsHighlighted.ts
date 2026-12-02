import { useLocation } from 'react-router';

import { COLON } from '@kubevirt-utils/constants/constants';

export const idIsHighlighted = (id: string, hash: string): boolean => {
  if (!hash || !id) {
    return false;
  }

  const value = hash.startsWith('#') ? hash.slice(1).toLowerCase() : hash.toLowerCase();
  const normalizedId = id.toLowerCase();

  // #tab:elementId — highlight only when the element id matches (empty element = no highlight)
  if (value.includes(COLON)) {
    const elementId = value.split(COLON)[1];
    return Boolean(elementId) && elementId === normalizedId;
  }

  // #elementId — legacy element-only deep-link
  return value === normalizedId;
};

export const useIsHighlighted = (id: string): boolean => {
  const location = useLocation();

  return idIsHighlighted(id, location?.hash);
};
