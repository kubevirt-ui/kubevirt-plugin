import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { CursorOutcome } from './cursor-eval';
import { allTicketsPassed, evaluateTickets } from './evaluate';
import { FakeJira, BUG_EDITMETA, EPIC_EDITMETA, makeIssue, VERSIONS } from './fix-fixtures';
import { fixJiraTickets } from './fix';
import { formatFixComment } from './format-fix-comment';

const PR = {
  baseBranch: 'main',
  body: 'body',
  expectedVersion: '5.1',
  files: [],
  title: 'CNV-1: t',
};
const ok = (
  over: Partial<CursorOutcome & { status: 'ok' }> & { evaluation?: unknown } = {},
): CursorOutcome =>
  ({
    evaluation: {
      fieldUpdates: {
        activityType: 'Product / Portfolio Work',
        affectsVersions: ['CNV v4.21.z'],
        priority: 'Major',
        severity: 'Important',
        storyPoints: 5,
      },
      reasoning: { priority: 'user visible', severity: 'data loss', storyPoints: 'small change' },
      ticketEvaluation: { concerns: [], matchesPr: true, summary: 'Ticket matches the PR' },
    },
    model: 'composer-2.5',
    status: 'ok',
    ...over,
  }) as CursorOutcome;

const VALID = (key: string, type = 'Bug') =>
  makeIssue(key, type, {
    components: [{ id: '1', name: 'CNV User Interface' }],
    fixVersions: [VERSIONS[0]!],
    priority: { id: '3', name: 'Major' },
    versions: [VERSIONS[1]!],
    ...{
      customfield_10028: 3,
      customfield_10464: { value: 'Product / Portfolio Work' },
      customfield_10840: { value: 'Low' },
    },
  });

const setup = (
  issues: Array<ReturnType<typeof makeIssue>>,
  editMeta: Record<string, typeof BUG_EDITMETA>,
) => {
  const jira = new FakeJira(new Map(issues.map((i) => [i.key, i])), editMeta);
  const prompts: string[] = [];
  const deps = (outcome: CursorOutcome) => ({
    evaluate: async (prompt: string) => {
      prompts.push(prompt);
      return outcome;
    },
    expectedVersion: '5.1',
    jira: jira.asClient(),
    pr: PR,
  });
  const evaluate = () => evaluateTickets(jira.asClient(), [...jira.issues.keys()], '5.1', 'main');
  return { deps, evaluate, jira, prompts };
};

describe('fixJiraTickets', () => {
  it('Bug missing all fields: composer-2.5 fills every editable field with ONE PUT and re-validation passes', async () => {
    const { deps, evaluate, jira, prompts } = setup([makeIssue('CNV-1', 'Bug')], {
      'CNV-1': BUG_EDITMETA,
    });
    const before = await evaluate();
    assert.equal(allTicketsPassed(before), false);

    const result = await fixJiraTickets(deps(ok()), before);

    assert.equal(result.model, 'composer-2.5');
    assert.equal(result.anyUpdated, true);
    assert.equal(jira.updates.length, 1);
    assert.equal(result.tickets[0]?.applied.length, 7);
    assert.deepEqual(result.tickets[0]?.manual, []);
    assert.equal(prompts.length, 1);
    assert.ok(prompts[0]?.includes('issue type: Bug'));
    assert.equal(allTicketsPassed(await evaluate()), true);
  });

  it('Epic whose editmeta omits Severity & Affects Version/s: only editable fields sent; evaluation + remaining reported', async () => {
    const { deps, evaluate, jira } = setup([makeIssue('CNV-2', 'Epic')], {
      'CNV-2': EPIC_EDITMETA,
    });
    const result = await fixJiraTickets(deps(ok()), await evaluate());

    const fields = jira.updates[0]?.payload.fields ?? {};
    assert.ok(!('customfield_10840' in fields) && !('versions' in fields));
    assert.equal(result.tickets[0]?.error, null);
    assert.equal(result.tickets[0]?.manual.length, 2);
    const comment = formatFixComment(result) ?? '';
    assert.ok(
      comment.includes('CNV-2 (Epic)') &&
        comment.includes('Ticket evaluation') &&
        comment.includes('Severity: not editable'),
    );
    assert.equal(allTicketsPassed(await evaluate()), false);
  });

  it('mismatch (matchesPr false): no Jira write, evaluation + concerns shown in the comment', async () => {
    const { deps, evaluate, jira } = setup([makeIssue('CNV-1', 'Bug')], { 'CNV-1': BUG_EDITMETA });
    const mismatch = ok({
      evaluation: {
        // Perfectly valid suggestions: they must STILL not be written for a mismatched ticket.
        fieldUpdates: { priority: 'Major', severity: 'Low', storyPoints: 3 },
        reasoning: {},
        ticketEvaluation: {
          concerns: ['PR changes storage, ticket is about networking @everyone'],
          matchesPr: false,
          summary: 'Wrong ticket',
        },
      },
    });
    const result = await fixJiraTickets(deps(mismatch), await evaluate());
    assert.equal(jira.updates.length, 0, 'zero updateIssue calls for a mismatched ticket');
    assert.equal(result.anyUpdated, false);
    assert.equal(result.tickets[0]?.mismatch, true);
    assert.equal(result.tickets[0]?.updated, false);
    assert.ok((result.tickets[0]?.manual.length ?? 0) > 0, 'failing checks still listed');
    const comment = formatFixComment(result) ?? '';
    assert.ok(
      comment.includes('Jira was not updated') &&
        comment.includes('does not appear to match the PR'),
    );
    assert.ok(comment.includes('does NOT match the PR') && comment.includes('Wrong ticket'));
    assert.ok(comment.includes('Concern: PR changes storage'));
    assert.ok(!comment.includes('@everyone'), 'mentions are defused');
    assert.ok(comment.includes('`composer-2.5`'));
  });

  it('already-valid ticket: 0 Cursor calls, 0 editmeta reads, 0 Jira writes', async () => {
    const { deps, evaluate, jira, prompts } = setup([VALID('CNV-1')], { 'CNV-1': BUG_EDITMETA });
    const before = await evaluate();
    assert.equal(allTicketsPassed(before), true);
    const result = await fixJiraTickets(deps(ok()), before);
    assert.deepEqual([prompts.length, jira.editMetaCalls.length, jira.updates.length], [0, 0, 0]);
    assert.equal(result.anyUpdated, false);
    assert.equal(formatFixComment(result), null);
  });

  it('mixed PR: fixes only the failing ticket, never the valid one', async () => {
    const { deps, evaluate, jira } = setup([VALID('CNV-1'), makeIssue('CNV-2', 'Bug')], {
      'CNV-1': BUG_EDITMETA,
      'CNV-2': BUG_EDITMETA,
    });
    const result = await fixJiraTickets(deps(ok()), await evaluate());
    assert.deepEqual(
      jira.updates.map((u) => u.key),
      ['CNV-2'],
    );
    assert.equal(result.tickets.length, 1);
  });

  it('hallucinated model values are rejected and never written; deterministic fixes still apply', async () => {
    const { deps, evaluate, jira } = setup([makeIssue('CNV-1', 'Bug')], { 'CNV-1': BUG_EDITMETA });
    const bad = ok({
      evaluation: {
        fieldUpdates: {
          activityType: 'Nope',
          affectsVersions: ['CNV v0.0.0'],
          priority: 'Undefined',
          severity: 'Blocker',
          storyPoints: 1,
        },
        reasoning: {},
        ticketEvaluation: { concerns: [], matchesPr: true, summary: 's' },
      },
    });
    const result = await fixJiraTickets(deps(bad), await evaluate());
    assert.deepEqual(jira.updates[0]?.payload, {
      fields: { fixVersions: [{ id: '11' }] },
      update: { components: [{ add: { name: 'CNV User Interface' } }] },
    });
    assert.equal(result.tickets[0]?.manual.length, 5);
  });

  it('Cursor unavailable (no key / CLI / timeout): deterministic fixes still run and the reason is reported', async () => {
    const { deps, evaluate, jira } = setup([makeIssue('CNV-1', 'Bug')], { 'CNV-1': BUG_EDITMETA });
    const down: CursorOutcome = {
      detail: 'AUTOFIX_API_KEY is not set',
      model: 'composer-2.5',
      status: 'no-key',
    };
    const result = await fixJiraTickets(deps(down), await evaluate());
    assert.equal(jira.updates.length, 1);
    assert.equal(result.tickets[0]?.applied.length, 2);
    assert.ok(
      formatFixComment(result)?.includes('unavailable (no-key: AUTOFIX_API_KEY is not set)'),
    );
    // Clean wording, no "model suggestion nothing rejected".
    const manual = result.tickets[0]?.manual ?? [];
    assert.equal(manual.length, 5);
    assert.ok(
      manual.every((m) => m.includes('needs manual input (no model suggestion available)')),
    );
    assert.ok(!formatFixComment(result)?.includes('rejected'));
    assert.ok(!formatFixComment(result)?.includes('nothing'));
  });

  it('a mismatched ticket does not block fixing a matching ticket in the same PR', async () => {
    const { deps, evaluate, jira } = setup([makeIssue('CNV-1', 'Bug'), makeIssue('CNV-2', 'Bug')], {
      'CNV-1': BUG_EDITMETA,
      'CNV-2': BUG_EDITMETA,
    });
    const good = ok();
    const bad = ok({
      evaluation: {
        fieldUpdates: {},
        reasoning: {},
        ticketEvaluation: { concerns: ['unrelated'], matchesPr: false, summary: 'no' },
      },
    });
    const queue = [bad, good];
    const result = await fixJiraTickets(
      { ...deps(good), evaluate: async () => queue.shift() as CursorOutcome },
      await evaluate(),
    );
    assert.deepEqual(
      jira.updates.map((u) => u.key),
      ['CNV-2'],
    );
    assert.deepEqual(
      result.tickets.map((t) => t.mismatch),
      [true, false],
    );
  });

  it('multiple or mismatched existing Fix Versions are never overwritten', async () => {
    const multi = makeIssue('CNV-1', 'Bug', {
      components: [{ id: '1', name: 'CNV User Interface' }],
      fixVersions: [VERSIONS[0]!, VERSIONS[1]!],
    });
    const wrong = makeIssue('CNV-2', 'Bug', {
      components: [{ id: '1', name: 'CNV User Interface' }],
      fixVersions: [VERSIONS[1]!],
    });
    const { deps, evaluate, jira } = setup([multi, wrong], {
      'CNV-1': BUG_EDITMETA,
      'CNV-2': BUG_EDITMETA,
    });
    await fixJiraTickets(deps(ok()), await evaluate());
    for (const { payload } of jira.updates) {
      assert.ok(!('fixVersions' in (payload.fields ?? {})));
    }
    assert.ok((jira.issues.get('CNV-1')?.fields.fixVersions.length ?? 0) === 2);
    assert.equal(jira.issues.get('CNV-2')?.fields.fixVersions[0]?.name, 'CNV v4.21.z');
  });

  it('a per-ticket Jira error is captured and does not stop other tickets', async () => {
    const { deps, evaluate, jira } = setup([makeIssue('CNV-1', 'Bug'), makeIssue('CNV-2', 'Bug')], {
      'CNV-1': BUG_EDITMETA,
      'CNV-2': BUG_EDITMETA,
    });
    jira.failUpdateFor.add('CNV-1');
    const result = await fixJiraTickets(deps(ok()), await evaluate());
    assert.match(result.tickets[0]?.error ?? '', /status 400/);
    assert.equal(result.tickets[1]?.updated, true);
    assert.ok(formatFixComment(result)?.includes('Could not update Jira'));
  });

  it('loads project versions lazily and once: not for Component-only failures', async () => {
    const compOnly = { ...VALID('CNV-1'), fields: { ...VALID('CNV-1').fields, components: [] } };
    const a = setup([compOnly], { 'CNV-1': BUG_EDITMETA });
    await fixJiraTickets(a.deps(ok()), await a.evaluate());
    assert.equal(a.jira.versionCalls, 0);

    const b = setup([makeIssue('CNV-1', 'Bug'), makeIssue('CNV-2', 'Bug')], {
      'CNV-1': BUG_EDITMETA,
      'CNV-2': BUG_EDITMETA,
    });
    await fixJiraTickets(b.deps(ok()), await b.evaluate());
    assert.equal(b.jira.versionCalls, 1);
  });

  it('tickets that could not be fetched are skipped (nothing to fix)', async () => {
    const { deps, evaluate, jira } = setup([], {});
    const results = await evaluateTickets(jira.asClient(), ['CNV-404'], '5.1', 'main');
    const fixed = await fixJiraTickets(deps(ok()), results);
    assert.deepEqual(fixed.tickets, []);
    assert.equal(jira.updates.length, 0);
    void evaluate;
  });
});
