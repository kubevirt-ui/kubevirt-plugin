import { useMemo } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getMaxSuffixLength } from '@kubevirt-utils/components/SnapshotModal/utils/utils';
import { getLongestNameLength } from '@kubevirt-utils/resources/shared/metadata';
import { isDNS1123Subdomain } from '@kubevirt-utils/utils/dns1123SubdomainValidation';

type UseSuffixValidationResult = {
  isSuffixValid: boolean;
  isSuffixValidDNS1123Subdomain: boolean;
  isSuffixValidLength: boolean;
  maxSuffixLength: number;
};

export const useSuffixValidation = (
  vms: V1VirtualMachine[],
  snapshotSuffix: string,
): UseSuffixValidationResult => {
  const maxSuffixLength = useMemo(() => getMaxSuffixLength(getLongestNameLength(vms)), [vms]);

  const isSuffixValidLength = snapshotSuffix.length <= maxSuffixLength;
  const isSuffixValidDNS1123Subdomain = useMemo(
    () => isDNS1123Subdomain(snapshotSuffix),
    [snapshotSuffix],
  );
  const isSuffixValid = Boolean(
    snapshotSuffix && isSuffixValidLength && isSuffixValidDNS1123Subdomain,
  );

  return {
    isSuffixValid,
    isSuffixValidDNS1123Subdomain,
    isSuffixValidLength,
    maxSuffixLength,
  };
};
