import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ValidationCheck } from '../../types/index';
import type { FieldSuggestions, JiraFixContext } from './fix-plan-types';
import { pickFixVersion, planJiraFixes } from './fix-plan';
import { BUG_EDITMETA, EPIC_EDITMETA, FIELD_IDS, makeIssue, VERSIONS } from './fix-fixtures';

const fail = (name: string): ValidationCheck => ({
  message: `${name} failed`,
  name,
  passed: false,
});
const ALL_FAILING = [
  'Story Points',
  'Fix Version',
  'Component',
  'Activity Type',
  'Priority',
  'Severity',
  'Affects Version/s',
].map(fail);

const GOOD: FieldSuggestions = {
  activityType: 'product / portfolio work',
  affectsVersions: ['CNV v4.21.z'],
  priority: 'Major',
  severity: 'important',
  storyPoints: 5,
};

const ctx = (over: Partial<JiraFixContext> = {}): JiraFixContext => ({
  baseBranch: 'main',
  editMeta: BUG_EDITMETA,
  expectedVersion: '5.1',
  fieldIds: FIELD_IDS,
  issue: makeIssue('CNV-1', 'Bug'),
  projectVersions: VERSIONS,
  reasoning: { storyPoints: 'small fix' },
  suggestions: GOOD,
  ...over,
});

describe('pickFixVersion', () => {
  it('main -> unreleased X.Y.0; release branch -> X.Y.z; never archived/ambiguous', () => {
    assert.equal(pickFixVersion('main', '5.1', VERSIONS)?.name, 'CNV v5.1.0');
    assert.equal(pickFixVersion('release-4.21', '4.21', VERSIONS)?.name, 'CNV v4.21.z');
    assert.equal(pickFixVersion('release-4.19', '4.19', VERSIONS), null);
    assert.equal(pickFixVersion('main', null, VERSIONS), null);
    assert.equal(pickFixVersion('feature-x', '5.1', VERSIONS), null);
    const dup = [...VERSIONS, { archived: false, id: '99', name: 'CNV v5.1.0', released: false }];
    assert.equal(pickFixVersion('main', '5.1', dup), null);
  });
});

describe('planJiraFixes', () => {
  it('Bug missing everything: fills every editable field, schema-validated, in ONE payload', () => {
    const plan = planJiraFixes(ALL_FAILING, ctx());
    assert.deepEqual(plan.manual, []);
    assert.equal(plan.applied.length, 7);
    assert.deepEqual(plan.payload, {
      fields: {
        customfield_10028: 5,
        customfield_10464: { id: '201' },
        customfield_10840: { id: '102' },
        fixVersions: [{ id: '11' }],
        priority: { id: '3' },
        versions: [{ id: '12' }],
      },
      update: { components: [{ add: { name: 'CNV User Interface' } }] },
    });
    assert.equal(plan.applied.find((a) => a.field === 'Story Points')?.reason, 'small fix');
  });

  it('Epic whose editmeta omits Severity and Affects Version/s: only editable fields sent, rest reported', () => {
    const plan = planJiraFixes(
      ALL_FAILING,
      ctx({ editMeta: EPIC_EDITMETA, issue: makeIssue('CNV-2', 'Epic') }),
    );
    const fields = plan.payload?.fields ?? {};
    assert.ok(!('customfield_10840' in fields) && !('versions' in fields));
    assert.equal(plan.applied.length, 5);
    assert.equal(plan.manual.length, 2);
    assert.ok(plan.manual.some((m) => m.startsWith('Severity: not editable on this Epic')));
    assert.ok(
      plan.manual.some((m) => m.startsWith('Affects Version/s: not editable on this Epic')),
    );
  });

  it('never touches passing fields', () => {
    const plan = planJiraFixes(
      [{ message: 'ok', name: 'Priority', passed: true }, fail('Component')],
      ctx(),
    );
    assert.deepEqual(plan.payload, {
      update: { components: [{ add: { name: 'CNV User Interface' } }] },
    });
  });

  it('rejects hallucinated / invalid model values and never writes them', () => {
    const plan = planJiraFixes(
      ALL_FAILING,
      ctx({
        suggestions: {
          activityType: 'Totally Made Up',
          affectsVersions: ['CNV v4.21.z', 'CNV v9.9.9'],
          priority: 'Undefined',
          severity: 'Blocker',
          storyPoints: 1,
        },
      }),
    );
    const sent = Object.keys(plan.payload?.fields ?? {});
    assert.deepEqual(sent.sort(), ['fixVersions']);
    for (const field of [
      'Story Points',
      'Activity Type',
      'Priority',
      'Severity',
      'Affects Version/s',
    ]) {
      assert.ok(
        plan.manual.some(
          (m) => m.startsWith(`${field}: model suggestion`) && m.includes('rejected'),
        ),
        field,
      );
    }
  });

  it('omitted suggestions read "needs manual input", not "rejected"; real bad values still say rejected', () => {
    const omitted = planJiraFixes(ALL_FAILING, ctx({ suggestions: {} }));
    const fieldNames = [
      'Story Points',
      'Activity Type',
      'Priority',
      'Severity',
      'Affects Version/s',
    ];
    for (const field of fieldNames) {
      assert.ok(
        omitted.manual.includes(`${field}: needs manual input (no model suggestion available)`),
        field,
      );
    }
    assert.ok(!omitted.manual.some((m) => m.includes('rejected') || m.includes('nothing')));

    const bad = planJiraFixes([fail('Severity')], ctx({ suggestions: { severity: 'Blocker' } }));
    assert.ok(bad.manual[0]?.includes('model suggestion "Blocker" rejected'));
  });

  it('rejects story points that are fractional, > 21, strings, or missing', () => {
    for (const storyPoints of [2.5, 22, '5', undefined, Number.NaN]) {
      const plan = planJiraFixes([fail('Story Points')], ctx({ suggestions: { storyPoints } }));
      assert.equal(plan.payload, null, String(storyPoints));
    }
    for (const storyPoints of [2, 21]) {
      assert.ok(
        planJiraFixes([fail('Story Points')], ctx({ suggestions: { storyPoints } })).payload,
      );
    }
  });

  it('requires allowedValues to validate option fields (no list -> reject)', () => {
    const editMeta = { ...BUG_EDITMETA, customfield_10840: {} };
    const plan = planJiraFixes([fail('Severity')], ctx({ editMeta }));
    assert.equal(plan.payload, null);
  });

  it('falls back to {name}/{value} when an allowed option has no id', () => {
    const editMeta = {
      ...BUG_EDITMETA,
      customfield_10840: { allowedValues: [{ value: 'Low' }] },
      priority: { allowedValues: [{ name: 'Major' }] },
    };
    const plan = planJiraFixes(
      [fail('Severity'), fail('Priority')],
      ctx({ editMeta, suggestions: { priority: 'Major', severity: 'Low' } }),
    );
    assert.deepEqual(plan.payload?.fields, {
      customfield_10840: { value: 'Low' },
      priority: { name: 'Major' },
    });
  });

  it('Affects Version/s: uses project versions when editmeta has no list, never archived ones', () => {
    const editMeta = { ...BUG_EDITMETA, versions: {} };
    const ok = planJiraFixes(
      [fail('Affects Version/s')],
      ctx({ editMeta, suggestions: { affectsVersions: ['CNV v4.21.z'] } }),
    );
    assert.deepEqual(ok.payload?.fields, { versions: [{ id: '12' }] });
    const archived = planJiraFixes(
      [fail('Affects Version/s')],
      ctx({ editMeta, suggestions: { affectsVersions: ['CNV v4.19.z'] } }),
    );
    assert.equal(archived.payload, null);
  });

  it('never overwrites an existing wrong or multiple Fix Version', () => {
    const wrong = makeIssue('CNV-3', 'Bug', { fixVersions: [VERSIONS[1]!] });
    const plan = planJiraFixes([fail('Fix Version')], ctx({ issue: wrong }));
    assert.equal(plan.payload, null);
    assert.ok(plan.manual[0]?.includes('never overwritten'));

    const multi = makeIssue('CNV-4', 'Bug', { fixVersions: [VERSIONS[0]!, VERSIONS[1]!] });
    const both = planJiraFixes(
      [fail('Fix Version Count'), fail('Fix Version')],
      ctx({ issue: multi }),
    );
    assert.equal(both.payload, null);
    assert.equal(both.manual.length, 2);
  });

  it('Fix Version with an empty field but ambiguous/unknown versions -> manual', () => {
    const plan = planJiraFixes([fail('Fix Version')], ctx({ projectVersions: [] }));
    assert.equal(plan.payload, null);
    assert.ok(plan.manual[0]?.includes('set it manually'));
  });

  it('unknown check names (e.g. Ticket Exists) are only reported', () => {
    const plan = planJiraFixes([fail('Ticket Exists')], ctx());
    assert.equal(plan.payload, null);
    assert.deepEqual(plan.manual, ['Ticket Exists: Ticket Exists failed']);
  });
});
