import { useWatch } from 'react-hook-form';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useRHELAutomaticSubscription from '@kubevirt-utils/hooks/useRHELAutomaticSubscription/useRHELAutomaticSubscription';
import { renderHook } from '@testing-library/react';
import {
  createPopulatedCloudInitYAML,
  generateVM,
} from '@virtualmachines/wizard/steps/InstanceTypesSteps/hooks/useGenerateVM/utils/generateVM';

import useGenerateVM from './useGenerateVM';

jest.mock('react-hook-form', () => ({ useWatch: jest.fn() }));
jest.mock('@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext', () => ({
  useVMWizard: jest.fn(() => ({ control: {} })),
}));
jest.mock('@kubevirt-utils/hooks/useFeatures/useFeatures', () => ({
  useFeatures: jest.fn(() => ({ featureEnabled: false })),
}));
jest.mock('@kubevirt-utils/hooks/useHyperConvergeConfiguration', () => ({
  __esModule: true,
  default: jest.fn(() => [undefined]),
}));
jest.mock('@kubevirt-utils/hooks/useIPStackType/useIsIPv6SingleStackCluster', () => ({
  __esModule: true,
  default: jest.fn(() => false),
}));
jest.mock('@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings', () => ({
  __esModule: true,
  default: jest.fn(() => [undefined]),
}));
jest.mock(
  '@kubevirt-utils/hooks/useRHELAutomaticSubscription/useRHELAutomaticSubscription',
  () => ({ __esModule: true, default: jest.fn() }),
);
jest.mock('@kubevirt-utils/resources/namespace/hooks/useProjectDefaultNad', () => ({
  __esModule: true,
  default: jest.fn(() => ({ loaded: true, vmCreationNad: undefined })),
}));
jest.mock('@kubevirt-utils/resources/udn/hooks/useNamespaceUDN', () => ({
  __esModule: true,
  default: jest.fn(() => [false]),
}));
jest.mock('@kubevirt-utils/resources/vm/utils/disk/drivers', () => ({
  addWinDriverVolume: jest.fn((vm: V1VirtualMachine) => vm),
}));
jest.mock('@kubevirt-utils/resources/vm/utils/disk/useDriversImage', () => ({
  useDriversImage: jest.fn(() => [undefined]),
}));
jest.mock(
  '@virtualmachines/wizard/steps/InstanceTypesSteps/hooks/useGenerateVM/utils/generateVM',
  () => ({
    createPopulatedCloudInitYAML: jest.fn(),
    generateVM: jest.fn(),
    isWindowBootableVolume: jest.fn(() => false),
  }),
);

type SubscriptionHookResult = ReturnType<typeof useRHELAutomaticSubscription>;

const mockUseWatch = jest.mocked(useWatch);
const mockUseRHELAutomaticSubscription = jest.mocked(useRHELAutomaticSubscription);
const mockCreatePopulatedCloudInitYAML = jest.mocked(createPopulatedCloudInitYAML);
const mockGenerateVM = jest.mocked(generateVM);

// Same references on every render, as useWatch returns for an untouched form.
const VM_DATA = { cluster: undefined, name: 'test-vm', project: 'test-namespace' };
const INSTANCE_TYPE_DATA = {
  preference: { name: 'rhel.9' },
  selectedBootableVolume: null,
};

const randomPassword = (): string => Math.random().toString(36).slice(2);

const buildVM = (name: string, userData: string): V1VirtualMachine =>
  ({
    metadata: { name },
    spec: {
      template: { spec: { volumes: [{ cloudInitNoCloud: { userData }, name: 'cloudinitdisk' }] } },
    },
  }) as V1VirtualMachine;

const fakeGenerateVM: typeof generateVM = ({ context }) =>
  buildVM(context.vmName, context.populatedCloudInitYAML);

// A brand new object on every call, exactly like the real useRHELAutomaticSubscription hook.
const subscriptionResult = (activationKey: string): SubscriptionHookResult =>
  ({
    subscriptionData: { activationKey, organizationID: 'org-id', type: 'Self-Support' },
  }) as unknown as SubscriptionHookResult;

const mockSubscriptionData = (activationKey: string): void => {
  mockUseRHELAutomaticSubscription.mockImplementation(() => subscriptionResult(activationKey));
};

describe('useGenerateVM', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseWatch.mockReturnValue([VM_DATA, INSTANCE_TYPE_DATA] as never);
    // Mirrors the real helper: every call embeds a freshly generated random password.
    mockCreatePopulatedCloudInitYAML.mockImplementation(() => `password: ${randomPassword()}`);
    mockGenerateVM.mockImplementation(fakeGenerateVM);
    mockSubscriptionData('activation-key');
  });

  it('does not regenerate the cloud-init password for structurally equal subscriptionData', () => {
    const { rerender, result } = renderHook(() => useGenerateVM());
    const firstVM = result.current.generatedVM;

    rerender();
    rerender();

    expect(mockCreatePopulatedCloudInitYAML).toHaveBeenCalledTimes(1);
    expect(result.current.generatedVM).toBe(firstVM);
  });

  it('keeps the generated cloud-init userData deep-equal across re-renders', () => {
    const { rerender, result } = renderHook(() => useGenerateVM());
    const firstVM = result.current.generatedVM;

    rerender();

    expect(result.current.generatedVM).toEqual(firstVM);
  });

  it('regenerates the cloud-init when the subscription data actually changes', () => {
    const { rerender, result } = renderHook(() => useGenerateVM());
    const firstVM = result.current.generatedVM;

    mockSubscriptionData('another-activation-key');
    rerender();

    expect(mockCreatePopulatedCloudInitYAML).toHaveBeenCalledTimes(2);
    expect(result.current.generatedVM).not.toEqual(firstVM);
  });
});
