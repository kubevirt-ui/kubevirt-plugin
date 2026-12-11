import type { JiraClient } from '../../jira-client';
import type { JiraIssue, ValidationCheck } from '../../types/index';
import { safeErrorMessage } from '../../utils';
import { validateTicket } from './validation-checks';

export type EvaluatedTicket = {
  checks: ValidationCheck[];
  /** null when the ticket could not be fetched (nothing to fix; the failure is in `checks`). */
  issue: JiraIssue | null;
};

/** Fetch + validate each ticket with the real validateTicket() -- the single source of truth. */
export const evaluateTickets = async (
  jira: JiraClient,
  ticketIds: string[],
  expectedVersion: null | string,
  baseBranch: string,
): Promise<Map<string, EvaluatedTicket>> => {
  const results = new Map<string, EvaluatedTicket>();
  for (const key of ticketIds) {
    try {
      const issue = await jira.getIssue(key);
      results.set(key, {
        checks: await validateTicket(jira, issue, expectedVersion, baseBranch),
        issue,
      });
    } catch (err) {
      results.set(key, {
        checks: [
          {
            message: `Could not fetch ticket: ${safeErrorMessage(err)}`,
            name: 'Ticket Exists',
            passed: false,
          },
        ],
        issue: null,
      });
    }
  }
  return results;
};

export const allTicketsPassed = (results: Map<string, EvaluatedTicket>): boolean =>
  [...results.values()].every(({ checks }) => checks.every((check) => check.passed));
