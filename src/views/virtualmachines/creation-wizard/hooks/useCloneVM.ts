import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { V1beta1VirtualMachineClone } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useCloneVMModal from '@kubevirt-utils/components/CloneVMModal/hooks/useCloneVMModal';
import { CLONING_STATUSES } from '@kubevirt-utils/components/CloneVMModal/utils/constants';
import { cloneVM, vmExists } from '@kubevirt-utils/components/CloneVMModal/utils/helpers';
import {
  logVMCreated,
  logVMCreationFailed,
  TELEMETRY_VM_CREATION_METHOD,
} from '@kubevirt-utils/extensions/telemetry/vm-creation';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared';
import { RUNSTRATEGY_HALTED } from '@kubevirt-utils/resources/vm/utils/constants';
import { vmSignal } from '@kubevirt-utils/store/customizeInstanceType';
import { getCluster } from '@multicluster/helpers/selectors';
import { getVMURL } from '@multicluster/urls';
import useVMWizardStore from '@virtualmachines/creation-wizard/state/vm-wizard-store/useVMWizardStore';

type UseCloneVM = () => () => Promise<void>;

const useCloneVM: UseCloneVM = () => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  const { cluster, project: targetNamespace, vmDescription, vmName } = useVMWizardStore();

  const source = vmSignal.value;

  const [initialCloneRequest, setInitialCloneRequest] = useState<V1beta1VirtualMachineClone>();

  // Guards the async clone outcome (success/failure arrive via status phase) so each
  // clone attempt logs VM_CREATED / VM_CREATION_FAILED at most once. Reset per attempt.
  const outcomeLoggedRef = useRef(false);

  const cloneRequest = useCloneVMModal(
    getName(initialCloneRequest),
    getNamespace(initialCloneRequest),
    getCluster(initialCloneRequest),
  );

  useEffect(() => {
    const phase = cloneRequest?.status?.phase;

    if (phase === CLONING_STATUSES.SUCCEEDED && !outcomeLoggedRef.current) {
      outcomeLoggedRef.current = true;
      logVMCreated(TELEMETRY_VM_CREATION_METHOD.CLONE);
      navigate(getVMURL(cloneRequest?.cluster, targetNamespace, vmName));
    }

    if (phase === CLONING_STATUSES.FAILED && !outcomeLoggedRef.current) {
      outcomeLoggedRef.current = true;
      logVMCreationFailed(
        TELEMETRY_VM_CREATION_METHOD.CLONE,
        new Error('VirtualMachine clone failed'),
      );
    }
  }, [cloneRequest, vmName, targetNamespace, navigate, source]);

  const sendCloneRequest = async () => {
    outcomeLoggedRef.current = false;

    try {
      const vmSameName = await vmExists(vmName, targetNamespace, getCluster(source) || cluster);

      if (vmSameName) {
        throw new Error(t('VirtualMachine with this name already exists'));
      }

      const request = await cloneVM(
        source,
        vmName,
        targetNamespace,
        vmSignal.value?.spec?.runStrategy !== RUNSTRATEGY_HALTED,
        vmDescription,
      );

      setInitialCloneRequest(request);
    } catch (error) {
      outcomeLoggedRef.current = true;
      logVMCreationFailed(TELEMETRY_VM_CREATION_METHOD.CLONE, error);
      throw error;
    }
  };

  return sendCloneRequest;
};

export default useCloneVM;
