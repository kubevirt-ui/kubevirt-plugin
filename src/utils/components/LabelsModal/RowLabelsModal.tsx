import { type FC } from 'react';

import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import useAutoAppliedLabels from '@kubevirt-utils/hooks/useAutoAppliedLabels/useAutoAppliedLabels';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { Button, ButtonVariant, Grid, GridItem, Stack, StackItem } from '@patternfly/react-core';
import { PlusCircleIcon } from '@patternfly/react-icons';

import LabelRow from './components/LabelRow';
import useLabelsModalState from './hooks/useLabelsModalState';

export type RowLabelsModalProps = {
  allowSystemKeys?: boolean;
  enableAutoAppliedLabels?: boolean;
  initialLabels?: Record<string, string>;
  isOpen: boolean;
  obj: K8sResourceCommon;
  onClose: () => void;
  onLabelsSubmit: (labels: Record<string, string>) => Promise<unknown>;
};

const RowLabelsModal: FC<RowLabelsModalProps> = ({
  allowSystemKeys = false,
  enableAutoAppliedLabels = false,
  initialLabels,
  isOpen,
  obj,
  onClose,
  onLabelsSubmit,
}) => {
  const { t } = useKubevirtTranslation();
  const { labels: fetchedAutoAppliedLabels } = useAutoAppliedLabels();
  const autoAppliedLabels = enableAutoAppliedLabels ? fetchedAutoAppliedLabels : [];

  const {
    allowSystemKeys: systemKeysAllowed,
    autoAppliedKeys,
    existingKeys,
    handleSubmit,
    initialKeys,
    isSubmitDisabled,
    keyProtectedIds,
    labels,
    onLabelAdd,
    onLabelChange,
    onLabelDelete,
    submitDisabledTooltip,
    valueProtectedIds,
  } = useLabelsModalState({
    allowSystemKeys,
    autoAppliedLabels,
    initialLabels,
    obj,
    onLabelsSubmit,
  });

  return (
    <TabModal
      headerText={t('Edit labels')}
      isDisabled={isSubmitDisabled}
      isOpen={isOpen}
      obj={obj}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitDisabledTooltip={submitDisabledTooltip}
    >
      <Stack hasGutter>
        <StackItem>
          <Grid hasGutter>
            <GridItem span={5}>
              <b>{t('Key')}</b>
            </GridItem>
            <GridItem span={5}>
              <b>{t('Value')}</b>
            </GridItem>
            <GridItem span={2} />
            {labels.map((entry) => (
              <LabelRow
                allowSystemKeys={systemKeysAllowed}
                autoAppliedKeys={autoAppliedKeys}
                existingKeys={existingKeys}
                initialKeys={initialKeys}
                isKeyProtected={keyProtectedIds.has(entry.id)}
                isValueProtected={valueProtectedIds.has(entry.id)}
                key={entry.id}
                label={entry}
                onChange={(updated) => onLabelChange(entry.id, updated)}
                onDelete={() => onLabelDelete(entry.id)}
              />
            ))}
          </Grid>
        </StackItem>
        <StackItem>
          <Button
            className="pf-m-link--align-left"
            icon={<PlusCircleIcon />}
            onClick={onLabelAdd}
            variant={ButtonVariant.link}
          >
            {t('Add label')}
          </Button>
        </StackItem>
      </Stack>
    </TabModal>
  );
};

export default RowLabelsModal;
