import { type FC, useCallback, useEffect, useMemo, useState } from 'react';

import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { useNoChangesMade } from '@kubevirt-utils/hooks/useNoChangesMade';
import usePasstFeatureFlag from '@kubevirt-utils/hooks/usePasstFeatureFlag';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { interfaceTypesProxy } from '@kubevirt-utils/resources/vm/utils/network/constants';
import { getNetworkInterfaceType } from '@kubevirt-utils/resources/vm/utils/network/selectors';
import { NetworkInterfaceState } from '@kubevirt-utils/resources/vm/utils/network/types';
import { getInterfaces } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { generatePrettyName } from '@kubevirt-utils/utils/nameGenerators';
import { getNoModalChangesTooltip } from '@kubevirt-utils/utils/text';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { Checkbox, FormGroup } from '@patternfly/react-core';
import {
  getConfigInterfaceStateFromVM,
  isLinkStateEditable,
} from '@virtualmachines/details/tabs/configuration/network/utils/utils';

import NetworkInterfaceAdvancedSettings from './components/NetworkInterfaceAdvancedSettings';
import NetworkInterfaceModelSelect from './components/NetworkInterfaceModelSelect';
import NetworkInterfaceNetworkSelect from './components/NetworkInterfaceNetworkSelect/NetworkInterfaceNetworkSelect';
import { type NetworkInterfaceModalProps } from './types';
import { interfaceModelType } from './utils/constants';
import { getNetworkName } from './utils/networkInterfaceHelpers';

export type { NetworkInterfaceModalOnSubmit } from './types';

const NetworkInterfaceModal: FC<NetworkInterfaceModalProps> = ({
  headerText,
  isOpen,
  namespace,
  nicPresentation = { iface: null, network: null },
  onClose,
  onSubmit,
  vm,
}) => {
  const { t } = useKubevirtTranslation();
  const { iface = null, network = null } = nicPresentation;

  const { featureEnabled: passtEnabled, isLegacyPasst } = usePasstFeatureFlag();
  const [nicName, setNicName] = useState(() => network?.name ?? generatePrettyName('nic'));
  const [interfaceModel, setInterfaceModel] = useState(iface?.model ?? interfaceModelType.VIRTIO);
  const [networkName, setNetworkName] = useState(() => getNetworkName(network));
  const [networkSelectError, setNetworkSelectError] = useState<boolean>(false);
  const [interfaceType, setInterfaceType] = useState<string>(
    () => interfaceTypesProxy[getNetworkInterfaceType(iface)],
  );
  const [interfaceMACAddress, setInterfaceMACAddress] = useState(iface?.macAddress);
  const [macError, setMacError] = useState<boolean>(false);
  const [interfaceLinkState, setInterfaceLinkState] = useState<NetworkInterfaceState>(() =>
    !network ? NetworkInterfaceState.UP : getConfigInterfaceStateFromVM(vm, nicName),
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const [isBootSource, setIsBootSource] = useState<boolean>(Boolean(iface?.bootOrder));

  useEffect(() => {
    if (interfaceType === interfaceTypesProxy.sriov)
      setInterfaceLinkState(NetworkInterfaceState.UNSUPPORTED);
  }, [interfaceType]);

  const isNicNameTaken = useMemo(
    () =>
      (getInterfaces(vm) ?? []).some(
        (otherInterface) => otherInterface.name === nicName && otherInterface.name !== iface?.name,
      ),
    [vm, nicName, iface],
  );

  const isValid = nicName && networkName && !networkSelectError && !macError && !isNicNameTaken;

  const noChangesMade = useNoChangesMade({
    interfaceLinkState,
    interfaceMACAddress,
    interfaceModel,
    interfaceType,
    isBootSource,
    networkName,
    nicName,
  });

  const onSubmitModal = useCallback(() => {
    return onSubmit?.({
      interfaceLinkState: isLinkStateEditable(interfaceLinkState) ? interfaceLinkState : undefined,
      interfaceMACAddress,
      interfaceModel,
      interfaceType,
      isBootSource,
      isLegacyPasst,
      networkName,
      nicName,
    });
  }, [
    nicName,
    networkName,
    interfaceModel,
    interfaceMACAddress,
    interfaceLinkState,
    interfaceType,
    isBootSource,
    onSubmit,
    isLegacyPasst,
  ]);

  return (
    <TabModal<K8sResourceCommon>
      headerText={headerText}
      isDisabled={!isValid || noChangesMade}
      isOpen={isOpen}
      obj={vm}
      onClose={onClose}
      onSubmit={onSubmitModal()}
      shouldWrapInForm
      submitDisabledTooltip={noChangesMade ? getNoModalChangesTooltip(t) : undefined}
    >
      <NetworkInterfaceModelSelect
        interfaceModel={interfaceModel}
        setInterfaceModel={setInterfaceModel}
      />
      <NetworkInterfaceNetworkSelect
        editInitValueNetworkName={getNetworkName(network) ?? undefined}
        isEditing={Boolean(network) && Boolean(iface)}
        namespace={namespace ?? getNamespace(vm)}
        networkName={networkName}
        setInterfaceType={setInterfaceType}
        setNetworkName={setNetworkName}
        setSubmitDisabled={setNetworkSelectError}
        vm={vm}
      />
      <FormGroup fieldId="nic-boot-source">
        <Checkbox
          id="nic-boot-source"
          isChecked={isBootSource}
          label={t('Use as boot source')}
          onChange={(_event, checked) => setIsBootSource(checked)}
        />
      </FormGroup>
      <NetworkInterfaceAdvancedSettings
        interfaceLinkState={interfaceLinkState}
        interfaceMACAddress={interfaceMACAddress}
        interfaceType={interfaceType}
        isExpanded={isExpanded}
        isNicNameTaken={isNicNameTaken}
        networkName={networkName}
        nicName={nicName}
        passtEnabled={passtEnabled}
        setInterfaceLinkState={setInterfaceLinkState}
        setInterfaceMACAddress={setInterfaceMACAddress}
        setInterfaceType={setInterfaceType}
        setIsExpanded={setIsExpanded}
        setMacError={setMacError}
        setNicName={setNicName}
        vm={vm}
      />
    </TabModal>
  );
};

export default NetworkInterfaceModal;
