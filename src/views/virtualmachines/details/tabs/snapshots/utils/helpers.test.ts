import { type TFunction } from 'i18next';

import { type V1beta1VirtualMachineSnapshot } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  DNS1123SubdomainMaxLength,
  isDNS1123Subdomain,
} from '@kubevirt-utils/utils/dns1123SubdomainValidation';

import { getVMRestoreSnapshotResource, validateSnapshotTimeout } from './helpers';

const t = ((key: string) => key) as TFunction;

describe('validateSnapshotTimeout', () => {
  it('should allow empty timeout', () => {
    expect(validateSnapshotTimeout(t, '')).toBeUndefined();
    expect(validateSnapshotTimeout(t, undefined)).toBeUndefined();
  });

  it('should allow positive integers', () => {
    expect(validateSnapshotTimeout(t, '1')).toBeUndefined();
    expect(validateSnapshotTimeout(t, '3600')).toBeUndefined();
  });

  it('should reject zero', () => {
    expect(validateSnapshotTimeout(t, '0')).toBe('Timeout must be greater than 0');
  });

  it('should reject non-numeric strings', () => {
    expect(validateSnapshotTimeout(t, 'abc')).toBe('Timeout must be a number');
  });

  it('should reject scientific notation (regression: CNV-96227)', () => {
    expect(validateSnapshotTimeout(t, '1e1')).toBe('Timeout must be a number');
    expect(validateSnapshotTimeout(t, '1E10')).toBe('Timeout must be a number');
  });

  it('should reject decimal values', () => {
    expect(validateSnapshotTimeout(t, '1.5')).toBe('Timeout must be a number');
  });

  it('should reject negative values', () => {
    expect(validateSnapshotTimeout(t, '-1')).toBe('Timeout must be a number');
  });
});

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
