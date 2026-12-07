import type { FC } from 'react';
import { useMemo } from 'react';

import type { V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import { default as useHideYamlTab } from '@kubevirt-utils/hooks/useHideYamlTab/useHideYamlTab';
import { removeYamlTabs } from '@kubevirt-utils/hooks/useHideYamlTab/utils';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { HorizontalNav, useK8sWatchResource } from '@openshift-console/dynamic-plugin-sdk';
import { Bullseye } from '@patternfly/react-core';

import { BootableVolumeContextProvider } from '../hooks/useIsBootableVolumeContext';
import DataSourceDetailsPage from './DataSourceDetailsPage';
import DataSourcePageTitle from './DataSourcePageTitle';
import DataSourceYAMLPage from './DataSourceYamlPage';

type DataSourcePageProps = {
  kind: string;
  name: string;
  namespace: string;
};

const DataSourceNavPage: FC<DataSourcePageProps> = ({ kind, name, namespace }) => {
  const { t } = useKubevirtTranslation();
  const [dataSource, loaded] = useK8sWatchResource<V1beta1DataSource>({
    kind,
    name,
    namespace,
  });

  const { hideYamlTab } = useHideYamlTab();
  const pages = useMemo(
    () =>
      removeYamlTabs(
        [
          {
            component: DataSourceDetailsPage,
            href: '',
            name: t('Details'),
          },
          {
            component: DataSourceYAMLPage,
            href: 'yaml',
            name: t('YAML'),
          },
        ],
        hideYamlTab,
      ),
    [t, hideYamlTab],
  );

  return (
    <BootableVolumeContextProvider>
      <DataSourcePageTitle dataSource={dataSource} name={name} namespace={namespace} />
      {loaded ? (
        <HorizontalNav pages={pages} resource={dataSource} />
      ) : (
        <Bullseye>
          <Loading />
        </Bullseye>
      )}
    </BootableVolumeContextProvider>
  );
};

export default DataSourceNavPage;
