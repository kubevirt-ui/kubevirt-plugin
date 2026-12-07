import type { V1GPU, V1HostDevice } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { generatePrettyName } from '@kubevirt-utils/utils/nameGenerators';

import type { HARDWARE_DEVICE_TYPE, HardwareDeviceModalRow } from './constants';

export const getInitialDevices = (
  initialDevices: V1GPU[] | V1HostDevice[],
  type: HARDWARE_DEVICE_TYPE,
): HardwareDeviceModalRow[] =>
  (!isEmpty(initialDevices)
    ? initialDevices
    : [{ deviceName: '', name: generatePrettyName(type) }]
  ).map((device, deviceIndex) => ({ ...device, deviceIndex }));
