import { type FC } from 'react';

import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { FormGroup, TextInput, ValidatedOptions } from '@patternfly/react-core';

import { SOURCE_TYPES, type SourceOptionsIds } from '../../utils/constants';

type SelectSourceURLFieldsProps = {
  containerImage?: string;
  httpSourceHelperText?: string;
  httpURL?: string;
  onContainerChange: (newContainerURL: string) => void;
  onURLChange: (newUrl: string) => void;
  selectedSourceType: SourceOptionsIds;
};

export const SelectSourceURLFields: FC<SelectSourceURLFieldsProps> = ({
  containerImage,
  httpSourceHelperText,
  httpURL,
  onContainerChange,
  onURLChange,
  selectedSourceType,
}) => {
  const { t } = useKubevirtTranslation();

  if (selectedSourceType === SOURCE_TYPES.registrySource) {
    return (
      <FormGroup
        className="disk-source-form-group"
        fieldId={`disk-source-required-${selectedSourceType}`}
        isRequired
        label={t('Container image')}
      >
        <TextInput
          aria-label={t('Container image')}
          onChange={(_event, newContainerURL) => onContainerChange(newContainerURL)}
          type="text"
          value={containerImage}
        />
        <FormGroupHelperText>
          {t('Example: {{exampleURL}}', {
            exampleURL: 'quay.io/containerdisks/fedora:latest',
          })}
        </FormGroupHelperText>
      </FormGroup>
    );
  }

  if (selectedSourceType === SOURCE_TYPES.httpSource) {
    return (
      <FormGroup
        className="disk-source-form-group"
        fieldId={`disk-source-required-${selectedSourceType}`}
        isRequired
        label={t('Image URL')}
      >
        <TextInput
          aria-label={t('Image URL')}
          onChange={(_event, newUrl) => onURLChange(newUrl)}
          type="text"
          validated={!httpURL ? ValidatedOptions.error : ValidatedOptions.default}
          value={httpURL}
        />
        <FormGroupHelperText>{httpSourceHelperText}</FormGroupHelperText>
      </FormGroup>
    );
  }

  return null;
};
