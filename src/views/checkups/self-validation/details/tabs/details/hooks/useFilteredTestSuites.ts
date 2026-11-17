import { useMemo } from 'react';

import { JobResults } from '../../../../utils';
import { TestSuiteData } from '../TestSuiteCard';

/**
 * Hook to filter and format test suites from job results
 */
export const useFilteredTestSuites = (
  results: JobResults | null,
): Array<[string, TestSuiteData]> => {
  return useMemo((): Array<[string, TestSuiteData]> => {
    if (!results?.tests) return [];
    return Object.entries(results.tests).reduce<Array<[string, TestSuiteData]>>(
      (acc, [key, value]) => {
        // Skip empty/null suite payloads (e.g. `compute:` with no body in the results YAML)
        if (key === 'summary' || !value) return acc;

        acc.push([key, value as TestSuiteData]);
        return acc;
      },
      [],
    );
  }, [results?.tests]);
};
