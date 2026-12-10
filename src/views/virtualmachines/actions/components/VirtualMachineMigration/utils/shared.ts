import { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared';
import {
  getRandomChars,
  sanitizeToDNS1123Label,
  truncateToK8sName,
} from '@kubevirt-utils/utils/utils';

import { MIGPLAN_PREFIX } from './constants';

export const generateMigPlanName = (vms: V1VirtualMachine[]): string => {
  const vmNames = vms.map((vm) => getName(vm)).filter(Boolean);
  const vmPart = vmNames.length === 1 ? vmNames[0] : `${vmNames.length || 0}vms`;
  const baseName = sanitizeToDNS1123Label(`${MIGPLAN_PREFIX}-${vmPart}`);

  return truncateToK8sName(baseName, getRandomChars());
};
