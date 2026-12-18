import { type FC, useCallback } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import ModalPendingChangesAlert from '@kubevirt-utils/components/PendingChanges/ModalPendingChangesAlert/ModalPendingChangesAlert';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getNoModalChangesTooltip } from '@kubevirt-utils/utils/text';
import { Checkbox, FormGroup } from '@patternfly/react-core';

import FormGroupHelperText from '../FormGroupHelperText/FormGroupHelperText';
import { EVICTION_STRATEGIES } from './constants';
import { produceVMWithEvictionStrategy } from './utils';

export type EvictionStrategyModalProps = {
  initialEvictionStrategy?: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine | void>;
  showPendingChangesAlert?: boolean;
  vm: V1VirtualMachine;
};

type EvictionStrategyFormValues = {
  evictionStrategy?: string;
};

const EvictionStrategyModal: FC<EvictionStrategyModalProps> = ({
  initialEvictionStrategy,
  isOpen,
  onClose,
  onSubmit,
  showPendingChangesAlert,
  vm,
}) => {
  const { t } = useKubevirtTranslation();

  const {
    control,
    formState: { isDirty },
    handleSubmit,
  } = useForm<EvictionStrategyFormValues>({
    defaultValues: { evictionStrategy: initialEvictionStrategy },
  });

  const handleSubmitForm = useCallback(
    ({ evictionStrategy: submittedEvictionStrategy }: EvictionStrategyFormValues) =>
      onSubmit(
        produceVMWithEvictionStrategy(
          vm,
          submittedEvictionStrategy === EVICTION_STRATEGIES.LiveMigrate,
        ),
      ),
    [onSubmit, vm],
  );

  return (
    <TabModal<V1VirtualMachine>
      headerText={t('Eviction strategy')}
      isDisabled={!isDirty}
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={() => handleSubmit(handleSubmitForm)()}
      shouldWrapInForm
      submitDisabledTooltip={getNoModalChangesTooltip(t)}
    >
      {showPendingChangesAlert && <ModalPendingChangesAlert />}

      <FormGroup fieldId="eviction-strategy" isInline>
        <Controller
          control={control}
          name="evictionStrategy"
          render={({ field: { onChange, value } }) => (
            <Checkbox
              id="eviction-strategy"
              isChecked={value === EVICTION_STRATEGIES.LiveMigrate}
              label={t('LiveMigrate')}
              onChange={(_event, checked) =>
                onChange(checked ? EVICTION_STRATEGIES.LiveMigrate : EVICTION_STRATEGIES.None)
              }
            />
          )}
        />

        <FormGroupHelperText>
          {t(
            'EvictionStrategy can be set to "LiveMigrate" if the VirtualMachineInstance should be migrated instead of shut-off in case of a node drain.',
          )}
        </FormGroupHelperText>
      </FormGroup>
    </TabModal>
  );
};

export default EvictionStrategyModal;
