import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { isDNS1123Subdomain } from '@kubevirt-utils/utils/dns1123SubdomainValidation';

import { generateBulkSnapshotName, generateSnapshotName } from './utils';

const vm: V1VirtualMachine = {
  metadata: { name: 'my.vm' },
  spec: { template: {} },
};

describe('generateSnapshotName', () => {
  it('preserves dots from the VM name in the generated snapshot name', () => {
    const snapshotName = generateSnapshotName(vm);

    expect(snapshotName).toMatch(/^my\.vm-snapshot-\d{8}-\d{6}$/);
    expect(isDNS1123Subdomain(snapshotName)).toBe(true);
  });

  it('removes a dot at the VM name truncation boundary', () => {
    const snapshotName = generateSnapshotName({
      metadata: { name: `${'a'.repeat(37)}.rest` },
      spec: { template: {} },
    });

    expect(snapshotName).not.toContain('.-');
    expect(snapshotName.length).toBeLessThanOrEqual(63);
    expect(isDNS1123Subdomain(snapshotName)).toBe(true);
  });
});

describe('generateBulkSnapshotName', () => {
  it('removes a dot at the VM name truncation boundary', () => {
    const snapshotName = generateBulkSnapshotName(`${'a'.repeat(51)}.rest`, 'a.b', 'a1b2c3');

    expect(snapshotName).toBe(`${'a'.repeat(51)}-a1b2c3-a.b`);
    expect(snapshotName).not.toContain('.-');
    expect(snapshotName.length).toBeLessThanOrEqual(63);
    expect(isDNS1123Subdomain(snapshotName)).toBe(true);
  });
});
