import {
  type V1Network,
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
  type V1VirtualMachineInstanceNetworkInterface,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { DEFAULT_NETWORK_INTERFACE } from '@kubevirt-utils/resources/vm/utils/constants';
import { updateInterface } from '@kubevirt-utils/resources/vm/utils/network/patch';
import {
  getConfigInterfaceState,
  getConfigInterfaceStateFromVM,
  hasAutoAttachedPodNetwork,
  isSRIOVNetworkByVM,
} from '@kubevirt-utils/resources/vm/utils/network/selectors';
import { NetworkInterfaceState } from '@kubevirt-utils/resources/vm/utils/network/types';
import { patchVM } from '@kubevirt-utils/resources/vm/utils/patch';
import { getInterfaces } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import {
  getVMIInterfaces,
  getVMIStatusInterfaces,
} from '@kubevirt-utils/resources/vmi/utils/selectors';
import { isNetworkInterfaceState } from '@kubevirt-utils/utils/typeGuards';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { isRunning } from '@virtualmachines/utils/utils';
import { isStopped } from '@virtualmachines/utils/virtualMachineStatuses';

import { ABSENT } from './constants';

export const isActiveOnGuest = (
  vmi: V1VirtualMachineInstance,
  nicName: string,
  isVMRunning?: boolean,
): boolean =>
  (isVMRunning ? getVMIStatusInterfaces(vmi) : getVMIInterfaces(vmi))?.some(
    (iface) => iface?.name === nicName,
  );

export const isAbsent = (vm: V1VirtualMachine, nicName: string): boolean =>
  getInterfaces(vm)?.find((iface) => iface?.name === nicName)?.state === ABSENT;

export const isPendingNICAdd = (
  vm: V1VirtualMachine,
  vmi: V1VirtualMachineInstance,
  nicName: string,
): boolean => {
  const vmRunning = isRunning(vm);
  const vmiAvailable = !!vmi;

  return (
    vmRunning &&
    vmiAvailable &&
    (!isActiveOnGuest(vmi, nicName, vmRunning) || isAbsent(vm, nicName))
  );
};

export const interfaceNotFound = (vm: V1VirtualMachine, nicName: string): boolean =>
  !Boolean(getInterfaces(vm)?.find((iface) => iface?.name === nicName));

//special case - when u add ephemeral nic from vm console terminal
export const isInterfaceEphemeral = (
  network: V1Network,
  ifaceVMIStatus: V1VirtualMachineInstanceNetworkInterface,
): boolean => {
  const ifaceVMI = !network && ifaceVMIStatus && ifaceVMIStatus?.infoSource === 'guest-agent';

  return ifaceVMI;
};

export const isPendingNICRemoval = (
  vm: V1VirtualMachine,
  vmi: V1VirtualMachineInstance,
  nicName: string,
): boolean => {
  if (!vmi || isStopped(vm)) return false;

  const isVMRunning = isRunning(vm);

  const autoAttachPodInterface = hasAutoAttachedPodNetwork(vm);

  if (
    autoAttachPodInterface &&
    nicName === DEFAULT_NETWORK_INTERFACE.name &&
    isActiveOnGuest(vmi, nicName, isVMRunning)
  )
    return false;

  return interfaceNotFound(vm, nicName) && isActiveOnGuest(vmi, nicName, isVMRunning);
};

export { getConfigInterfaceState, getConfigInterfaceStateFromVM, isSRIOVNetworkByVM };

export const isSRIOVInterface = <T extends { sriov?: object }>(iface: T): boolean => !!iface?.sriov;

export const getRuntimeInterfaceState = (simpleIfaceState: string): NetworkInterfaceState => {
  return isNetworkInterfaceState(simpleIfaceState) ? simpleIfaceState : NetworkInterfaceState.NONE;
};

export const setNetworkInterfaceState = (
  vm: V1VirtualMachine,
  nicName: string,
  desiredState: NetworkInterfaceState,
): Promise<V1VirtualMachine | void> => {
  const interfaces = getInterfaces(vm) ?? [];
  const index = interfaces.findIndex((iface) => iface?.name === nicName);

  if (index < 0) return undefined;

  const currentValue = interfaces[index];

  return patchVM(
    vm,
    updateInterface({
      currentValue,
      index,
      nextValue: { ...currentValue, state: desiredState },
    }),
  ).catch((error) => kubevirtConsole.error(error));
};

export const isLinkStateEditable = (state: NetworkInterfaceState): boolean =>
  state === NetworkInterfaceState.DOWN || state === NetworkInterfaceState.UP;
