import { useNavigate } from 'react-router';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getChangedCloudIdentity,
  useCloudIdentityProvider,
} from '@kubevirt-utils/components/CloudIdentity';
import useClusterEvictionStrategy from '@kubevirt-utils/components/EvictionStrategy/useClusterEvictionStrategy';
import { getEffectiveEvictionStrategyState } from '@kubevirt-utils/components/EvictionStrategy/utils';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import useHideYamlTab from '@kubevirt-utils/hooks/useHideYamlTab';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtUserSettings from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings';
import { USER_SETTINGS_KEYS } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/const';
import { getCPU, getEvictionStrategy } from '@kubevirt-utils/resources/vm';
import { getCluster } from '@multicluster/helpers/selectors';
import { isRunning } from '@virtualmachines/utils';

import {
  checkBootModeChanged,
  checkBootOrderChanged,
  checkCPUMemoryChanged,
  checkInstanceTypeChanged,
  getChangedAffinity,
  getChangedAuthorizedSSHKey,
  getChangedCDROMs,
  getChangedCloudInit,
  getChangedDedicatedResources,
  getChangedEnvDisks,
  getChangedEvictionStrategy,
  getChangedGPUDevices,
  getChangedGuestSystemAccessLog,
  getChangedHeadlessMode,
  getChangedHostDevices,
  getChangedHostname,
  getChangedNICs,
  getChangedNodeSelector,
  getChangedStartStrategy,
  getChangedTolerations,
  getChangedVolumesHotplug,
  getChangedVSOCK,
} from '../utils/helpers';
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
  const vmEvictionStrategy = getEvictionStrategy(vm);
  const clusterEvictionStrategyState = useClusterEvictionStrategy(cluster);
  const { evictionStrategy: effectiveEvictionStrategy, isResolved: isEvictionStrategyResolved } =
    getEffectiveEvictionStrategyState(vmEvictionStrategy, clusterEvictionStrategyState);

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
    effectiveEvictionStrategy,
    evictionStrategyChanged:
      isEvictionStrategyResolved && getChangedEvictionStrategy(vm, vmi, effectiveEvictionStrategy),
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
