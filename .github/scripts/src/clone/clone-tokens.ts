import { requireEnv, resolveLabelWriteToken } from '../utils';

export type CloneGitHubTokens = {
  /** kubevirt-plugin-bot: comments, labels, and the later /lgtm APPROVE. */
  botToken: string;
  /** Workflow token: git push and pulls.create, so the PR author is github-actions[bot]. */
  workflowToken: string;
};

/**
 * Keep the backport PR author distinct from kubevirt-plugin-bot.
 * The bot cannot APPROVE a PR it opened.
 */
export const resolveCloneGitHubTokens = (): CloneGitHubTokens => ({
  botToken: resolveLabelWriteToken(),
  workflowToken: requireEnv('GITHUB_TOKEN'),
});
