import type { Octokit } from '@octokit/rest';

import { addLabel } from '../../github-comments';
import { safeErrorMessage, sameGitHubLogin } from '../../utils';
import { AI_CONFIG } from '../ai-config-validation/constants';
import { CI_SCRIPTS_CONFIG } from '../ci-scripts-validation/constants';
import { I18N_CONFIG } from '../i18n-validation/constants';
import { isListedInOwners } from '../pr-path-validation/owners';
import { dispatchAutoMerge, ensureBotApprovingReview } from './bot-approve-review';
import { grantApprove, revokeApprove } from './review-labels';

export const reactToComment = async (
  octokit: Octokit,
  owner: string,
  repo: string,
  commentId: number,
  content: '-1' | '+1',
): Promise<void> => {
  try {
    await octokit.reactions.createForIssueComment({
      comment_id: commentId,
      content,
      owner,
      repo,
    });
  } catch (err) {
    console.warn(`Could not react to comment: ${safeErrorMessage(err)}`);
  }
};

/** React -1 and leave a short why-comment so the author isn't left guessing. */
export const denyCommand = async (
  ctx: Pick<ApprovalContext, 'author' | 'commentId' | 'octokit' | 'owner' | 'prNumber' | 'repo'>,
  commandName: string,
  reason: string,
): Promise<never> => {
  await reactToComment(ctx.octokit, ctx.owner, ctx.repo, ctx.commentId, '-1');
  try {
    await ctx.octokit.issues.createComment({
      body: `@${ctx.author}: ${reason}`,
      issue_number: ctx.prNumber,
      owner: ctx.owner,
      repo: ctx.repo,
    });
  } catch (err) {
    console.warn(`Could not post denial comment: ${safeErrorMessage(err)}`);
  }
  throw new Error(`${ctx.author} is not authorized to use ${commandName}`);
};

export type ApprovalContext = {
  author: string;
  baseBranch: string;
  commentId: number;
  /** Ambient token client for reading root OWNERS or .github/OWNERS ("Contents: read", a scope the bot app doesn't have). */
  contentsOctokit: Octokit;
  /** PR head SHA -- used when submitting a bot APPROVE review for branch protection. */
  headSha: string;
  /** Bot token client -- used for labels/reactions/comments. */
  octokit: Octokit;
  /** Approval App token client -- submits GitHub APPROVE reviews (distinct from kubevirt-plugin-bot). */
  approvalReviewOctokit: Octokit;
  /** True when APPROVAL_BOT_TOKEN was minted. Required to APPROVE /clone backports. */
  dedicatedApprovalToken: boolean;
  owner: string;
  /** PR author login -- /approve (like /lgtm) rejects self-use. */
  prAuthor: string;
  prNumber: number;
  repo: string;
};

/** Shared by /ai-approved, /ci-approved, and /i18n-approved: OWNERS trust-check, then add the "reviewed" label. All gate on the same .github/OWNERS approver group. */
const approveViaOwnersLabel = async (
  ctx: ApprovalContext,
  commandName: string,
  reviewedLabel: string,
  reviewedLabelMeta: { color: string; description: string },
): Promise<void> => {
  const trusted = await isListedInOwners(ctx.contentsOctokit, ctx.owner, ctx.repo, ctx.author);

  const trustStatus = trusted ? 'trusted' : `untrusted, ignoring ${commandName}`;
  console.log(
    `${ctx.author} is ${trusted ? '' : 'not '}listed in .github/OWNERS — ${trustStatus}.`,
  );

  if (!trusted) {
    await denyCommand(
      ctx,
      commandName,
      `only .github/OWNERS approvers can use \`${commandName}\`.`,
    );
  }

  await addLabel(ctx.octokit, ctx.owner, ctx.repo, ctx.prNumber, reviewedLabel, reviewedLabelMeta);
  await reactToComment(ctx.octokit, ctx.owner, ctx.repo, ctx.commentId, '+1');
  console.log(`Added ${reviewedLabel} label to PR #${ctx.prNumber}.`);
};

export const approveAiConfig = (ctx: ApprovalContext): Promise<void> =>
  approveViaOwnersLabel(ctx, '/ai-approved', AI_CONFIG.labels.reviewed, {
    color: '0e8a16',
    description: 'AI/editor configuration security review completed',
  });

export const approveCiScripts = (ctx: ApprovalContext): Promise<void> =>
  approveViaOwnersLabel(ctx, '/ci-approved', CI_SCRIPTS_CONFIG.labels.reviewed, {
    color: '0e8a16',
    description: 'CI configuration security review completed',
  });

export const approveI18n = (ctx: ApprovalContext): Promise<void> =>
  approveViaOwnersLabel(ctx, '/i18n-approved', I18N_CONFIG.labels.reviewed, {
    color: '0e8a16',
    description: 'Translation catalog review completed',
  });

export const isApprovalAuthError = (err: unknown, commandName: string): boolean =>
  err instanceof Error && err.message.includes(`not authorized to use ${commandName}`);

/** Shared by /approve and /approve cancel: gated to root OWNERS approvers only. */
const requireRootOwnersApprover = async (
  ctx: ApprovalContext,
  commandName: string,
): Promise<void> => {
  const trusted = await isListedInOwners(
    ctx.contentsOctokit,
    ctx.owner,
    ctx.repo,
    ctx.author,
    'OWNERS',
  );

  if (!trusted) {
    await denyCommand(ctx, commandName, `only root OWNERS approvers can use \`${commandName}\`.`);
  }
};

/** /approve: root OWNERS approvers only; PR author cannot approve their own PR. */
export const applyApprove = async (ctx: ApprovalContext): Promise<void> => {
  if (sameGitHubLogin(ctx.author, ctx.prAuthor)) {
    await denyCommand(ctx, '/approve', 'you cannot `/approve` your own PR.');
  }
  await requireRootOwnersApprover(ctx, '/approve');
  await grantApprove(ctx.octokit, ctx.owner, ctx.repo, ctx.prNumber);
  const botApprove = await ensureBotApprovingReview(ctx.octokit, ctx.approvalReviewOctokit, {
    author: ctx.author,
    command: '/approve',
    dedicatedApprovalToken: ctx.dedicatedApprovalToken,
    headSha: ctx.headSha,
    owner: ctx.owner,
    prAuthor: ctx.prAuthor,
    prNumber: ctx.prNumber,
    repo: ctx.repo,
  });
  if (botApprove !== 'failed') {
    await dispatchAutoMerge(ctx.octokit, {
      headSha: ctx.headSha,
      owner: ctx.owner,
      prNumber: ctx.prNumber,
      repo: ctx.repo,
    });
  }
  await reactToComment(ctx.octokit, ctx.owner, ctx.repo, ctx.commentId, '+1');
};

/** /approve cancel: same OWNERS gate as /approve (self-cancel allowed for OWNERS authors). */
export const cancelApprove = async (ctx: ApprovalContext): Promise<void> => {
  await requireRootOwnersApprover(ctx, '/approve cancel');
  await revokeApprove(ctx.octokit, ctx.owner, ctx.repo, ctx.prNumber);
  await reactToComment(ctx.octokit, ctx.owner, ctx.repo, ctx.commentId, '+1');
};
