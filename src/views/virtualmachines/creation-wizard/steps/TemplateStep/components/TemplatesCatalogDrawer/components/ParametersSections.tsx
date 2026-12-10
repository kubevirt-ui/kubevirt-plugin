import React, { FC, useEffect, useState } from 'react';
import { produce } from 'immer';

import { TemplateParameter } from '@kubevirt-ui-ext/kubevirt-api/console';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Button, ButtonVariant, Form, Stack, StackItem } from '@patternfly/react-core';
import useVMWizardStore from '@virtualmachines/creation-wizard/state/vm-wizard-store/useVMWizardStore';
import { useDrawerContext } from '@virtualmachines/creation-wizard/steps/TemplateStep/components/TemplatesCatalogDrawer/hooks/useDrawerContext';
import {
  changeTemplateParameterValue,
  hasInvalidPasswordParameter,
} from '@virtualmachines/creation-wizard/steps/TemplateStep/components/TemplatesCatalogDrawer/utils/utils';

import FieldGroup from './FieldGroup';

type ParametersSectionProps = {
  requiredParameters: TemplateParameter[];
  showValidation?: boolean;
};

const ParametersSections: FC<ParametersSectionProps> = ({
  requiredParameters,
  showValidation = false,
}) => {
  const { t } = useKubevirtTranslation();
  const { setTemplate, template } = useDrawerContext();
  const { setLastProcessedTemplateKey, setSelectedTemplate, setTemplateProcessError } =
    useVMWizardStore();
  const [isEdit, setIsEdit] = useState<boolean>(showValidation);
  const hasInvalidPassword = hasInvalidPasswordParameter(requiredParameters, t);

  useEffect(() => {
    if (showValidation) {
      setIsEdit(true);
    }
  }, [showValidation]);

  const onFieldValueChange = (name: string, value: string): void => {
    const updatedTemplate = produce(template, (draft) => {
      changeTemplateParameterValue(draft, name, value);
    });

    setTemplate(updatedTemplate);
    setSelectedTemplate(updatedTemplate);
    setTemplateProcessError(null);
    setLastProcessedTemplateKey('');
  };

  return (
    <Form className="pf-v6-u-mt-lg">
      <Stack hasGutter>
        <StackItem>
          {requiredParameters.map((param) => (
            <FieldGroup
              field={param}
              isDisabled={!isEdit}
              key={param.name}
              onChange={onFieldValueChange}
              showError={showValidation}
            />
          ))}
        </StackItem>
        <StackItem isFilled />
        <StackItem>
          <Button
            data-test="edit-parameters-button"
            isDisabled={isEdit && hasInvalidPassword}
            onClick={() => setIsEdit((prev) => !prev)}
            size="sm"
            variant={ButtonVariant.primary}
          >
            {isEdit ? t('Done') : t('Edit parameters')}
          </Button>
        </StackItem>
      </Stack>
    </Form>
  );
};

export default ParametersSections;
