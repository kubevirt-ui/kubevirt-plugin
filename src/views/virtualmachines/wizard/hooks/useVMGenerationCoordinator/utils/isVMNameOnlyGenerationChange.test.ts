import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type GeneratedDraftSource } from '@virtualmachines/wizard/hooks/useVMGenerationCoordinator/types';
import { OperatingSystemType } from '@virtualmachines/wizard/steps/InstanceTypesSteps/GuestOSStep/utils/constants';

import { isVMNameOnlyGenerationChange } from './isVMNameOnlyGenerationChange';

const createVM = (name: string): V1VirtualMachine => ({ metadata: { name } }) as V1VirtualMachine;

type SourceOverrides = {
  computeName?: string;
  description?: string;
  folder?: string;
};

const createSource = (
  name: string,
  { computeName = 'u1.medium', description = '', folder = '' }: SourceOverrides = {},
): GeneratedDraftSource =>
  ({
    autoUpdateEnabled: false,
    context: { isUDNManagedNamespace: false },
    deployment: {
      cluster: 'local-cluster',
      description,
      folder,
      name,
      project: 'test-project',
    },
    driversImage: undefined,
    instanceType: {
      bootVolume: null,
      compute: { name: computeName, series: 'u1', size: 'medium', type: 'redhat' },
      operatingSystem: OperatingSystemType.OTHER_LINUX,
      preference: null,
      useBootSource: false,
    },
    subscriptionData: {},
  }) as GeneratedDraftSource;

describe('isVMNameOnlyGenerationChange', () => {
  it('recognizes a name-only change', () => {
    expect(
      isVMNameOnlyGenerationChange(
        createVM('old-vm'),
        createVM('new-vm'),
        createSource('old-vm'),
        createSource('new-vm'),
      ),
    ).toBe(true);
  });

  it('ignores non-structural changes when recognizing a name change', () => {
    expect(
      isVMNameOnlyGenerationChange(
        createVM('old-vm'),
        createVM('new-vm'),
        createSource('old-vm'),
        createSource('new-vm', { description: 'description', folder: 'folder' }),
      ),
    ).toBe(true);
  });

  it('rejects a name change accompanied by a structural input change', () => {
    expect(
      isVMNameOnlyGenerationChange(
        createVM('old-vm'),
        createVM('new-vm'),
        createSource('old-vm'),
        createSource('new-vm', { computeName: 'u1.large' }),
      ),
    ).toBe(false);
  });
});
