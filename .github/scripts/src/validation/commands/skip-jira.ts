import { addLabel } from '../../github-comments';
import { SKIP_LABEL } from '../../types/index';
import { isListedInOwners } from '../pr-path-validation/owners';
import type { ApprovalContext } from './approve';
import { denyCommand, reactToComment } from './approve';

const SKIP_LABEL_META = {
  color: 'c5def5',
  description: 'Skip Jira ticket validation for this PR',
};

/** Adds the skip-jira-check label via the bot token so the trusted-actor gate accepts it. */
export const applySkipJiraCheck = async (ctx: ApprovalContext): Promise<void> => {
  const trusted = await isListedInOwners(ctx.contentsOctokit, ctx.owner, ctx.repo, ctx.author);

  const trustStatus = trusted ? 'trusted' : 'untrusted, ignoring /skip-jira-check';
  console.log(
    `${ctx.author} is ${trusted ? '' : 'not '}listed in .github/OWNERS — ${trustStatus}.`,
  );

  if (!trusted) {
    await denyCommand(
      ctx,
      '/skip-jira-check',
      'only .github/OWNERS approvers can use `/skip-jira-check`.',
    );
  }

  await addLabel(ctx.octokit, ctx.owner, ctx.repo, ctx.prNumber, SKIP_LABEL, SKIP_LABEL_META);
  await reactToComment(ctx.octokit, ctx.owner, ctx.repo, ctx.commentId, '+1');
  console.log(`Added ${SKIP_LABEL} label to PR #${ctx.prNumber}.`);
};
