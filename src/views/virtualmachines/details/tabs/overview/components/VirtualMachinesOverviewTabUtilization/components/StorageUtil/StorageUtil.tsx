import type { FC } from 'react';
import xbytes from 'xbytes';

import type { V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import SubTitleChartLabel from '@kubevirt-utils/components/Charts/ChartLabels/SubTitleChartLabel';
import TitleChartLabel from '@kubevirt-utils/components/Charts/ChartLabels/TitleChartLabel';
import ComponentReady from '@kubevirt-utils/components/Charts/ComponentReady/ComponentReady';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { useVMIFilesystems } from '@kubevirt-utils/resources/vmi/hooks/useVMIFilesystems';
import { removeDuplicatesByName } from '@kubevirt-utils/utils/nameGenerators';
import { ChartDonutUtilization } from '@patternfly/react-charts/victory';

import { UtilizationBlock } from '../UtilizationBlock';

import { filterWritableFilesystems } from './utils';

type StorageUtilProps = {
  vmi: V1VirtualMachineInstance;
};

const StorageUtil: FC<StorageUtilProps> = ({ vmi }) => {
  const { t } = useKubevirtTranslation();

  const [filesystems, loaded] = useVMIFilesystems(vmi);

  const { totalBytes = 0, usedBytes = 0 } =
    filterWritableFilesystems(removeDuplicatesByName(filesystems, 'diskName'))?.reduce(
      (acc, data) => {
        acc.totalBytes += data?.totalBytes;
        acc.usedBytes += data?.usedBytes;
        return acc;
      },
      { totalBytes: 0, usedBytes: 0 },
    ) || {};

  const hasDiskData = totalBytes > 0;
  const usedPercentage = hasDiskData ? (usedBytes / totalBytes) * 100 : 0;

  const isReady = loaded && hasDiskData;

  return (
    <UtilizationBlock
      dataTestId="util-summary-storage"
      title={t('Storage')}
      usageValue={isReady ? xbytes(usedBytes || 0, { fixed: 2, iec: true }) : ''}
      usedOfTotalText={
        isReady
          ? t('Used of {{ total }}', {
              total: xbytes(totalBytes || 0, { fixed: 2, iec: true }),
            })
          : ''
      }
    >
      <ComponentReady isLoading={!loaded} isReady={isReady}>
        <ChartDonutUtilization
          animate
          constrainToVisibleArea
          data={{
            x: t('Storage used'),
            y: usedPercentage,
          }}
          labels={({ datum }) =>
            datum.x ? `${datum.x}: ${xbytes(usedBytes || 0, { fixed: 2, iec: true })}` : null
          }
          style={{ labels: { fontSize: 20 } }}
          subTitle={t('Used')}
          subTitleComponent={<SubTitleChartLabel y={135} />}
          title={`${usedPercentage.toFixed(2) || 0}%`}
          titleComponent={<TitleChartLabel />}
        />
      </ComponentReady>
    </UtilizationBlock>
  );
};

export default StorageUtil;
