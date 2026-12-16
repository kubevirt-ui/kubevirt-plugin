// @ai-rules:
// 1. [Constraint]: Only the generated storage groups (dataVolumeTemplates, disks, volumes) are
//    compared, with each VM's own name masked. Every other field (description, instance type,
//    compute, ...) already goes through the three-way merge in reconcileGeneratedVM, so it must
//    not veto a name-only storage reconciliation. Anything uncertain returns false, which keeps
//    the safe wholesale replace of generated storage.
// 2. [Gotcha]: The masking mirrors the names derived by useGenerateVM/utils/bootVolumeNames.ts:
//    `<name>-volume`, `<name>-volume-blank` and, with dots turned into dashes, `<name>-cdrom-iso`.
//    Those names are cut at 63 characters, so a truncated derived name does not contain the full
//    VM name and the masked storage differs (false). Names of 1-2 characters are too ambiguous to
//    mask and return false. Update this file together with bootVolumeNames.ts.
import isEqual from 'lodash/isEqual';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared';

import { getGeneratedStorage } from './getGeneratedStorage';

const VM_NAME_PLACEHOLDER = '__VM_NAME__';
const MIN_MASKABLE_NAME_LENGTH = 3;

const replaceAll = (text: string, search: string, replacement: string): string =>
  text.split(search).join(replacement);

const maskName = (value: unknown, names: string[]): unknown => {
  if (typeof value === 'string') {
    return names.reduce((text, name) => replaceAll(text, name, VM_NAME_PLACEHOLDER), value);
  }

  if (Array.isArray(value)) return value.map((item) => maskName(item, names));

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, maskName(item, names)]),
    );
  }

  return value;
};

const maskVMName = (value: unknown, name: string): unknown => {
  // DNS label names derived from the VM name (e.g. the CD-ROM disk) use dashes instead of dots.
  const dashedName = replaceAll(name, '.', '-');
  const names = dashedName === name ? [name] : [name, dashedName];

  return maskName(value, names);
};

const isMaskableName = (name: string): boolean =>
  name.length >= MIN_MASKABLE_NAME_LENGTH && !name.includes(VM_NAME_PLACEHOLDER);

/**
 * Checks whether the generated storage of two VMs differs only by the VM name (and the resource
 * names derived from it). Used to reconcile a rename per item instead of replacing generated
 * storage as a whole. Differences outside generated storage are ignored on purpose.
 */
export const isVMNameOnlyChange = (
  previousGeneratedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
): boolean => {
  const previousName = getName(previousGeneratedVM);
  const nextName = getName(nextGeneratedVM);

  if (!previousName || !nextName || previousName === nextName) return false;
  if (!isMaskableName(previousName) || !isMaskableName(nextName)) return false;

  return isEqual(
    maskVMName(getGeneratedStorage(previousGeneratedVM), previousName),
    maskVMName(getGeneratedStorage(nextGeneratedVM), nextName),
  );
};
