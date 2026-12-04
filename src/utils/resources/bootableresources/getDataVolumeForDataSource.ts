import type {
  V1beta1DataSource,
  V1beta1DataVolume,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import {
  getDataSourcePVCName,
  getDataSourcePVCNamespace,
} from '@kubevirt-utils/resources/bootableresources/selectors';
import {
  type ClusterNamespacedResourceMap,
  getClusterKey,
} from '@kubevirt-utils/resources/shared/maps';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';

export const getDataVolumeForDataSource = (
  dataSource: V1beta1DataSource,
  dvSources: ClusterNamespacedResourceMap<V1beta1DataVolume>,
): V1beta1DataVolume | undefined =>
  dvSources?.[getClusterKey(dataSource)]?.[
    // An empty source namespace defaults to the DataSource namespace in CDI.
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    getDataSourcePVCNamespace(dataSource) || getNamespace(dataSource)
  ]?.[getDataSourcePVCName(dataSource)];
