import { type Octokit } from '@octokit/rest';

import { deleteCommentByMarker, findCommentByMarker, upsertComment } from '../../github-comments';
import { createOctokit, createStatusOctokit } from '../../github-repo';
import type { GitHubConfig } from '../../types/index';
import { COMMAND_FAILURE_SUMMARY_MARKER, VALIDATION_COMMENT_MARKER } from '../../types/index';
import {
  requireEnv,
  resolveApprovalReviewToken,
  resolveLabelWriteToken,
  safeErrorMessage,
} from '../../utils';
import { AI_CONFIG_EVENT_ACTIONS } from '../ai-config-validation/constants';
import { executeJiraValidation } from '../jira-validation/execute';
import { HandledValidationError } from '../pr-path-validation/errors';
import {
  executeAiConfigValidation,
  executeCiScriptsValidation,
  executeI18nValidation,
} from '../pr-path-validation/execute';
import type { ApprovalContext } from './approve';
import {
  applyApprove,
  approveAiConfig,
  approveCiScripts,
  approveI18n,
  cancelApprove,
} from './approve';
import { applyHold, cancelHold } from './hold';
import type { ReviewContext } from './lgtm';
import { applyLgtm, cancelLgtm } from './lgtm';
import { parseCommand } from './parse-command';
import type { CommandHandlers, CommandOutcome } from './process';
import { processCommands, reportCommandFailure } from './process';
import { applySkipJiraCheck } from './skip-jira';

export const main = async (): Promise<void> => {
  const commands = parseCommand(requireEnv('COMMENT_BODY'));

  const config: GitHubConfig = {
    owner: requireEnv('REPO_OWNER'),
    repo: requireEnv('REPO_NAME'),
    statusToken: process.env.STATUS_GITHUB_TOKEN,
    // Bot token (not GITHUB_TOKEN): labels/comments here must be attributed
    // to the bot identity so they re-trigger auto-merge.yml. See
    // resolveLabelWriteToken's docstring.
    token: resolveLabelWriteToken(),
  };

  const prNumber = parseInt(requireEnv('PR_NUMBER'), 10);
  const prTitle = requireEnv('PR_TITLE');
  const baseBranch = requireEnv('BASE_BRANCH');
  const headSha = process.env.PR_HEAD_SHA;
  const author = requireEnv('COMMENT_AUTHOR');
  const commentId = parseInt(requireEnv('COMMENT_ID'), 10);
  const prAuthor = requireEnv('PR_AUTHOR');

  // BOT_TOKEN: all label/comment/reaction writes (+ same token in /clone).
  const labelOctokit = createOctokit(config);
  // APPROVAL_BOT_TOKEN: GitHub APPROVE review only (see ensureBotApprovingReview).
  const approvalReviewToken = resolveApprovalReviewToken();
  const approvalReviewOctokit = approvalReviewToken
    ? createOctokit({ owner: config.owner, repo: config.repo, token: approvalReviewToken })
    : labelOctokit;

  if (!approvalReviewToken) {
    console.warn(
      'APPROVAL_BOT_TOKEN not set -- GitHub APPROVE reviews after /lgtm or /approve use ' +
        'kubevirt-plugin-bot and will fail on PRs opened by that bot (e.g. /clone backports). ' +
        'Configure APPROVAL_BOT_APP_ID and APPROVAL_BOT_PRIVATE_KEY.',
    );
  }

  const approvalCtx: ApprovalContext = {
    author,
    approvalReviewOctokit,
    baseBranch,
    dedicatedApprovalToken: Boolean(approvalReviewToken),
    commentId,
    contentsOctokit: createStatusOctokit(config),
    headSha: headSha ?? '',
    octokit: labelOctokit,
    owner: config.owner,
    prAuthor,
    prNumber,
    repo: config.repo,
  };
  const reviewCtx: ReviewContext = approvalCtx;

  const aiApproved = async (): Promise<void> => {
    await approveAiConfig(approvalCtx);
    await executeAiConfigValidation({
      baseBranch,
      config,
      eventAction: AI_CONFIG_EVENT_ACTIONS.AI_APPROVED,
      prNumber,
    });
  };
  const ciApproved = async (): Promise<void> => {
    await approveCiScripts(approvalCtx);
    await executeCiScriptsValidation({
      baseBranch,
      config,
      eventAction: 'ci-approved',
      prNumber,
    });
  };
  const i18nApproved = async (): Promise<void> => {
    await approveI18n(approvalCtx);
    await executeI18nValidation({
      baseBranch,
      config,
      eventAction: 'i18n-approved',
      prNumber,
    });
  };
  const recheckJira = async (): Promise<void> => {
    await executeJiraValidation({ baseBranch, config, headSha, prNumber, prTitle });
  };
  const skipJiraCheck = async (): Promise<void> => {
    await applySkipJiraCheck(approvalCtx);
    // Re-run so the jira-validation status flips to skipped immediately.
    await executeJiraValidation({ baseBranch, config, headSha, prNumber, prTitle });
  };
  const handlers: CommandHandlers = {
    ['ai-approved']: aiApproved,
    approve: async (): Promise<void> => applyApprove(approvalCtx),
    ['approve-cancel']: async (): Promise<void> => cancelApprove(approvalCtx),
    ['ci-approved']: ciApproved,
    hold: async (): Promise<void> => applyHold(approvalCtx),
    ['hold-cancel']: async (): Promise<void> => cancelHold(approvalCtx),
    ['i18n-approved']: i18nApproved,
    lgtm: async (): Promise<void> => applyLgtm(reviewCtx),
    ['lgtm-cancel']: async (): Promise<void> => cancelLgtm(reviewCtx),
    ['recheck-jira']: recheckJira,
    ['skip-jira-check']: skipJiraCheck,
  };

  // A comment can contain more than one command (e.g. "/ai-approved
  // /ci-approved") -- each runs and is reported on independently.
  const outcomes = await processCommands(commands, handlers);

  await handleCommandOutcomes(approvalCtx.octokit, config.owner, config.repo, prNumber, outcomes);
};

/**
 * Report per-command failures and reconcile the shared command-failure summary comment.
 * Extracted from main() so the outcome branches can be unit-tested against a mock Octokit.
 */
export const handleCommandOutcomes = async (
  octokit: Octokit,
  owner: string,
  repo: string,
  prNumber: number,
  outcomes: CommandOutcome[],
): Promise<void> => {
  const failures = outcomes.filter(
    (outcome): outcome is Required<CommandOutcome> => outcome.error !== undefined,
  );

  for (const failure of failures) {
    reportCommandFailure(failure);
  }

  if (failures.length === 0) {
    // Clear any failure summary left over from a previous (failed) run when all
    // commands in this batch succeed. The underlying validation result comment
    // (e.g., the Jira table) remains for reference. Isolate cleanup errors so a
    // transient lookup/deletion failure doesn't mark successful commands as failed.
    try {
      await deleteCommentByMarker(octokit, owner, repo, prNumber, COMMAND_FAILURE_SUMMARY_MARKER);
    } catch (err) {
      // Log but don't re-throw: commands succeeded, cleanup failure is not their concern.
      console.warn(`Failed to clean up failure summary comment: ${safeErrorMessage(err)}`);
    }
    return;
  }

  const message = `${failures.length} command(s) failed`;
  const allHandled = failures.every((failure) => failure.error instanceof HandledValidationError);

  // Handlers post their own detailed feedback (e.g. the Jira validation table)
  // before throwing. When every failure is a handled validation error, surface the
  // failure count as a reply that links back to that table -- issue comments can't
  // be threaded natively -- and throw a HandledValidationError so the dispatcher
  // skips its redundant generic "unexpected error" comment.
  if (allHandled) {
    const table = await findCommentByMarker(
      octokit,
      owner,
      repo,
      prNumber,
      VALIDATION_COMMENT_MARKER,
    );
    const reference = table
      ? ` See the [validation results](${table.html_url}) above for details.`
      : '';
    await upsertComment(
      octokit,
      owner,
      repo,
      prNumber,
      COMMAND_FAILURE_SUMMARY_MARKER,
      `:warning: **${message}.**${reference}`,
    );
    throw new HandledValidationError(message);
  }

  throw new Error(message);
};

if (require.main === module) {
  void main().catch((err) => {
    console.error(safeErrorMessage(err));

    // Reaching here means something failed *before* the per-command loop even
    // started (e.g. requireEnv('GITHUB_TOKEN') throwing because a bot-token
    // generation step failed). Log against every requested command for triage.
    for (const command of parseCommand(process.env.COMMENT_BODY ?? '')) {
      reportCommandFailure({ command, error: err });
    }

    process.exit(1);
  });
}
