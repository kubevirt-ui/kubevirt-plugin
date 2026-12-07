import { type FC, useCallback } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import NetworkInterfaceModal from '@kubevirt-utils/components/NetworkInterfaceModal/NetworkInterfaceModal';
import { type NetworkInterfaceModalOnSubmit } from '@kubevirt-utils/components/NetworkInterfaceModal/types';
import {
  createInterface,
  createNetwork,
} from '@kubevirt-utils/components/NetworkInterfaceModal/utils/networkInterfaceHelpers';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { type NetworkPresentation } from '@kubevirt-utils/resources/vm/utils/network/constants';
import { updateInterface, updateNetwork } from '@kubevirt-utils/resources/vm/utils/network/patch';
import { patchVM } from '@kubevirt-utils/resources/vm/utils/patch';
import {
  getInterfaces,
  getNetworks,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { updateVM } from '@kubevirt-utils/resources/vm/utils/update';

import { produceUpdatedVM } from './editNetworkInterfaceUtils';

type VirtualMachinesEditNetworkInterfaceModalProps = {
  isOpen: boolean;
  nicPresentation: NetworkPresentation;
  onClose: () => void;
  vm: V1VirtualMachine;
};

const VirtualMachinesEditNetworkInterfaceModal: FC<
  VirtualMachinesEditNetworkInterfaceModalProps
> = ({ isOpen, nicPresentation, onClose, vm }) => {
  const { t } = useKubevirtTranslation();

  const onSubmit = useCallback(
    ({
      interfaceLinkState,
      interfaceMACAddress,
      interfaceModel,
      interfaceType,
      isBootSource = false,
      isLegacyPasst,
      networkName,
      nicName,
    }: NetworkInterfaceModalOnSubmit): (() => Promise<V1VirtualMachine> | undefined) => {
      const resultNetwork = createNetwork(nicName, networkName);
      const resultInterface = createInterface({
        interfaceLinkState,
        interfaceMACAddress,
        interfaceModel,
        interfaceType,
        isLegacyPasst,
        nicName,
      });

      const existingInterface = nicPresentation.iface;
      const existingNetwork = nicPresentation.network;

      return () => {
        if (!existingNetwork || !existingInterface) {
          return;
        }

        const wasBootSource = Boolean(existingInterface?.bootOrder);

        if (isBootSource !== wasBootSource) {
          const newVM = produceUpdatedVM(
            vm,
            isBootSource,
            resultInterface,
            resultNetwork,
            existingInterface,
            existingNetwork,
          );

          return updateVM(newVM);
        }

        return patchVM(vm, [
          ...updateNetwork({
            currentValue: existingNetwork,
            index: getNetworks(vm)?.indexOf(existingNetwork),
            nextValue: resultNetwork,
          }),
          ...updateInterface({
            currentValue: existingInterface,
            index: getInterfaces(vm)?.indexOf(existingInterface),
            nextValue: resultInterface,
          }),
        ]);
      };
    },
    [vm, nicPresentation],
  );

  return (
    <NetworkInterfaceModal
      headerText={t('Edit network interface')}
      isOpen={isOpen}
      nicPresentation={nicPresentation}
      onClose={onClose}
      onSubmit={onSubmit}
      vm={vm}
    />
  );
};

export default VirtualMachinesEditNetworkInterfaceModal;
