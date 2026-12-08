import { type FC } from 'react';

import { modelToGroupVersionKind, ServiceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiCoreV1Service } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import ServicesList from '@kubevirt-utils/components/ServicesList/ServicesList';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { useVMIAndPodForVM } from '@kubevirt-utils/resources/vm/hooks/useVMIAndPodForVM';
import { getServicesForVmi } from '@kubevirt-utils/resources/vmi/utils/services';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getCluster } from '@multicluster/helpers/selectors';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import { Card, CardBody, CardTitle, Divider } from '@patternfly/react-core';

type VirtualMachinesOverviewTabServiceProps = { vm: V1VirtualMachine };

const VirtualMachinesOverviewTabService: FC<VirtualMachinesOverviewTabServiceProps> = ({ vm }) => {
  const { t } = useKubevirtTranslation();

  const [services, loaded, loadError] = useK8sWatchData<IoK8sApiCoreV1Service[]>({
    cluster: getCluster(vm),
    groupVersionKind: modelToGroupVersionKind(ServiceModel),
    isList: true,
    namespace: vm?.metadata?.namespace,
  });

  const {
    error: vmiAndPodsLoadError,
    loaded: vmiAndPodsLoaded,
    pod,
    vmi,
  } = useVMIAndPodForVM(getName(vm), getNamespace(vm), getCluster(vm));

  const data = getServicesForVmi(services, pod, vm, vmi);
  const vmiAndPodsResolved = vmiAndPodsLoaded || !isEmpty(vmiAndPodsLoadError);

  return (
    <Card>
      <CardTitle className="pf-v6-u-text-color-subtle">
        {t('Services ({{services}})', { services: data?.length })}
      </CardTitle>
      <Divider />
      <CardBody isFilled>
        <ServicesList data={data} loaded={loaded && vmiAndPodsResolved} loadError={loadError} />
      </CardBody>
    </Card>
  );
};

export default VirtualMachinesOverviewTabService;
