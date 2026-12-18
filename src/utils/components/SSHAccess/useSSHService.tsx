import { modelToGroupVersionKind, ServiceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiCoreV1Service } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { useVMIAndPodForVM } from '@kubevirt-utils/resources/vm/hooks/useVMIAndPodForVM';
import { getServicesForVmi } from '@kubevirt-utils/resources/vmi/utils/services';
import { getCluster } from '@multicluster/helpers/selectors';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import { isRunning } from '@virtualmachines/utils/utils';

import { SSH_PORT } from './constants';

export type UseSSHServiceReturnType = [
  service: IoK8sApiCoreV1Service,
  loaded: boolean,
  error: Error | undefined,
];

const useSSHService = (vm: V1VirtualMachine): UseSSHServiceReturnType => {
  const watchServiceResources = {
    cluster: getCluster(vm),
    groupVersionKind: modelToGroupVersionKind(ServiceModel),
    isList: true,
    namespace: getNamespace(vm),
  };

  const [services, servicesLoaded, servicesError] = useK8sWatchData<IoK8sApiCoreV1Service[]>(
    vm && watchServiceResources,
  );

  const { pod, vmi } = useVMIAndPodForVM(
    getName(vm),
    getNamespace(vm),
    getCluster(vm),
    isRunning(vm),
  );

  if (!vm) return [undefined, false, undefined];

  const vmiServices = getServicesForVmi(services, pod, vm, vmi);

  const sshVMIService = vmiServices.find((service) =>
    service?.spec?.ports?.find((port) => Number(port.targetPort) === SSH_PORT),
  );

  return [sshVMIService, servicesLoaded, servicesError];
};

export default useSSHService;
