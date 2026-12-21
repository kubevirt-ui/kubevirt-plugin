import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Octokit } from '@octokit/rest';

import { dispatchAutoMerge, ensureBotApprovingReview } from './bot-approve-review';

type Call = { args: unknown; method: string };

const fakeOctokit = (calls: Call[], reviews: unknown[] = []): Octokit =>
  ({
    actions: {
      createWorkflowDispatch: async (args: unknown) => {
        calls.push({ args, method: 'createWorkflowDispatch' });
      },
    },
    issues: {
      createComment: async (args: unknown) => {
        calls.push({ args, method: 'createComment' });
      },
    },
    paginate: {
      iterator: async function* () {
        yield { data: reviews };
      },
    },
    pulls: {
      createReview: async (args: unknown) => {
        calls.push({ args, method: 'createReview' });
        return { data: {} };
      },
      listReviews: async () => ({ data: reviews }),
    },
  }) as unknown as Octokit;

describe('ensureBotApprovingReview', () => {
  it('submits APPROVE when no approving review exists', async () => {
    const reviewCalls: Call[] = [];
    const commentCalls: Call[] = [];
    const reviewOctokit = fakeOctokit(reviewCalls);
    const result = await ensureBotApprovingReview(fakeOctokit(commentCalls), reviewOctokit, {
      author: 'alice',
      command: '/lgtm',
      dedicatedApprovalToken: true,
      headSha: 'deadbeef',
      owner: 'kubevirt-ui',
      prAuthor: 'pr-author',
      prNumber: 42,
      repo: 'kubevirt-plugin',
    });

    assert.equal(result, 'approved');
    const review = reviewCalls.find((c) => c.method === 'createReview');
    assert.equal((review?.args as { event: string }).event, 'APPROVE');
    assert.match((review?.args as { body: string }).body, /@alice via `\/lgtm`/);
  });

  it('skips createReview when an approving review already exists', async () => {
    const reviewCalls: Call[] = [];
    const reviewOctokit = fakeOctokit(reviewCalls, [{ state: 'APPROVED', user: { login: 'bob' } }]);
    const result = await ensureBotApprovingReview(fakeOctokit([]), reviewOctokit, {
      author: 'alice',
      command: '/approve',
      dedicatedApprovalToken: true,
      headSha: 'deadbeef',
      owner: 'kubevirt-ui',
      prAuthor: 'pr-author',
      prNumber: 42,
      repo: 'kubevirt-plugin',
    });

    assert.equal(result, 'already-approved');
    assert.equal(
      reviewCalls.some((c) => c.method === 'createReview'),
      false,
    );
  });

  it('returns already-approved for a bot-authored PR that already has an approval', async () => {
    const calls: Call[] = [];
    const octokit = fakeOctokit(calls, [{ state: 'APPROVED', user: { login: 'upalatucci' } }]);
    const result = await ensureBotApprovingReview(octokit, octokit, {
      author: 'alice',
      command: '/lgtm',
      dedicatedApprovalToken: false,
      headSha: 'deadbeef',
      owner: 'kubevirt-ui',
      prAuthor: 'kubevirt-plugin-bot[bot]',
      prNumber: 42,
      repo: 'kubevirt-plugin',
    });

    assert.equal(result, 'already-approved');
    assert.equal(
      calls.some((call) => call.method === 'createReview' || call.method === 'createComment'),
      false,
    );
  });

  it('does not call createReview when a bot-authored PR has no approval App token', async () => {
    const calls: Call[] = [];
    const octokit = fakeOctokit(calls);
    const result = await ensureBotApprovingReview(octokit, octokit, {
      author: 'alice',
      command: '/lgtm',
      dedicatedApprovalToken: false,
      headSha: 'deadbeef',
      owner: 'kubevirt-ui',
      prAuthor: 'kubevirt-plugin-bot[bot]',
      prNumber: 42,
      repo: 'kubevirt-plugin',
    });

    assert.equal(result, 'failed');
    assert.equal(
      calls.some((call) => call.method === 'createReview'),
      false,
    );
    const comment = calls.find((call) => call.method === 'createComment');
    assert.match(
      String((comment?.args as { body: string }).body),
      /approval App token is not configured/,
    );
  });

  it('soft-fails with a warning comment when createReview throws', async () => {
    const commentCalls: Call[] = [];
    const commentOctokit = fakeOctokit(commentCalls);
    const reviewOctokit = {
      paginate: {
        iterator: async function* () {
          yield { data: [] };
        },
      },
      pulls: {
        createReview: async () => {
          throw new Error('Review Can not approve your own pull request');
        },
        listReviews: async () => ({ data: [] }),
      },
    } as unknown as Octokit;

    const result = await ensureBotApprovingReview(commentOctokit, reviewOctokit, {
      author: 'alice',
      command: '/lgtm',
      dedicatedApprovalToken: true,
      headSha: 'deadbeef',
      owner: 'kubevirt-ui',
      prAuthor: 'pr-author',
      prNumber: 42,
      repo: 'kubevirt-plugin',
    });

    assert.equal(result, 'failed');
    assert.equal(
      commentCalls.some((c) => c.method === 'createComment'),
      true,
    );
  });
});

describe('dispatchAutoMerge', () => {
  it('dispatches auto-merge.yml on main with pr inputs', async () => {
    const calls: Call[] = [];
    await dispatchAutoMerge(fakeOctokit(calls), {
      headSha: 'deadbeef',
      owner: 'kubevirt-ui',
      prNumber: 42,
      repo: 'kubevirt-plugin',
    });

    const dispatch = calls.find((c) => c.method === 'createWorkflowDispatch');
    assert.deepEqual(dispatch?.args, {
      inputs: { pr_head_sha: 'deadbeef', pr_number: '42' },
      owner: 'kubevirt-ui',
      ref: 'main',
      repo: 'kubevirt-plugin',
      workflow_id: 'auto-merge.yml',
    });
  });
});
