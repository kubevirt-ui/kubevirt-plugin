import { type FC } from 'react';
import { useWatch } from 'react-hook-form';
import produce from 'immer';

import { useRunStrategyToggle } from '@kubevirt-utils/components/RunStrategyModal/useRunStrategyToggle';
import {
  getStartAfterCreationLabel,
  START_AFTER_CREATION_CHECKBOX_ID,
} from '@kubevirt-utils/components/RunStrategyModal/utils';
import VirtIORecommendationAlert from '@kubevirt-utils/components/VirtIORecommendationAlert/VirtIORecommendationAlert';
import { shouldShowVirtIORecommendations } from '@kubevirt-utils/components/VirtIORecommendationAlert/virtioUtils';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import usePreference from '@kubevirt-utils/resources/preference/hooks/usePreference';
import { ensurePath } from '@kubevirt-utils/utils/utils';
import { Checkbox, Stack, StackItem, Title, TitleSizes } from '@patternfly/react-core';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';
import { useWizardReviewVM } from '@virtualmachines/wizard/hooks/useWizardReviewVM';
import { useWizardVMDraft } from '@virtualmachines/wizard/hooks/useWizardVMDraft';
import ReviewGrid from '@virtualmachines/wizard/steps/ReviewAndCreateStep/components/ReviewGrid/ReviewGrid';
import useNavigateToCustomizationTab from '@virtualmachines/wizard/steps/ReviewAndCreateStep/hooks/useNavigateToCustomizationTab';
import { isCloneCreationMethod } from '@virtualmachines/wizard/utils/utils';

const ReviewAndCreateStep: FC = () => {
  const { t } = useKubevirtTranslation();
  const { control, getValues, setValue } = useVMWizardForm();
  const { replaceDraft } = useWizardVMDraft();
  const creationMethod = useWatch({ control, name: 'creationMethod' });
  const vm = useWizardReviewVM();
  const [preference, preferenceLoading] = usePreference(vm);
  const isCloneMethod = isCloneCreationMethod(creationMethod);
  const { goToNetwork, goToStorage } = useNavigateToCustomizationTab();
  const resolvedPreference = preferenceLoading ? undefined : preference;
  const showVirtIORecommendations = shouldShowVirtIORecommendations(
    vm,
    resolvedPreference,
    isCloneMethod,
  );

  const { isStartChecked, onToggle } = useRunStrategyToggle(vm ?? undefined);
  return (
    <Stack hasGutter>
      <StackItem>
        <Title headingLevel="h1" size={TitleSizes.lg}>
          {t('Review and create')}
        </Title>
      </StackItem>
      <StackItem>
        {isCloneMethod
          ? t(
              'Before you clone your VirtualMachine, review its configuration. You can create your own unique VM name, or we can generate a name for you.',
            )
          : t('Before you create your VirtualMachine, review its configuration.')}
      </StackItem>
      {showVirtIORecommendations && vm ? (
        <StackItem>
          <VirtIORecommendationAlert
            kind="disk"
            primaryAction={{ label: t('Review storage'), onClick: goToStorage }}
            titleHeadingLevel="h2"
            vm={vm}
          />
          <VirtIORecommendationAlert
            kind="network"
            primaryAction={{ label: t('Review network'), onClick: goToNetwork }}
            titleHeadingLevel="h2"
            vm={vm}
          />
        </StackItem>
      ) : null}
      <StackItem>
        <ReviewGrid />
      </StackItem>
      <StackItem isFilled />
      <StackItem>
        <Checkbox
          id={START_AFTER_CREATION_CHECKBOX_ID}
          isChecked={isStartChecked}
          label={getStartAfterCreationLabel(t)}
          onChange={(_event, checked: boolean) => {
            const { newStrategy } = onToggle(checked);
            if (isCloneMethod) {
              setValue(
                'clone.sourceVM',
                produce(getValues('clone.sourceVM'), (draft) => {
                  draft.spec.runStrategy = newStrategy;
                }),
              );
            } else {
              const currentVM = getValues('customization.vmDraft');
              if (!currentVM) return;

              replaceDraft(
                produce(currentVM, (draft) => {
                  ensurePath(draft, 'spec');
                  draft.spec.runStrategy = newStrategy;
                }),
                currentVM,
              );
            }
          }}
        />
      </StackItem>
    </Stack>
  );
};

export default ReviewAndCreateStep;
