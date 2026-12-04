/** Shared test fixture (no tests here): the slice of Octokit used by validation + autofix. */

import type { Octokit } from '@octokit/rest';

export type Call = { args: unknown; method: string };

export type FakeOptions = {
  author?: string;
  branches?: string[];
  files?: Array<{ filename: string; patch?: string; status?: string }>;
  labelEvents?: Array<{ actor: string; label: string }>;
  labels?: string[];
  ownersContent?: null | string;
  state?: string;
  title?: string;
};

export const OWNERS = 'approvers:\n  - alice\n  - bob\n';

export const fakeOctokit = (options: FakeOptions, calls: Call[]): Octokit => {
  const labels = new Set(options.labels ?? []);
  const record = (method: string) => async (args: unknown) => {
    calls.push({ args, method });
  };
  const listEvents = async () => ({
    data: (options.labelEvents ?? []).map((e) => ({
      actor: { login: e.actor },
      event: 'labeled',
      label: { name: e.label },
    })),
  });
  const listComments = async () => ({ data: [] as Array<{ body: string; id: number }> });
  const listFiles = async () => ({ data: options.files ?? [] });
  const listBranches = async () => ({
    data: (options.branches ?? ['release-5.0']).map((name) => ({ name })),
  });
  return {
    actions: { createWorkflowDispatch: record('createWorkflowDispatch') },
    issues: {
      addLabels: record('addLabels'),
      createComment: record('createComment'),
      createLabel: async () => ({ data: {} }),
      getLabel: async ({ name }: { name: string }) => {
        if (!labels.has(name)) throw Object.assign(new Error('Not Found'), { status: 404 });
        return { data: {} };
      },
      listComments,
      listEvents,
      listLabelsOnIssue: async () => ({ data: [...labels].map((name) => ({ name })) }),
      removeLabel: record('removeLabel'),
      updateComment: record('updateComment'),
    },
    paginate: async (method: unknown) => {
      if (method === listEvents) return (await listEvents()).data;
      if (method === listComments) return (await listComments()).data;
      if (method === listFiles) return (await listFiles()).data;
      if (method === listBranches) return (await listBranches()).data;
      return [];
    },
    pulls: {
      get: async () => ({
        data: {
          base: { ref: 'main' },
          body: 'PR body',
          head: { sha: 'abc123' },
          state: options.state ?? 'open',
          title: options.title ?? 'CNV-100: Fix the thing',
          user: { login: options.author ?? 'alice' },
        },
      }),
      listFiles,
    },
    repos: {
      createCommitStatus: record('createCommitStatus'),
      getContent: async () => {
        if (options.ownersContent === null) throw new Error('Not Found');
        const content = options.ownersContent ?? OWNERS;
        return { data: { content: Buffer.from(content, 'utf8').toString('base64') } };
      },
      listBranches,
    },
  } as unknown as Octokit;
};

export const methodsOf = (calls: Call[], method: string): unknown[] =>
  calls.filter((c) => c.method === method).map((c) => c.args);

export const commentBodies = (calls: Call[]): string[] =>
  calls
    .filter((c) => c.method === 'createComment' || c.method === 'updateComment')
    .map((c) => (c.args as { body: string }).body);
