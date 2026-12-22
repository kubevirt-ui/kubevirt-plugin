import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Octokit } from '@octokit/rest';

import { CI_SCRIPTS_CONFIG } from '../ci-scripts-validation/constants';
import { I18N_CONFIG } from '../i18n-validation/constants';
import type { ApprovalContext } from './approve';
import {
  applyApprove,
  approveAiConfig,
  approveCiScripts,
  approveI18n,
  cancelApprove,
} from './approve';

const OWNERS_CONTENT = ['approvers:', '  - alice-approver'].join('\n');

type Call = { args: unknown; method: string };

const fakeOctokit = (ownersContent: null | string, calls: Call[]): Octokit =>
  ({
    actions: {
      createWorkflowDispatch: async (args: unknown) => {
        calls.push({ args, method: 'createWorkflowDispatch' });
      },
    },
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
      removeLabel: async (args: unknown) => {
        calls.push({ args, method: 'removeLabel' });
      },
    },
    paginate: {
      iterator: async function* () {
        yield { data: [] };
      },
    },
    pulls: {
      createReview: async (args: unknown) => {
        calls.push({ args, method: 'createReview' });
      },
      listReviews: async () => ({ data: [] }),
    },
    reactions: {
      createForIssueComment: async (args: unknown) => {
        calls.push({ args, method: 'createForIssueComment' });
      },
    },
    repos: {
      getContent: async (args: unknown) => {
        calls.push({ args, method: 'getContent' });
        if (ownersContent === null) throw new Error('Not Found');
        return { data: { content: Buffer.from(ownersContent, 'utf8').toString('base64') } };
      },
    },
  }) as unknown as Octokit;

const baseCtx = (
  octokit: Octokit,
  contentsOctokit: Octokit,
  author: string,
  prAuthor = 'pr-author',
): ApprovalContext => ({
  approvalReviewOctokit: octokit,
  author,
  baseBranch: 'main',
  dedicatedApprovalToken: true,
  commentId: 123,
  contentsOctokit,
  headSha: 'abc123headsha',
  octokit,
  owner: 'kubevirt-ui',
  prAuthor,
  prNumber: 42,
  repo: 'kubevirt-plugin',
});

describe('approveAiConfig', () => {
  it('rejects an untrusted author: reacts -1, adds no label, throws', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await assert.rejects(
      () => approveAiConfig(baseCtx(octokit, contentsOctokit, 'random-contributor')),
      /not authorized to use \/ai-approved/,
    );

    assert.equal(botCalls.filter((c) => c.method === 'createForIssueComment').length, 1);
    assert.deepEqual(
      (botCalls.find((c) => c.method === 'createForIssueComment')?.args as { content: string })
        .content,
      '-1',
    );
    assert.equal(
      botCalls.some((c) => c.method === 'addLabels'),
      false,
    );
  });

  it('approves a trusted author: adds the reviewed label, reacts +1', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await approveAiConfig(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    assert.equal(
      botCalls.some((c) => c.method === 'addLabels'),
      true,
    );
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '+1');
  });

  it('reads OWNERS via contentsOctokit, not octokit', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await approveAiConfig(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    assert.equal(
      contentsCalls.some((c) => c.method === 'getContent'),
      true,
    );
    assert.equal(
      botCalls.some((c) => c.method === 'getContent'),
      false,
    );
  });

  it('reads OWNERS from main even when the PR targets a release branch', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await approveAiConfig({
      ...baseCtx(octokit, contentsOctokit, 'alice-approver'),
      baseBranch: 'release-4.14',
    });

    const getContentCall = contentsCalls.find((c) => c.method === 'getContent');
    assert.equal((getContentCall?.args as { path: string; ref: string }).path, '.github/OWNERS');
    assert.equal((getContentCall?.args as { path: string; ref: string }).ref, 'main');
  });
});

describe('approveCiScripts', () => {
  it('rejects an untrusted author: reacts -1, adds no label, throws', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await assert.rejects(
      () => approveCiScripts(baseCtx(octokit, contentsOctokit, 'random-contributor')),
      /not authorized to use \/ci-approved/,
    );

    assert.equal(botCalls.filter((c) => c.method === 'createForIssueComment').length, 1);
    assert.deepEqual(
      (botCalls.find((c) => c.method === 'createForIssueComment')?.args as { content: string })
        .content,
      '-1',
    );
    assert.equal(
      botCalls.some((c) => c.method === 'addLabels'),
      false,
    );
  });

  it('approves a trusted author: adds the CI reviewed label, reacts +1', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await approveCiScripts(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    const addLabels = botCalls.find((c) => c.method === 'addLabels');
    assert.ok(addLabels);
    assert.deepEqual((addLabels.args as { labels: string[] }).labels, [
      CI_SCRIPTS_CONFIG.labels.reviewed,
    ]);
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '+1');
  });
});

describe('approveI18n', () => {
  it('rejects an untrusted author: reacts -1, adds no label, throws', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await assert.rejects(
      () => approveI18n(baseCtx(octokit, contentsOctokit, 'random-contributor')),
      /not authorized to use \/i18n-approved/,
    );

    assert.equal(botCalls.filter((c) => c.method === 'createForIssueComment').length, 1);
    assert.equal(
      botCalls.some((c) => c.method === 'addLabels'),
      false,
    );
  });

  it('approves a trusted author: adds the i18n reviewed label, reacts +1', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await approveI18n(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    const addLabels = botCalls.find((c) => c.method === 'addLabels');
    assert.ok(addLabels);
    assert.deepEqual((addLabels.args as { labels: string[] }).labels, [
      I18N_CONFIG.labels.reviewed,
    ]);
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '+1');
  });
});

describe('applyApprove', () => {
  it('rejects the PR author approving their own PR: reacts -1, adds no label, throws', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await assert.rejects(
      () => applyApprove(baseCtx(octokit, contentsOctokit, 'alice-approver', 'alice-approver')),
      /not authorized to use \/approve/,
    );

    assert.equal(
      botCalls.some((c) => c.method === 'addLabels'),
      false,
    );
    assert.equal(
      botCalls.some((c) => c.method === 'createComment'),
      true,
    );
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '-1');
  });

  it('rejects self-approval when author and prAuthor differ only by case', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await assert.rejects(
      () => applyApprove(baseCtx(octokit, contentsOctokit, 'Alice-Approver', 'alice-approver')),
      /not authorized to use \/approve/,
    );

    assert.equal(
      botCalls.some((c) => c.method === 'addLabels'),
      false,
    );
    assert.equal(
      botCalls.some((c) => c.method === 'createComment'),
      true,
    );
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '-1');
  });

  it('rejects a non-OWNERS-approver: reacts -1, adds no label, throws', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await assert.rejects(
      () => applyApprove(baseCtx(octokit, contentsOctokit, 'random-contributor')),
      /not authorized to use \/approve/,
    );

    assert.equal(
      botCalls.some((c) => c.method === 'addLabels'),
      false,
    );
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '-1');
  });

  it('approves a root-OWNERS approver: adds the approved label, bot APPROVE, wakes Auto Merge, reacts +1', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await applyApprove(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    const addLabels = botCalls.find((c) => c.method === 'addLabels');
    assert.deepEqual((addLabels?.args as { labels: string[] }).labels, ['approved']);
    assert.equal(
      botCalls.some((c) => c.method === 'createReview'),
      true,
    );
    assert.equal(
      botCalls.some((c) => c.method === 'createWorkflowDispatch'),
      true,
    );
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '+1');
  });

  it('reads the root OWNERS file, not .github/OWNERS', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await applyApprove(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    const getContentCall = contentsCalls.find((c) => c.method === 'getContent');
    assert.equal((getContentCall?.args as { path: string; ref: string }).path, 'OWNERS');
    assert.equal((getContentCall?.args as { path: string; ref: string }).ref, 'main');
  });
});

describe('cancelApprove', () => {
  it('rejects a non-OWNERS-approver: reacts -1, removes no label, throws', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await assert.rejects(
      () => cancelApprove(baseCtx(octokit, contentsOctokit, 'random-contributor')),
      /not authorized to use \/approve cancel/,
    );

    assert.equal(
      botCalls.some((c) => c.method === 'removeLabel'),
      false,
    );
  });

  it('removes the approved label for a root-OWNERS approver', async () => {
    const botCalls: Call[] = [];
    const contentsCalls: Call[] = [];
    const octokit = fakeOctokit(OWNERS_CONTENT, botCalls);
    const contentsOctokit = fakeOctokit(OWNERS_CONTENT, contentsCalls);

    await cancelApprove(baseCtx(octokit, contentsOctokit, 'alice-approver'));

    const removeLabel = botCalls.find((c) => c.method === 'removeLabel');
    assert.equal((removeLabel?.args as { name: string }).name, 'approved');
    const reaction = botCalls.find((c) => c.method === 'createForIssueComment');
    assert.equal((reaction?.args as { content: string }).content, '+1');
  });
});
