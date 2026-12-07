import type { FC } from 'react';
import { useState } from 'react';

import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { FormGroup, TextInput, ValidatedOptions } from '@patternfly/react-core';

import { getWinImageDownloadUrlMessages, isValidWinImageDownloadUrl } from '../utils';

import { MAX_WIN_IMAGE_DOWNLOAD_URL_LENGTH } from '../../../utils/checkupConfigConstants';

type WindowsDownloadUrlFieldProps = {
  isDisconnectedEnvironment: boolean;
  setWinImageDownloadUrl: (url: string) => void;
  winImageDownloadUrl: string;
};

const WIN_IMAGE_DOWNLOAD_URL_HELPER_ID = 'win-image-download-url-helper';

const WindowsDownloadUrlField: FC<WindowsDownloadUrlFieldProps> = ({
  isDisconnectedEnvironment,
  setWinImageDownloadUrl,
  winImageDownloadUrl,
}) => {
  const { t } = useKubevirtTranslation();
  const [isInvalid, setIsInvalid] = useState(false);

  const validated = isInvalid ? ValidatedOptions.error : ValidatedOptions.default;
  const { error, helper } = getWinImageDownloadUrlMessages(t, isDisconnectedEnvironment);
  const helperText = isInvalid ? error : helper;

  return (
    <FormGroup fieldId="win-image-download-url" label={t('Windows image download URL')}>
      <TextInput
        aria-describedby={WIN_IMAGE_DOWNLOAD_URL_HELPER_ID}
        data-test="win-image-download-url-input"
        id="win-image-download-url"
        maxLength={MAX_WIN_IMAGE_DOWNLOAD_URL_LENGTH}
        name="win-image-download-url"
        onBlur={() => setIsInvalid(!isValidWinImageDownloadUrl(winImageDownloadUrl))}
        onChange={(_event, value) => {
          setIsInvalid(false);
          setWinImageDownloadUrl(value);
        }}
        type="url"
        validated={validated}
        value={winImageDownloadUrl}
      />
      <div id={WIN_IMAGE_DOWNLOAD_URL_HELPER_ID}>
        <FormGroupHelperText validated={validated}>{helperText}</FormGroupHelperText>
      </div>
    </FormGroup>
  );
};

export default WindowsDownloadUrlField;
