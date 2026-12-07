import { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { DYNAMIC_CREDENTIALS_SUPPORT } from '@kubevirt-utils/components/DynamicSSHKeyInjection/constants/constants';
import { getIsDynamicSSHInjectionEnabled } from '@kubevirt-utils/resources/vm/utils/selectors';

import { getCloudInitConfigDrive, removeSecretFromVM } from './utils';

const buildCredential = (secretName: string) => ({
  sshPublicKey: {
    propagationMethod: { qemuGuestAgent: { users: ['cloud-user'] } },
    source: { secret: { secretName } },
  },
});

const buildVM = (
  secretNames: string[] = [],
  labels?: Record<string, string>,
): V1VirtualMachine => ({
  metadata: { labels, name: 'test-vm', namespace: 'test-ns' },
  spec: {
    template: {
      spec: {
        domain: { devices: {} },
        ...(secretNames.length > 0 && { accessCredentials: secretNames.map(buildCredential) }),
      },
    },
  },
});

describe('removeSecretFromVM', () => {
  it('deletes all access credentials when secretName is omitted', () => {
    const vm = buildVM(['secret-a', 'secret-b']);

    const result = removeSecretFromVM(vm);

    expect(result.spec.template.spec.accessCredentials).toBeUndefined();
    expect('accessCredentials' in result.spec.template.spec).toBe(false);
  });

  it('removes only the matching secret when multiple credentials exist', () => {
    const vm = buildVM(['secret-a', 'secret-b']);

    const result = removeSecretFromVM(vm, 'secret-a');

    expect(result.spec.template.spec.accessCredentials).toHaveLength(1);
    expect(
      result.spec.template.spec.accessCredentials[0].sshPublicKey.source.secret.secretName,
    ).toBe('secret-b');
  });

  it('deletes the accessCredentials key when the last credential matches', () => {
    const vm = buildVM(['secret-a']);

    const result = removeSecretFromVM(vm, 'secret-a');

    expect('accessCredentials' in result.spec.template.spec).toBe(false);
  });

  it('is a no-op when secretName does not match any credential', () => {
    const vm = buildVM(['secret-a']);

    const result = removeSecretFromVM(vm, 'does-not-exist');

    expect(result).toBe(vm);
    expect(result.spec.template.spec.accessCredentials).toHaveLength(1);
  });
});

describe('getIsDynamicSSHInjectionEnabled', () => {
  it('falls back to the dynamic-credentials-support label when no credential exists', () => {
    expect(
      getIsDynamicSSHInjectionEnabled(buildVM([], { [DYNAMIC_CREDENTIALS_SUPPORT]: 'true' })),
    ).toBe(true);
    expect(
      getIsDynamicSSHInjectionEnabled(buildVM([], { [DYNAMIC_CREDENTIALS_SUPPORT]: 'false' })),
    ).toBe(false);
    expect(getIsDynamicSSHInjectionEnabled(buildVM([]))).toBe(false);
  });
});

describe('getCloudInitConfigDrive', () => {
  it('tolerates blank userData', () => {
    expect(() => getCloudInitConfigDrive(true, { userData: '' })).not.toThrow();
    expect(() => getCloudInitConfigDrive(false, { userData: '' })).not.toThrow();

    const result = getCloudInitConfigDrive(true, { userData: '' });

    expect(result.userData).toContain('runcmd');
  });
});
