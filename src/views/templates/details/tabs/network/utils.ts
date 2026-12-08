import produce from 'immer';
import { type Draft } from 'immer';

import { TemplateModel, VirtualMachineTemplateModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { produceVMNetworks } from '@kubevirt-utils/components/DiskModal/utils/vmProducers';
import { replaceTemplateVM } from '@kubevirt-utils/resources/template/utils/helpers';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import {
  isVirtualMachineTemplate,
  type Template,
} from '@kubevirt-utils/resources/template/utils/types';
import { type NetworkInterfaceState } from '@kubevirt-utils/resources/vm/utils/network/types';
import { getInterface } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sUpdate } from '@multicluster/k8sRequests';

export const produceTemplateNetwork = (
  template: Template,
  updateNetwork: (vmDraft: Draft<V1VirtualMachine>) => void,
): Template => {
  const vm = getTemplateVirtualMachineObject(template);
  const updatedVM = produceVMNetworks(vm, updateNetwork);

  return replaceTemplateVM(template, updatedVM);
};

export const setTemplateNetworkInterfaceState = (
  template: Template,
  nicName: string,
  desiredState: NetworkInterfaceState,
): Promise<Template | void> => {
  const templateVM = getTemplateVirtualMachineObject(template);
  if (!getInterface(templateVM, nicName)) return undefined;

  const updatedTemplate = produce(template, (draftTemplate) => {
    const draftTemplateVM = getTemplateVirtualMachineObject(draftTemplate);
    const interfaceToUpdate = getInterface(draftTemplateVM, nicName);
    interfaceToUpdate.state = desiredState;
  });

  const model = isVirtualMachineTemplate(template) ? VirtualMachineTemplateModel : TemplateModel;

  return kubevirtK8sUpdate({
    cluster: getCluster(template),
    data: updatedTemplate,
    model,
  }).catch((error) => kubevirtConsole.error(error));
};
