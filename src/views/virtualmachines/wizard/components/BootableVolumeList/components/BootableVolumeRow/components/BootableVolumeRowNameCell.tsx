import type { FC } from 'react';
import { useMemo } from 'react';

import type {
  V1beta1DataImportCron,
  V1beta1DataSource,
  V1beta1DataVolume,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import DeprecatedBadge from '@kubevirt-utils/components/badges/DeprecatedBadge/DeprecatedBadge';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getStatusLabelText } from '@kubevirt-utils/resources/bootableresources/getStatusLabelText';
import { isDeprecated } from '@kubevirt-utils/resources/bootableresources/helpers';
import type { BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { isDataImportCronProgressing } from '@kubevirt-utils/resources/shared/vmAndDataSources';
import { isDataSourceCloning } from '@kubevirt-utils/resources/template/hooks/useVmTemplateSource/utils';
import { Content, ContentVariants, Flex, FlexItem, Label } from '@patternfly/react-core';

import TableData from '../TableData';

import '../../../BootableVolumeList.scss';

type BootableVolumeRowNameCellProps = {
  activeColumnIDs: string[];
  bootableVolume: BootableVolume;
  bootVolumeName: string;
  dataImportCron: V1beta1DataImportCron;
  dataVolume?: null | V1beta1DataVolume;
  icon: string;
};

const BootableVolumeRowNameCell: FC<BootableVolumeRowNameCellProps> = ({
  activeColumnIDs,
  bootableVolume,
  bootVolumeName,
  dataImportCron,
  dataVolume,
  icon,
}) => {
  const { t } = useKubevirtTranslation();

  const isCloning = useMemo(
    () =>
      isDataImportCronProgressing(dataImportCron) ||
      isDataSourceCloning(bootableVolume as V1beta1DataSource),
    [dataImportCron, bootableVolume],
  );
  const statusLabelText = getStatusLabelText({
    dataSource: bootableVolume as V1beta1DataSource,
    dataVolume,
    isCloning,
    t,
  });

  return (
    <TableData activeColumnIDs={activeColumnIDs} dataLabel={t('Name')} id="name" width={15}>
      <Flex alignItems={{ default: 'alignItemsCenter' }} columnGap={{ default: 'columnGapXs' }}>
        <img alt="" className="bootable-volume-row-icon" src={icon} />
        <FlexItem>
          <Content component={ContentVariants.small}>{bootVolumeName}</Content>
        </FlexItem>
        {isDeprecated(bootVolumeName) && <DeprecatedBadge />}
        {statusLabelText && <Label isCompact>{statusLabelText}</Label>}
      </Flex>
    </TableData>
  );
};

export default BootableVolumeRowNameCell;
