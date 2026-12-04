import type {
  DiscoveredFields,
  JiraEditMeta,
  JiraIssue,
  JiraUpdateIssuePayload,
  JiraVersion,
} from '../../types/index';

/** Raw model suggestions. Values are untrusted `unknown`; the planner validates every one. */
export type FieldSuggestions = {
  activityType?: unknown;
  affectsVersions?: unknown;
  priority?: unknown;
  severity?: unknown;
  storyPoints?: unknown;
};

export type AppliedField = { field: string; reason: string; value: string };

export type JiraFixPlan = {
  applied: AppliedField[];
  /** Failing checks that were NOT written (non-editable, rejected suggestion, needs a person). */
  manual: string[];
  /** PUT body; null when nothing can be safely written. */
  payload: JiraUpdateIssuePayload | null;
};

export type JiraFixContext = {
  baseBranch: string;
  /** Per-ticket editmeta: what this issue type/screen lets us edit, with allowed values. */
  editMeta: JiraEditMeta;
  expectedVersion: null | string;
  fieldIds: DiscoveredFields;
  issue: JiraIssue;
  projectVersions: JiraVersion[];
  /** Model per-field justification, keyed by suggestion name (`storyPoints`, ...). */
  reasoning: Record<string, string>;
  suggestions: FieldSuggestions;
};

/** One field's decision: a payload fragment + what was applied, or why it was skipped. */
export type FieldOutcome =
  | {
      applied: AppliedField;
      fields?: JiraUpdateIssuePayload['fields'];
      update?: JiraUpdateIssuePayload['update'];
    }
  | { manual: string };
