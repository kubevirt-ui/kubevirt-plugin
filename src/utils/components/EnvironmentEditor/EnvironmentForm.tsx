import type { FC } from 'react';
import { useEffect } from 'react';
import { useImmer } from 'use-immer';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { Button, ButtonVariant, Form, Grid, GridItem } from '@patternfly/react-core';
import { PlusCircleIcon } from '@patternfly/react-icons';

import EnvironmentEditor from './components/EnvironmentEditor';
import EnvironmentFormActions from './components/EnvironmentFormActions';
import EnvironmentFormSkeleton from './components/EnvironmentFormSkeleton';
import EnvironmentFormTitle from './components/EnvironmentFormTitle';
import useEnvironments from './hooks/useEnvironments';
import useEnvironmentSelectOptions from './hooks/useEnvironmentSelectOptions';

import './EnvironmentForm.scss';

type EnvironmentFormProps = {
  isEditable?: boolean;
  onEditChange?: (edited: boolean) => void;
  updateVM: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine | void>;
  vm: V1VirtualMachine;
};

const EnvironmentForm: FC<EnvironmentFormProps> = ({
  isEditable = true,
  onEditChange,
  updateVM,
  vm,
}) => {
  const [temporaryVM, setTemporaryVM] = useImmer(vm);

  const { t } = useKubevirtTranslation();

  const {
    edited,
    environments,
    error: formError,
    onEnvironmentAdd,
    onEnvironmentChange,
    onEnvironmentRemove,
    setError: setFormError,
  } = useEnvironments(temporaryVM, vm, setTemporaryVM, onEditChange);

  useEffect(() => {
    setTemporaryVM(vm);
    setFormError(null);
  }, [setFormError, setTemporaryVM, vm]);

  const { loaded, loadError, selectOptions } = useEnvironmentSelectOptions(
    getNamespace(vm),
    environments,
  );

  if (isEmpty(vm)) return <EnvironmentFormSkeleton />;

  return (
    <>
      <EnvironmentFormTitle />
      <Form className="environment-form__form">
        {environments.length !== 0 && (
          <Grid className="pairs-list__heading" hasGutter>
            <GridItem
              className="pf-v6-u-text-color-subtle text-uppercase"
              id="environment-name-header"
              sm={5}
            >
              {t('ConfigMap / Secret / ServiceAccount')}
            </GridItem>
            <GridItem
              className="pf-v6-u-text-color-subtle text-uppercase"
              id="environment-serial-header"
              sm={5}
            >
              {t('Serial number')}
            </GridItem>
            <GridItem className="co-empty__header" sm={1} />
          </Grid>
        )}

        {environments.map((environment, index) => (
          <EnvironmentEditor
            diskName={environment.diskName}
            environmentName={environment.name}
            id={index}
            isDisabled={!isEditable}
            key={environment.diskName}
            kind={environment.kind}
            loaded={loaded}
            loadError={loadError}
            onChange={onEnvironmentChange}
            onRemove={onEnvironmentRemove}
            selectOptions={selectOptions}
            serial={environment?.serial}
          />
        ))}

        <div>
          <Button
            icon={<PlusCircleIcon />}
            isDisabled={!isEditable}
            onClick={onEnvironmentAdd}
            type="button"
            variant={ButtonVariant.link}
          >
            {t('Add ConfigMap, Secret, or ServiceAccount')}
          </Button>
        </div>

        <EnvironmentFormActions
          closeError={() => setFormError(null)}
          error={formError}
          isSaveDisabled={!edited || !environments.every((env) => env.name)}
          noChangesMade={!edited}
          onReload={() =>
            setTemporaryVM((draftVM) => {
              draftVM.spec = vm.spec;
            })
          }
          onSave={() => updateVM(temporaryVM)}
        />
      </Form>
    </>
  );
};

export default EnvironmentForm;
