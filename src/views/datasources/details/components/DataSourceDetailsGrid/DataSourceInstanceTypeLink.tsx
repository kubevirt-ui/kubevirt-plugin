import type { FC } from 'react';

import {
  VirtualMachineClusterInstancetypeModelGroupVersionKind,
  VirtualMachineInstancetypeModelGroupVersionKind,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import type { V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { DEFAULT_INSTANCETYPE_LABEL } from '@kubevirt-utils/constants/instancetypes-and-preferences';
import { hasUserInstanceType } from '@kubevirt-utils/resources/bootableresources/helpers';
import { getLabel, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { ResourceLink } from '@openshift-console/dynamic-plugin-sdk';

type DataSourceInstanceTypeLinkProps = {
  dataSource: V1beta1DataSource;
};

const DataSourceInstanceTypeLink: FC<DataSourceInstanceTypeLinkProps> = ({ dataSource }) => {
  const instanceTypeName = getLabel(dataSource, DEFAULT_INSTANCETYPE_LABEL);

  if (!instanceTypeName) return NO_DATA_DASH;

  const hasDataSourceUserInstanceType = hasUserInstanceType(dataSource);

  return (
    <ResourceLink
      groupVersionKind={
        hasDataSourceUserInstanceType
          ? VirtualMachineInstancetypeModelGroupVersionKind
          : VirtualMachineClusterInstancetypeModelGroupVersionKind
      }
      name={instanceTypeName}
      namespace={hasDataSourceUserInstanceType && getNamespace(dataSource)}
    />
  );
};

export default DataSourceInstanceTypeLink;
