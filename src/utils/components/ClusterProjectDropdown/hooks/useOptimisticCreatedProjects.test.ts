import { ensureAndRefreshAllowedNamespace } from '@kubevirt-utils/hooks/useAllowedNamespaces/allowedNamespacesFetchSignal';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import type { K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { act, renderHook } from '@testing-library/react';

import useOptimisticCreatedProjects from './useOptimisticCreatedProjects';

jest.mock('@kubevirt-utils/hooks/useAllowedNamespaces/allowedNamespacesFetchSignal', () => ({
  ensureAndRefreshAllowedNamespace: jest.fn(),
}));

const mockEnsureAndRefresh = ensureAndRefreshAllowedNamespace as jest.MockedFunction<
  typeof ensureAndRefreshAllowedNamespace
>;

const accessReview = {
  cluster: 'cluster-a',
  group: 'kubevirt.io',
  resource: 'virtualmachines',
  verb: 'create' as const,
};

const project = (name: string, cluster?: string): K8sResourceCommon => ({
  ...(cluster ? { cluster } : {}),
  metadata: { name },
});

describe('useOptimisticCreatedProjects', () => {
  const onProjectCreated = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('adds a created project to extras and refreshes the allow-list', () => {
    const created = project('new-project', 'cluster-a');
    const { result } = renderHook(() =>
      useOptimisticCreatedProjects({
        cluster: 'cluster-a',
        namespaces: [],
        onProjectCreated,
        projectAccessReview: accessReview,
      }),
    );

    act(() => {
      result.current.handleProjectCreated(created);
    });

    expect(getName(result.current.namespacesWithCreated?.[0])).toBe('new-project');
    expect(mockEnsureAndRefresh).toHaveBeenCalledWith(accessReview, 'new-project');
    expect(onProjectCreated).toHaveBeenCalledWith(created);
  });

  it('does not duplicate extras and prunes them once the watch list contains the name', () => {
    const created = project('new-project');
    const { rerender, result } = renderHook(
      ({ namespaces }) =>
        useOptimisticCreatedProjects({
          cluster: 'cluster-a',
          namespaces,
          onProjectCreated,
          projectAccessReview: accessReview,
        }),
      { initialProps: { namespaces: [] as K8sResourceCommon[] } },
    );

    act(() => {
      result.current.handleProjectCreated(created);
      result.current.handleProjectCreated(created);
    });

    expect(result.current.namespacesWithCreated).toHaveLength(1);

    rerender({ namespaces: [created] });

    expect(result.current.namespacesWithCreated).toEqual([created]);
  });

  it('clears extras when the dropdown cluster changes', () => {
    const created = project('new-project', 'cluster-a');
    const { rerender, result } = renderHook(
      ({ cluster }) =>
        useOptimisticCreatedProjects({
          cluster,
          namespaces: [],
          onProjectCreated,
          projectAccessReview: { ...accessReview, cluster },
        }),
      { initialProps: { cluster: 'cluster-a' } },
    );

    act(() => {
      result.current.handleProjectCreated(created);
    });

    rerender({ cluster: 'cluster-b' });

    expect(result.current.namespacesWithCreated).toEqual([]);
  });

  it('does not add extras for a project created on another cluster', () => {
    const { result } = renderHook(() =>
      useOptimisticCreatedProjects({
        cluster: 'cluster-a',
        namespaces: [],
        onProjectCreated,
        projectAccessReview: accessReview,
      }),
    );

    act(() => {
      result.current.handleProjectCreated(project('new-project', 'cluster-b'));
    });

    expect(result.current.namespacesWithCreated).toEqual([]);
    expect(mockEnsureAndRefresh).toHaveBeenCalledWith(
      { ...accessReview, cluster: 'cluster-b' },
      'new-project',
    );
  });
});
