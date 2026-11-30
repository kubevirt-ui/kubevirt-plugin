import { type ComponentType, createElement, type FC } from 'react';

import { Button, ButtonVariant } from '@patternfly/react-core';

import './MigrationFailedStatusTrigger.scss';

type MigrationFailedStatusTriggerProps = {
  'data-test'?: string;
  label: string;
  statusIcon: ComponentType;
};

const MigrationFailedStatusTrigger: FC<MigrationFailedStatusTriggerProps> = ({
  'data-test': dataTest,
  label,
  statusIcon,
}) => (
  <Button
    className="migrations-failed-status-trigger"
    data-test={dataTest}
    icon={createElement(statusIcon)}
    isInline
    type="button"
    variant={ButtonVariant.link}
  >
    <span className="migrations-failed-status-trigger__label">{label}</span>
  </Button>
);

export default MigrationFailedStatusTrigger;
