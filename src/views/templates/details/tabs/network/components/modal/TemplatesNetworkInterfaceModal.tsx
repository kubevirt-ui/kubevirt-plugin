import { type FC, useCallback } from 'react';

import NetworkInterfaceModal from '@kubevirt-utils/components/NetworkInterfaceModal/NetworkInterfaceModal';
import { type NetworkInterfaceModalOnSubmit } from '@kubevirt-utils/components/NetworkInterfaceModal/types';
import {
  createInterface,
  createNetwork,
} from '@kubevirt-utils/components/NetworkInterfaceModal/utils/networkInterfaceHelpers';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getTemplateModel } from '@kubevirt-utils/resources/template/utils/helpers';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sUpdate } from '@multicluster/k8sRequests';

import { produceTemplateNetwork } from '../../utils';

type TemplatesNetworkInterfaceModalProps = {
  headerText: string;
  isOpen: boolean;
  onClose: () => void;
  template: Template;
};

const TemplatesNetworkInterfaceModal: FC<TemplatesNetworkInterfaceModalProps> = ({
  headerText,
  isOpen,
  onClose,
  template,
}) => {
  const vm = getTemplateVirtualMachineObject(template);

  const onSubmit = useCallback(
    ({
      interfaceLinkState,
      interfaceMACAddress,
      interfaceModel,
      interfaceType,
      isLegacyPasst,
      networkName,
      nicName,
    }: NetworkInterfaceModalOnSubmit) =>
      (): Promise<Template> => {
        const resultNetwork = createNetwork(nicName, networkName);
        const resultInterface = createInterface({
          interfaceLinkState,
          interfaceMACAddress,
          interfaceModel,
          interfaceType,
          isLegacyPasst,
          nicName,
        });

        const updatedTemplate = produceTemplateNetwork(template, (draftVM) => {
          draftVM.spec.template.spec.domain.devices.interfaces.push(resultInterface);
          draftVM.spec.template.spec.networks.push(resultNetwork);
        });

        return kubevirtK8sUpdate({
          cluster: getCluster(template),
          data: updatedTemplate,
          model: getTemplateModel(template),
          name: getName(updatedTemplate),
          ns: getNamespace(updatedTemplate),
        }).then(() => updatedTemplate);
      },
    [template],
  );

  return (
    <NetworkInterfaceModal
      headerText={headerText}
      isOpen={isOpen}
      namespace={template?.metadata?.namespace}
      onClose={onClose}
      onSubmit={onSubmit}
      vm={vm}
    />
  );
};

export default TemplatesNetworkInterfaceModal;
