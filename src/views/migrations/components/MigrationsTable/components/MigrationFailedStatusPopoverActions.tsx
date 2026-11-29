import { type FC } from 'react';
import { Link } from 'react-router';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Button, ButtonVariant, Flex, Tooltip } from '@patternfly/react-core';

type MigrationFailedStatusPopoverActionsProps = {
  diagnosticsTo?: string;
  isRerunDisabled: boolean;
  onRerun: () => void;
  rerunDisabledTooltip: string;
};

const MigrationFailedStatusPopoverActions: FC<MigrationFailedStatusPopoverActionsProps> = ({
  diagnosticsTo,
  isRerunDisabled,
  onRerun,
  rerunDisabledTooltip,
}) => {
  const { t } = useKubevirtTranslation();

  const rerunButton = (
    <Button
      data-test="migrations-failed-rerun-migration"
      isDisabled={isRerunDisabled}
      isInline
      onClick={onRerun}
      variant={ButtonVariant.link}
    >
      {t('Re-run migration')}
    </Button>
  );

  return (
    <Flex spaceItems={{ default: 'spaceItemsMd' }}>
      {diagnosticsTo && (
        <Link data-test="migrations-failed-view-diagnostics" to={diagnosticsTo}>
          {t('View diagnostics')}
        </Link>
      )}
      {isRerunDisabled ? (
        <Tooltip content={rerunDisabledTooltip}>
          <span>{rerunButton}</span>
        </Tooltip>
      ) : (
        rerunButton
      )}
    </Flex>
  );
};

export default MigrationFailedStatusPopoverActions;
