import { type FC, type ReactElement, type ReactNode } from 'react';

import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import LabelsModal from '@kubevirt-utils/components/LabelsModal/LabelsModal';
import MetadataLabels from '@kubevirt-utils/components/MetadataLabels/MetadataLabels';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { documentationURL } from '@kubevirt-utils/constants/documentation';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getLabels, getName } from '@kubevirt-utils/resources/shared/metadata';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sPatch } from '@multicluster/k8sRequests';
import { type K8sModel, type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

type DescriptionItemLabelsProps = {
  allowSystemKeys?: boolean;
  className?: string;
  descriptionHeaderWrapper?: (children: string) => ReactNode;
  editable?: boolean;
  enableAutoAppliedLabels?: boolean;
  /** When true, opens the classic tags-input labels modal. */
  isLegacy?: boolean;
  label?: string;
  model: K8sModel;
  onLabelsSubmit?: (labels: { [key: string]: string }) => Promise<K8sResourceCommon | void>;
  resource: K8sResourceCommon;
};

const DescriptionItemLabels: FC<DescriptionItemLabelsProps> = ({
  allowSystemKeys = false,
  className,
  descriptionHeaderWrapper,
  editable = true,
  enableAutoAppliedLabels = false,
  isLegacy = false,
  label,
  model,
  onLabelsSubmit,
  resource,
}): ReactElement => {
  const { createModal } = useModal();
  const { t } = useKubevirtTranslation();

  const onLabelsSubmitInternal = (labels: { [key: string]: string }): Promise<K8sResourceCommon> =>
    kubevirtK8sPatch({
      cluster: getCluster(resource),
      data: [
        {
          op: 'replace',
          path: '/metadata/labels',
          value: labels,
        },
      ],
      model,
      resource,
    });

  const submitHandler = onLabelsSubmit ?? onLabelsSubmitInternal;

  const onEditClick = (): void =>
    createModal(({ isOpen, onClose }) => (
      <LabelsModal
        allowSystemKeys={allowSystemKeys}
        enableAutoAppliedLabels={enableAutoAppliedLabels}
        isLegacy={isLegacy}
        isOpen={isOpen}
        obj={resource}
        onClose={onClose}
        onLabelsSubmit={submitHandler}
      />
    ));

  const labelsHeader = t('Labels');
  const descriptionHeader = descriptionHeaderWrapper?.(labelsHeader) ?? labelsHeader;

  return (
    <DescriptionItem
      // body-content text copied from: https://github.com/kubevirt-ui/kubevirt-api/blob/main/containerized-data-importer/models/V1ObjectMeta.ts#L84
      bodyContent={t(
        'Map of string keys and values that can be used to organize and categorize (scope and select) objects. May match selectors of replication controllers and services.',
      )}
      breadcrumb={`${label ?? model.label}.metadata.labels`}
      className={className}
      data-test={`${getName(resource)}-labels`}
      descriptionData={
        <MetadataLabels cluster={getCluster(resource)} labels={getLabels(resource)} model={model} />
      }
      descriptionHeader={descriptionHeader}
      isEdit={editable}
      isLabelEditor
      isPopover
      moreInfoURL={documentationURL.LABELS}
      olsObj={resource}
      onEditClick={onEditClick}
      promptType={OLSPromptType.LABELS}
      showEditOnTitle
    />
  );
};

export default DescriptionItemLabels;
