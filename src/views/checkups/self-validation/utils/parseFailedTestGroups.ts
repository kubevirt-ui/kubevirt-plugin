import { isEmpty } from '@kubevirt-utils/utils/utils';

import type { FailedTests } from './constants';
import { parseFailedTest } from './selfValidationResults';

export type ParsedFailedTest = ReturnType<typeof parseFailedTest> & { key: string };

export type ParsedFailedTestGroup = {
  category: string;
  tests: ParsedFailedTest[];
};

const parseGroupTests = (category: string, tests: unknown[]): ParsedFailedTest[] =>
  tests
    .filter((testName): testName is string => typeof testName === 'string' && testName.length > 0)
    .map((testName) => ({
      key: `failed-${category}-${testName}`,
      ...parseFailedTest(testName),
    }));

/**
 * Turns a suite's `failed_tests` into non-empty category groups, parsing each test name and
 * assigning a React key. Supports both the categorized runner format (`Record<string, string[]>`)
 * and the legacy flat list (`string[]`, mapped to a single uncategorized group).
 *
 * This never throws: if the runtime data turns out to be invalid, no groups are returned.
 */
export const parseFailedTestGroups = (
  failedTests?: FailedTests | null,
): ParsedFailedTestGroup[] => {
  if (isEmpty(failedTests) || typeof failedTests !== 'object') return [];

  if (Array.isArray(failedTests)) {
    const tests = parseGroupTests('', failedTests);
    return tests.length > 0 ? [{ category: '', tests }] : [];
  }

  try {
    return Object.entries(failedTests).reduce<ParsedFailedTestGroup[]>((acc, [category, raw]) => {
      if (!Array.isArray(raw)) return acc;
      const tests = parseGroupTests(category, raw);
      if (tests.length > 0) {
        acc.push({ category, tests });
      }
      return acc;
    }, []);
  } catch {
    return [];
  }
};
