import type { FC } from 'react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { TFunction } from 'i18next';

import { DataSourceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import type { V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import DeprecatedBadge from '@kubevirt-utils/components/badges/DeprecatedBadge/DeprecatedBadge';
import ISOBadge from '@kubevirt-utils/components/ISOBadge/ISOBadge';
import {
  getBootableVolumeGroupVersionKind,
  getDataImportCronFromDataSource,
  isDeprecated,
} from '@kubevirt-utils/resources/bootableresources/helpers';
import { isBootableVolumeISO } from '@kubevirt-utils/resources/bootableresources/isoHelpers';
import { getResourceFromClusterMap } from '@kubevirt-utils/resources/shared/maps';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getResourceUrl } from '@kubevirt-utils/resources/shared/resourceAccess';
import { isDataImportCronProgressing } from '@kubevirt-utils/resources/shared/vmAndDataSources';
import {
  isDataSourceCloning,
  isDataSourceReady,
} from '@kubevirt-utils/resources/template/hooks/useVmTemplateSource/utils';
import MulticlusterResourceLink from '@multicluster/components/MulticlusterResourceLink/MulticlusterResourceLink';
import { ResourceIcon } from '@openshift-console/dynamic-plugin-sdk';
import { Flex, Label } from '@patternfly/react-core';

import type { BootableVolumeCallbacks } from '../bootableVolumesDefinition';

import { appendBootableVolumeContext } from '../../../datasources/hooks/useIsBootableVolumeContext';
import type { BootableResource } from '../../utils/types';
import { getEffectiveCluster } from '../utils/helpers';

import './BootableVolumeNameCell.scss';

type BootableVolumeNameCellProps = {
  callbacks: BootableVolumeCallbacks;
  row: BootableResource;
  t: TFunction;
};

const BootableVolumeNameCell: FC<BootableVolumeNameCellProps> = ({ callbacks, row, t }) => {
  const cluster = getEffectiveCluster(row, callbacks);
  const bootableVolumeName = getName(row);
  const bootableVolumeNamespace = getNamespace(row);
  const isDataSource = row.kind === DataSourceModel.kind;

  const isISO = isBootableVolumeISO(row);

  const isCloning = useMemo(() => {
    if (!isDataSource) return false;

    const dataImportCron = getDataImportCronFromDataSource(
      callbacks.dataImportCrons,
      row as V1beta1DataSource,
    );
    const isProvisioning =
      !isDataSourceReady(row as V1beta1DataSource) &&
      !!getResourceFromClusterMap(
        callbacks.dvSources,
        cluster,
        bootableVolumeNamespace,
        bootableVolumeName,
      );

    return (
      isDataSourceCloning(row as V1beta1DataSource) ||
      isDataImportCronProgressing(dataImportCron) ||
      isProvisioning
    );
  }, [isDataSource, callbacks, row, cluster, bootableVolumeNamespace, bootableVolumeName]);

  const resourceLink = useMemo(() => {
    if (isDataSource && !cluster) {
      const url = getResourceUrl({ model: DataSourceModel, resource: row });
      return (
        <Link
          className="bootable-volume-row__name-link co-resource-item"
          to={appendBootableVolumeContext(url)}
        >
          <ResourceIcon groupVersionKind={getBootableVolumeGroupVersionKind(row)} />
          {bootableVolumeName}
        </Link>
      );
    }

    return (
      <MulticlusterResourceLink
        className="bootable-volume-row__name-link"
        cluster={cluster}
        groupVersionKind={getBootableVolumeGroupVersionKind(row)}
        inline
        name={bootableVolumeName}
        namespace={bootableVolumeNamespace}
      />
    );
  }, [isDataSource, cluster, row, bootableVolumeName, bootableVolumeNamespace]);

  return (
    <span data-test={bootableVolumeName}>
      <Flex>
        {resourceLink}
        {isISO && <ISOBadge name={bootableVolumeName ?? ''} />}
      </Flex>
      {isDeprecated(bootableVolumeName) && <DeprecatedBadge />}
      {isDataSource && isCloning && <Label>{t('Clone in progress')}</Label>}
    </span>
  );
};

export default BootableVolumeNameCell;
