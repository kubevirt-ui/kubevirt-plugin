import { type V1beta1VirtualMachineSnapshot } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  DNS1123SubdomainMaxLength,
  isDNS1123Subdomain,
} from '@kubevirt-utils/utils/dns1123SubdomainValidation';

import { getVMRestoreSnapshotResource } from './helpers';

describe('getVMRestoreSnapshotResource', () => {
  it('truncates the restore name while preserving the snapshot reference', () => {
    const snapshotName = 'a'.repeat(DNS1123SubdomainMaxLength);
    const snapshot: V1beta1VirtualMachineSnapshot = {
      metadata: { name: snapshotName, namespace: 'test' },
      spec: {
        source: { apiGroup: 'kubevirt.io', kind: 'VirtualMachine', name: 'my.vm' },
      },
    };

    const restore = getVMRestoreSnapshotResource(snapshot);

    expect(restore.metadata.name.length).toBeLessThanOrEqual(DNS1123SubdomainMaxLength);
    expect(isDNS1123Subdomain(restore.metadata.name)).toBe(true);
    expect(restore.spec.virtualMachineSnapshotName).toBe(snapshotName);
  });
});
