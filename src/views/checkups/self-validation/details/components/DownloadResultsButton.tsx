import { type FC } from 'react';

import {
  type IoK8sApiBatchV1Job,
  type IoK8sApiCoreV1ConfigMap,
} from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { default as useKubevirtToast } from '@kubevirt-utils/hooks/useKubevirtToast/useKubevirtToast';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { Button, ButtonVariant, FlexItem } from '@patternfly/react-core';
import { DownloadIcon } from '@patternfly/react-icons';

import { CheckupsStatus, getJobStatus } from '../../../utils/jobStatus';
import DownloadResultsErrorModal from '../../components/DownloadResultsErrorModal';
import { useDownloadResults } from '../../components/hooks/useDownloadResults';
import { getDefaultErrorMessage } from '../../utils/downloadResultsParse';

type DownloadResultsButtonProps = {
  configMap: IoK8sApiCoreV1ConfigMap;
  job: IoK8sApiBatchV1Job;
};

const DownloadResultsButton: FC<DownloadResultsButtonProps> = ({ configMap, job }) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();
  const { addDangerToast } = useKubevirtToast();
  const { download, isDownloading } = useDownloadResults();

  const jobStatus = job ? getJobStatus(job) : null;
  const isCompleted = jobStatus === CheckupsStatus.Done;
  const namespace = configMap?.metadata?.namespace ?? null;

  if (!configMap || !job) {
    return null;
  }

  const handleDownloadResults = async (): Promise<void> => {
    if (!isCompleted) {
      kubevirtConsole.log('Checkup not completed yet. Status:', jobStatus);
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
  };

  if (!isCompleted) {
    return null;
  }

  return (
    <FlexItem>
      <Button
        icon={<DownloadIcon />}
        isDisabled={isDownloading}
        isLoading={isDownloading}
        onClick={handleDownloadResults}
        variant={ButtonVariant.link}
      >
        {t('Download results')}
      </Button>
    </FlexItem>
  );
};

export default DownloadResultsButton;
