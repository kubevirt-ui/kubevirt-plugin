import { type TFunction } from 'i18next';
import produce from 'immer';

import {
  VirtualMachineCloneModel,
  VirtualMachineModel,
  VirtualMachineSnapshotModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type V1beta1VirtualMachineClone,
  type V1beta1VirtualMachineSnapshot,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  buildRunStrategyPatches,
  getStartingRunStrategy,
} from '@kubevirt-utils/components/RunStrategyModal/utils';
import { fetchProjectNetworkSettings } from '@kubevirt-utils/resources/namespace/fetchProjectNetworkSettings';
import { getProjectPodNetworkPatches } from '@kubevirt-utils/resources/namespace/podNetworkPolicy';
import { getEffectiveRunStrategy } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getRandomChars, truncateToK8sName } from '@kubevirt-utils/utils/nameGenerators';
import { isVM } from '@kubevirt-utils/utils/typeGuards';
import { kubevirtK8sCreate, kubevirtK8sGet } from '@multicluster/k8sRequests';
import { type Patch } from '@openshift-console/dynamic-plugin-sdk';

import { VolumeNamePolicy } from './constants';

const cloneVMToVM: V1beta1VirtualMachineClone = {
  apiVersion: `${VirtualMachineCloneModel.apiGroup}/${VirtualMachineCloneModel.apiVersion}`,
  kind: VirtualMachineCloneModel.kind,
  metadata: {
    name: 'placeholder',
  },
  spec: {
    source: {
      apiGroup: VirtualMachineModel.apiGroup,
      kind: VirtualMachineModel.kind,
      name: 'placeholder-1',
    },
    target: {
      apiGroup: VirtualMachineModel.apiGroup,
      kind: VirtualMachineModel.kind,
      name: 'placeholder-2',
    },
  },
};

export const generateName = (targetName: string): string =>
  truncateToK8sName(targetName, `${getRandomChars(6)}-cr`);

type CloneVMParams = {
  description?: string;
  metadataName?: string;
  namespace: string;
  source: V1beta1VirtualMachineSnapshot | V1VirtualMachine;
  startVM?: boolean;
  targetName: string;
};

export const cloneVM = async ({
  description,
  metadataName,
  namespace,
  source,
  startVM,
  targetName,
}: CloneVMParams): Promise<V1beta1VirtualMachineClone> => {
  let projectPodNetworkPatches: Patch[] = [];

  if (isVM(source)) {
    const { isPodNetworkAllowed } = await fetchProjectNetworkSettings({
      cluster: source.cluster,
      namespaceName: namespace,
    });
    projectPodNetworkPatches = getProjectPodNetworkPatches(source, isPodNetworkAllowed);
  }
  const cloningRequest = produce(cloneVMToVM, (draftCloneData) => {
    draftCloneData.spec.source = {
      apiGroup: isVM(source) ? VirtualMachineModel.apiGroup : VirtualMachineSnapshotModel.apiGroup,
      kind: source.kind,
      name: source.metadata.name,
    };

    draftCloneData.spec.target.name = targetName;

    draftCloneData.metadata.namespace = namespace;

    draftCloneData.metadata.name = metadataName ?? generateName(targetName);

    draftCloneData.spec.volumeNamePolicy = VolumeNamePolicy.PrefixTargetName;

    const patches = projectPodNetworkPatches;

    if (startVM) {
      const sourceVM = source as V1VirtualMachine;
      const targetRunStrategy = getStartingRunStrategy(getEffectiveRunStrategy(sourceVM));
      patches.push(...buildRunStrategyPatches(sourceVM, targetRunStrategy));
    }

    if (description) {
      const hasAnnotations = Boolean(source?.metadata?.annotations);
      const hasExistingDescription = Boolean(source?.metadata?.annotations?.description);

      if (!hasAnnotations) {
        patches.push({
          op: 'add',
          path: '/metadata/annotations',
          value: { description },
        });
      } else {
        patches.push({
          op: hasExistingDescription ? 'replace' : 'add',
          path: '/metadata/annotations/description',
          value: description,
        });
      }
    }

    if (patches.length > 0) {
      draftCloneData.spec.patches = patches.map((patch) => JSON.stringify(patch));
    }
  });

  return kubevirtK8sCreate<V1beta1VirtualMachineClone>({
    cluster: source?.cluster,
    data: cloningRequest,
    model: VirtualMachineCloneModel,
  });
};

export const vmExists = (
  vmName: string,
  vmNamespace: string,
  cluster?: string,
): Promise<null | V1VirtualMachine> =>
  kubevirtK8sGet<V1VirtualMachine>({
    cluster,
    model: VirtualMachineModel,
    name: vmName,
    ns: vmNamespace,
  }).catch((error) => {
    if (error.code !== 404) {
      throw error;
    }

    return null;
  });

export const getSubmitBtnText = (
  isCloneSucceeded: boolean,
  isCloneInProgress: boolean,
  isVMSource: boolean,
  t: TFunction,
): string => {
  if (isCloneSucceeded) {
    return t('Close');
  }
  if (isCloneInProgress) {
    return t('Cloning');
  }
  return isVMSource ? t('Clone') : t('Create');
};
