import produce from 'immer';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type NetworkInterfaceState } from '@kubevirt-utils/resources/vm/utils/network/types';
import { getInterface } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { ensurePath } from '@kubevirt-utils/utils/utils';

export const setInterfaceLinkState = (
  vm: V1VirtualMachine,
  nicName: string,
  desiredState: NetworkInterfaceState,
): V1VirtualMachine =>
  produce(vm, (draftVM) => {
    ensurePath(draftVM, ['spec.template.spec.domain.devices.interfaces']);
    const interfaceToUpdate = getInterface(draftVM, nicName);
    if (interfaceToUpdate) interfaceToUpdate.state = desiredState;
  });
