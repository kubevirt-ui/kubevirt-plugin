import { useCallback, useEffect, useRef } from 'react';
import isEqual from 'lodash/isEqual';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';
import { reconcileGeneratedVM } from '@virtualmachines/wizard/utils/reconcileGeneratedVM/reconcileGeneratedVM';

import { type GeneratedDraftSource, type GeneratedVMDraft, type GenerationScope } from './types';
import { isVMNameOnlyGenerationChange } from './utils/isVMNameOnlyGenerationChange';

const useGeneratedVMDraft = ({
  cluster,
  creationMethod,
  project,
}: GenerationScope): GeneratedVMDraft => {
  const { getValues, setValue } = useVMWizardForm();
  const generatedBaselineRef = useRef<null | V1VirtualMachine>(null);
  const previousGeneratedRef = useRef<null | V1VirtualMachine>(null);
  const previousSourceRef = useRef<GeneratedDraftSource | null>(null);
  const scopeRef = useRef({ cluster, creationMethod, project });

  useEffect(() => {
    if (!isEqual(scopeRef.current, { cluster, creationMethod, project })) {
      scopeRef.current = { cluster, creationMethod, project };

      generatedBaselineRef.current = null;
      previousGeneratedRef.current = null;
      previousSourceRef.current = null;
    }
  }, [cluster, creationMethod, project]);

  const isCurrentGeneratedDraft = useCallback(
    (source: GeneratedDraftSource): boolean =>
      Boolean(
        getValues('customization.vmDraft') &&
        previousGeneratedRef.current &&
        isEqual(previousSourceRef.current, source),
      ),
    [getValues],
  );

  const publishGeneratedVM = useCallback(
    (generatedVM: V1VirtualMachine, source: GeneratedDraftSource): void => {
      const customizedDraft = getValues('customization.vmDraft');
      const generatedBaseline = generatedBaselineRef.current;
      const previousGeneratedVM = previousGeneratedRef.current;
      const canReconcileGeneratedVM =
        generatedBaseline !== null && previousGeneratedVM !== null && customizedDraft !== null;

      const isNameChange = Boolean(
        previousGeneratedVM &&
        previousSourceRef.current &&
        isVMNameOnlyGenerationChange(
          previousGeneratedVM,
          generatedVM,
          previousSourceRef.current,
          source,
        ),
      );

      const reconciliation = canReconcileGeneratedVM
        ? reconcileGeneratedVM(generatedBaseline, customizedDraft, generatedVM, {
            isNameChange,
            previousRawGeneratedVM: previousGeneratedVM,
          })
        : { generatedBaseline: generatedVM, reconciledVM: generatedVM };

      setValue('customization.autoLabelsApplied', false);
      setValue('customization.vmDraft', reconciliation.reconciledVM, { shouldValidate: true });

      generatedBaselineRef.current = reconciliation.generatedBaseline;
      previousGeneratedRef.current = generatedVM;
      previousSourceRef.current = source;
    },
    [getValues, setValue],
  );

  return { isCurrentGeneratedDraft, publishGeneratedVM };
};

export default useGeneratedVMDraft;
