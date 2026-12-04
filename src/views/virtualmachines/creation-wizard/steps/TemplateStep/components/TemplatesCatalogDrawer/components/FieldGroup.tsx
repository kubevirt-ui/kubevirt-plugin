import React, { FC } from 'react';
import classNames from 'classnames';

import { TemplateParameter } from '@kubevirt-ui-ext/kubevirt-api/console';
import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import { FormPasswordInput } from '@kubevirt-utils/components/FormPasswordInput/FormPasswordInput';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { FormGroup, TextInput, ValidatedOptions } from '@patternfly/react-core';
import { isPasswordParameter } from '@templates/details/tabs/parameters/utils';

import { getPasswordParameterValueError, isPasswordParameterValueInvalid } from '../utils/utils';

type FieldGroupProps = {
  className?: string;
  field: TemplateParameter;
  isDisabled?: boolean;
  onChange?: (name: string, value: string) => void;
  showError?: boolean;
};

const FieldGroup: FC<FieldGroupProps> = ({
  className,
  field,
  isDisabled = false,
  onChange,
  showError,
}) => {
  const { t } = useKubevirtTranslation();
  const { description, displayName, name, required, value } = field;

  const isPasswordParameterField = isPasswordParameter(name);

  const requiredErrorMessage = showError && !value ? t('This field is required') : undefined;
  const passwordErrorMessage = isPasswordParameterValueInvalid(field, t)
    ? getPasswordParameterValueError(t, value)
    : undefined;
  const errorMessage = requiredErrorMessage ?? passwordErrorMessage;

  const validated = errorMessage ? ValidatedOptions.error : ValidatedOptions.default;

  const fieldId = `vm-customize-${name}`;

  const onFieldChange = (newValue: string): void => {
    onChange?.(name, newValue);
  };

  return (
    <FormGroup
      className={classNames('field-group', className)}
      fieldId={fieldId}
      isRequired={required}
      label={displayName || name}
    >
      {isPasswordParameterField ? (
        <FormPasswordInput
          data-test-id={fieldId}
          id={fieldId}
          isDisabled={isDisabled}
          name={name}
          onChange={(event) => onFieldChange((event.target as HTMLInputElement).value)}
          validated={validated}
          value={value}
        />
      ) : (
        <TextInput
          data-test-id={fieldId}
          id={fieldId}
          isDisabled={isDisabled}
          isRequired={required}
          name={name}
          onChange={(_event, newValue: string) => onFieldChange(newValue)}
          type="text"
          validated={validated}
          value={value}
        />
      )}
      <FormGroupHelperText validated={validated}>{errorMessage ?? description}</FormGroupHelperText>
    </FormGroup>
  );
};

export default FieldGroup;
