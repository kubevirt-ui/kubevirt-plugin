import { type FC } from 'react';

import {
  modelToGroupVersionKind,
  NodeModel,
  PodModel,
  VirtualMachineInstanceModelGroupVersionKind,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiCoreV1Pod } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItemNamespace from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemNamespace';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import OwnerDetailsItem from '@kubevirt-utils/components/OwnerDetailsItem/OwnerDetailsItem';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import MulticlusterResourceLink from '@multicluster/components/MulticlusterResourceLink/MulticlusterResourceLink';
import { ManagedClusterModel } from '@multicluster/constants';
import { getCluster } from '@multicluster/helpers/selectors';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import { type K8sVerb } from '@openshift-console/dynamic-plugin-sdk';
import { Card, CardBody, CardTitle, DescriptionList, Divider } from '@patternfly/react-core';
import { useFleetAccessReview } from '@stolostron/multicluster-sdk';

import './virtual-machines-overview-tab-general.scss';

type VirtualMachinesOverviewTabGeneralProps = {
  pod: IoK8sApiCoreV1Pod | null | undefined;
  vm: V1VirtualMachine;
  vmi: V1VirtualMachineInstance;
};

const VirtualMachinesOverviewTabGeneral: FC<VirtualMachinesOverviewTabGeneralProps> = ({
  pod,
  vm,
  vmi,
}) => {
  const { t } = useKubevirtTranslation();

  const clusterParam = useClusterParam();
  const cluster = getCluster(vm) ?? clusterParam;

  const [canGetNode] = useFleetAccessReview({
    cluster,
    namespace: vm?.metadata?.namespace,
    resource: NodeModel.plural,
    verb: 'get' as K8sVerb,
  });
  return (
    <div className="VirtualMachinesOverviewTabGeneral--main">
      <Card>
        <CardTitle className="pf-v6-u-text-color-subtle">{t('General')}</CardTitle>
        <Divider />
        <CardBody isFilled>
          <DescriptionList isHorizontal>
            {cluster && (
              <DescriptionItem
                descriptionData={
                  <MulticlusterResourceLink
                    cluster={cluster}
                    groupVersionKind={modelToGroupVersionKind(ManagedClusterModel)}
                    name={cluster}
                    truncate
                  />
                }
                descriptionHeader={t('Cluster')}
              />
            )}
            <DescriptionItemNamespace model={VirtualMachineModel} resource={vm} />
            {canGetNode && (
              <DescriptionItem
                descriptionData={
                  vmi?.status?.nodeName ? (
                    <MulticlusterResourceLink
                      cluster={cluster}
                      groupVersionKind={modelToGroupVersionKind(NodeModel)}
                      name={vmi?.status?.nodeName}
                    />
                  ) : (
                    NO_DATA_DASH
                  )
                }
                descriptionHeader={t('Node')}
              />
            )}
            <DescriptionItem
              descriptionData={
                vmi?.metadata?.name ? (
                  <MulticlusterResourceLink
                    cluster={cluster}
                    groupVersionKind={VirtualMachineInstanceModelGroupVersionKind}
                    name={getName(vmi)}
                    namespace={getNamespace(vmi)}
                  />
                ) : (
                  NO_DATA_DASH
                )
              }
              descriptionHeader={t('VirtualMachineInstance')}
            />

            <DescriptionItem
              descriptionData={
                pod?.metadata?.name ? (
                  <MulticlusterResourceLink
                    cluster={cluster}
                    groupVersionKind={modelToGroupVersionKind(PodModel)}
                    name={getName(pod)}
                    namespace={getNamespace(pod)}
                  />
                ) : (
                  NO_DATA_DASH
                )
              }
              descriptionHeader={t('Pod')}
            />
            <OwnerDetailsItem obj={vm} />
          </DescriptionList>
        </CardBody>
      </Card>
    </div>
  );
};

export default VirtualMachinesOverviewTabGeneral;
