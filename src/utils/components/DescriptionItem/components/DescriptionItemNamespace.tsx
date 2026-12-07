import { type FC, type ReactElement } from 'react';

import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { documentationURL } from '@kubevirt-utils/constants/documentation';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { NamespaceModel } from '@kubevirt-utils/models';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import MulticlusterResourceLink from '@multicluster/components/MulticlusterResourceLink/MulticlusterResourceLink';
import { getCluster } from '@multicluster/helpers/selectors';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import { getGroupVersionKindForModel, type K8sModel } from '@openshift-console/dynamic-plugin-sdk';

type DescriptionItemNamespaceProps = {
  label?: string;
  model: K8sModel;
  resource: K8sResourceCommon;
};

const DescriptionItemNamespace: FC<DescriptionItemNamespaceProps> = ({
  label,
  model,
  resource,
}): ReactElement => {
  const { t } = useKubevirtTranslation();

  const clusterParam = useClusterParam();
  const cluster = getCluster(resource) ?? clusterParam;
  const namespace = getNamespace(resource);

  return (
    <DescriptionItem
      // body-content text copied from: https://github.com/kubevirt-ui/kubevirt-api/blob/main/containerized-data-importer/models/V1ObjectMeta.ts#L102-L104
      bodyContent={t(
        'Namespace defines the space within which each name must be unique. An empty namespace is equivalent to the "default" namespace, but "default" is the canonical representation. Not all objects are required to be scoped to a namespace - the value of this field for those objects will be empty. Must be a DNS_LABEL. Cannot be updated.',
      )}
      breadcrumb={`${label ?? model.label}.metadata.namespace`}
      descriptionData={
        <MulticlusterResourceLink
          cluster={cluster}
          groupVersionKind={getGroupVersionKindForModel(NamespaceModel)}
          name={namespace}
        />
      }
      descriptionHeader={t('Namespace')}
      isPopover
      moreInfoURL={documentationURL.NAMESPACE_DOC}
      olsObj={resource}
      promptType={OLSPromptType.NAMESPACE}
    />
  );
};

export default DescriptionItemNamespace;
