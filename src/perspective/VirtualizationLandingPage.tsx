import type { FC } from 'react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';

import Loading from '@kubevirt-utils/components/Loading/Loading';
import { DEFAULT_NAMESPACE } from '@kubevirt-utils/constants/constants';
import { useCanListNamespaces } from '@kubevirt-utils/hooks/useCanListNamespaces';
import useProjects from '@kubevirt-utils/hooks/useProjects';
import { VirtualMachineModelRef } from '@kubevirt-utils/models';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { Bullseye } from '@patternfly/react-core';

const VirtualizationLandingPage: FC = () => {
  const canListAllNamespaces = useCanListNamespaces();
  const [projects, projectsLoaded] = useProjects();
  const navigate = useNavigate();

  useEffect(() => {
    if (!projectsLoaded) return;

    if (canListAllNamespaces) {
      navigate(`/k8s/all-namespaces/${VirtualMachineModelRef}`);
      return;
    }

    if (!isEmpty(projects)) {
      const preferredProject = projects.includes(DEFAULT_NAMESPACE)
        ? DEFAULT_NAMESPACE
        : projects[0];
      navigate(`/k8s/ns/${preferredProject}/${VirtualMachineModelRef}`);
      return;
    }

    navigate(`/k8s/all-namespaces/${VirtualMachineModelRef}`);
  }, [canListAllNamespaces, projects, projectsLoaded, navigate]);

  return (
    <Bullseye>
      <Loading />
    </Bullseye>
  );
};

export default VirtualizationLandingPage;
