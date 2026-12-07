import { type FC, useState } from 'react';
import { useNavigate } from 'react-router';
import { load } from 'js-yaml';

import { TemplateModel, VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import ClusterProjectDropdown from '@kubevirt-utils/components/ClusterProjectDropdown/ClusterProjectDropdown';
import ErrorAlert from '@kubevirt-utils/components/ErrorAlert/ErrorAlert';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import {
  TELEMETRY_RESOURCE_CREATION_METHOD,
  TELEMETRY_RESOURCE_TYPE,
  TELEMETRY_VM_CREATION_METHOD,
} from '@kubevirt-utils/extensions/telemetry/utils/property-constants';
import {
  logVMCreated,
  logVMCreationFailed,
} from '@kubevirt-utils/extensions/telemetry/vm-creation';
import { logResourceCreated } from '@kubevirt-utils/extensions/telemetry/yaml-vs-ui';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useNamespaceParam from '@kubevirt-utils/hooks/useNamespaceParam';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import { kubevirtK8sCreate } from '@multicluster/k8sRequests';
import { getFleetResourceRoute } from '@multicluster/urls/fleetResourceRoutes';
import { getMulticlusterSearchURL } from '@multicluster/urls/vmUrls';
import useIsACMPage from '@multicluster/useIsACMPage';
import { type K8sResourceCommon, ResourceYAMLEditor } from '@openshift-console/dynamic-plugin-sdk';

import useModelFromParam from './hooks/useModelFromParam';
import useYAMLTemplateExtension from './hooks/useYAMLTemplateExtension';

const MulticlusterYAMLCreation: FC = () => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  const isACMPage = useIsACMPage();
  const [model, loading] = useModelFromParam();
  const { resourceYAMLTemplate, yamlExtensionsResolved } = useYAMLTemplateExtension(model);

  const cluster = useClusterParam();
  const namespace = useNamespaceParam();
  const [error, setError] = useState<Error | null>(null);
  const isVirtualMachineModel = model?.kind === VirtualMachineModel.kind;
  const isTemplateModel = model?.kind === TemplateModel.kind;

  const onSave = async (yaml: string): Promise<void> => {
    setError(null);

    if (!model) return;
    try {
      const createdResource = await kubevirtK8sCreate({
        cluster,
        data: load(yaml) as K8sResourceCommon,
        model,
        ns: namespace,
      });

      if (isVirtualMachineModel) {
        logResourceCreated(TELEMETRY_RESOURCE_TYPE.VM, TELEMETRY_RESOURCE_CREATION_METHOD.YAML);
        logVMCreated(TELEMETRY_VM_CREATION_METHOD.SCRATCH);
      } else if (isTemplateModel) {
        logResourceCreated(
          TELEMETRY_RESOURCE_TYPE.TEMPLATE,
          TELEMETRY_RESOURCE_CREATION_METHOD.YAML,
        );
      }

      const kubevirtURL = getFleetResourceRoute({
        cluster,
        model,
        name: getName(createdResource),
        namespace,
      });

      navigate(
        kubevirtURL ??
          getMulticlusterSearchURL(model, getName(createdResource), namespace, cluster),
      );
    } catch (apiError) {
      if (isVirtualMachineModel) {
        logVMCreationFailed(TELEMETRY_VM_CREATION_METHOD.SCRATCH, apiError);
      }
      setError(apiError instanceof Error ? apiError : new Error(String(apiError)));
    }
  };

  if (!yamlExtensionsResolved || loading || !model) return <Loading />;

  return (
    <>
      {isACMPage && (
        <ClusterProjectDropdown
          includeAllClusters={false}
          includeAllProjects={false}
          showProjectDropdown={model?.namespaced}
        />
      )}
      <ResourceYAMLEditor
        create
        header={t('Create {{kind}}', { kind: model.kind })}
        initialResource={resourceYAMLTemplate}
        onSave={onSave}
      />
      {error && <ErrorAlert error={error} />}
    </>
  );
};

export default MulticlusterYAMLCreation;
