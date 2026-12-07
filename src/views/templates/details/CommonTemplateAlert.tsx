import type { FC } from 'react';
import { useCallback } from 'react';
import { useNavigate } from 'react-router';

import type { V1Template } from '@kubevirt-ui-ext/kubevirt-api/console';
import CloneTemplateModal from '@kubevirt-utils/components/CloneTemplateModal/CloneTemplateModal';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getTemplateProviderName } from '@kubevirt-utils/resources/template/utils/selectors';
import { getTemplateURL } from '@kubevirt-utils/resources/template/utils/url';
import { getOperatingSystemName } from '@kubevirt-utils/resources/vm/utils/operation-system/operationSystem';
import { getCluster } from '@multicluster/helpers/selectors';
import useIsACMPage from '@multicluster/useIsACMPage';
import { Alert, AlertVariant, Button, ButtonVariant } from '@patternfly/react-core';

type CommonTemplateAlertProps = {
  template: V1Template;
};

const CommonTemplateAlert: FC<CommonTemplateAlertProps> = ({ template }) => {
  const { t } = useKubevirtTranslation();
  const osName = getOperatingSystemName(template);
  const providerName = getTemplateProviderName(template);
  const { createModal } = useModal();
  const navigate = useNavigate();
  const isACMPage = useIsACMPage();

  const goToTemplatePage = useCallback(
    (clonedTemplate: V1Template) => {
      navigate(
        getTemplateURL(
          getName(clonedTemplate),
          getNamespace(clonedTemplate),
          isACMPage ? getCluster(clonedTemplate) : undefined,
        ),
      );
    },
    [isACMPage, navigate],
  );

  return (
    <Alert
      data-test="common-template-alert"
      isInline
      title={t('Templates provided by {{providerName}} are not editable.', {
        providerName,
      })}
      variant={AlertVariant.info}
    >
      {t(
        '{{ osName }} VirtualMachine can not be edited because it is provided by OpenShift Virtualization Operator.',
        { osName },
      )}
      <br />

      {t('We suggest you to create a custom Template from this {{ providerName }} Template.', {
        providerName,
      })}
      <div className="pf-v6-u-mt-md">
        <Button
          isInline
          onClick={() =>
            createModal(({ isOpen, onClose }) => (
              <CloneTemplateModal
                isOpen={isOpen}
                obj={template}
                onClose={onClose}
                onTemplateCloned={goToTemplatePage}
              />
            ))
          }
          variant={ButtonVariant.link}
        >
          {t('Create a new custom Template')}
        </Button>
      </div>
    </Alert>
  );
};

export default CommonTemplateAlert;
