/**
 * Submit a GitHub APPROVE review as github-actions[bot] so release-branch
 * protection is satisfied when an OWNERS approver comments /lgtm or /approve.
 * The review client must be GITHUB_TOKEN, not kubevirt-plugin-bot: /clone
 * backports are opened by that bot, which cannot approve its own pull request.
 *
 * Soft-fails when the review cannot be posted; labels are still applied.
 */

import type { Octokit } from '@octokit/rest';

import { dispatchWorkflow } from '../../shared/dispatch';
import { safeErrorMessage, sameGitHubLogin } from '../../utils';
import { APPROVAL_BOT_LOGIN, GITHUB_APPROVE_BOT_LOGIN } from '../pr-path-validation/owners';

import { hasApprovingReview } from '../../merge/approving-reviews';

export type BotApproveResult = 'already-approved' | 'approved' | 'failed';

export type EnsureBotApprovingReviewParams = {
  author: string;
  command: '/approve' | '/lgtm';
  /** False when APPROVAL_BOT_TOKEN is unset and APPROVE would use kubevirt-plugin-bot. */
  dedicatedApprovalToken: boolean;
  headSha: string;
  owner: string;
  prAuthor: string;
  prNumber: number;
  repo: string;
};

const postBotApproveFailureComment = async (
  commentOctokit: Octokit,
  params: Pick<EnsureBotApprovingReviewParams, 'author' | 'command' | 'owner' | 'prNumber' | 'repo'>,
  detail: string,
): Promise<void> => {
  try {
    await commentOctokit.issues.createComment({
      body:
        `⚠️ Could not submit a GitHub approving review on behalf of @${params.author} after \`${params.command}\`:\n\n` +
        `${detail}\n\n` +
        `Merge-pool labels were still applied. On branches that require an approving review, ` +
        `please use GitHub **Approve**, or configure the \`${GITHUB_APPROVE_BOT_LOGIN}\` approval App ` +
        `(\`APPROVAL_BOT_APP_ID\` / \`APPROVAL_BOT_PRIVATE_KEY\` repository secrets).`,
      issue_number: params.prNumber,
      owner: params.owner,
      repo: params.repo,
    });
  } catch (commentErr) {
    console.warn(`Could not post bot-APPROVE failure comment: ${safeErrorMessage(commentErr)}`);
  }
};

export const ensureBotApprovingReview = async (
  commentOctokit: Octokit,
  reviewOctokit: Octokit,
  params: EnsureBotApprovingReviewParams,
): Promise<BotApproveResult> => {
  const { author, command, dedicatedApprovalToken, headSha, owner, prAuthor, prNumber, repo } =
    params;

  try {
    if (await hasApprovingReview(reviewOctokit, owner, repo, prNumber)) {
      console.log(
        `PR #${prNumber} already has an approving review -- skipping bot APPROVE for ${command}.`,
      );
      return 'already-approved';
    }

    // /clone backports are authored by kubevirt-plugin-bot. Approving with that
    // same token is rejected by GitHub. Skip the API call when the approval App
    // token was not minted and no approving review exists yet.
    if (!dedicatedApprovalToken && sameGitHubLogin(prAuthor, APPROVAL_BOT_LOGIN)) {
      console.warn(
        `PR #${prNumber} author is ${APPROVAL_BOT_LOGIN} but APPROVAL_BOT_TOKEN is not configured.`,
      );
      await postBotApproveFailureComment(
        commentOctokit,
        { author, command, owner, prNumber, repo },
        'The approval App token is not configured, so this workflow cannot submit an APPROVE review on a pull request opened by `kubevirt-plugin-bot` (for example a `/clone` backport).',
      );
      return 'failed';
    }

    await reviewOctokit.pulls.createReview({
      body: `Approved on behalf of @${author} via \`${command}\`.`,
      commit_id: headSha,
      event: 'APPROVE',
      owner,
      pull_number: prNumber,
      repo,
    });
    console.log(
      `github-actions APPROVE review submitted on PR #${prNumber} for ${command} by ${author}.`,
    );
    return 'approved';
  } catch (err) {
    const msg = safeErrorMessage(err);
    console.warn(`Could not submit bot APPROVE on PR #${prNumber}: ${msg}`);
    try {
      await commentOctokit.issues.createComment({
        body:
          `⚠️ Could not submit a GitHub approving review on behalf of @${author} after \`${command}\`:\n\n` +
          `\`\`\`\n${msg}\n\`\`\`\n\n` +
          `Merge-pool labels were still applied. On branches that require an approving review, ` +
          `please use GitHub **Approve**. Reviews are submitted as \`${GITHUB_APPROVE_BOT_LOGIN}\` ` +
          `and require **Allow GitHub Actions to create and approve pull requests**.`,
        issue_number: prNumber,
        owner,
        repo,
      });
    } catch (commentErr) {
      console.warn(`Could not post bot-APPROVE failure comment: ${safeErrorMessage(commentErr)}`);
    }
    return 'failed';
  }
};

/** Re-run Auto Merge from main so Merge Gate retries after Approve / bot APPROVE. */
export const dispatchAutoMerge = async (
  octokit: Octokit,
  params: { headSha: string; owner: string; prNumber: number; repo: string },
): Promise<void> => {
  try {
    await dispatchWorkflow(octokit, {
      inputs: {
        pr_head_sha: params.headSha,
        pr_number: String(params.prNumber),
      },
      owner: params.owner,
      ref: 'main',
      repo: params.repo,
      workflowId: 'auto-merge.yml',
    });
    console.log(
      `Dispatched Auto Merge for PR #${params.prNumber} (sha ${params.headSha.slice(0, 7)}).`,
    );
  } catch (err) {
    console.warn(
      `Could not dispatch Auto Merge for PR #${params.prNumber}: ${safeErrorMessage(err)}`,
    );
  }
};
