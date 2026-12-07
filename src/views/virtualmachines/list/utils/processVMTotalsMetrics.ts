import { type V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { METRICS } from '@kubevirt-utils/components/Charts/MetricChartUtils/constants';
import {
  findUnit,
  getHumanizedValue,
} from '@kubevirt-utils/components/Charts/MetricChartUtils/hooks/utils';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { getCPU, getMemory } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getVCPUCount } from '@kubevirt-utils/resources/vm/utils/utils';
import { convertToBaseValue, humanizeCpuCores } from '@kubevirt-utils/utils/humanize.js';

export const getValueWithUnitText = (bytes: number, metric: string): string => {
  const unit = findUnit(metric, bytes);
  const value = getHumanizedValue(metric, bytes, unit).toLocaleString();

  return `${value} ${unit}`;
};

export const getCpuRequestedText = (vmis: V1VirtualMachineInstance[]): string => {
  const totalCPU = vmis.map((vmi) => getCPU(vmi)).reduce((acc, cpu) => acc + getVCPUCount(cpu), 0);

  return humanizeCpuCores(totalCPU).string;
};

export const getCpuUsageText = (cpuUsage: number): string => {
  if (isNaN(cpuUsage)) {
    return NO_DATA_DASH;
  }
  return humanizeCpuCores(cpuUsage).string;
};

export const getMemoryCapacityText = (vmis: V1VirtualMachineInstance[]): string => {
  const bytes = vmis
    .map((vmi) => convertToBaseValue(getMemory(vmi)) ?? 0)
    .reduce((acc, cur) => acc + cur, 0);

  return getValueWithUnitText(bytes, METRICS.MEMORY);
};
