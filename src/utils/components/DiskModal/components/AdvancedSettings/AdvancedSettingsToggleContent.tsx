import React, { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { RedExclamationCircleIcon } from '@openshift-console/dynamic-plugin-sdk';
import { Split, SplitItem } from '@patternfly/react-core';

type AdvancedSettingsToggleContentProps = {
  hasError: boolean;
  isExpanded: boolean;
};

const AdvancedSettingsToggleContent: FC<AdvancedSettingsToggleContentProps> = ({
  hasError,
  isExpanded,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <Split hasGutter>
      <SplitItem>{t('Advanced settings')}</SplitItem>
      {!isExpanded && hasError && (
        <SplitItem>
          <RedExclamationCircleIcon />
        </SplitItem>
      )}
    </Split>
  );
};

export default AdvancedSettingsToggleContent;
