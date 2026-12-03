import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Octokit } from '@octokit/rest';

import { openCherryPickPR } from './cherry-pick';

type Call = { client: string; method: string };

const prParams = {
  cherryPickBranch: 'cherry-pick-cnv-1-to-release-4.22',
  cherryPickClean: false,
  clonedTickets: [],
  conflictDetails: 'src/app.ts',
  matchedVersion: { archived: false, id: '1', name: 'CNV 4.22', released: false },
  originalPrNumber: 7,
  prTitle: '[release-4.22] CNV-1: fix',
  targetBranch: 'release-4.22',
};

describe('openCherryPickPR', () => {
  it('creates the PR with the workflow client and labels conflicts with the bot client', async () => {
    const calls: Call[] = [];
    const prOctokit = {
      pulls: {
        create: async () => {
          calls.push({ client: 'workflow', method: 'create' });
          return { data: { html_url: 'https://example/pull/9', number: 9 } };
        },
      },
    } as unknown as Octokit;
    const labelOctokit = {
      issues: {
        addLabels: async () => {
          calls.push({ client: 'bot', method: 'addLabels' });
        },
        getLabel: async () => ({ data: { name: 'do-not-merge/has-conflicts' } }),
      },
    } as unknown as Octokit;

    const created = await openCherryPickPR(
      prOctokit,
      labelOctokit,
      'kubevirt-ui',
      'kubevirt-plugin',
      prParams,
    );

    assert.equal(created.number, 9);
    assert.deepEqual(calls, [
      { client: 'workflow', method: 'create' },
      { client: 'bot', method: 'addLabels' },
    ]);
  });
});
