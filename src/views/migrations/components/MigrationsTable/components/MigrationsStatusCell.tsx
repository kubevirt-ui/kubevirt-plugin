import { type FC } from 'react';

import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getMigrationPhase } from '@kubevirt-utils/resources/vmim/selectors';
import { vmimStatuses } from '@kubevirt-utils/resources/vmim/statuses';
import { getStatusIcon } from '@kubevirt-utils/resources/vmim/statusIcon';
import { GenericStatus } from '@openshift-console/dynamic-plugin-sdk';
import { Tooltip } from '@patternfly/react-core';

import { type MigrationTableDataLayout } from '../utils/utils';
import MigrationFailedStatusPopover from './MigrationFailedStatusPopover';
import MigrationFailedStatusTrigger from './MigrationFailedStatusTrigger';

type MigrationsStatusCellProps = {
  row: MigrationTableDataLayout;
};

export const MigrationsStatusCell: FC<MigrationsStatusCellProps> = ({ row }) => {
  const { vmim, vmiObj } = row;
  const migrationPhase = getMigrationPhase(vmim);
  const StatusIcon = getStatusIcon(migrationPhase ?? '');

  if (migrationPhase === vmimStatuses.Failed) {
    return (
      <MigrationFailedStatusPopover row={row}>
        <MigrationFailedStatusTrigger
          data-test={`migration-status-${getName(vmim)}`}
          label={migrationPhase}
          statusIcon={StatusIcon}
        />
      </MigrationFailedStatusPopover>
    );
  }

  const showTooltip = migrationPhase === vmimStatuses.Succeeded;
  const endTimestamp = vmiObj?.status?.migrationState?.endTimestamp;
  const timestampSuffix = endTimestamp ? ` ${endTimestamp}` : '';
  const tooltipContent = `${migrationPhase}${timestampSuffix}`;

  return (
    <span data-test={`migration-status-${getName(vmim)}`}>
      <Tooltip content={tooltipContent} hidden={!showTooltip}>
        <span tabIndex={showTooltip ? 0 : undefined}>
          <GenericStatus Icon={StatusIcon} title={migrationPhase} />
        </span>
      </Tooltip>
    </span>
  );
};
