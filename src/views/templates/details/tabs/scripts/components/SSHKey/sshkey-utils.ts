import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { addSecretToVM } from '@kubevirt-utils/components/SSHSecretModal/utils/utils';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import {
  isVirtualMachineTemplate,
  type Template,
} from '@kubevirt-utils/resources/template/utils/types';
import { getAccessCredentials } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

export const updateAccessCredential = (template: Template, secretName: string): void => {
  const vm = getTemplateVirtualMachineObject(template);
  const updatedVM = addSecretToVM(vm, secretName);

  if (isVirtualMachineTemplate(template)) {
    template.spec.virtualMachine = updatedVM;
    return;
  }

  template.objects = (template?.objects || []).map((object) =>
    object.kind !== VirtualMachineModel.kind ? object : updatedVM,
  );
};

export const removeAccessCredential = (template: Template, secretName: string): void => {
  const vm = getTemplateVirtualMachineObject(template);
  const accessCredentials = getAccessCredentials(vm);

  if (isEmpty(accessCredentials)) return;

  const filteredAccessCredentials = accessCredentials.filter(
    (credential) => credential?.sshPublicKey?.source?.secret?.secretName !== secretName,
  );

  if (filteredAccessCredentials.length > 0) {
    vm.spec.template.spec.accessCredentials = filteredAccessCredentials;
    return;
  }

  delete vm.spec.template.spec.accessCredentials;
};
