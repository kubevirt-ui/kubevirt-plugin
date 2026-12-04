import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import type { GitHubConfig } from '../../types/index';
import type { CursorOutcome } from './cursor-eval';
import { runJiraAutofix } from './autofix-entry';
import { type Call, commentBodies, fakeOctokit, type FakeOptions, methodsOf } from './fake-octokit';
import {
  BUG_EDITMETA,
  EPIC_EDITMETA,
  FakeJira,
  makeIssue,
  mockJiraFetch,
  VERSIONS,
} from './fix-fixtures';

const CONFIG: GitHubConfig = { owner: 'kubevirt-ui', repo: 'kubevirt-plugin', token: 'x' };
const MODEL: CursorOutcome = {
  evaluation: {
    fieldUpdates: {
      activityType: 'Product / Portfolio Work',
      affectsVersions: ['CNV v4.21.z'],
      priority: 'Major',
      severity: 'Low',
      storyPoints: 3,
    },
    reasoning: {},
    ticketEvaluation: { concerns: [], matchesPr: true, summary: 'ok' },
  },
  model: 'composer-2.5',
  status: 'ok',
};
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

describe('runJiraAutofix', () => {
  let restore = (): void => {};
  let evaluated = 0;
  const evaluate = async (): Promise<CursorOutcome> => {
    evaluated += 1;
    return MODEL;
  };
  const saved = process.env.JIRA_TOKEN;
  beforeEach(() => {
    evaluated = 0;
    process.env.JIRA_TOKEN = 'fake';
  });
  afterEach(() => {
    restore();
    if (saved === undefined) delete process.env.JIRA_TOKEN;
    else process.env.JIRA_TOKEN = saved;
  });

  const run = async (
    issue: ReturnType<typeof makeIssue>,
    editMeta = BUG_EDITMETA,
    options: FakeOptions = {},
  ) => {
    const jira = new FakeJira(new Map([[issue.key, issue]]), { [issue.key]: editMeta });
    restore = mockJiraFetch(jira);
    const calls: Call[] = [];
    const octokit = fakeOctokit(options, calls);
    const outcome = await runJiraAutofix({
      config: CONFIG,
      evaluate,
      jira: jira.asClient(),
      octokit,
      prNumber: 7,
      statusOctokit: octokit,
    });
    return { calls, jira, outcome };
  };

  it('failing Bug by a root-OWNERS author: fixes, comments, re-validates once and clears the block label', async () => {
    const { calls, jira, outcome } = await run(makeIssue('CNV-100', 'Bug'), BUG_EDITMETA, {
      labels: ['do-not-merge/jira-invalid'],
    });
    assert.equal(outcome, 'fixed');
    assert.equal(jira.updates.length, 1);
    const bodies = commentBodies(calls);
    assert.ok(
      bodies.some(
        (b) =>
          b.startsWith('<!-- jira-autofix -->') &&
          b.includes('composer-2.5') &&
          b.includes('CNV-100 (Bug)'),
      ),
    );
    assert.ok(
      bodies.some(
        (b) => b.startsWith('<!-- jira-validation -->') && b.includes('Jira Validation Passed'),
      ),
    );
    assert.equal(methodsOf(calls, 'removeLabel').length, 1);
    assert.equal(
      methodsOf(calls, 'createWorkflowDispatch').length,
      0,
      'loop guard: never re-dispatches itself',
    );
  });

  it('still-failing Epic: re-validation reports the remainder and still never re-dispatches', async () => {
    const { calls, outcome } = await run(makeIssue('CNV-100', 'Epic'), EPIC_EDITMETA);
    assert.equal(outcome, 'fixed');
    assert.ok(
      commentBodies(calls).some(
        (b) => b.startsWith('<!-- jira-validation -->') && b.includes('Failed'),
      ),
    );
    assert.deepEqual(methodsOf(calls, 'addLabels'), [
      {
        issue_number: 7,
        labels: ['do-not-merge/jira-invalid'],
        owner: 'kubevirt-ui',
        repo: 'kubevirt-plugin',
      },
    ]);
    assert.equal(methodsOf(calls, 'createWorkflowDispatch').length, 0);
  });

  it('all tickets already valid: no Cursor call, no Jira write, no comment', async () => {
    const { calls, jira, outcome } = await run(VALID);
    assert.equal(outcome, 'all-valid');
    assert.deepEqual([evaluated, jira.updates.length, commentBodies(calls).length], [0, 0, 0]);
  });

  it('nothing writable: comment only, no re-validation', async () => {
    const { calls, jira, outcome } = await run(makeIssue('CNV-100', 'Bug'), {});
    assert.equal(outcome, 'no-change');
    assert.equal(jira.updates.length, 0);
    assert.deepEqual(
      commentBodies(calls).map((b) => b.split('\n')[0]),
      ['<!-- jira-autofix -->'],
    );
  });

  it('trust gate: author not in root OWNERS approvers -> zero Cursor calls, zero Jira writes', async () => {
    const { calls, jira, outcome } = await run(makeIssue('CNV-100', 'Bug'), BUG_EDITMETA, {
      author: 'mallory',
    });
    assert.equal(outcome, 'skipped');
    assert.deepEqual([evaluated, jira.updates.length, commentBodies(calls).length], [0, 0, 0]);
  });

  it('trust gate: unreadable OWNERS fails closed; closed PR is skipped', async () => {
    assert.equal(
      (await run(makeIssue('CNV-100', 'Bug'), BUG_EDITMETA, { ownersContent: null })).outcome,
      'skipped',
    );
    assert.equal(
      (await run(makeIssue('CNV-100', 'Bug'), BUG_EDITMETA, { state: 'closed' })).outcome,
      'skipped',
    );
    assert.equal(evaluated, 0);
  });

  it('skip-jira-check applied by a trusted actor is respected; an untrusted one is ignored', async () => {
    const trusted = await run(makeIssue('CNV-100', 'Bug'), BUG_EDITMETA, {
      labelEvents: [{ actor: 'bob', label: 'skip-jira-check' }],
      labels: ['skip-jira-check'],
    });
    assert.equal(trusted.outcome, 'skipped');
    const untrusted = await run(makeIssue('CNV-100', 'Bug'), BUG_EDITMETA, {
      labelEvents: [{ actor: 'eve', label: 'skip-jira-check' }],
      labels: ['skip-jira-check'],
    });
    assert.equal(untrusted.outcome, 'fixed');
  });

  it('PR title without a CNV ticket does nothing', async () => {
    const { outcome } = await run(makeIssue('CNV-100', 'Bug'), BUG_EDITMETA, {
      title: 'No ticket here',
    });
    assert.equal(outcome, 'skipped');
  });
});
