import { type FC } from 'react';
import { Trans } from 'react-i18next';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Button, ButtonVariant } from '@patternfly/react-core';

type ComputeMigrationStartedToastContentProps = {
  onOpen: () => void;
};

const ComputeMigrationStartedToastContent: FC<ComputeMigrationStartedToastContentProps> = ({
  onOpen,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <Trans t={t}>
      Click{' '}
      <Button
        data-test="compute-migration-started-link"
        isInline
        onClick={onOpen}
        variant={ButtonVariant.link}
      >
        {t('Compute migrations')}
      </Button>{' '}
      to track progress.
    </Trans>
  );
};

export default ComputeMigrationStartedToastContent;
