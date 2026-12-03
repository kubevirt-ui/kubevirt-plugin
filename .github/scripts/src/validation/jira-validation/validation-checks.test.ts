import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { JiraClient } from '../../jira-client';
import type { DiscoveredFields, JiraIssue } from '../../types/index';
import { REQUIRED_COMPONENT } from '../../types/index';
import { validateTicket } from './validation-checks';

const baseIssue = (overrides: Partial<JiraIssue['fields']> = {}): JiraIssue => ({
  fields: {
    assignee: null,
    components: [{ id: '1', name: REQUIRED_COMPONENT }],
    description: null,
    fixVersions: [{ archived: false, id: '1', name: 'CNV v5.1.0', released: false }],
    issuelinks: [],
    issuetype: { id: '10001', name: 'Story', subtask: false },
    labels: [],
    priority: { id: '3', name: 'Normal' },
    reporter: null,
    status: {
      id: '1',
      name: 'New',
      statusCategory: { key: 'new', name: 'To Do' },
    },
    summary: 'Example ticket',
    versions: [{ archived: false, id: '2', name: 'CNV v5.0.0', released: true }],
    customfield_10016: 3,
    customfield_10464: { value: 'Product / Portfolio Work' },
    customfield_10840: { value: 'Moderate' },
    ...overrides,
  },
  id: '1',
  key: 'CNV-1',
  self: 'https://example.test/CNV-1',
});

const mockJira = (discovered: Partial<DiscoveredFields> = {}): JiraClient =>
  ({
    discoverCustomFields: async () => ({
      activityTypeFieldId: 'customfield_10464',
      severityFieldId: 'customfield_10840',
      storyPointsFieldId: 'customfield_10016',
      ...discovered,
    }),
  }) as JiraClient;

describe('validateTicket priority check', () => {
  it('passes when priority is set to a real value', async () => {
    const checks = await validateTicket(mockJira(), baseIssue(), '5.1.0', 'main');
    const priorityCheck = checks.find((check) => check.name === 'Priority');
    assert.equal(priorityCheck?.passed, true);
    assert.match(priorityCheck?.message ?? '', /Priority: Normal/);
  });

  it('fails when priority is Undefined', async () => {
    const checks = await validateTicket(
      mockJira(),
      baseIssue({ priority: { id: '5', name: 'Undefined' } }),
      '5.1.0',
      'main',
    );
    const priorityCheck = checks.find((check) => check.name === 'Priority');
    assert.equal(priorityCheck?.passed, false);
    assert.match(priorityCheck?.message ?? '', /Priority is not set/);
  });

  it('fails when priority is missing', async () => {
    const checks = await validateTicket(mockJira(), baseIssue({ priority: null }), '5.1.0', 'main');
    const priorityCheck = checks.find((check) => check.name === 'Priority');
    assert.equal(priorityCheck?.passed, false);
  });
});

describe('validateTicket severity check', () => {
  it('passes when severity is a valid option', async () => {
    const checks = await validateTicket(mockJira(), baseIssue(), '5.1.0', 'main');
    const severityCheck = checks.find((check) => check.name === 'Severity');
    assert.equal(severityCheck?.passed, true);
    assert.match(severityCheck?.message ?? '', /Severity: Moderate/);
  });

  it('fails when severity is missing', async () => {
    const checks = await validateTicket(
      mockJira(),
      baseIssue({ customfield_10840: null }),
      '5.1.0',
      'main',
    );
    const severityCheck = checks.find((check) => check.name === 'Severity');
    assert.equal(severityCheck?.passed, false);
    assert.match(severityCheck?.message ?? '', /Severity is not set/);
  });

  it('fails when severity is not an allowed value', async () => {
    const checks = await validateTicket(
      mockJira(),
      baseIssue({ customfield_10840: { value: 'Blocker' } }),
      '5.1.0',
      'main',
    );
    const severityCheck = checks.find((check) => check.name === 'Severity');
    assert.equal(severityCheck?.passed, false);
    assert.match(severityCheck?.message ?? '', /must be Critical, Important, Moderate, or Low/);
    assert.match(severityCheck?.message ?? '', /current: Blocker/);
  });

  it('fails when the Severity field cannot be discovered', async () => {
    const checks = await validateTicket(
      mockJira({ severityFieldId: null }),
      baseIssue(),
      '5.1.0',
      'main',
    );
    const severityCheck = checks.find((check) => check.name === 'Severity');
    assert.equal(severityCheck?.passed, false);
    assert.match(severityCheck?.message ?? '', /Could not discover "Severity" custom field/);
  });
});

describe('validateTicket affects version check', () => {
  const bugFields = {
    issuetype: { id: '10002', name: 'Bug', subtask: false },
  };

  it('passes when a bug has at least one affects version', async () => {
    const checks = await validateTicket(mockJira(), baseIssue(bugFields), '5.1.0', 'main');
    const affectsCheck = checks.find((check) => check.name === 'Affects Version/s');
    assert.equal(affectsCheck?.passed, true);
    assert.match(affectsCheck?.message ?? '', /Affects version: CNV v5.0.0/);
  });

  it('fails when a bug has empty affects versions', async () => {
    const checks = await validateTicket(
      mockJira(),
      baseIssue({ ...bugFields, versions: [] }),
      '5.1.0',
      'main',
    );
    const affectsCheck = checks.find((check) => check.name === 'Affects Version/s');
    assert.equal(affectsCheck?.passed, false);
    assert.match(affectsCheck?.message ?? '', /Affects Version\/s is not set/);
  });

  it('skips affects version check for non-bug issue types', async () => {
    const checks = await validateTicket(
      mockJira(),
      baseIssue({ versions: [] }),
      '5.1.0',
      'main',
    );
    const affectsCheck = checks.find((check) => check.name === 'Affects Version/s');
    assert.equal(affectsCheck, undefined);
  });
});
