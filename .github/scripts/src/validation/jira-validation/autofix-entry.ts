// @ai-rules:
// 1. [Constraint]: Runs from default-branch code only (jira-autofix.yml); never checks out or runs PR code.
// 2. [Constraint]: Defense in depth: re-checks open PR + root OWNERS author + trusted skip-jira-check even
//    though execute.ts already gated the dispatch (workflow_dispatch can be fired by hand).
// 3. [Constraint]: The re-validation passes triggerJiraAutofix:false so this workflow can never re-dispatch itself.

import type { Octokit } from '@octokit/rest';

import { hasLabel, upsertComment } from '../../github-comments';
import {
  createOctokit,
  createStatusOctokit,
  getPullRequestFiles,
  getReleaseBranches,
} from '../../github-repo';
import { JiraClient } from '../../jira-client';
import type { GitHubConfig } from '../../types/index';
import { JIRA_BASE_URL, SKIP_LABEL } from '../../types/index';
import { requireEnv, safeErrorMessage } from '../../utils';
import { getExpectedVersionForBranch } from '../../version-compare';
import { extractTicketIds } from '../../version-parse';
import { isLabelAppliedByTrustedActor, isListedInOwners } from '../pr-path-validation/owners';
import { buildConfigFromEnv } from '../pr-validation/build-config';
import type { CursorOutcome } from './cursor-eval';
import { evaluateWithCursor } from './cursor-eval';
import { allTicketsPassed, evaluateTickets } from './evaluate';
import { executeJiraValidation } from './execute';
import { fixJiraTickets } from './fix';
import { FIX_COMMENT_MARKER, formatFixComment } from './format-fix-comment';

export type AutofixInput = {
  config: GitHubConfig;
  /** Injectable for tests. */
  evaluate?: (prompt: string) => Promise<CursorOutcome>;
  jira?: JiraClient;
  octokit?: Octokit;
  prNumber: number;
  statusOctokit?: Octokit;
};

export type AutofixOutcome = 'all-valid' | 'fixed' | 'no-change' | 'skipped';

export const runJiraAutofix = async (input: AutofixInput): Promise<AutofixOutcome> => {
  const { config, prNumber } = input;
  const { owner, repo } = config;
  const octokit = input.octokit ?? createOctokit(config);
  const statusOctokit = input.statusOctokit ?? createStatusOctokit(config);

  const { data: pull } = await octokit.pulls.get({ owner, pull_number: prNumber, repo });
  const author = pull.user?.login ?? '';
  if (pull.state !== 'open') {
    console.log(`PR #${prNumber} is ${pull.state} -- skipping Jira autofix.`);
    return 'skipped';
  }
  if (!author || !(await isListedInOwners(statusOctokit, owner, repo, author, 'OWNERS'))) {
    console.log('PR author is not a root OWNERS approver -- skipping Jira autofix.');
    return 'skipped';
  }
  if (
    (await hasLabel(octokit, owner, repo, prNumber, SKIP_LABEL)) &&
    (await isLabelAppliedByTrustedActor(statusOctokit, owner, repo, prNumber, SKIP_LABEL))
  ) {
    console.log(`"${SKIP_LABEL}" applied by a trusted actor -- skipping Jira autofix.`);
    return 'skipped';
  }

  const ticketIds = extractTicketIds(pull.title);
  if (ticketIds.length === 0) {
    console.log('No CNV ticket ID in the PR title -- nothing to fix.');
    return 'skipped';
  }
  const baseBranch = pull.base.ref;
  const expectedVersion = getExpectedVersionForBranch(
    baseBranch,
    await getReleaseBranches(octokit, owner, repo),
  );
  const jira =
    input.jira ??
    new JiraClient({ baseUrl: JIRA_BASE_URL, projectKey: 'CNV', token: requireEnv('JIRA_TOKEN') });

  const tickets = await evaluateTickets(jira, ticketIds, expectedVersion, baseBranch);
  if (allTicketsPassed(tickets)) {
    console.log('All Jira tickets already pass validation -- no Cursor call, no Jira write.');
    return 'all-valid';
  }

  const files = await getPullRequestFiles(octokit, owner, repo, prNumber);
  const pr = { baseBranch, body: pull.body ?? '', expectedVersion, files, title: pull.title };
  const result = await fixJiraTickets(
    {
      evaluate: input.evaluate ?? ((prompt) => evaluateWithCursor(prompt)),
      expectedVersion,
      jira,
      pr,
    },
    tickets,
  );
  const comment = formatFixComment(result);
  if (comment) {
    await upsertComment(octokit, owner, repo, prNumber, FIX_COMMENT_MARKER, comment);
  }
  if (!result.anyUpdated) {
    return 'no-change';
  }

  // Refresh <!-- jira-validation --> and do-not-merge/jira-invalid. It throws when tickets still fail.
  await executeJiraValidation({
    baseBranch,
    config,
    headSha: pull.head.sha,
    octokit,
    prAuthor: author,
    prNumber,
    prTitle: pull.title,
    statusOctokit,
    triggerJiraAutofix: false,
  }).catch((err) => console.log(`Post-fix Jira validation: ${safeErrorMessage(err)}`));
  return 'fixed';
};

if (require.main === module) {
  void runJiraAutofix({
    config: buildConfigFromEnv(),
    prNumber: parseInt(requireEnv('PR_NUMBER'), 10),
  }).catch((err) => {
    console.error(safeErrorMessage(err));
    process.exit(1);
  });
}
