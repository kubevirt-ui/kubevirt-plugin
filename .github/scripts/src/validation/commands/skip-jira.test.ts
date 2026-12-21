import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Octokit } from '@octokit/rest';

import { OWNERS_TRUST_REF } from '../pr-path-validation/owners';
import type { ApprovalContext } from './approve';
import { applySkipJiraCheck } from './skip-jira';

type Call = { args: unknown; method: string };

const GITHUB_OWNERS = [
  'approvers:',
  '  - alice-approver',
  'reviewers:',
  '  - bob-reviewer',
].join('\n');

const fakeLabelOctokit = (calls: Call[]): Octokit =>
  ({
    issues: {
      addLabels: async (args: unknown) => {
        calls.push({ args, method: 'addLabels' });
      },
      createComment: async (args: unknown) => {
        calls.push({ args, method: 'createComment' });
      },
      getLabel: async (args: unknown) => {
        calls.push({ args, method: 'getLabel' });
        return { data: {} };
      },
    },
    reactions: {
      createForIssueComment: async (args: unknown) => {
        calls.push({ args, method: 'createForIssueComment' });
      },
    },
  }) as unknown as Octokit;

const fakeContentsOctokit = (ownersContent: string): Octokit =>
  ({
    repos: {
      getContent: async (args: { path: string; ref?: string }) => {
        assert.deepEqual(
          { path: args.path, ref: args.ref },
          { path: '.github/OWNERS', ref: OWNERS_TRUST_REF },
        );
        return { data: { content: Buffer.from(ownersContent, 'utf8').toString('base64') } };
      },
    },
  }) as unknown as Octokit;

const baseCtx = (octokit: Octokit, contentsOctokit: Octokit, author: string): ApprovalContext => ({
  approvalReviewOctokit: octokit,
  author,
  dedicatedApprovalToken: true,
  baseBranch: 'main',
  commentId: 123,
  contentsOctokit,
  headSha: 'abc123headsha',
  octokit,
  owner: 'kubevirt-ui',
  prAuthor: 'pr-author',
  prNumber: 42,
  repo: 'kubevirt-plugin',
});

describe('applySkipJiraCheck', () => {
  it('rejects someone not listed in .github/OWNERS: reacts -1, adds no label, throws', async () => {
    const calls: Call[] = [];
    const octokit = fakeLabelOctokit(calls);
    const contentsOctokit = fakeContentsOctokit(GITHUB_OWNERS);

    await assert.rejects(
      () => applySkipJiraCheck(baseCtx(octokit, contentsOctokit, 'random-contributor')),
      /not authorized to use \/skip-jira-check/,
    );

    assert.equal(
      calls.some((call) => call.method === 'addLabels'),
      false,
    );
    const reaction = calls.find((call) => call.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '-1');
  });

  it('rejects a .github/OWNERS reviewer who is not an approver', async () => {
    const calls: Call[] = [];
    const octokit = fakeLabelOctokit(calls);
    const contentsOctokit = fakeContentsOctokit(GITHUB_OWNERS);

    await assert.rejects(
      () => applySkipJiraCheck(baseCtx(octokit, contentsOctokit, 'bob-reviewer')),
      /not authorized to use \/skip-jira-check/,
    );

    assert.equal(
      calls.some((call) => call.method === 'addLabels'),
      false,
    );
  });

  it('applies the skip-jira-check label for a .github/OWNERS approver', async () => {
    const calls: Call[] = [];
    const octokit = fakeLabelOctokit(calls);
    const contentsOctokit = fakeContentsOctokit(GITHUB_OWNERS);

    await applySkipJiraCheck(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    const addLabels = calls.find((call) => call.method === 'addLabels');
    assert.deepEqual((addLabels?.args as { labels: string[] }).labels, ['skip-jira-check']);
    const reaction = calls.find((call) => call.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '+1');
  });
});
