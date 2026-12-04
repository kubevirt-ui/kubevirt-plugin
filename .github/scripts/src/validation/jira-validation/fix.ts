// @ai-rules:
// 1. [Constraint]: Callers pass tickets already evaluated by the real validateTicket(); only FAILING tickets are
//    touched. Only tickets from the PR title (never parent Epics or linked issues); at most ONE PUT per ticket.
// 2. [Constraint]: Cursor only sees the prompt built here. Jira writes go through planJiraFixes (schema-validated).
// 4. [Gotcha]: Per-ticket errors (editmeta, 400/403) are captured in the result, never thrown to other tickets.

import type { JiraClient } from '../../jira-client';
import type { JiraVersion } from '../../types/index';
import { JIRA_PROJECT_KEY } from '../../types/index';
import { safeErrorMessage } from '../../utils';
import type { CursorOutcome, TicketEvaluation } from './cursor-eval';
import type { PrContext } from './cursor-prompt';
import { buildEvalPrompt } from './cursor-prompt';
import type { EvaluatedTicket } from './evaluate';
import { planJiraFixes } from './fix-plan';
import type { AppliedField } from './fix-plan-types';

type FixClient = Pick<
  JiraClient,
  'discoverCustomFields' | 'getEditMeta' | 'getProjectVersions' | 'updateIssue'
>;

export type TicketFixResult = {
  applied: AppliedField[];
  /** Why there is no model evaluation (no key, CLI outage, bad output); null when it ran. */
  cursorError: null | string;
  error: null | string;
  evaluation: null | TicketEvaluation;
  /** Jira issue type (Epic, Bug, Story, Sub-task, ...). */
  issueType: string;
  key: string;
  manual: string[];
  /** True when the model judged the ticket not to match the PR: no Jira write is made for it. */
  mismatch: boolean;
  updated: boolean;
};

export type JiraFixResult = { anyUpdated: boolean; model: string; tickets: TicketFixResult[] };

export type FixDeps = {
  evaluate: (prompt: string) => Promise<CursorOutcome>;
  expectedVersion: null | string;
  jira: FixClient;
  pr: PrContext;
};

const NEEDS_VERSIONS = ['Fix Version', 'Affects Version/s'];

/** Evaluate + fix every failing, fetched ticket; passing tickets cause no Cursor call and no Jira write. */
export const fixJiraTickets = async (
  deps: FixDeps,
  tickets: Map<string, EvaluatedTicket>,
): Promise<JiraFixResult> => {
  const { evaluate, expectedVersion, jira, pr } = deps;
  const results: TicketFixResult[] = [];
  let model = '';
  // Loaded lazily, at most once, and only when a version field failed; a failure degrades to "no pick".
  let versions: JiraVersion[] | null = null;
  const loadVersions = async (): Promise<JiraVersion[]> => {
    versions ??= await jira.getProjectVersions(JIRA_PROJECT_KEY).catch((): JiraVersion[] => []);
    return versions;
  };

  for (const [key, { checks, issue }] of tickets) {
    if (!issue || checks.every((check) => check.passed)) {
      continue;
    }
    const result: TicketFixResult = {
      applied: [],
      cursorError: null,
      error: null,
      evaluation: null,
      issueType: issue.fields.issuetype?.name ?? 'issue',
      key,
      manual: [],
      mismatch: false,
      updated: false,
    };
    try {
      const [editMeta, fieldIds] = await Promise.all([
        jira.getEditMeta(key),
        jira.discoverCustomFields(),
      ]);
      const projectVersions = checks.some((c) => !c.passed && NEEDS_VERSIONS.includes(c.name))
        ? await loadVersions()
        : [];
      const outcome = await evaluate(
        buildEvalPrompt({ checks, editMeta, fieldIds, issue, pr, projectVersions }),
      );
      model = outcome.model;
      if (outcome.status === 'ok') {
        result.evaluation = outcome.evaluation.ticketEvaluation;
      } else {
        result.cursorError = `${outcome.status}: ${outcome.detail}`;
      }
      if (outcome.status === 'ok' && !outcome.evaluation.ticketEvaluation.matchesPr) {
        // Never edit a ticket that does not describe this PR; the author should link the right one.
        result.mismatch = true;
        result.manual = checks.filter((c) => !c.passed).map((c) => `${c.name}: ${c.message}`);
        results.push(result);
        continue;
      }
      const plan = planJiraFixes(checks, {
        baseBranch: pr.baseBranch,
        editMeta,
        expectedVersion,
        fieldIds,
        issue,
        projectVersions,
        reasoning: outcome.status === 'ok' ? outcome.evaluation.reasoning : {},
        suggestions: outcome.status === 'ok' ? outcome.evaluation.fieldUpdates : {},
      });
      result.manual = plan.manual;
      if (plan.payload) {
        await jira.updateIssue(key, plan.payload);
        result.applied = plan.applied;
        result.updated = true;
      }
    } catch (err) {
      result.error = safeErrorMessage(err);
    }
    results.push(result);
  }

  return { anyUpdated: results.some((result) => result.updated), model, tickets: results };
};
