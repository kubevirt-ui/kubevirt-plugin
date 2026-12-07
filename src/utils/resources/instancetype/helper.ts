import { VirtualMachineClusterInstancetypeModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { VirtualMachineInstancetypeModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type V1InstancetypeMatcher,
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { isVM } from '@kubevirt-utils/utils/typeGuards';
import { type K8sModel } from '@openshift-console/dynamic-plugin-sdk';

import { getAnnotation } from '../shared/metadata';
import {
  CLUSTER_INSTANCE_TYPE_NAME_ANNOTATION,
  CLUSTER_PREFERENCE_NAME_ANNOTATION,
  NAMESPACED_INSTANCE_TYPE_NAME_ANNOTATION,
  NAMESPACED_PREFERENCE_NAME_ANNOTATION,
} from './constants';

export const getInstanceTypeModelFromMatcher = (
  instanceTypeMatcher: V1InstancetypeMatcher,
): K8sModel => {
  if (isEmpty(instanceTypeMatcher?.kind)) return VirtualMachineClusterInstancetypeModel;

  return instanceTypeMatcher.kind.toLowerCase().includes('cluster')
    ? VirtualMachineClusterInstancetypeModel
    : VirtualMachineInstancetypeModel;
};

export const isExpandableSpecVM = (vm: V1VirtualMachine | V1VirtualMachineInstance): boolean =>
  isVM(vm)
    ? !isEmpty(vm?.spec?.instancetype) || !isEmpty(vm?.spec?.preference)
    : !!getInstanceTypeNameFromAnnotation(vm) || !!getPreferenceNameFromAnnotation(vm);

export const isInstanceTypeVM = (vm: V1VirtualMachine | V1VirtualMachineInstance): boolean =>
  isVM(vm) ? !isEmpty(vm?.spec?.instancetype) : !!getInstanceTypeNameFromAnnotation(vm);

export const getInstanceTypeNameFromAnnotation = (
  vm: V1VirtualMachine | V1VirtualMachineInstance,
): string | undefined =>
  getAnnotation(vm, NAMESPACED_INSTANCE_TYPE_NAME_ANNOTATION) ??
  getAnnotation(vm, CLUSTER_INSTANCE_TYPE_NAME_ANNOTATION);

export const getPreferenceNameFromAnnotation = (
  vm: V1VirtualMachine | V1VirtualMachineInstance,
): string | undefined =>
  getAnnotation(vm, NAMESPACED_PREFERENCE_NAME_ANNOTATION) ??
  getAnnotation(vm, CLUSTER_PREFERENCE_NAME_ANNOTATION);
