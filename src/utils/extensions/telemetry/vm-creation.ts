import { type Template, isCommonTemplate } from '@kubevirt-utils/resources/template';
import { getErrorMessage } from '@kubevirt-utils/utils/utils';
import { VMCreationMethod, VMWizardStep } from '@virtualmachines/creation-wizard/utils/constants';

import { VM_CREATED, VM_CREATION_FAILED, VM_CREATION_STARTED } from './utils/constants';
import { eventMonitor } from './telemetry';

// Telemetry property values — kept identical to the main branch's
// TELEMETRY_VM_CREATION_METHOD / TELEMETRY_TEMPLATE_TYPE so the Amplitude series
// stays consistent across versions. Inlined here (rather than backporting the whole
// property-constants module) to keep this a self-contained backport.
export const TELEMETRY_VM_CREATION_METHOD = {
  CLONE: 'clone',
  INSTANCE_TYPE: 'instancetype',
  SCRATCH: 'scratch',
  TEMPLATE: 'template',
} as const;

const TELEMETRY_TEMPLATE_TYPE = {
  PREDEFINED: 'predefined',
  USER_DEFINED: 'user_defined',
} as const;

export type VMCreationMethodTelemetry =
  (typeof TELEMETRY_VM_CREATION_METHOD)[keyof typeof TELEMETRY_VM_CREATION_METHOD];

type TemplateTypeTelemetry = (typeof TELEMETRY_TEMPLATE_TYPE)[keyof typeof TELEMETRY_TEMPLATE_TYPE];

export const mapCreationMethodToTelemetry = (
  method: VMCreationMethod,
): VMCreationMethodTelemetry => {
  switch (method) {
    case VMCreationMethod.CLONE:
      return TELEMETRY_VM_CREATION_METHOD.CLONE;
    case VMCreationMethod.TEMPLATE:
      return TELEMETRY_VM_CREATION_METHOD.TEMPLATE;
    case VMCreationMethod.INSTANCE_TYPE:
    default:
      return TELEMETRY_VM_CREATION_METHOD.INSTANCE_TYPE;
  }
};

export const mapWizardStepToCreationMethodTelemetry = (
  stepId: string,
): undefined | VMCreationMethodTelemetry => {
  switch (stepId) {
    case VMWizardStep.CLONE:
      return TELEMETRY_VM_CREATION_METHOD.CLONE;
    case VMWizardStep.GUEST_OS:
      return TELEMETRY_VM_CREATION_METHOD.INSTANCE_TYPE;
    case VMWizardStep.TEMPLATE:
      return TELEMETRY_VM_CREATION_METHOD.TEMPLATE;
    default:
      return undefined;
  }
};

export const getTemplateTypeTelemetry = (template: Template): TemplateTypeTelemetry =>
  isCommonTemplate(template)
    ? TELEMETRY_TEMPLATE_TYPE.PREDEFINED
    : TELEMETRY_TEMPLATE_TYPE.USER_DEFINED;

export const logVMCreationStarted = (creationMethod: VMCreationMethodTelemetry): void => {
  eventMonitor(VM_CREATION_STARTED, { creationMethod });
};

export const logVMCreated = (
  creationMethod: VMCreationMethodTelemetry,
  options?: { templateType?: TemplateTypeTelemetry },
): void => {
  eventMonitor(VM_CREATED, {
    creationMethod,
    ...(options?.templateType && { templateType: options.templateType }),
  });
};

export const logVMCreationFailed = (
  creationMethod: VMCreationMethodTelemetry,
  error: unknown,
  options?: { templateType?: TemplateTypeTelemetry },
): void => {
  const errorCode = (error as { code?: string })?.code;

  eventMonitor(VM_CREATION_FAILED, {
    creationMethod,
    errorMessage: getErrorMessage(error),
    ...(errorCode && { errorCode }),
    ...(options?.templateType && { templateType: options.templateType }),
  });
};
