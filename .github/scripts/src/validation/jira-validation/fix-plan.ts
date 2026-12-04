// @ai-rules:
// 1. [Constraint]: Pure (no I/O). Fixes derive ONLY from failing validateTicket() checks AND fields present
//    in this ticket's editmeta; never re-implement the validation rules here.
// 2. [Constraint]: Component / Fix Version are deterministic (never model-chosen). An existing or multiple
//    Fix Version is never overwritten. Model suggestions go through fix-plan-fields.ts validators.
// 3. [Gotcha]: A failing field absent from editmeta is reported (manual), never sent -- Jira would 400.

import type { JiraUpdateIssuePayload, JiraVersion, ValidationCheck } from '../../types/index';
import { REQUIRED_COMPONENT } from '../../types/index';
import { extractVersionNumber } from '../../version-parse';
import {
  planActivityType,
  planAffectsVersions,
  planPriority,
  planSeverity,
  planStoryPoints,
} from './fix-plan-fields';
import type { FieldOutcome, JiraFixContext, JiraFixPlan } from './fix-plan-types';

export type { JiraFixContext, JiraFixPlan } from './fix-plan-types';

const isZStream = (version: JiraVersion): boolean => /\.z\b/i.test(version.name);

/**
 * The single unambiguous Fix Version for a base branch, or null (missing/ambiguous).
 * `main` -> the unreleased `CNV vX.Y.0` of the next release; `release-X.Y` -> `CNV vX.Y.z`.
 */
export const pickFixVersion = (
  baseBranch: string,
  expectedVersion: null | string,
  versions: JiraVersion[],
): JiraVersion | null => {
  if (!expectedVersion) {
    return null;
  }
  const open = versions.filter(
    (version) => !version.archived && extractVersionNumber(version.name) === expectedVersion,
  );
  let pool: JiraVersion[] = [];
  if (baseBranch === 'main') {
    pool = open.filter((version) => !version.released && !isZStream(version));
  } else if (/^release-\d+\.\d+$/.test(baseBranch)) {
    pool = open.filter(isZStream);
  }
  return pool.length === 1 ? (pool[0] ?? null) : null;
};

const planFixVersion = (ctx: JiraFixContext): FieldOutcome => {
  const picked = pickFixVersion(ctx.baseBranch, ctx.expectedVersion, ctx.projectVersions);
  if (!picked) {
    return {
      manual: 'Fix Version: no single unambiguous Jira version for this branch; set it manually',
    };
  }
  return {
    applied: {
      field: 'Fix Version',
      reason: `deterministic pick for \`${ctx.baseBranch}\``,
      value: picked.name,
    },
    fields: { fixVersions: [{ id: picked.id }] },
  };
};

const planComponent = (): FieldOutcome => ({
  applied: {
    field: 'Component',
    reason: 'required for every PR ticket',
    value: REQUIRED_COMPONENT,
  },
  update: { components: [{ add: { name: REQUIRED_COMPONENT } }] },
});

type Rule = {
  editableId: (ctx: JiraFixContext) => null | string | undefined;
  plan: (ctx: JiraFixContext) => FieldOutcome;
};

const RULES: Record<string, Rule> = {
  'Activity Type': { editableId: (c) => c.fieldIds.activityTypeFieldId, plan: planActivityType },
  'Affects Version/s': { editableId: () => 'versions', plan: planAffectsVersions },
  Component: { editableId: () => 'components', plan: planComponent },
  'Fix Version': { editableId: () => 'fixVersions', plan: planFixVersion },
  Priority: { editableId: () => 'priority', plan: planPriority },
  Severity: { editableId: (c) => c.fieldIds.severityFieldId, plan: planSeverity },
  'Story Points': { editableId: (c) => c.fieldIds.storyPointsFieldId, plan: planStoryPoints },
};

const planCheck = (check: ValidationCheck, ctx: JiraFixContext): FieldOutcome => {
  const type = ctx.issue.fields.issuetype?.name ?? 'issue';
  const rule = RULES[check.name];
  if (!rule) {
    return { manual: `${check.name}: ${check.message}` };
  }
  if (check.name === 'Fix Version' && ctx.issue.fields.fixVersions.length > 0) {
    return {
      manual: `Fix Version: ${check.message} (an existing Fix Version is never overwritten)`,
    };
  }
  const id = rule.editableId(ctx);
  if (!id || !(id in ctx.editMeta)) {
    return {
      manual: `${check.name}: not editable on this ${type}; set it manually (${check.message})`,
    };
  }
  return rule.plan(ctx);
};

/** Plan schema-validated fixes for the checks validateTicket() reported as failed. */
export const planJiraFixes = (checks: ValidationCheck[], ctx: JiraFixContext): JiraFixPlan => {
  const plan: JiraFixPlan = { applied: [], manual: [], payload: null };
  const payload: JiraUpdateIssuePayload = {};
  for (const check of checks.filter((item) => !item.passed)) {
    const outcome = planCheck(check, ctx);
    if ('manual' in outcome) {
      plan.manual.push(outcome.manual);
      continue;
    }
    plan.applied.push(outcome.applied);
    payload.fields = { ...payload.fields, ...outcome.fields };
    payload.update = { ...payload.update, ...outcome.update };
  }
  if (plan.applied.length > 0) {
    plan.payload = {
      ...(payload.fields && Object.keys(payload.fields).length ? { fields: payload.fields } : {}),
      ...(payload.update && Object.keys(payload.update).length ? { update: payload.update } : {}),
    };
  }
  return plan;
};
