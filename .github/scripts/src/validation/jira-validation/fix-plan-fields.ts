// @ai-rules:
// 1. [Constraint]: Pure (no I/O). Every model suggestion is untrusted: it is sent to Jira ONLY when it
//    matches this ticket's editmeta allowedValues (and the repo rule), else it is reported, never written.
// 2. [Constraint]: Option fields send `{ id }` when the allowed option has an id, else the name/value.

import type { JiraEditField } from '../../types/index';
import {
  MIN_STORY_POINTS,
  UNSET_JIRA_PRIORITY_NAMES,
  VALID_JIRA_SEVERITY_NAMES,
} from '../../types/index';
import type { FieldOutcome, JiraFixContext } from './fix-plan-types';

export const MAX_STORY_POINTS = 21;

type Option = NonNullable<JiraEditField['allowedValues']>[number];

const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Match a model string against an allowed option by id, value, or name (case-insensitive). */
export const findOption = (allowed: Option[] | undefined, wanted: unknown): Option | undefined =>
  typeof wanted === 'string' && wanted.trim()
    ? allowed?.find((opt) => [opt.id, opt.value, opt.name].some((v) => !!v && same(v, wanted)))
    : undefined;

const describe = (value: unknown): string =>
  typeof value === 'string' ? `"${value.slice(0, 60)}"` : (JSON.stringify(value) ?? 'nothing');

const reasonOf = (ctx: JiraFixContext, key: string): string =>
  ctx.reasoning[key] ?? 'no justification given';

const rejected = (label: string, value: unknown, why: string): FieldOutcome => ({
  manual:
    value === undefined
      ? `${label}: needs manual input (no model suggestion available)`
      : `${label}: model suggestion ${describe(value)} rejected (${why}); set it manually`,
});

export const planStoryPoints = (ctx: JiraFixContext): FieldOutcome => {
  const id = ctx.fieldIds.storyPointsFieldId;
  const value = ctx.suggestions.storyPoints;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return rejected('Story Points', value, 'not a whole number');
  }
  if (value < MIN_STORY_POINTS || value > MAX_STORY_POINTS) {
    return rejected('Story Points', value, `must be ${MIN_STORY_POINTS}-${MAX_STORY_POINTS}`);
  }
  return {
    applied: { field: 'Story Points', reason: reasonOf(ctx, 'storyPoints'), value: String(value) },
    fields: { [id as `customfield_${string}`]: value },
  };
};

export const planActivityType = (ctx: JiraFixContext): FieldOutcome => {
  const id = ctx.fieldIds.activityTypeFieldId as string;
  const value = ctx.suggestions.activityType;
  const opt = findOption(ctx.editMeta[id]?.allowedValues, value);
  if (!opt) {
    return rejected('Activity Type', value, 'not an allowed option for this ticket');
  }
  return {
    applied: {
      field: 'Activity Type',
      reason: reasonOf(ctx, 'activityType'),
      value: opt.value ?? opt.name ?? '',
    },
    fields: {
      [id as `customfield_${string}`]: opt.id ? { id: opt.id } : { value: opt.value ?? opt.name },
    },
  };
};

export const planPriority = (ctx: JiraFixContext): FieldOutcome => {
  const value = ctx.suggestions.priority;
  const opt = findOption(ctx.editMeta.priority?.allowedValues, value);
  const unset = UNSET_JIRA_PRIORITY_NAMES.some(
    (name) => typeof value === 'string' && same(name, value),
  );
  if (!opt || unset) {
    return rejected(
      'Priority',
      value,
      unset ? 'still unset' : 'not an allowed option for this ticket',
    );
  }
  return {
    applied: {
      field: 'Priority',
      reason: reasonOf(ctx, 'priority'),
      value: opt.name ?? opt.value ?? '',
    },
    fields: { priority: opt.id ? { id: opt.id } : { name: opt.name ?? opt.value ?? '' } },
  };
};

export const planSeverity = (ctx: JiraFixContext): FieldOutcome => {
  const id = ctx.fieldIds.severityFieldId as string;
  const value = ctx.suggestions.severity;
  const valid = VALID_JIRA_SEVERITY_NAMES.some(
    (name) => typeof value === 'string' && same(name, value),
  );
  const opt = valid ? findOption(ctx.editMeta[id]?.allowedValues, value) : undefined;
  if (!opt) {
    return rejected(
      'Severity',
      value,
      `must be one of ${VALID_JIRA_SEVERITY_NAMES.join('/')} and allowed here`,
    );
  }
  return {
    applied: {
      field: 'Severity',
      reason: reasonOf(ctx, 'severity'),
      value: opt.value ?? opt.name ?? '',
    },
    fields: {
      [id as `customfield_${string}`]: opt.id ? { id: opt.id } : { value: opt.value ?? opt.name },
    },
  };
};

export const planAffectsVersions = (ctx: JiraFixContext): FieldOutcome => {
  const wanted = ctx.suggestions.affectsVersions;
  const allowed: Option[] | undefined =
    ctx.editMeta.versions?.allowedValues ??
    ctx.projectVersions.filter((ver) => !ver.archived).map(({ id, name }) => ({ id, name }));
  const picked =
    Array.isArray(wanted) && wanted.length > 0 ? wanted.map((w) => findOption(allowed, w)) : [];
  if (picked.length === 0 || picked.some((opt) => !opt?.id)) {
    return rejected(
      'Affects Version/s',
      wanted,
      'every version must be a known, selectable Jira version',
    );
  }
  const opts = picked as Array<{ id: string; name?: string }>;
  return {
    applied: {
      field: 'Affects Version/s',
      reason: reasonOf(ctx, 'affectsVersions'),
      value: opts.map((o) => o.name ?? o.id).join(', '),
    },
    fields: { versions: [...new Map(opts.map((o) => [o.id, { id: o.id }])).values()] },
  };
};
