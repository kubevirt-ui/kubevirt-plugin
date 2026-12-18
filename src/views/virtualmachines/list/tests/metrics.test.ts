import { type V1CPU, type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { SINGLE_CLUSTER_KEY } from '@kubevirt-utils/resources/constants';
import { type PrometheusResponse } from '@openshift-console/dynamic-plugin-sdk';

import {
  getCPUUsagePercentage,
  getMemoryUsagePercentage,
  getNetworkUsagePercentage,
  getVMMetricsWithParams,
  Metric,
  setMetricFromResponse,
} from '../metrics';

// VM Constants
const VM_API_VERSION = 'kubevirt.io/v1';
const VM_KIND = 'VirtualMachine';
const DEFAULT_VM_NAME = 'test-vm';
const DEFAULT_NAMESPACE = 'test-namespace';

// Cluster Constants
const MANAGED_CLUSTER_NAME = 'managed-cluster';

// Prometheus Response Constants
const PROMETHEUS_RESULT_TYPE_VECTOR = 'vector';
const PROMETHEUS_STATUS_SUCCESS = 'success';

// Memory Constants (in bytes)
const ONE_GIB_IN_BYTES = 1073741824;
const TWO_GIB_IN_BYTES = 2147483648;
const ONE_MIB_IN_BYTES = 1048576;

jest.mock('@kubevirt-utils/resources/shared/maps', () => ({
  getClusterKey: (obj: { cluster?: string }) => obj?.cluster ?? SINGLE_CLUSTER_KEY,
}));
jest.mock('@kubevirt-utils/resources/shared/metadata', () => ({
  getName: (obj: { metadata?: { name?: string } }) => obj?.metadata?.name,
  getNamespace: (obj: { metadata?: { namespace?: string } }) => obj?.metadata?.namespace,
}));

jest.mock('@kubevirt-utils/resources/vm/utils/utils', () => ({
  getVCPUCount: (cpu: V1CPU) => {
    if (!cpu) return 0;
    return (cpu.sockets ?? 1) * (cpu.cores ?? 1) * (cpu.threads ?? 1);
  },
}));

jest.mock('@multicluster/helpers/selectors', () => ({
  getCluster: (obj: { cluster?: string }) => obj?.cluster,
}));

const createMockVM = (overrides: {
  cluster?: string;
  name?: string;
  namespace?: string;
}): V1VirtualMachine =>
  ({
    apiVersion: VM_API_VERSION,
    cluster: overrides.cluster,
    kind: VM_KIND,
    metadata: {
      name: overrides.name ?? DEFAULT_VM_NAME,
      namespace: overrides.namespace ?? DEFAULT_NAMESPACE,
    },
  }) as V1VirtualMachine;

const createMockPrometheusResponse = (
  results: Array<{ cluster?: string; name: string; namespace: string; value: number }>,
): PrometheusResponse => ({
  data: {
    result: results.map((r) => ({
      metric: { cluster: r.cluster, name: r.name, namespace: r.namespace },
      value: [Date.now() / 1000, String(r.value)],
    })),
    resultType: PROMETHEUS_RESULT_TYPE_VECTOR,
  },
  status: PROMETHEUS_STATUS_SUCCESS,
});

describe('VM Metrics', () => {
  describe('setMetricFromResponse', () => {
    it('should store metrics from Prometheus response for hub and managed clusters', () => {
      const response = createMockPrometheusResponse([
        { name: 'vm-1', namespace: 'ns-1', value: 0.5 },
        { cluster: MANAGED_CLUSTER_NAME, name: 'vm-managed', namespace: 'ns-managed', value: 1.5 },
      ]);

      setMetricFromResponse(response, Metric.CpuUsage);

      expect(getVMMetricsWithParams('vm-1', 'ns-1').cpuUsage).toBe(0.5);
      expect(
        getVMMetricsWithParams('vm-managed', 'ns-managed', MANAGED_CLUSTER_NAME).cpuUsage,
      ).toBe(1.5);
    });

    it('should handle empty/invalid Prometheus responses gracefully', () => {
      expect(() =>
        setMetricFromResponse(
          {
            data: { result: [], resultType: PROMETHEUS_RESULT_TYPE_VECTOR },
            status: PROMETHEUS_STATUS_SUCCESS,
          },
          Metric.NetworkUsage,
        ),
      ).not.toThrow();
      expect(() =>
        setMetricFromResponse(undefined as unknown as PrometheusResponse, Metric.CpuUsage),
      ).not.toThrow();
    });

    it('should store different metric types for the same VM', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'multi-vm', namespace: 'ns', value: 2.5 }]),
        Metric.CpuUsage,
      );
      setMetricFromResponse(
        createMockPrometheusResponse([
          { name: 'multi-vm', namespace: 'ns', value: ONE_GIB_IN_BYTES },
        ]),
        Metric.MemoryUsage,
      );

      const metrics = getVMMetricsWithParams('multi-vm', 'ns');
      expect(metrics.cpuUsage).toBe(2.5);
      expect(metrics.memoryUsage).toBe(ONE_GIB_IN_BYTES);
    });

    it('should handle Prometheus response with missing name or namespace fields', () => {
      // Response with missing name field
      const responseWithMissingName: PrometheusResponse = {
        data: {
          result: [
            {
              metric: { namespace: 'ns-only' } as {
                cluster?: string;
                name: string;
                namespace: string;
              },
              value: [Date.now() / 1000, '1.0'],
            },
          ],
          resultType: PROMETHEUS_RESULT_TYPE_VECTOR,
        },
        status: PROMETHEUS_STATUS_SUCCESS,
      };

      // Response with missing namespace field
      const responseWithMissingNamespace: PrometheusResponse = {
        data: {
          result: [
            {
              metric: { name: 'name-only' } as {
                cluster?: string;
                name: string;
                namespace: string;
              },
              value: [Date.now() / 1000, '2.0'],
            },
          ],
          resultType: PROMETHEUS_RESULT_TYPE_VECTOR,
        },
        status: PROMETHEUS_STATUS_SUCCESS,
      };

      // Should not throw when processing responses with missing fields
      expect(() => setMetricFromResponse(responseWithMissingName, Metric.CpuUsage)).not.toThrow();
      expect(() =>
        setMetricFromResponse(responseWithMissingNamespace, Metric.CpuUsage),
      ).not.toThrow();
    });
  });

  describe('multicluster metrics isolation', () => {
    it('should keep metrics isolated between hub and managed clusters with same VM names', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'dup-vm', namespace: 'dup-ns', value: 1.0 }]),
        Metric.CpuUsage,
      );
      setMetricFromResponse(
        createMockPrometheusResponse([
          { cluster: MANAGED_CLUSTER_NAME, name: 'dup-vm', namespace: 'dup-ns', value: 2.0 },
        ]),
        Metric.CpuUsage,
      );

      const hubVM = createMockVM({ name: 'dup-vm', namespace: 'dup-ns' });
      const managedVM = createMockVM({
        cluster: MANAGED_CLUSTER_NAME,
        name: 'dup-vm',
        namespace: 'dup-ns',
      });
      const vmiCPU: V1CPU = { cores: 2 };

      expect(getCPUUsagePercentage(hubVM, vmiCPU)).toBe(50); // 1.0/2 * 100
      expect(getCPUUsagePercentage(managedVM, vmiCPU)).toBe(100); // 2.0/2 * 100
    });
  });

  describe('getCPUUsagePercentage', () => {
    it('should calculate CPU usage percentage correctly', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'cpu-vm', namespace: 'cpu-ns', value: 2 }]),
        Metric.CpuUsage,
      );

      const vm = createMockVM({ name: 'cpu-vm', namespace: 'cpu-ns' });
      expect(getCPUUsagePercentage(vm, { cores: 4 })).toBe(50);
    });

    it('should return undefined when no CPU data exists', () => {
      const vm = createMockVM({ name: 'no-cpu-vm', namespace: 'no-cpu-ns' });
      expect(getCPUUsagePercentage(vm, { cores: 4 })).toBeUndefined();
    });

    it('should return 0 when CPU usage is zero', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'idle-cpu-vm', namespace: 'idle-cpu-ns', value: 0 }]),
        Metric.CpuUsage,
      );

      const vm = createMockVM({ name: 'idle-cpu-vm', namespace: 'idle-cpu-ns' });
      expect(getCPUUsagePercentage(vm, { cores: 2 })).toBe(0);
    });

    it('should return undefined when VMI CPU is missing', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'no-vmi-cpu-vm', namespace: 'cpu-ns', value: 2 }]),
        Metric.CpuUsage,
      );

      const vm = createMockVM({ name: 'no-vmi-cpu-vm', namespace: 'cpu-ns' });
      expect(getCPUUsagePercentage(vm, undefined)).toBeUndefined();
    });

    it('should handle multi-socket/core/thread CPU configuration', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'complex-vm', namespace: 'complex-ns', value: 4 }]),
        Metric.CpuUsage,
      );

      const vm = createMockVM({ name: 'complex-vm', namespace: 'complex-ns' });
      expect(getCPUUsagePercentage(vm, { cores: 2, sockets: 2, threads: 2 })).toBe(50); // 4/8 vCPUs
    });
  });

  describe('getMemoryUsagePercentage', () => {
    it('should calculate memory usage percentage correctly', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([
          { name: 'mem-vm', namespace: 'mem-ns', value: TWO_GIB_IN_BYTES },
        ]),
        Metric.MemoryUsage,
      );

      const vm = createMockVM({ name: 'mem-vm', namespace: 'mem-ns' });
      expect(getMemoryUsagePercentage(vm, '4Gi')).toBeCloseTo(50, 0);
    });

    it('should calculate memory usage percentage for Ki guest memory units', () => {
      // 1953125Ki = 2000000000 bytes; half usage => 50%
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'ki-vm', namespace: 'ki-ns', value: 1000000000 }]),
        Metric.MemoryUsage,
      );

      const vm = createMockVM({ name: 'ki-vm', namespace: 'ki-ns' });
      expect(getMemoryUsagePercentage(vm, '1953125Ki')).toBeCloseTo(50, 0);
    });

    it('should calculate memory usage percentage for M guest memory units', () => {
      // 1024M = 1024000000 bytes; half usage => 50%
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'm-vm', namespace: 'm-ns', value: 512000000 }]),
        Metric.MemoryUsage,
      );

      const vm = createMockVM({ name: 'm-vm', namespace: 'm-ns' });
      expect(getMemoryUsagePercentage(vm, '1024M')).toBeCloseTo(50, 0);
    });

    it('should return undefined when no memory data', () => {
      expect(
        getMemoryUsagePercentage(
          createMockVM({ name: 'no-mem-vm', namespace: 'no-mem-ns' }),
          '8Gi',
        ),
      ).toBeUndefined();
    });

    it('should return undefined for invalid or zero guest memory capacity', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([
          { name: 'bad-mem-vm', namespace: 'bad-mem-ns', value: ONE_GIB_IN_BYTES },
        ]),
        Metric.MemoryUsage,
      );

      const vm = createMockVM({ name: 'bad-mem-vm', namespace: 'bad-mem-ns' });
      expect(getMemoryUsagePercentage(vm, 'not-a-quantity')).toBeUndefined();
      expect(getMemoryUsagePercentage(vm, '0Gi')).toBeUndefined();
      expect(getMemoryUsagePercentage(vm, '0')).toBeUndefined();
    });
  });

  describe('getNetworkUsagePercentage', () => {
    it('should return network usage value or undefined when no data', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([
          { name: 'net-vm', namespace: 'net-ns', value: ONE_MIB_IN_BYTES },
        ]),
        Metric.NetworkUsage,
      );

      expect(getNetworkUsagePercentage(createMockVM({ name: 'net-vm', namespace: 'net-ns' }))).toBe(
        ONE_MIB_IN_BYTES,
      );
      expect(
        getNetworkUsagePercentage(createMockVM({ name: 'no-net-vm', namespace: 'no-net-ns' })),
      ).toBeUndefined();
    });

    it('should return 0 when network usage is zero', () => {
      setMetricFromResponse(
        createMockPrometheusResponse([{ name: 'idle-net-vm', namespace: 'net-ns', value: 0 }]),
        Metric.NetworkUsage,
      );

      expect(
        getNetworkUsagePercentage(createMockVM({ name: 'idle-net-vm', namespace: 'net-ns' })),
      ).toBe(0);
    });
  });
});
