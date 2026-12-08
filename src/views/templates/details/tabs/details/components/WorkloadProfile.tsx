import { type FC } from 'react';
import produce from 'immer';
import { getWorkloadProfile } from 'src/views/templates/utils/selectors';

import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import WorkloadProfileModal from '@kubevirt-utils/components/WorkloadProfileModal/WorkloadProfileModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  TEMPLATE_WORKLOAD_LABEL,
  type WORKLOADS,
} from '@kubevirt-utils/resources/template/utils/constants';
import { updateTemplate } from '@kubevirt-utils/resources/template/utils/helpers';
import {
  getTemplateVirtualMachineObject,
  getTemplateWorkload,
} from '@kubevirt-utils/resources/template/utils/selectors';
import {
  isVirtualMachineTemplate,
  type Template,
} from '@kubevirt-utils/resources/template/utils/types';
import { VM_WORKLOAD_ANNOTATION } from '@kubevirt-utils/resources/vm/utils/annotations';
import { ensurePath } from '@kubevirt-utils/utils/utils';

import { type TemplateDetailsGridProps } from '../TemplateDetailsPage';

const WorkloadProfile: FC<TemplateDetailsGridProps> = ({ editable, template }) => {
  const { createModal } = useModal();
  const { t } = useKubevirtTranslation();

  if (isVirtualMachineTemplate(template)) {
    return null;
  }

  const workload = t(getWorkloadProfile(template));

  const updateWorkload = (updatedWorkload: WORKLOADS): Promise<Template> => {
    const updatedTemplate = produce(template, (draftTemplate) => {
      const draftVM = getTemplateVirtualMachineObject(draftTemplate);
      ensurePath(draftVM, ['spec.template.metadata.annotations']);
      draftVM.spec.template.metadata.annotations[VM_WORKLOAD_ANNOTATION] = updatedWorkload;

      ensurePath(draftTemplate, 'metadata.labels');
      const currentWorkload = getTemplateWorkload(template);
      if (currentWorkload) {
        delete draftTemplate.metadata.labels[`${TEMPLATE_WORKLOAD_LABEL}/${currentWorkload}`];
      }
      draftTemplate.metadata.labels[`${TEMPLATE_WORKLOAD_LABEL}/${updatedWorkload}`] = 'true';
    });

    return updateTemplate(updatedTemplate);
  };

  const onEditClick = (): void =>
    createModal(({ isOpen, onClose }) => (
      <WorkloadProfileModal
        initialWorkload={getTemplateWorkload(template)}
        isOpen={isOpen}
        onClose={onClose}
        onSubmit={updateWorkload}
      />
    ));

  return (
    <DescriptionItem
      descriptionData={workload}
      descriptionHeader={t('Workload profile')}
      isEdit={editable}
      onEditClick={onEditClick}
    />
  );
};

export default WorkloadProfile;
