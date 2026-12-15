import type { FC } from 'react';
import { useController } from 'react-hook-form';

import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import { useDeferredFieldError } from '@kubevirt-utils/hooks/useDeferredFieldError';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { FormGroup, TextInput } from '@patternfly/react-core';

import { useBootableVolumeWizardForm } from '../../../form/BootableVolumeWizardFormProvider';

const VolumeNameInput: FC = () => {
  const { t } = useKubevirtTranslation();
  const { control } = useBootableVolumeWizardForm();
  const {
    field,
    fieldState: { error },
  } = useController({ control, name: 'projectAndVolume.volumeName' });

  const { errorText, onValueChange, revealError, validated } = useDeferredFieldError(
    error?.message,
  );

  return (
    <FormGroup fieldId="volume-name" isRequired label={t('Volume name')}>
      <TextInput
        data-test="volume-name"
        id="volume-name"
        {...field}
        onBlur={() => {
          field.onBlur();
          revealError();
        }}
        onChange={(_event, value) => {
          onValueChange();
          field.onChange(value);
        }}
        type="text"
        validated={validated}
        value={field.value ?? ''}
      />
      {errorText && <FormGroupHelperText validated={validated}>{errorText}</FormGroupHelperText>}
    </FormGroup>
  );
};

export default VolumeNameInput;
