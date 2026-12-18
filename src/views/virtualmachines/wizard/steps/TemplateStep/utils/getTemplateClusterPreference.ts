import { type V1beta1VirtualMachineClusterPreference } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import type { ResourceMap } from '@kubevirt-utils/resources/shared/maps';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import { isOpenShiftTemplate, type Template } from '@kubevirt-utils/resources/template/utils/types';
import { getPreferenceMatcher } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';

export const getTemplateClusterPreference = (
  template: Template,
  clusterPreferencesByName: ResourceMap<V1beta1VirtualMachineClusterPreference>,
): null | V1beta1VirtualMachineClusterPreference => {
  if (isOpenShiftTemplate(template)) {
    return null;
  }

  const vmObject = getTemplateVirtualMachineObject(template);
  const preferenceName = getPreferenceMatcher(vmObject)?.name ?? '';

  return clusterPreferencesByName[preferenceName];
};
