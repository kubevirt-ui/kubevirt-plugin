import { type FC } from 'react';

import { TemplateModel, type V1Template } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import MutedTextSpan from '@kubevirt-utils/components/MutedTextSpan/MutedTextSpan';
import VMTemplateLink from '@kubevirt-utils/components/VMTemplateLink/VMTemplateLink';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getLabel } from '@kubevirt-utils/resources/shared/metadata';
import {
  LABEL_USED_TEMPLATE_NAME,
  LABEL_USED_TEMPLATE_NAMESPACE,
} from '@kubevirt-utils/resources/template/utils/constants';
import {
  getGroupVersionKindForModel,
  useK8sWatchResource,
} from '@openshift-console/dynamic-plugin-sdk';

import '../../../../TopologyVMDetailsPanel.scss';

export type VMDetailsItemTemplateProps = {
  vm: V1VirtualMachine;
};

const VMTemplateDetailsItem: FC<VMDetailsItemTemplateProps> = ({ vm }) => {
  const { t } = useKubevirtTranslation();

  const templateName = getLabel(vm, LABEL_USED_TEMPLATE_NAME);
  const templateNamespace = getLabel(vm, LABEL_USED_TEMPLATE_NAMESPACE);

  const [template, loadedTemplates, errorTemplates] = useK8sWatchResource<V1Template>(
    templateName && templateNamespace
      ? {
          groupVersionKind: getGroupVersionKindForModel(TemplateModel),
          isList: false,
          name: templateName,
          namespace: templateNamespace,
        }
      : null,
  ) as [V1Template | undefined, boolean, Error | undefined];

  const notAvailable =
    !templateName ||
    !templateNamespace ||
    (loadedTemplates && !template) ||
    Boolean(errorTemplates);

  return (
    <DescriptionItem
      className="topology-vm-details-panel__item"
      descriptionData={
        notAvailable ? (
          <MutedTextSpan text={t('Not available')} />
        ) : (
          <VMTemplateLink name={templateName} namespace={templateNamespace} />
        )
      }
      descriptionHeader={<span id="template">{t('Template')}</span>}
    />
  );
};

export default VMTemplateDetailsItem;
