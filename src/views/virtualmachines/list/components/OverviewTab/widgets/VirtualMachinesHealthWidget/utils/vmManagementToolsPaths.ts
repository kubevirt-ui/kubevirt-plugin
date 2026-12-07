import { getACMVMListURL, getVMListURL } from '@multicluster/urls/vmUrls';
import { GuestAgentStatus, PanicDetectionStatus } from '@search/utils/constants';
import { VM_LIST_TAB_PARAM, VM_LIST_TAB_VMS } from '@virtualmachines/navigator/constants';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

const buildVMListFilterPath = (
  isACMPage: boolean,
  cluster: string,
  namespace: string,
  filterParams: Record<string, string>,
): string => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filterParams)) {
    params.set(key, value);
  }
  params.set(VM_LIST_TAB_PARAM, VM_LIST_TAB_VMS);

  const basePath = isACMPage ? getACMVMListURL(cluster, namespace) : getVMListURL(null, namespace);
  return `${basePath}?${params.toString()}`;
};

export const buildGuestAgentNotReportingPath = (
  isACMPage: boolean,
  cluster: string,
  namespace: string,
): string =>
  buildVMListFilterPath(isACMPage, cluster, namespace, {
    [VirtualMachineRowFilterType.GuestAgent]: GuestAgentStatus.NOT_REPORTING,
  });

export const buildPanicDetectionNotConfiguredPath = (
  isACMPage: boolean,
  cluster: string,
  namespace: string,
): string =>
  buildVMListFilterPath(isACMPage, cluster, namespace, {
    [VirtualMachineRowFilterType.PanicDetection]: PanicDetectionStatus.NOT_CONFIGURED,
  });
