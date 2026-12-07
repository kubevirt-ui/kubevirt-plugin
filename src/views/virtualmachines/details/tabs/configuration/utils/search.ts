import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import type { CloudIdentityProvider } from '@kubevirt-utils/components/CloudIdentity/types/types';
import {
  type SearchItem,
  type SearchItemWithTab,
} from '@kubevirt-utils/components/ConfigurationSearch/types';
import { t } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getCreationTimestamp } from '@kubevirt-utils/resources/shared/metadata';
import { hasS390xArchitecture } from '@kubevirt-utils/resources/vm/utils/architecture';
import { getInstanceTypeMatcher } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';

export type {
  SearchItem,
  SearchItemWithTab,
} from '@kubevirt-utils/components/ConfigurationSearch/types';

export type SearchItemGetter = (
  vm?: V1VirtualMachine,
  cloudIdentityProvider?: CloudIdentityProvider,
) => SearchItem[];

export const getDetailsTabBootIds: SearchItemGetter = () => [
  { description: t('Change boot mode'), id: 'boot-mode', title: t('Boot mode') },
  { id: 'boot-management', title: t('Boot management') },
  { description: t('Change boot order'), id: 'boot-order', title: t('Boot order') },
  { id: 'start-pause-mode', title: t('Start in pause mode') },
];

export const getDetailsTabHardwareIds: SearchItemGetter = (vm) => [
  { id: 'hardware-devices', title: t('Hardware devices') },
  {
    id: 'gpu-devices',
    isDisabled: hasS390xArchitecture(vm),
    title: t('GPU devices'),
  },
  { id: 'host-devices', title: t('Host devices') },
];

export const getDetailsTabMainIds: SearchItemGetter = (vm, cloudIdentityProvider) => [
  ...(cloudIdentityProvider ? [{ id: 'cloud-identity', title: t('Cloud identity') }] : []),
  { id: 'deletion-protection', title: t('Deletion protection') },
  { id: 'enable-vsock', title: t('Enable VSOCK') },
  { id: 'guest-system-log-access', title: t('Guest system log access') },
  { id: 'headless-mode', title: t('Headless mode') },
  { id: 'hostname', title: t('Hostname') },
  { id: 'panic-detection', title: t('Panic detection') },
  {
    id: 'cpu-memory',
    isDisabled: Boolean(getInstanceTypeMatcher(vm)) && !getCreationTimestamp(vm),
    title: t('CPU | Memory'),
  },
  {
    id: 'workload-profile',
    isDisabled: Boolean(getInstanceTypeMatcher(vm)),
    title: t('Workload profile'),
  },
  { description: 'VirtualMachine Description', id: 'description', title: t('Description') },
  { id: 'details', title: t('Details') },
];

export const getStorageTabIds: SearchItemGetter = () => [
  { id: 'disks', title: t('Disks') },
  { id: 'environment', title: t('Environment') },
];

export const getNetworkTabIds: SearchItemGetter = () => [{ id: 'network', title: t('Network') }];

export const getSchedulingTabIds: SearchItemGetter = () => [
  { id: 'scheduling', title: t('Scheduling') },
  { id: 'node-selector', title: t('Node selector') },
  { id: 'tolerations', title: t('Tolerations') },
  { id: 'affinity', title: t('Affinity') },
  { id: 'descheduler', title: t('Descheduler') },
  { id: 'dedicated-resources', title: t('Dedicated resources') },
  { id: 'eviction-strategy', title: t('Eviction strategy') },
  { id: 'run-strategy', title: t('Run strategy') },
];

export const getSSHTabIds: SearchItemGetter = () => [
  { id: 'ssh', title: t('SSH') },
  { id: 'ssh-access', title: t('SSH access') },
  { id: 'public-ssh-key', title: t('Public SSH key') },
];

export const getMetadataTabIds: SearchItemGetter = () => [
  { id: 'metadata', title: t('Labels and annotations') },
  { id: 'labels', title: t('Labels') },
  { id: 'annotations', title: t('Annotations') },
];

export const getInitialRunTabIds: SearchItemGetter = () => [
  { id: 'sysprep', title: t('Sysprep') },
  { id: 'cloud-init', title: t('Cloud-init') },
  { id: 'initial-run', title: t('Initial run') },
];

const getTabsIds = (
  vm: V1VirtualMachine,
  cloudIdentityProvider?: CloudIdentityProvider,
): { [key: string]: SearchItem[] } => ({
  details: [
    ...getDetailsTabBootIds(),
    ...getDetailsTabHardwareIds(vm),
    ...getDetailsTabMainIds(vm, cloudIdentityProvider),
  ],
  initial: getInitialRunTabIds(),
  metadata: getMetadataTabIds(),
  network: getNetworkTabIds(),
  scheduling: getSchedulingTabIds(),
  ssh: getSSHTabIds(),
  storage: getStorageTabIds(),
});

export const getSearchItems = (
  vm: V1VirtualMachine,
  cloudIdentityProvider?: CloudIdentityProvider,
): SearchItemWithTab[] =>
  Object.entries(getTabsIds(vm, cloudIdentityProvider))
    .map(([tab, value]) => value.map((element) => ({ element, tab })))
    .flat()
    .sort((a, b) => a.element.title.localeCompare(b.element.title));

export const expandURLHash = (
  ids: string[],
  hash: string,
  callBack: (val: boolean) => void,
): void => {
  for (const val of ids) {
    if (hash.toLowerCase().endsWith(val.toLowerCase())) {
      return callBack(true);
    }
  }
};
