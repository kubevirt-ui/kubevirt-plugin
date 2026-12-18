import produce from 'immer';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';

export const getTemplateVMWithNamespace = (template: Template): undefined | V1VirtualMachine => {
  const vm = getTemplateVirtualMachineObject(template);

  if (!vm?.spec) {
    return undefined;
  }

  return produce(vm, (draftVM) => {
    draftVM.metadata ??= {};
    draftVM.metadata.namespace ??= template?.metadata?.namespace ?? 'default';
  });
};
