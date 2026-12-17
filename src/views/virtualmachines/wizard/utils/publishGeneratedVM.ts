// @ai-rules:
// 1. [Constraint]: Every write of a generated VM (InstanceType or Template) into
//    customizeWizardVMSignal must go through publishGeneratedVM. Calling
//    setCustomizeWizardVMSignal(generatedVM) directly discards the user's Customization edits
//    (e.g. disks added in the Storage tab or the Description).
// 2. [Pattern]: The baseline is the last generated VM that was published, not the current draft.
//    It is the "original" side of the three-way merge in reconcileGeneratedVM.
// 3. [Gotcha]: Call resetGeneratedVMBaseline() whenever the draft is discarded or the wizard
//    context changes (creation method switch, wizard teardown), otherwise a stale baseline is
//    merged into an unrelated draft.
import isEqual from 'lodash/isEqual';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getCustomizeWizardVM,
  setCustomizeWizardVMSignal,
} from '@kubevirt-utils/signals/customizeWizardVMSignal';
import { signal } from '@preact/signals-react';
import { type VMCreationMethod } from '@virtualmachines/wizard/utils/constants';
import { isVMNameOnlyChange } from '@virtualmachines/wizard/utils/reconcileGeneratedVM/isVMNameOnlyChange';
import { reconcileGeneratedVM } from '@virtualmachines/wizard/utils/reconcileGeneratedVM/reconcileGeneratedVM';

export type GeneratedVMScope = {
  cluster?: string;
  creationMethod: VMCreationMethod;
  project?: string;
};

type GeneratedVMBaseline = {
  generatedVM: V1VirtualMachine;
  scope: GeneratedVMScope;
};

const generatedVMBaselineSignal = signal<GeneratedVMBaseline | null>(null);

export const resetGeneratedVMBaseline = (): void => {
  generatedVMBaselineSignal.value = null;
};

/**
 * Publishes a generated VM as the wizard draft without discarding user customizations.
 * - First publish (no draft, no baseline, or different scope): the generated VM becomes the draft.
 * - Generated VM unchanged since the last publish: the current draft is left untouched.
 * - Generated VM changed: the change is reconciled into the current draft. A name-only change keeps
 *   user-added disks and renames the generated ones per item.
 */
export const publishGeneratedVM = (
  generatedVM: V1VirtualMachine,
  scope: GeneratedVMScope,
): void => {
  const currentDraft = getCustomizeWizardVM();
  const baseline = generatedVMBaselineSignal.value;

  if (!currentDraft || !baseline || !isEqual(baseline.scope, scope)) {
    setCustomizeWizardVMSignal(generatedVM);
    generatedVMBaselineSignal.value = { generatedVM, scope };
    return;
  }

  if (isEqual(baseline.generatedVM, generatedVM)) return;

  setCustomizeWizardVMSignal(
    reconcileGeneratedVM(baseline.generatedVM, currentDraft, generatedVM, {
      isNameChange: isVMNameOnlyChange(baseline.generatedVM, generatedVM),
    }),
  );
  generatedVMBaselineSignal.value = { generatedVM, scope };
};
