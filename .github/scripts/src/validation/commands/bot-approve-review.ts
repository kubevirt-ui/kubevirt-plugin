/**
 * Submit a GitHub APPROVE review via the approval App so release-branch
 * protection is satisfied when an OWNERS approver comments /lgtm or /approve.
 * Uses a separate App from kubevirt-plugin-bot so /clone backports (opened by
 * the main bot) are not self-approved.
 *
 * Soft-fails when the approval token is missing or the review cannot be posted;
 * labels are still applied by the caller.
 */

import type { Octokit } from '@octokit/rest';

import { dispatchWorkflow } from '../../shared/dispatch';
import { safeErrorMessage } from '../../utils';
import { GITHUB_APPROVE_BOT_LOGIN } from '../pr-path-validation/owners';

import { hasApprovingReview } from '../../merge/approving-reviews';

export type BotApproveResult = 'already-approved' | 'approved' | 'failed';

export type EnsureBotApprovingReviewParams = {
  author: string;
  command: '/approve' | '/lgtm';
  headSha: string;
  owner: string;
  prNumber: number;
  repo: string;
};

export const ensureBotApprovingReview = async (
  commentOctokit: Octokit,
  reviewOctokit: Octokit,
  params: EnsureBotApprovingReviewParams,
): Promise<BotApproveResult> => {
  const { author, command, headSha, owner, prNumber, repo } = params;

  try {
    if (await hasApprovingReview(reviewOctokit, owner, repo, prNumber)) {
      console.log(
        `PR #${prNumber} already has an approving review -- skipping bot APPROVE for ${command}.`,
      );
      return 'already-approved';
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
      `Approval-bot APPROVE review submitted on PR #${prNumber} for ${command} by ${author}.`,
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
          `please use GitHub **Approve**, or configure the \`${GITHUB_APPROVE_BOT_LOGIN}\` approval App ` +
          `(\`APPROVAL_BOT_APP_ID\` / \`APPROVAL_BOT_PRIVATE_KEY\` secrets).`,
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
