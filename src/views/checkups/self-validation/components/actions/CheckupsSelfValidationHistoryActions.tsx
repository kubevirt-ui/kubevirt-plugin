import { type FC, useCallback, useMemo, useState } from 'react';

import { type IoK8sApiBatchV1Job } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import ActionsDropdown from '@kubevirt-utils/components/ActionsDropdown/ActionsDropdown';
import { type ActionDropdownItemType } from '@kubevirt-utils/components/ActionsDropdown/constants';
import DeleteModal from '@kubevirt-utils/components/DeleteModal/DeleteModal';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { default as useKubevirtToast } from '@kubevirt-utils/hooks/useKubevirtToast/useKubevirtToast';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { Spinner } from '@patternfly/react-core';

import DownloadResultsErrorModal from '../DownloadResultsErrorModal';

import { getDefaultErrorMessage } from '../../utils/downloadResultsParse';
import { deleteSelfValidationJob } from '../../utils/selfValidationJob/deleteJob';
import { useDownloadResults } from '../hooks/useDownloadResults';

type CheckupsSelfValidationHistoryActionsProps = {
  job: IoK8sApiBatchV1Job;
};

const CheckupsSelfValidationHistoryActions: FC<CheckupsSelfValidationHistoryActionsProps> = ({
  job,
}) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();
  const { addDangerToast } = useKubevirtToast();
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const { download, isDownloading } = useDownloadResults();
  const isJobCompleted = job?.status?.succeeded === 1 && job?.status?.terminating !== 1;
  const namespace = getNamespace(job) ?? null;

  const handleDeleteClick = useCallback(() => {
    createModal((props) => (
      <DeleteModal
        {...props}
        headerText={t('Delete job')}
        obj={{
          metadata: { name: getName(job), namespace: getNamespace(job) },
        }}
        onDeleteSubmit={async () => {
          setIsDeleting(true);
          try {
            await deleteSelfValidationJob(job);
          } catch (error) {
            kubevirtConsole.error('Failed to delete job:', error);
            throw error;
          } finally {
            setIsDeleting(false);
          }
        }}
        shouldRedirect={false}
      />
    ));
  }, [job, createModal, t]);

  const handleDownloadResultsClick = useCallback(async () => {
    if (!isJobCompleted || !job) {
      return;
    }
    const result = await download(job, namespace);
    if (result && !result.success && result.error) {
      if (result.error.certificateUrl) {
        createModal((props) => (
          <DownloadResultsErrorModal
            {...props}
            errorMessage={result.error.message || getDefaultErrorMessage(t)}
            url={result.error.certificateUrl}
          />
        ));
      } else {
        addDangerToast({
          content: result.error.message || getDefaultErrorMessage(t),
          persistInDrawer: false,
          title: t('Could not download results file'),
        });
      }
    }
  }, [job, namespace, isJobCompleted, download, createModal, addDangerToast, t]);

  const actions = useMemo<ActionDropdownItemType[]>(() => {
    const actionItems: ActionDropdownItemType[] = [];

    if (isJobCompleted) {
      actionItems.push({
        cta: handleDownloadResultsClick,
        disabled: isDownloading || isDeleting,
        id: 'download-results',
        label: t('Download results'),
      });
    }

    actionItems.push({
      cta: handleDeleteClick,
      disabled: isDeleting || job?.status?.terminating === 1,
      id: 'delete',
      label: t('Delete'),
    });

    return actionItems;
  }, [
    isJobCompleted,
    isDownloading,
    isDeleting,
    job?.status?.terminating,
    handleDownloadResultsClick,
    handleDeleteClick,
    t,
  ]);

  if (isDownloading || isDeleting) {
    return (
      <span>
        <Spinner size="sm" style={{ marginRight: 'var(--pf-t--global--spacer--md)' }} />
      </span>
    );
  }

  return (
    <ActionsDropdown
      actions={actions}
      id="checkups-self-validation-history-actions"
      isKebabToggle
    />
  );
};

export default CheckupsSelfValidationHistoryActions;
