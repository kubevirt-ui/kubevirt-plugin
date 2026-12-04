import { TFunction } from 'i18next';

import { TemplateParameter } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  V1beta1DataVolumeSpec,
  V1ContainerDiskSource,
  V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { V1alpha1VirtualMachineTemplateSpecParameters } from '@kubevirt-ui-ext/kubevirt-api/virt-template';
import {
  getParameters,
  isOpenShiftTemplate,
  isVirtualMachineTemplate,
  Template,
} from '@kubevirt-utils/resources/template';
import { getDisks, getVolumes } from '@kubevirt-utils/resources/vm';
import { isPasswordParameter } from '@templates/details/tabs/parameters/utils';
import { NAME_INPUT_FIELD } from '@virtualmachines/creation-wizard/steps/TemplateStep/components/TemplatesCatalog/utils/consts';

export const getTemplateParametersSplit = (
  parameters: TemplateParameter[],
): [required: TemplateParameter[], optional: TemplateParameter[]] =>
  (parameters ?? []).reduce(
    (acc, currentParameter) => {
      if (currentParameter.name === NAME_INPUT_FIELD) return acc;

      acc[currentParameter.required ? 0 : 1].push(currentParameter);
      return acc;
    },
    [[], []],
  );

export const getDiskSource = (
  vm: V1VirtualMachine,
  diskName: string,
): undefined | V1beta1DataVolumeSpec | V1ContainerDiskSource => {
  if (!diskName) return;

  const disk = getDisks(vm)?.find((d) => d.name === diskName);
  const volume = getVolumes(vm)?.find((v) => v.name === disk?.name);

  if (!disk || !volume) return;

  if (volume.containerDisk) {
    return volume.containerDisk;
  }

  if (volume.dataVolume) {
    const dataVolumeTemplate = vm.spec?.dataVolumeTemplates?.find(
      (template) => template.metadata?.name === volume.dataVolume.name,
    );

    return dataVolumeTemplate?.spec;
  }
};

export const changeTemplateParameterValue = (
  template: Template,
  parameterName: string,
  value: string,
): Template => {
  const parameters = getParameters(template)?.map((parameter) => {
    if (parameter.name === parameterName) parameter.value = value;

    return parameter;
  });

  if (isOpenShiftTemplate(template)) template.parameters = parameters;
  if (isVirtualMachineTemplate(template))
    template.spec.parameters = parameters as V1alpha1VirtualMachineTemplateSpecParameters[];

  return template;
};

export const isRequiredParameterUnfulfilled = (param: TemplateParameter): boolean =>
  Boolean(param.required) &&
  param.name !== NAME_INPUT_FIELD &&
  !param.value?.trim() &&
  !param.generate;

export const getFirstUnfulfilledRequiredParameter = (
  template: Template,
): TemplateParameter | undefined =>
  (getParameters(template) ?? []).find(isRequiredParameterUnfulfilled);

export const allRequiredParametersAreFulfilled = (template: Template): boolean =>
  !getFirstUnfulfilledRequiredParameter(template);

export const MIN_CLOUD_USER_PASSWORD_LENGTH = 5;

export const getPasswordParameterValueError = (t: TFunction, value: string): string | undefined => {
  if (value?.length >= MIN_CLOUD_USER_PASSWORD_LENGTH) {
    return;
  }

  return t('Minimum password length is {{ minLength }} characters', {
    minLength: MIN_CLOUD_USER_PASSWORD_LENGTH,
  });
};

export const hasPasswordParameterValueError = (t: TFunction, value: string): boolean =>
  Boolean(getPasswordParameterValueError(t, value));

export const isPasswordParameterValueInvalid = (
  param: TemplateParameter,
  t: TFunction,
): boolean => {
  if (!isPasswordParameter(param.name) || typeof param.value !== 'string') return false;

  // An empty value on a generated parameter is filled in by the template processing.
  if (param.generate !== undefined && !param.value) return false;

  return hasPasswordParameterValueError(t, param.value);
};

export const hasInvalidPasswordParameter = (
  parameters: TemplateParameter[],
  t: TFunction,
): boolean => (parameters ?? []).some((parameter) => isPasswordParameterValueInvalid(parameter, t));

export const getFirstInvalidRequiredPasswordParameter = (
  template: Template,
  t: TFunction,
): TemplateParameter | undefined =>
  (getParameters(template) ?? []).find(
    (parameter) =>
      Boolean(parameter.required) &&
      parameter.name !== NAME_INPUT_FIELD &&
      isPasswordParameterValueInvalid(parameter, t),
  );
