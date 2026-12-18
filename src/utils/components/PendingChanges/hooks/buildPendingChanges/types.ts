import { type ReactNode } from 'react';
import { type NavigateFunction } from 'react-router';
import { type TFunction } from 'i18next';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type CloudIdentityProvider } from '@kubevirt-utils/components/CloudIdentity';
import {
  getVirtualMachineDetailsTabLabel,
  type VirtualMachineDetailsTab,
} from '@kubevirt-utils/constants/tabs-constants';
import { updateVM } from '@kubevirt-utils/resources/vm/utils/update';

import { getTabURL } from '../../utils/helpers';
import { type PendingChange } from '../../utils/types';

export type BuildPendingChangesParams = {
  affinityChanged: boolean;
  authorizedSSHKeys: Record<string, string>;
  bootModeChanged: boolean;
  bootOrderChanged: boolean;
  cloudIdentityChanged: boolean;
  cloudIdentityProvider?: CloudIdentityProvider;
  cloudInitChanged: boolean;
  cluster: string;
  cpuMemoryChanged: boolean;
  createModal: (render: (props: { isOpen: boolean; onClose: () => void }) => ReactNode) => void;
  dedicatedResourcesChanged: boolean;
  effectiveEvictionStrategy?: string;
  evictionStrategyChanged: boolean;
  hideYamlTab: boolean;
  hostnameChanged: boolean;
  instanceTypeChanged: boolean;
  instanceTypeExpandedSpec: V1VirtualMachine;
  modifiedCDROMs: string[];
  modifiedEnvDisks: string[];
  modifiedGPUDevices: string[];
  modifiedGuestSystemAccessLog: boolean;
  modifiedHeadlessMode: boolean;
  modifiedHostDevices: string[];
  modifiedNICs: string[];
  modifiedVolumesHotplug: V1VirtualMachine['spec']['template']['spec']['volumes'];
  modifiedVSOCK: boolean;
  navigate: NavigateFunction;
  nodeSelectorChanged: boolean;
  sshServiceChanged: boolean;
  startStrategyChanged: boolean;
  t: TFunction;
  tolerationsChanged: boolean;
  updateAuthorizedSSHKeys: (keys: Record<string, string>) => void;
  vm: V1VirtualMachine;
  vmi: V1VirtualMachineInstance;
};

export type PendingChangeContext = {
  createModal: BuildPendingChangesParams['createModal'];
  createProps: (
    tab: VirtualMachineDetailsTab,
    additionalAction?: () => void,
  ) => Pick<PendingChange, 'handleAction' | 'tab' | 'tabLabel'>;
  onSubmit: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine>;
  params: BuildPendingChangesParams;
};

export const createPendingChangeContext = (
  params: BuildPendingChangesParams,
): PendingChangeContext => {
  const { navigate, t, vm } = params;

  const createProps = (
    tab: VirtualMachineDetailsTab,
    additionalAction?: () => void,
  ): Pick<PendingChange, 'handleAction' | 'tab' | 'tabLabel'> => {
    const tabLabels = getVirtualMachineDetailsTabLabel(t);
    return {
      handleAction: (): void => {
        navigate(getTabURL(vm, tab));
        additionalAction?.();
      },
      tab,
      tabLabel: tabLabels[tab],
    };
  };

  return { createModal: params.createModal, createProps, onSubmit: updateVM, params };
};
