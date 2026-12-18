import isEqual from 'lodash/isEqual';
import omit from 'lodash/omit';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { type GeneratedDraftSource } from '@virtualmachines/wizard/hooks/useVMGenerationCoordinator/types';

const NON_STRUCTURAL_SOURCE_PATHS = [
  'deployment.description',
  'deployment.folder',
  'deployment.name',
  'vmName',
];

export const isVMNameOnlyGenerationChange = (
  previousGeneratedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
  previousSource: GeneratedDraftSource,
  nextSource: GeneratedDraftSource,
): boolean =>
  getName(previousGeneratedVM) !== getName(nextGeneratedVM) &&
  isEqual(
    omit(previousSource, NON_STRUCTURAL_SOURCE_PATHS),
    omit(nextSource, NON_STRUCTURAL_SOURCE_PATHS),
  );
