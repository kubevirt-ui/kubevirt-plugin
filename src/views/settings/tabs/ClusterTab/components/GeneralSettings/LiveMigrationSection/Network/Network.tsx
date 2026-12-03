import { type FC, type MouseEvent, useEffect, useState } from 'react';

import { NetworkAttachmentDefinitionModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import FormPFSelect from '@kubevirt-utils/components/FormPFSelect/FormPFSelect';
import { type HyperConverged } from '@kubevirt-utils/hooks/useHyperConvergeConfiguration';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { type NetworkAttachmentDefinitionKind } from '@kubevirt-utils/resources/nad/types';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import {
  Alert,
  AlertVariant,
  Content,
  ContentVariants,
  Divider,
  SelectGroup,
  SelectOption,
  Skeleton,
  Title,
} from '@patternfly/react-core';
import { useSettingsCluster } from '@settings/context/SettingsClusterContext';

import {
  getLiveMigrationNetwork,
  PRIMARY_NETWORK,
  updateLiveMigrationConfig,
} from '../utils/utils';

type NetworkProps = {
  hyperConverge: HyperConverged;
};

const Network: FC<NetworkProps> = ({ hyperConverge }) => {
  const { t } = useKubevirtTranslation();
  const cluster = useSettingsCluster();
  const [selectedNetwork, setSelectedNetwork] = useState<string>('');
  const [nads, nadsLoaded, nadsError] = useK8sWatchData<NetworkAttachmentDefinitionKind[]>({
    cluster,
    groupVersionKind: NetworkAttachmentDefinitionModelGroupVersionKind,
    isList: true,
  });

  useEffect(() => {
    if (hyperConverge) {
      const network = getLiveMigrationNetwork(hyperConverge);
      setSelectedNetwork(network ?? PRIMARY_NETWORK);
    }
  }, [hyperConverge]);

  const onSelect = (_event: MouseEvent<Element>, selectedValue: string): void => {
    void updateLiveMigrationConfig(
      hyperConverge,
      selectedValue !== PRIMARY_NETWORK ? selectedValue : null,
      'network',
      cluster,
    );
    setSelectedNetwork(selectedValue);
  };
  return (
    <>
      <Content component={ContentVariants.small}>{t('Set live migration network')}</Content>
      <Title className="live-migration-tab__network--title" headingLevel="h6" size="md">
        {t('Live migration network')}
      </Title>
      {nadsLoaded ? (
        <FormPFSelect
          onSelect={onSelect}
          popperProps={{ width: '360px' }}
          selected={selectedNetwork}
          toggleProps={{ isDisabled: isEmpty(nads) }}
        >
          <SelectOption key="primary" value={PRIMARY_NETWORK}>
            {t('Primary live migration network')}
          </SelectOption>
          <Divider component="li" />
          <SelectGroup key="nad" label={t('Secondary NAD networks')}>
            {nads?.map((nad) => {
              const nadName = getName(nad);
              return (
                <SelectOption key={nadName} value={nadName}>
                  {nadName}
                </SelectOption>
              );
            })}
          </SelectGroup>
        </FormPFSelect>
      ) : (
        !nadsError && <Skeleton width={'360px'} />
      )}
      {nadsError && (
        <Alert
          className="live-migration-tab--error"
          isInline
          title={t('Error')}
          variant={AlertVariant.danger}
        >
          {nadsError?.message}
        </Alert>
      )}
    </>
  );
};

export default Network;
