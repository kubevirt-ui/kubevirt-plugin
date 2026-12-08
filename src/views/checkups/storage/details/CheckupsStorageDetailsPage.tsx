import { type FC, useMemo } from 'react';
import { useParams } from 'react-router';

import StateHandler from '@kubevirt-utils/components/StateHandler/StateHandler';
import { default as useHideYamlTab } from '@kubevirt-utils/hooks/useHideYamlTab/useHideYamlTab';
import { removeYamlTabs } from '@kubevirt-utils/hooks/useHideYamlTab/utils';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { HorizontalNav } from '@openshift-console/dynamic-plugin-sdk';

import CheckupsNotFound from '../../components/CheckupsNotFound';
import { getJobByName } from '../../utils/utils';
import useCheckupsStorageData from '../components/hooks/useCheckupsStorageData';
import CheckupsStorageDetailsPageHeader from './CheckupsStorageDetailsPageHeader';
import { useCheckupsStorageTabs } from './hooks/useCheckupsStorageTabs';

import './checkups-storage-details-page.scss';

const CheckupsStorageDetailsPage: FC = () => {
  const { checkupName } = useParams<{ checkupName: string }>();
  const { configMaps, error, jobs, loaded } = useCheckupsStorageData();

  const configMap = configMaps?.find((configMapItem) => getName(configMapItem) === checkupName);
  const jobMatches = getJobByName(jobs, configMap?.metadata?.name);

  const pages = useCheckupsStorageTabs();
  const { hideYamlTab } = useHideYamlTab();
  const filteredPages = useMemo(() => removeYamlTabs(pages, hideYamlTab), [pages, hideYamlTab]);
  const notFound = !configMap && loaded;

  return (
    <StateHandler error={error} hasData={!!configMap} loaded={loaded} withBullseye>
      <CheckupsStorageDetailsPageHeader configMap={configMap} jobs={jobMatches} />
      {configMap && <HorizontalNav pages={filteredPages} />}
      {notFound && <CheckupsNotFound />}
    </StateHandler>
  );
};

export default CheckupsStorageDetailsPage;
