/**
 * Adapter for /clone command called by the dispatcher.
 * Fetches the PR details that the clone module needs, then delegates.
 */

import { requireEnv } from '../utils';

import { runClone } from '../clone/index';
import type { CommandContext } from './dispatcher';

export const executeClone = async (ctx: CommandContext): Promise<void> => {
  const { data: pullRequest } = await ctx.octokit.pulls.get({
    owner: ctx.owner,
    pull_number: ctx.prNumber,
    repo: ctx.repo,
  });

  // Leave GITHUB_TOKEN as the workflow token. Replacing it with BOT_TOKEN makes
  // kubevirt-plugin-bot the PR author, and GitHub then rejects its /lgtm APPROVE.
  requireEnv('GITHUB_TOKEN');

  process.env.COMMENT_BODY = ctx.commentBody;
  process.env.PR_NUMBER = String(ctx.prNumber);
  process.env.COMMENT_ID = String(ctx.commentId);
  process.env.COMMENT_AUTHOR = ctx.author;
  process.env.PR_TITLE = pullRequest.title;
  process.env.HEAD_SHA = pullRequest.head.sha;
  process.env.MERGE_COMMIT_SHA = pullRequest.merge_commit_sha ?? '';
  process.env.BASE_BRANCH = pullRequest.base.ref;
  process.env.REPO_OWNER = ctx.owner;
  process.env.REPO_NAME = ctx.repo;

  await runClone();
};
