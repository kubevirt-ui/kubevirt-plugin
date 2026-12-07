import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { createVMFlowTypes } from '@kubevirt-utils/extensions/telemetry/utils/constants';
import { TELEMETRY_UNKNOWN_ERROR_MESSAGE } from '@kubevirt-utils/extensions/telemetry/utils/telemetry-event-constants';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { type Template } from '@kubevirt-utils/resources/template/utils/types';
import { getErrorMessage } from '@kubevirt-utils/utils/errorUtils';

import { eventMonitor } from './eventMonitor';

export { eventMonitor };

export const getTelemetryErrorMessage = (error: unknown): string =>
  getErrorMessage(error) ?? TELEMETRY_UNKNOWN_ERROR_MESSAGE;

export const logEventWithName = (
  key: string,
  properties?: Record<string, unknown>,
  vm?: V1VirtualMachine,
): void => {
  eventMonitor(key, {
    ...properties,
    ...(vm && { vmName: getName(vm) }),
  });
};

export const logITFlowEvent = (
  key: string,
  vm?: V1VirtualMachine,
  properties?: Record<string, unknown>,
): void => logEventWithName(key, { ...properties, flow: createVMFlowTypes.InstanceTypes }, vm);

export const logTemplateFlowEvent = (
  key: string,
  template: Template,
  properties?: Record<string, unknown>,
): void =>
  eventMonitor(key, {
    ...properties,
    flow: createVMFlowTypes.Template,
    templateName: getName(template),
  });

export const logCreationFailed = (eventName: string, error: unknown): void => {
  logEventWithName(eventName, {
    errorMessage: getTelemetryErrorMessage(error),
  });
};
