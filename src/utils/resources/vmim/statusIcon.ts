import { type ComponentType } from 'react';

import { GreenRunningIcon } from '@kubevirt-utils/icons/GreenRunningIcon';
import {
  GreenCheckCircleIcon,
  RedExclamationCircleIcon,
} from '@openshift-console/dynamic-plugin-sdk';
import {
  InProgressIcon,
  OutlinedClockIcon,
  PausedIcon,
  UnknownIcon,
} from '@patternfly/react-icons';

import { vmimStatuses } from './statuses';

const iconMapper: Record<string, ComponentType> = {
  [vmimStatuses.Failed]: RedExclamationCircleIcon,
  [vmimStatuses.Paused]: PausedIcon,
  [vmimStatuses.Pending]: OutlinedClockIcon,
  [vmimStatuses.PreparingTarget]: InProgressIcon,
  [vmimStatuses.Running]: GreenRunningIcon,
  [vmimStatuses.Scheduled]: OutlinedClockIcon,
  [vmimStatuses.Scheduling]: OutlinedClockIcon,
  [vmimStatuses.Succeeded]: GreenCheckCircleIcon,
  [vmimStatuses.Synchronizing]: InProgressIcon,
  [vmimStatuses.TargetReady]: InProgressIcon,
  [vmimStatuses.WaitingForSync]: InProgressIcon,
};

const iconMapperByLowerPhase = Object.fromEntries(
  Object.entries(iconMapper).map(([phase, icon]) => [phase.toLowerCase(), icon]),
) as Record<string, ComponentType>;

/**
 * Returns the canonical PascalCase VMIM phase for a metric or API phase string.
 * Metric labels are lowercase (e.g. "succeeded"); the API uses PascalCase ("Succeeded").
 */
export const getCanonicalMigrationPhase = (phase: string): string => {
  if (!phase) {
    return phase;
  }
  const match = Object.values(vmimStatuses).find(
    (status) => status?.toLowerCase() === phase.toLowerCase(),
  );
  return match ?? phase;
};

/** Maps a VirtualMachineInstanceMigration phase to a status icon. */
export const getStatusIcon = (phase: string): ComponentType => {
  if (!phase) {
    return UnknownIcon;
  }
  return iconMapperByLowerPhase[phase.toLowerCase()] ?? UnknownIcon;
};
