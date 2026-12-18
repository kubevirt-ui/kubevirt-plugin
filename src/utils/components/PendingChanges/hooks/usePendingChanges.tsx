import { useNavigate } from 'react-router';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { default as useCloudIdentityProvider } from '@kubevirt-utils/components/CloudIdentity/hooks/useProvider';
import { getChanged as getChangedCloudIdentity } from '@kubevirt-utils/components/CloudIdentity/utils/vm';
import { EVICTION_STRATEGY_DEFAULT } from '@kubevirt-utils/components/EvictionStrategy/constants';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { default as useHideYamlTab } from '@kubevirt-utils/hooks/useHideYamlTab/useHideYamlTab';
import useHyperConvergeConfiguration from '@kubevirt-utils/hooks/useHyperConvergeConfiguration';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtUserSettings from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings';
import { USER_SETTINGS_KEYS } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/const';
import { getEvictionStrategy as getHCOEvictionStrategy } from '@kubevirt-utils/resources/hyperconverged/selectors';
import { getCPU } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getCluster } from '@multicluster/helpers/selectors';
import { isRunning } from '@virtualmachines/utils/utils';

import {
  checkBootModeChanged,
  checkBootOrderChanged,
  checkCPUMemoryChanged,
  checkInstanceTypeChanged,
  getChangedDedicatedResources,
} from '../utils/computeChanges';
import { getChangedAuthorizedSSHKey, getChangedCloudInit } from '../utils/configChanges';
import {
  getChangedGPUDevices,
  getChangedGuestSystemAccessLog,
  getChangedHeadlessMode,
  getChangedHostDevices,
  getChangedVSOCK,
} from '../utils/hardwareChanges';
import { getChangedNICs } from '../utils/networkChanges';
import {
  getChangedAffinity,
  getChangedEvictionStrategy,
  getChangedHostname,
  getChangedNodeSelector,
  getChangedStartStrategy,
  getChangedTolerations,
} from '../utils/schedulingChanges';
import {
  getChangedCDROMs,
  getChangedEnvDisks,
  getChangedVolumesHotplug,
} from '../utils/storageChanges';
import { type PendingChange } from '../utils/types';
import { buildPendingChanges } from './buildPendingChanges';

export const usePendingChanges = (
  vm: V1VirtualMachine,
  vmi: V1VirtualMachineInstance,
  instanceTypeExpandedSpec: V1VirtualMachine,
): PendingChange[] => {
  const { t } = useKubevirtTranslation();
  const cluster = getCluster(vm);

  const navigate = useNavigate();
  const { createModal } = useModal();
  const [authorizedSSHKeys, updateAuthorizedSSHKeys] = useKubevirtUserSettings(
    USER_SETTINGS_KEYS.ssh,
    cluster,
  );
  const { hideYamlTab } = useHideYamlTab();
  const cloudIdentityProvider = useCloudIdentityProvider(cluster);

  const [hyperConverge, hyperLoaded, hyperLoadingError] = useHyperConvergeConfiguration(cluster);

  if (!vmi || !isRunning(vm)) {
    return [];
  }

  return buildPendingChanges({
    affinityChanged: getChangedAffinity(vm, vmi),
    authorizedSSHKeys,
    bootModeChanged: checkBootModeChanged(vm, vmi),
    bootOrderChanged: checkBootOrderChanged(vm, vmi),
    cloudIdentityChanged: getChangedCloudIdentity(vm, vmi),
    cloudIdentityProvider,
    cloudInitChanged: getChangedCloudInit(vm, vmi),
    cluster,
    cpuMemoryChanged: checkCPUMemoryChanged(vm, vmi),
    createModal,
    dedicatedResourcesChanged: getChangedDedicatedResources(
      vm,
      vmi,
      getCPU(vm)?.dedicatedCpuPlacement ?? false,
    ),
    evictionStrategyChanged:
      hyperLoaded &&
      !hyperLoadingError &&
      getChangedEvictionStrategy(
        vm,
        vmi,
        getHCOEvictionStrategy(hyperConverge) ?? EVICTION_STRATEGY_DEFAULT,
      ),
    hideYamlTab,
    hostnameChanged: getChangedHostname(vm, vmi),
    instanceTypeChanged: checkInstanceTypeChanged(vm, vmi),
    instanceTypeExpandedSpec,
    modifiedCDROMs: getChangedCDROMs(vm, vmi),
    modifiedEnvDisks: getChangedEnvDisks(vm, vmi),
    modifiedGPUDevices: getChangedGPUDevices(vm, vmi),
    modifiedGuestSystemAccessLog: getChangedGuestSystemAccessLog(vm, vmi),
    modifiedHeadlessMode: getChangedHeadlessMode(vm, vmi),
    modifiedHostDevices: getChangedHostDevices(vm, vmi),
    modifiedNICs: getChangedNICs(vm, vmi),
    modifiedVolumesHotplug: getChangedVolumesHotplug(vm, vmi),
    modifiedVSOCK: getChangedVSOCK(vm, vmi),
    navigate,
    nodeSelectorChanged: getChangedNodeSelector(vm, vmi),
    sshServiceChanged: getChangedAuthorizedSSHKey(vm, vmi),
    startStrategyChanged: getChangedStartStrategy(vm, vmi),
    t,
    tolerationsChanged: getChangedTolerations(vm, vmi),
    updateAuthorizedSSHKeys,
    vm,
    vmi,
  });
};
