import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Progress, ProgressSize, Stack, StackItem } from '@patternfly/react-core';

import { type BootableVolumeUploadEntry } from '../types';

import { getPendingUploadsDescription } from '../utils/getPendingUploadsDescription';
import { getProgressVariant } from '../utils/getProgressVariant';

type BodyProps = {
  hasPendingUploads: boolean;
  isWizardExit: boolean;
  uploads: BootableVolumeUploadEntry[];
};

const Body: FC<BodyProps> = ({ hasPendingUploads, isWizardExit, uploads }) => {
  const { t } = useKubevirtTranslation();
  const description = getPendingUploadsDescription(t, isWizardExit);

  return (
    <Stack hasGutter>
      {hasPendingUploads && <StackItem>{description}</StackItem>}
      {!isWizardExit && !hasPendingUploads && (
        <StackItem>{t('The bootable volume uploads have finished.')}</StackItem>
      )}
      {(!isWizardExit || hasPendingUploads) &&
        uploads.map(({ upload, uploadKey }) => {
          const uploadName = upload.resourceName ?? upload.fileName;

          return (
            <StackItem key={uploadKey}>
              <Progress
                aria-label={t('Upload progress for {{uploadName}}', { uploadName })}
                size={ProgressSize.sm}
                title={uploadName}
                value={upload.progress}
                variant={getProgressVariant(upload)}
              />
            </StackItem>
          );
        })}
    </Stack>
  );
};

export default Body;
