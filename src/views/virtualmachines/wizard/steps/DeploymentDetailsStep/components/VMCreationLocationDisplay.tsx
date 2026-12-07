import type { FC } from 'react';
import { useWatch } from 'react-hook-form';
import classNames from 'classnames';

import EditButton from '@kubevirt-utils/components/EditButton/EditButton';
import { TREE_VIEW_FOLDERS } from '@kubevirt-utils/hooks/useFeatures/constants';
import { useFeatures } from '@kubevirt-utils/hooks/useFeatures/useFeatures';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import useIsACMPage from '@multicluster/useIsACMPage';
import { ButtonVariant } from '@patternfly/react-core';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';

import './VMCreationLocationDisplay.scss';

type VMCreationLocationDisplayProps = {
  editCreationLocation: boolean;
  setEditCreationLocation: (value: boolean) => void;
};

const VMCreationLocationDisplay: FC<VMCreationLocationDisplayProps> = ({
  editCreationLocation,
  setEditCreationLocation,
}) => {
  const { t } = useKubevirtTranslation();
  const isACMPage = useIsACMPage();

  const { featureEnabled: treeViewFoldersEnabled, loading: treeViewFoldersLoading } =
    useFeatures(TREE_VIEW_FOLDERS);

  const { control } = useVMWizardForm();
  const [cluster, folder, project] = useWatch({
    control,
    name: ['deployment.cluster', 'deployment.folder', 'deployment.project'],
  });

  return (
    <div
      className={classNames('vm-creation-location-display', 'name-and-description-form', {
        'vm-creation-location-display--editing': editCreationLocation,
      })}
    >
      <button
        className="vm-creation-location-display__form-control pf-v6-c-form-control"
        onClick={() => setEditCreationLocation(true)}
      >
        <span className="vm-creation-location-display__content">
          {isACMPage && (
            <span>
              <span className="pf-v6-u-font-weight-bold pf-v6-u-mr-xs">{t('Cluster')}</span>
              {cluster || NO_DATA_DASH}
              <span className="pf-v6-u-font-weight-bold pf-v6-u-mx-xs">{'>'}</span>
            </span>
          )}
          <span className="pf-v6-u-font-weight-bold pf-v6-u-mr-xs">{t('Project')}</span>
          {project || NO_DATA_DASH}
          {!treeViewFoldersLoading && treeViewFoldersEnabled && (
            <>
              <span className="pf-v6-u-font-weight-bold pf-v6-u-mx-xs">{'>'}</span>
              <span className="pf-v6-u-font-weight-bold pf-v6-u-mr-xs">{t('Group')}</span>
              {folder || NO_DATA_DASH}
            </>
          )}
        </span>
      </button>
      <EditButton
        ariaLabel={t('Edit VM creation location')}
        className="pf-v6-u-ml-sm"
        onClick={() => setEditCreationLocation(true)}
        testId="vm-creation-location-edit-btn"
        variant={ButtonVariant.link}
      />
    </div>
  );
};

export default VMCreationLocationDisplay;
