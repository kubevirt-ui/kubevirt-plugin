import type { Octokit } from '@octokit/rest';

import { dispatchWorkflow } from '../../shared/dispatch';
import type { GitHubConfig, ValidationCheck } from '../../types/index';
import { safeErrorMessage } from '../../utils';
import { isListedInOwners } from '../pr-path-validation/owners';

export const JIRA_AUTOFIX_WORKFLOW = 'jira-autofix.yml';

/**
 * Loop guard for pr-validation: adding/removing do-not-merge/jira-invalid fires labeled/unlabeled runs,
 * which must never start another autofix.
 */
export const shouldTriggerJiraAutofix = (eventAction: string | undefined): boolean =>
  eventAction !== 'labeled' && eventAction !== 'unlabeled';

type DispatchInput = {
  allChecks: Map<string, ValidationCheck[]>;
  config: GitHubConfig;
  prAuthor?: string;
  prNumber: number;
  /** Token that may call actions.createWorkflowDispatch (the ambient GITHUB_TOKEN has actions: write). */
  statusOctokit: Octokit;
  triggerJiraAutofix?: boolean;
};

/** A ticket that exists but fails a check can be fixed; "could not fetch" cannot. */
const hasFixableFailure = (allChecks: Map<string, ValidationCheck[]>): boolean =>
  [...allChecks.values()].some((checks) =>
    checks.some((check) => !check.passed && check.name !== 'Ticket Exists'),
  );

/**
 * After a Jira validation failure, start jira-autofix.yml for a root-OWNERS PR author. Only when the
 * caller opted in (never for label events or the autofix workflow's own re-validation). Never throws:
 * a dispatch problem must not fail validation. Returns whether a dispatch was made.
 */
export const maybeDispatchJiraAutofix = async (input: DispatchInput): Promise<boolean> => {
  const { allChecks, config, prAuthor, prNumber, statusOctokit, triggerJiraAutofix } = input;
  if (triggerJiraAutofix !== true || !prAuthor || !hasFixableFailure(allChecks)) {
    return false;
  }
  try {
    const trusted = await isListedInOwners(
      statusOctokit,
      config.owner,
      config.repo,
      prAuthor,
      'OWNERS',
    );
    if (!trusted) {
      console.log('PR author is not a root OWNERS approver -- not dispatching Jira autofix.');
      return false;
    }
    await dispatchWorkflow(statusOctokit, {
      inputs: { pr_number: String(prNumber) },
      owner: config.owner,
      ref: 'main',
      repo: config.repo,
      workflowId: JIRA_AUTOFIX_WORKFLOW,
    });
    console.log(`Dispatched ${JIRA_AUTOFIX_WORKFLOW} for PR #${prNumber}.`);
    return true;
  } catch (err) {
    console.warn(
      `Could not dispatch ${JIRA_AUTOFIX_WORKFLOW} (validation unaffected): ${safeErrorMessage(err)}`,
    );
    return false;
  }
};
