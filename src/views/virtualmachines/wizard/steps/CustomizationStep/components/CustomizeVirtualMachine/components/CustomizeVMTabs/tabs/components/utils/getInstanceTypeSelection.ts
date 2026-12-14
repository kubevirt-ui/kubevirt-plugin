import { isRedHatInstanceType } from '@kubevirt-utils/components/AddBootableVolumeModal/components/VolumeMetadata/components/InstanceTypeDrilldownSelect/utils/utils';
import { getInstanceTypeSeriesAndSize } from '@kubevirt-utils/components/InstanceTypeModal/utils/util';
import { type InstanceTypeUnion } from '@kubevirt-utils/resources/instancetype/types';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import {
  type InstanceTypeSelection,
  type UserInstanceTypeKind,
} from '@virtualmachines/wizard/form/types';

// Maps a selected InstanceType resource to the Compute resources step's
// `instanceType.compute` selection, keeping both wizard steps in sync.
export const getInstanceTypeSelection = (
  instanceType: InstanceTypeUnion,
): InstanceTypeSelection | null => {
  const name = getName(instanceType);

  if (!name) return null;

  if (isRedHatInstanceType(instanceType)) {
    const { series, size } = getInstanceTypeSeriesAndSize(instanceType);

    return {
      name,
      series: series ?? '',
      size: size ?? '',
      type: 'redhat',
    };
  }

  return {
    kind: instanceType.kind as UserInstanceTypeKind,
    name,
    namespace: getNamespace(instanceType) ?? '',
    type: 'user',
  };
};
