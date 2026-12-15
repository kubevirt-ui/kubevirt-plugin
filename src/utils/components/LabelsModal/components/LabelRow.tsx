import { type FC, useMemo } from 'react';

import { useDeferredFieldError } from '@kubevirt-utils/hooks/useDeferredFieldError';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { validateLabelEntry } from '@kubevirt-utils/utils/labelValidation/labelValidation';
import {
  Button,
  ButtonVariant,
  GridItem,
  HelperText,
  HelperTextItem,
  TextInput,
} from '@patternfly/react-core';
import { MinusCircleIcon } from '@patternfly/react-icons';

import LabelKeyInput from './LabelKeyInput';

type LabelRowProps = {
  allowSystemKeys?: boolean;
  autoAppliedKeys?: Set<string>;
  existingKeys: string[];
  initialKeys?: Set<string>;
  isKeyProtected?: boolean;
  isValueProtected?: boolean;
  label: { key: string; value: string };
  onChange: (label: { key: string; value: string }) => void;
  onDelete: () => void;
};

const LabelRow: FC<LabelRowProps> = ({
  allowSystemKeys = false,
  autoAppliedKeys,
  existingKeys,
  initialKeys,
  isKeyProtected,
  isValueProtected,
  label,
  onChange,
  onDelete,
}) => {
  const { t } = useKubevirtTranslation();

  const error = useMemo(
    () =>
      validateLabelEntry(
        label.key,
        label.value,
        t,
        initialKeys,
        existingKeys,
        autoAppliedKeys,
        allowSystemKeys,
      ),
    [label.key, label.value, t, initialKeys, existingKeys, autoAppliedKeys, allowSystemKeys],
  );

  const { errorText, onValueChange, revealError, validated } = useDeferredFieldError(error);

  return (
    <>
      <GridItem span={5}>
        {isKeyProtected ? (
          <TextInput
            aria-label={t('Label key')}
            data-test="label-key-input-protected"
            isDisabled
            value={label.key}
          />
        ) : (
          <LabelKeyInput
            existingKeys={existingKeys}
            onBlur={revealError}
            onChange={(newKey) => {
              onValueChange();
              onChange({ ...label, key: newKey });
            }}
            value={label.key}
          />
        )}
      </GridItem>
      <GridItem span={5}>
        <TextInput
          aria-label={t('label value')}
          isDisabled={isValueProtected}
          onBlur={revealError}
          onChange={(_event, newValue) => {
            onValueChange();
            onChange({ ...label, value: newValue });
          }}
          placeholder={t('Value')}
          type="text"
          validated={validated}
          value={label.value}
        />
      </GridItem>
      <GridItem span={2}>
        <Button
          aria-label={t('Remove label')}
          data-test={`delete-label-row-${label.key}`}
          icon={<MinusCircleIcon />}
          isDisabled={isKeyProtected}
          onClick={onDelete}
          variant={ButtonVariant.plain}
        />
      </GridItem>
      {errorText && (
        <GridItem span={12}>
          <HelperText data-test="label-row-error">
            <HelperTextItem variant="error">{errorText}</HelperTextItem>
          </HelperText>
        </GridItem>
      )}
    </>
  );
};

export default LabelRow;
