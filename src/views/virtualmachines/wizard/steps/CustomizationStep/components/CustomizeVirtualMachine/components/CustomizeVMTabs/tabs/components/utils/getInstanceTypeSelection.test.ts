import { KUBEVIRT_IO } from '@kubevirt-utils/components/AddBootableVolumeModal/components/VolumeMetadata/components/InstanceTypeDrilldownSelect/utils/constants';
import { VENDOR_LABEL } from '@kubevirt-utils/constants/constants';
import { type InstanceTypeUnion } from '@kubevirt-utils/resources/instancetype/types';

import { getInstanceTypeSelection } from './getInstanceTypeSelection';

const redHatInstanceType = {
  apiVersion: 'instancetype.kubevirt.io/v1beta1',
  kind: 'VirtualMachineClusterInstancetype',
  metadata: {
    labels: { [VENDOR_LABEL]: KUBEVIRT_IO },
    name: 'u1.medium',
  },
} as unknown as InstanceTypeUnion;

const userClusterInstanceType = {
  apiVersion: 'instancetype.kubevirt.io/v1beta1',
  kind: 'VirtualMachineClusterInstancetype',
  metadata: { name: 'my-cluster-it' },
} as InstanceTypeUnion;

const userNamespacedInstanceType = {
  apiVersion: 'instancetype.kubevirt.io/v1beta1',
  kind: 'VirtualMachineInstancetype',
  metadata: { name: 'my-it', namespace: 'my-namespace' },
} as InstanceTypeUnion;

describe('getInstanceTypeSelection', () => {
  it('maps a Red Hat InstanceType to a redhat selection with series and size', () => {
    expect(getInstanceTypeSelection(redHatInstanceType)).toEqual({
      name: 'u1.medium',
      series: 'u1',
      size: 'medium',
      type: 'redhat',
    });
  });

  it('maps a user-provided namespaced InstanceType to a user selection', () => {
    expect(getInstanceTypeSelection(userNamespacedInstanceType)).toEqual({
      kind: 'VirtualMachineInstancetype',
      name: 'my-it',
      namespace: 'my-namespace',
      type: 'user',
    });
  });

  it('maps a user-provided cluster InstanceType to a user selection with an empty namespace', () => {
    expect(getInstanceTypeSelection(userClusterInstanceType)).toEqual({
      kind: 'VirtualMachineClusterInstancetype',
      name: 'my-cluster-it',
      namespace: '',
      type: 'user',
    });
  });
});
