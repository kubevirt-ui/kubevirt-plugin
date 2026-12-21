import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';

import { buildBulkComputeMigrationsPath } from './buildBulkComputeMigrationsPath';

const vm = (namespace: string, cluster?: string): V1VirtualMachine =>
  ({
    cluster,
    metadata: { name: `vm-${namespace}`, namespace },
  }) as V1VirtualMachine;

describe('buildBulkComputeMigrationsPath', () => {
  it('should link to the shared namespace when every VM is in one project', () => {
    expect(buildBulkComputeMigrationsPath([vm('demo'), vm('demo')], 'other')).toBe(
      '/k8s/ns/demo/virtualization-migrations',
    );
  });

  it('should link to the active namespace when the VMs span projects', () => {
    expect(buildBulkComputeMigrationsPath([vm('demo'), vm('other')], 'default')).toBe(
      '/k8s/ns/default/virtualization-migrations',
    );
  });

  it('should link to all clusters when the VMs span clusters', () => {
    expect(
      buildBulkComputeMigrationsPath(
        [vm('demo', 'spoke-a'), vm('other', 'spoke-b')],
        'default',
        'spoke-a',
      ),
    ).toBe('/fleet-virtualization/virtualization-migrations/all-clusters/all-namespaces');
  });
});
