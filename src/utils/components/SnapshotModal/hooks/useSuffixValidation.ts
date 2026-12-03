import { useMemo } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getMaxSuffixLength,
  getMaxVMNameLength,
} from '@kubevirt-utils/components/SnapshotModal/utils/utils';
import { getLongestNameLength } from '@kubevirt-utils/resources/shared/metadata';
import { isDNS1123Label } from '@kubevirt-utils/utils/validation';

type UseSuffixValidationResult = {
  isSuffixValid: boolean;
  isSuffixValidDNS1123Label: boolean;
  isSuffixValidLength: boolean;
  maxSuffixLength: number;
  maxVMNameLength: number;
};

export const useSuffixValidation = (
  vms: V1VirtualMachine[],
  snapshotSuffix: string,
): UseSuffixValidationResult => {
  const maxSuffixLength = useMemo(() => getMaxSuffixLength(getLongestNameLength(vms)), [vms]);
  const maxVMNameLength = getMaxVMNameLength(snapshotSuffix.length);

  const isSuffixValidLength = snapshotSuffix.length <= maxSuffixLength;
  const isSuffixValidDNS1123Label = useMemo(() => isDNS1123Label(snapshotSuffix), [snapshotSuffix]);
  const isSuffixValid = Boolean(snapshotSuffix && isSuffixValidLength && isSuffixValidDNS1123Label);

  return {
    isSuffixValid,
    isSuffixValidDNS1123Label,
    isSuffixValidLength,
    maxSuffixLength,
    maxVMNameLength,
  };
};
