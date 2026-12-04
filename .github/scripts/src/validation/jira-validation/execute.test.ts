import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import type { Octokit } from '@octokit/rest';

import type { GitHubConfig } from '../../types/index';
import { HandledValidationError } from '../pr-path-validation/errors';
import { shouldTriggerJiraAutofix } from './autofix-dispatch';
import { executeJiraValidation } from './execute';
import {
  fakeOctokit as autofixOctokit,
  type Call as AutofixCall,
  type FakeOptions,
  methodsOf,
} from './fake-octokit';
import { BUG_EDITMETA, FakeJira, makeIssue, mockJiraFetch, VERSIONS } from './fix-fixtures';

type Call = { args: unknown; method: string };

type FakeOctokitOptions = {
  branches?: string[];
  branchesError?: boolean;
  /** Fake "labeled" issue-events, most recent last -- drives skip-label trust. */
  labelEvents?: Array<{ actor: string; label: string }>;
  labels?: string[];
  ownersContent?: null | string;
};

const fakeOctokit = (options: FakeOctokitOptions, calls: Call[]): Octokit => {
  const labels = new Set(options.labels ?? []);
  const listEvents = async () => ({
    data: (options.labelEvents ?? []).map((e) => ({
      actor: { login: e.actor },
      event: 'labeled',
      label: { name: e.label },
    })),
  });
  const listComments = async () => ({ data: [] as Array<{ body: string; id: number }> });
  return {
    issues: {
      addLabels: async (args: unknown) => {
        calls.push({ args, method: 'addLabels' });
      },
      createComment: async (args: unknown) => {
        calls.push({ args, method: 'createComment' });
      },
      createLabel: async () => ({ data: {} }),
      getLabel: async ({ name }: { name: string }) => {
        if (!labels.has(name)) {
          const err = new Error('Not Found') as Error & { status: number };
          err.status = 404;
          throw err;
        }
        return { data: {} };
      },
      listComments,
      listEvents,
      listLabelsOnIssue: async () => ({ data: [...labels].map((name) => ({ name })) }),
      removeLabel: async (args: unknown) => {
        calls.push({ args, method: 'removeLabel' });
      },
      updateComment: async () => {},
    },
    paginate: async (method: unknown) => {
      if (method === listEvents) return (await listEvents()).data;
      if (method === listComments) return (await listComments()).data;
      return [];
    },
    repos: {
      createCommitStatus: async (args: unknown) => {
        calls.push({ args, method: 'createCommitStatus' });
      },
      getContent: async () => {
        if (options.ownersContent === null || options.ownersContent === undefined) {
          throw new Error('Not Found');
        }
        return {
          data: { content: Buffer.from(options.ownersContent, 'utf8').toString('base64') },
        };
      },
      listBranches: async () => {
        if (options.branchesError) throw new Error('API rate limit exceeded');
        return { data: (options.branches ?? []).map((name) => ({ name })) };
      },
    },
  } as unknown as Octokit;
};

const CONFIG: GitHubConfig = { owner: 'kubevirt-ui', repo: 'kubevirt-plugin', token: 'x' };

const addLabelsOf = (calls: Call[]): string[] =>
  calls
    .filter((c) => c.method === 'addLabels')
    .flatMap((c) => (c.args as { labels: string[] }).labels);

const commentsOf = (calls: Call[]): string[] =>
  calls.filter((c) => c.method === 'createComment').map((c) => (c.args as { body: string }).body);

describe('executeJiraValidation', () => {
  const originalJiraToken = process.env.JIRA_TOKEN;

  beforeEach(() => {
    delete process.env.JIRA_TOKEN;
  });

  afterEach(() => {
    if (originalJiraToken === undefined) {
      delete process.env.JIRA_TOKEN;
    } else {
      process.env.JIRA_TOKEN = originalJiraToken;
    }
  });

  it('throws HandledValidationError and posts a failure comment when the PR title has no ticket ID', async () => {
    const calls: Call[] = [];
    const octokit = fakeOctokit({}, calls);

    await assert.rejects(
      executeJiraValidation({
        baseBranch: 'main',
        config: CONFIG,
        headSha: 'abc123',
        octokit,
        prNumber: 1,
        prTitle: 'Fix the login button',
        statusOctokit: octokit,
      }),
      HandledValidationError,
    );

    const comments = commentsOf(calls);
    assert.ok(comments.some((body) => body.includes('No `CNV-XXXXX` ticket ID found')));
    assert.ok(addLabelsOf(calls).includes('do-not-merge/jira-invalid'));
  });

  it('throws HandledValidationError when release branches cannot be resolved', async () => {
    const calls: Call[] = [];
    const octokit = fakeOctokit({ branchesError: true }, calls);

    await assert.rejects(
      executeJiraValidation({
        baseBranch: 'main',
        config: CONFIG,
        headSha: 'abc123',
        octokit,
        prNumber: 1,
        prTitle: 'CNV-12345: Fix the login button',
        statusOctokit: octokit,
      }),
      HandledValidationError,
    );
  });

  it('throws HandledValidationError when JIRA_TOKEN is missing', async () => {
    const calls: Call[] = [];
    const octokit = fakeOctokit({ branches: [] }, calls);

    await assert.rejects(
      executeJiraValidation({
        baseBranch: 'main',
        config: CONFIG,
        headSha: 'abc123',
        octokit,
        prNumber: 1,
        prTitle: 'CNV-12345: Fix the login button',
        statusOctokit: octokit,
      }),
      HandledValidationError,
    );
  });

  it('throws HandledValidationError and adds block label when a ticket check fails', async () => {
    process.env.JIRA_TOKEN = 'fake-jira-token';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      ({
        ok: false,
        status: 404,
        text: async () => 'Not Found',
      }) as unknown as Response) as typeof fetch;

    try {
      const calls: Call[] = [];
      const octokit = fakeOctokit({ branches: [] }, calls);

      await assert.rejects(
        executeJiraValidation({
          baseBranch: 'main',
          config: CONFIG,
          headSha: 'abc123',
          octokit,
          prNumber: 1,
          prTitle: 'CNV-12345: Fix the login button',
          statusOctokit: octokit,
        }),
        HandledValidationError,
      );

      assert.ok(addLabelsOf(calls).includes('do-not-merge/jira-invalid'));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('skips validation and removes block label when the skip label was applied by a trusted actor', async () => {
    const calls: Call[] = [];
    const octokit = fakeOctokit(
      {
        labelEvents: [{ actor: 'kubevirt-plugin-bot[bot]', label: 'skip-jira-check' }],
        labels: ['skip-jira-check'],
      },
      calls,
    );

    await executeJiraValidation({
      baseBranch: 'main',
      config: CONFIG,
      headSha: 'abc123',
      octokit,
      prNumber: 1,
      prTitle: 'Fix the login button',
      statusOctokit: octokit,
    });

    const comments = commentsOf(calls);
    assert.ok(comments.some((body) => body.includes('Jira Validation Skipped')));
    assert.equal(addLabelsOf(calls).includes('do-not-merge/jira-invalid'), false);
  });

  it('ignores an untrusted skip label and fails closed when the title has no ticket', async () => {
    const calls: Call[] = [];
    const octokit = fakeOctokit(
      {
        labelEvents: [{ actor: 'random-user', label: 'skip-jira-check' }],
        labels: ['skip-jira-check'],
      },
      calls,
    );

    await assert.rejects(
      executeJiraValidation({
        baseBranch: 'main',
        config: CONFIG,
        headSha: 'abc123',
        octokit,
        prNumber: 1,
        prTitle: 'Fix the login button',
        statusOctokit: octokit,
      }),
      HandledValidationError,
    );

    assert.ok(addLabelsOf(calls).includes('do-not-merge/jira-invalid'));
  });
});

describe('executeJiraValidation: Jira autofix dispatch', () => {
  const originalJiraToken = process.env.JIRA_TOKEN;
  let restore = (): void => {};

  beforeEach(() => {
    process.env.JIRA_TOKEN = 'fake-jira-token';
  });

  afterEach(() => {
    restore();
    if (originalJiraToken === undefined) {
      delete process.env.JIRA_TOKEN;
    } else {
      process.env.JIRA_TOKEN = originalJiraToken;
    }
  });

  const VALID = makeIssue('CNV-100', 'Bug', {
    components: [{ id: '1', name: 'CNV User Interface' }],
    fixVersions: [VERSIONS[0]!],
    priority: { id: '3', name: 'Major' },
    versions: [VERSIONS[1]!],
    ...{
      customfield_10028: 3,
      customfield_10464: { value: 'x' },
      customfield_10840: { value: 'Low' },
    },
  });

  const run = async (
    extra: { prAuthor?: string; triggerJiraAutofix?: boolean },
    issue = makeIssue('CNV-100', 'Bug'),
    options: FakeOptions = {},
  ): Promise<{ calls: AutofixCall[]; threw: boolean }> => {
    restore = mockJiraFetch(
      new FakeJira(new Map([[issue.key, issue]]), { [issue.key]: BUG_EDITMETA }),
    );
    const calls: AutofixCall[] = [];
    const octokit = autofixOctokit(options, calls);
    let threw = false;
    await executeJiraValidation({
      baseBranch: 'main',
      config: CONFIG,
      headSha: 'abc123',
      octokit,
      prNumber: 7,
      prTitle: 'CNV-100: Fix the thing',
      statusOctokit: octokit,
      ...extra,
    }).catch((err) => {
      threw = err instanceof HandledValidationError;
    });
    return { calls, threw };
  };

  it('dispatches jira-autofix.yml on main for a root-OWNERS author when Jira validation fails', async () => {
    const { calls, threw } = await run({ prAuthor: 'alice', triggerJiraAutofix: true });
    assert.equal(threw, true, 'validation still fails for this run');
    assert.deepEqual(methodsOf(calls, 'createWorkflowDispatch'), [
      {
        inputs: { pr_number: '7' },
        owner: 'kubevirt-ui',
        ref: 'main',
        repo: 'kubevirt-plugin',
        workflow_id: 'jira-autofix.yml',
      },
    ]);
  });

  it('does not dispatch when triggerJiraAutofix is false/omitted (labeled/unlabeled + autofix re-validation)', async () => {
    assert.equal(shouldTriggerJiraAutofix('labeled'), false);
    assert.equal(shouldTriggerJiraAutofix('unlabeled'), false);
    for (const action of ['opened', 'synchronize', 'reopened', 'edited', undefined]) {
      assert.equal(shouldTriggerJiraAutofix(action), true, String(action));
    }
    const off = await run({ prAuthor: 'alice', triggerJiraAutofix: false });
    const omitted = await run({ prAuthor: 'alice' });
    assert.equal(methodsOf(off.calls, 'createWorkflowDispatch').length, 0);
    assert.equal(methodsOf(omitted.calls, 'createWorkflowDispatch').length, 0);
  });

  it('does not dispatch for an author outside root OWNERS approvers or without an author', async () => {
    const outsider = await run({ prAuthor: 'mallory', triggerJiraAutofix: true });
    const none = await run({ triggerJiraAutofix: true });
    const noOwners = await run({ prAuthor: 'alice', triggerJiraAutofix: true }, undefined, {
      ownersContent: null,
    });
    for (const { calls } of [outsider, none, noOwners]) {
      assert.equal(methodsOf(calls, 'createWorkflowDispatch').length, 0);
    }
  });

  it('does not dispatch when validation passes', async () => {
    const { calls, threw } = await run({ prAuthor: 'alice', triggerJiraAutofix: true }, VALID);
    assert.equal(threw, false);
    assert.equal(methodsOf(calls, 'createWorkflowDispatch').length, 0);
  });

  it('does not dispatch when the ticket could not be fetched (nothing to fix)', async () => {
    const { calls, threw } = await run(
      { prAuthor: 'alice', triggerJiraAutofix: true },
      makeIssue('CNV-999', 'Bug'),
    );
    assert.equal(threw, true);
    assert.equal(methodsOf(calls, 'createWorkflowDispatch').length, 0);
  });

  it('does not dispatch when the skip label was applied by a trusted actor', async () => {
    const { calls, threw } = await run({ prAuthor: 'alice', triggerJiraAutofix: true }, undefined, {
      labelEvents: [{ actor: 'bob', label: 'skip-jira-check' }],
      labels: ['skip-jira-check'],
    });
    assert.equal(threw, false);
    assert.equal(methodsOf(calls, 'createWorkflowDispatch').length, 0);
  });

  it('a dispatch error is logged and never fails or changes the validation outcome', async () => {
    restore = mockJiraFetch(new FakeJira(new Map([['CNV-100', makeIssue('CNV-100', 'Bug')]]), {}));
    const calls: AutofixCall[] = [];
    const base = autofixOctokit({}, calls);
    const octokit = {
      ...base,
      actions: {
        createWorkflowDispatch: async () => {
          throw new Error('Resource not accessible by integration');
        },
      },
    } as unknown as typeof base;
    await assert.rejects(
      executeJiraValidation({
        baseBranch: 'main',
        config: CONFIG,
        octokit,
        prAuthor: 'alice',
        prNumber: 7,
        prTitle: 'CNV-100: Fix the thing',
        statusOctokit: octokit,
        triggerJiraAutofix: true,
      }),
      HandledValidationError,
    );
    assert.ok(addLabelsOf(calls).includes('do-not-merge/jira-invalid'));
  });
});
