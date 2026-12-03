import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { resolveCloneGitHubTokens } from './clone-tokens';

describe('resolveCloneGitHubTokens', () => {
  const originalBot = process.env.BOT_TOKEN;
  const originalWorkflow = process.env.GITHUB_TOKEN;
  const originalWarn = console.warn;

  afterEach(() => {
    if (originalBot === undefined) {
      delete process.env.BOT_TOKEN;
    } else {
      process.env.BOT_TOKEN = originalBot;
    }
    if (originalWorkflow === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalWorkflow;
    }
    console.warn = originalWarn;
  });

  it('keeps the workflow token for PR creation and the bot token for writes', () => {
    console.warn = () => undefined;
    process.env.BOT_TOKEN = 'bot-app-token';
    process.env.GITHUB_TOKEN = 'actions-token';

    assert.deepEqual(resolveCloneGitHubTokens(), {
      botToken: 'bot-app-token',
      workflowToken: 'actions-token',
    });
    assert.equal(process.env.GITHUB_TOKEN, 'actions-token');
  });

  it('falls back to the workflow token for writes when BOT_TOKEN is unset', () => {
    console.warn = () => undefined;
    delete process.env.BOT_TOKEN;
    process.env.GITHUB_TOKEN = 'actions-token';

    assert.deepEqual(resolveCloneGitHubTokens(), {
      botToken: 'actions-token',
      workflowToken: 'actions-token',
    });
  });

  it('throws when the workflow token is missing', () => {
    console.warn = () => undefined;
    process.env.BOT_TOKEN = 'bot-app-token';
    delete process.env.GITHUB_TOKEN;

    assert.throws(
      () => resolveCloneGitHubTokens(),
      /Missing required environment variable: GITHUB_TOKEN/,
    );
  });
});
