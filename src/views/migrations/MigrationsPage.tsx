import { type FC } from 'react';
import { Link } from 'react-router';

import ClusterProjectDropdown from '@kubevirt-utils/components/ClusterProjectDropdown/ClusterProjectDropdown';
import DurationDropdown from '@kubevirt-utils/components/DurationOption/DurationDropdown';
import DurationOption from '@kubevirt-utils/components/DurationOption/DurationOption';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useLocalStorage from '@kubevirt-utils/hooks/useLocalStorage';
import useActiveClusterParam from '@multicluster/hooks/useActiveClusterParam';
import { getVMListURL } from '@multicluster/urls/vmUrls';
import { DocumentTitle } from '@openshift-console/dynamic-plugin-sdk';
import {
  Breadcrumb,
  BreadcrumbItem,
  Flex,
  FlexItem,
  PageSection,
  Title,
} from '@patternfly/react-core';

import MigrationsTab from './MigrationsTab';
import { MIGRATIONS_DURATION_KEY } from './utils/constants';

import './MigrationsPage.scss';

const MigrationsPage: FC = () => {
  const { t } = useKubevirtTranslation();
  const activeNamespace = useActiveNamespace();
  const cluster = useActiveClusterParam();

  const [duration, setDuration] = useLocalStorage(
    MIGRATIONS_DURATION_KEY,
    DurationOption.ONE_DAY.toString(),
  );

  const onDurationSelect = (value: string): void => {
    const parsed = DurationOption.fromDropdownLabel(value);
    if (parsed) setDuration(parsed.toString());
  };

  return (
    <>
      <DocumentTitle>{t('Compute migrations')}</DocumentTitle>
      <div className="migrations-page__layout">
        <ClusterProjectDropdown includeAllClusters includeAllProjects />
        <PageSection className="migrations-page__sticky-header" hasBodyWrapper={false}>
          <Breadcrumb>
            <BreadcrumbItem>
              <Link to={getVMListURL(cluster ?? undefined, activeNamespace)}>
                {t('Virtualization')}
              </Link>
            </BreadcrumbItem>
            <BreadcrumbItem isActive>{t('Compute migrations')}</BreadcrumbItem>
          </Breadcrumb>
          <Flex alignItems={{ default: 'alignItemsCenter' }}>
            <FlexItem flex={{ default: 'flex_1' }}>
              <Title headingLevel="h1">{t('Compute migrations')}</Title>
            </FlexItem>
            <FlexItem spacer={{ default: 'spacerMd' }}>
              <DurationDropdown selectedDuration={duration} selectHandler={onDurationSelect} />
            </FlexItem>
          </Flex>
        </PageSection>
        <div className="migrations-page__content">
          <MigrationsTab duration={duration} />
        </div>
      </div>
    </>
  );
};

export default MigrationsPage;
