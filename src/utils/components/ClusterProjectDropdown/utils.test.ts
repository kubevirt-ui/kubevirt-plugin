import type { K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import {
  appendCreatedProject,
  getCreatedProjectAccessReview,
  getResourceNames,
  isCreatedProjectOnDropdownCluster,
  mergeNamespacesWithCreated,
  pruneExtraProjects,
} from './utils';

const project = (name: string, cluster?: string): K8sResourceCommon => ({
  ...(cluster ? { cluster } : {}),
  metadata: { name },
});

describe('ClusterProjectDropdown utils', () => {
  describe('pruneExtraProjects', () => {
    it('does not prune when the watch list is empty or missing', () => {
      const extras = [project('new-project')];

      expect(pruneExtraProjects(extras, null)).toBe(extras);
      expect(pruneExtraProjects(extras, undefined)).toBe(extras);
      expect(pruneExtraProjects(extras, [])).toBe(extras);
    });

    it('prunes extras whose names are already in the watch list', () => {
      const extras = [project('new-project'), project('other')];
      const next = pruneExtraProjects(extras, [project('new-project')]);

      expect(next).toEqual([project('other')]);
    });
  });

  describe('mergeNamespacesWithCreated', () => {
    it('returns null when there are no namespaces and no extras', () => {
      expect(mergeNamespacesWithCreated(null, [])).toBeNull();
    });

    it('returns extras when namespaces have not loaded', () => {
      expect(mergeNamespacesWithCreated(null, [project('new-project')])).toEqual([
        project('new-project'),
      ]);
    });

    it('prefers the watched resource when names overlap', () => {
      const watched = project('new-project');
      const extra = { ...project('new-project'), apiVersion: 'extra' };

      expect(mergeNamespacesWithCreated([watched], [extra, project('created')])).toEqual([
        watched,
        project('created'),
      ]);
    });
  });

  describe('appendCreatedProject', () => {
    it('appends a named project once', () => {
      const created = project('new-project');

      expect(appendCreatedProject([], created)).toEqual([created]);
      expect(appendCreatedProject([created], created)).toEqual([created]);
    });

    it('skips empty or invalid names', () => {
      expect(appendCreatedProject([], project(''))).toEqual([]);
      expect(appendCreatedProject([], project('My_Project'))).toEqual([]);
    });
  });

  describe('getResourceNames', () => {
    it('drops empty names', () => {
      expect(getResourceNames([project('keep'), project('')])).toEqual(['keep']);
    });
  });

  describe('created project cluster helpers', () => {
    const accessReview = {
      cluster: 'cluster-a',
      group: 'kubevirt.io',
      resource: 'virtualmachines',
      verb: 'create' as const,
    };

    it('treats a missing cluster stamp as the current dropdown cluster', () => {
      expect(isCreatedProjectOnDropdownCluster(project('new-project'), 'cluster-a')).toBe(true);
    });

    it('rejects extras from another cluster', () => {
      expect(
        isCreatedProjectOnDropdownCluster(project('new-project', 'cluster-b'), 'cluster-a'),
      ).toBe(false);
    });

    it('rewrites the access review cluster when the project cluster differs', () => {
      expect(
        getCreatedProjectAccessReview(project('new-project', 'cluster-b'), accessReview),
      ).toEqual({
        ...accessReview,
        cluster: 'cluster-b',
      });
      expect(
        getCreatedProjectAccessReview(project('new-project', 'cluster-b'), {
          ...accessReview,
          cluster: undefined,
        }),
      ).toEqual({
        ...accessReview,
        cluster: 'cluster-b',
      });
      expect(getCreatedProjectAccessReview(project('new-project'), accessReview)).toBe(
        accessReview,
      );
    });
  });
});
