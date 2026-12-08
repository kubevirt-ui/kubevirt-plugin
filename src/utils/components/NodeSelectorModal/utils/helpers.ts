import { type TFunction } from 'i18next';
import { produce } from 'immer';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getNodeSelector } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { isEqualObject } from '@kubevirt-utils/utils/isEqualObject';
import { getNoModalChangesTooltip } from '@kubevirt-utils/utils/text';
import { ensurePath } from '@kubevirt-utils/utils/utils';

import { type IDLabel } from './types';

export const nodeSelectorToIDLabels = (nodeSelector: { [key: string]: string }): IDLabel[] =>
  Object.entries(nodeSelector).map(([key, value], id) => ({ id, key, value }));

export const idLabelsToNodeSelector = (labels: IDLabel[]): Record<string, string> =>
  labels.reduce<Record<string, string>>((acc, { key, value }) => {
    if (key.trim()) {
      acc[key] = value ?? '';
    }
    return acc;
  }, {});

export const hasIncompleteSelectorLabels = (labels: IDLabel[]): boolean =>
  labels.some(({ key }) => !key.trim());

export const getIncompleteSelectorLabelMessage = (key: string, t: TFunction): string | undefined =>
  key.trim() ? undefined : t('Key is required');

export const getNodeSelectorModalSubmitTooltip = (
  hasNotChanged: boolean,
  isIncomplete: boolean,
  t: TFunction,
): string | undefined => {
  if (hasNotChanged) return getNoModalChangesTooltip(t);
  if (isIncomplete) return t('Key must not be empty');
  return undefined;
};

export const produceVMWithNodeSelector = (
  vm: V1VirtualMachine,
  selectorLabels: IDLabel[],
): V1VirtualMachine => {
  return produce<V1VirtualMachine>(vm, (vmDraft: V1VirtualMachine) => {
    ensurePath(vmDraft, ['spec.template.spec.nodeSelector']);

    const k8sSelector = idLabelsToNodeSelector(selectorLabels);

    if (!isEqualObject(getNodeSelector(vmDraft), k8sSelector)) {
      vmDraft.spec.template.spec.nodeSelector = k8sSelector;
    }
  });
};
