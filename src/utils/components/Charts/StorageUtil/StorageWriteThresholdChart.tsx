import { type FC } from 'react';

import { type V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useVMQueries from '@kubevirt-utils/hooks/useVMQueries';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getCluster } from '@multicluster/helpers/selectors';
import { PrometheusEndpoint } from '@openshift-console/dynamic-plugin-sdk';
import {
  Chart,
  ChartArea,
  ChartAxis,
  ChartGroup,
  ChartVoronoiContainer,
} from '@patternfly/react-charts/victory';
import chart_color_blue_300 from '@patternfly/react-tokens/dist/esm/chart_color_blue_300';
import { useFleetPrometheusPoll } from '@stolostron/multicluster-sdk';
import useDuration from '@virtualmachines/details/tabs/metrics/hooks/useDuration';

import ComponentReady from '../ComponentReady/ComponentReady';
import useResponsiveCharts from '../hooks/useResponsiveCharts';
import {
  addTimestampToTooltip,
  formatStorageWriteThresholdTooltipData,
  MILLISECONDS_MULTIPLIER,
  tickFormat,
  TICKS_COUNT,
} from '../utils/utils';

type StorageThresholdChartProps = {
  vmi: V1VirtualMachineInstance;
};

const GIB_IN_BYTES = 1024;

const StorageWriteThresholdChart: FC<StorageThresholdChartProps> = ({ vmi }) => {
  const { currentTime, duration, timespan } = useDuration();

  const queries = useVMQueries(vmi);
  const { height, ref, width } = useResponsiveCharts();

  const [data, loaded, error] = useFleetPrometheusPoll({
    cluster: getCluster(vmi),
    endpoint: PrometheusEndpoint?.QUERY_RANGE,
    endTime: currentTime,
    namespace: getNamespace(vmi),
    query: queries?.FILESYSTEM_WRITE_USAGE,
    timespan,
  });

  const isLoading = !loaded;
  const storageWriteData = data?.data?.result?.[0]?.values;

  const chartData = storageWriteData?.map(([timestamp, value]) => {
    return { x: new Date(timestamp * MILLISECONDS_MULTIPLIER), y: Number(value) / GIB_IN_BYTES };
  });

  return (
    <ComponentReady error={error} isLoading={isLoading} isReady={!isEmpty(chartData)}>
      <div className="util-threshold-chart" ref={ref}>
        <Chart
          containerComponent={
            <ChartVoronoiContainer
              constrainToVisibleArea
              labels={addTimestampToTooltip(formatStorageWriteThresholdTooltipData)}
            />
          }
          domain={{
            x: [currentTime - timespan, currentTime],
          }}
          height={height}
          padding={35}
          scale={{ x: 'time', y: 'linear' }}
          width={width}
        >
          <ChartAxis
            axisComponent={<></>}
            style={{
              ticks: { stroke: 'transparent' },
            }}
            tickCount={TICKS_COUNT}
            tickFormat={tickFormat(duration, currentTime)}
          />
          <ChartGroup>
            <ChartArea
              data={chartData}
              style={{
                data: {
                  stroke: chart_color_blue_300.value,
                },
              }}
            />
          </ChartGroup>
        </Chart>
      </div>
    </ComponentReady>
  );
};

export default StorageWriteThresholdChart;
