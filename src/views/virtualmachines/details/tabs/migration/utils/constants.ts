import { MS_PER_DAY } from '@kubevirt-utils/components/Charts/utils/utils';

// Prometheus metrics backing the VM migration history table (CNV-95598)
export const MIGRATION_INFO_METRIC = 'kubevirt_vmi_migration_info';
export const MIGRATION_START_TIME_METRIC = 'kubevirt_vmi_migration_start_time_seconds';
export const MIGRATION_END_TIME_METRIC = 'kubevirt_vmi_migration_end_time_seconds';

// Label keys on kubevirt_vmi_migration_info.
export const MIGRATION_INFO_LABELS = {
  migrationName: 'migration_name',
  phase: 'phase',
  reason: 'reason',
  result: 'result',
  sourceNode: 'source_node',
  targetNode: 'target_node',
  trigger: 'trigger',
  vmi: 'vmi',
};

export const MIGRATION_TIME_MIGRATION_NAME_LABEL = 'migration_name';

// Possible values of the `trigger` label on kubevirt_vmi_migration_info.
export const MIGRATION_TRIGGER = {
  evacuation: 'evacuation',
  user: 'user',
  workloadUpdate: 'workload_update',
} as const;

// Default history window: 14 days
export const MIGRATION_HISTORY_TIMESPAN = 14 * MS_PER_DAY;

export const MIGRATION_HISTORY_COLUMN_KEYS = {
  duration: 'duration',
  failure: 'failure',
  sourceNode: 'source-node',
  started: 'started',
  status: 'status',
  targetNode: 'target-node',
  trigger: 'trigger',
};

// Raw `reason` label value meaning "no failure".
export const MIGRATION_REASON_NONE = 'none';
