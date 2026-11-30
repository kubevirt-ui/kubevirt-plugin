import React, { FC } from 'react';
import { useNavigate } from 'react-router-dom-v5-compat';

import ExternalLink from '@kubevirt-utils/components/ExternalLink/ExternalLink';
import { documentationURL } from '@kubevirt-utils/constants/documentation';
import { FAMILY_AVAILABILITY_SECTION_ID } from '@kubevirt-utils/hooks/useInstanceTypeFamilyAvailability/constants';
import { getAllInstanceTypeFamiliesDisabledMessage } from '@kubevirt-utils/hooks/useInstanceTypeFamilyAvailability/familyAvailabilityStatus';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  Button,
  ButtonVariant,
  EmptyState,
  EmptyStateActions,
  EmptyStateBody,
  EmptyStateFooter,
  EmptyStateVariant,
} from '@patternfly/react-core';
import { SearchIcon } from '@patternfly/react-icons';

import { CLUSTER_INSTANCETYPE_TAB_INDEX } from '../../../../../../../../instancetypes/list/constants';
import useTabsPaths from '../../../../../../../../instancetypes/list/hooks/useTabsPaths';

type RedHatInstanceTypesEmptyStateProps = {
  allFamiliesDisabled: boolean;
  canEdit: boolean;
};

const RedHatInstanceTypesEmptyState: FC<RedHatInstanceTypesEmptyStateProps> = ({
  allFamiliesDisabled,
  canEdit,
}) => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  // Reuse the instance types list URL scheme (including the ACM cluster / all-clusters variants).
  const tabsPaths = useTabsPaths();
  const familyAvailabilityPath = `${tabsPaths[CLUSTER_INSTANCETYPE_TAB_INDEX]}#${FAMILY_AVAILABILITY_SECTION_ID}`;
  const showManageFamiliesCta = allFamiliesDisabled && canEdit;

  const bodyContent = allFamiliesDisabled
    ? getAllInstanceTypeFamiliesDisabledMessage(t, canEdit)
    : t('No Red Hat provided compute resources are available.');

  return (
    <EmptyState
      data-test="empty-state"
      headingLevel="h2"
      icon={SearchIcon}
      titleText={t('No compute resources available')}
      variant={EmptyStateVariant.lg}
    >
      <EmptyStateBody>{bodyContent}</EmptyStateBody>
      <EmptyStateFooter>
        {showManageFamiliesCta && (
          <EmptyStateActions>
            <Button
              data-test="manage-family-availability"
              onClick={() => navigate(familyAvailabilityPath)}
              variant={ButtonVariant.primary}
            >
              {t('Manage family availability')}
            </Button>
          </EmptyStateActions>
        )}
        <EmptyStateActions>
          <ExternalLink
            href={documentationURL.INSTANCE_TYPES_USER_GUIDE}
            text={t('Learn more about compute resources')}
          />
        </EmptyStateActions>
      </EmptyStateFooter>
    </EmptyState>
  );
};

export default RedHatInstanceTypesEmptyState;
