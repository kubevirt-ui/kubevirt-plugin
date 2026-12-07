import type { TFunction } from 'i18next';

import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import type { SelectOptionProps } from '@patternfly/react-core';
import { HelperText, HelperTextItem } from '@patternfly/react-core';
import { FolderIcon, InfoIcon, ProjectDiagramIcon } from '@patternfly/react-icons';

import { PROJECT_ROOT_FOLDER_VALUE } from './constants';
import { getFolderNameValidationError } from './validation';

export const getCreateNewFolderOption = (filterValue: string, t: TFunction): SelectOptionProps => {
  const filterIsEmpty = isEmpty(filterValue);
  if (filterIsEmpty) {
    return {
      children: (
        <HelperText>
          <HelperTextItem icon={<InfoIcon />} variant="indeterminate">
            {t('Type to create group')}
          </HelperTextItem>
        </HelperText>
      ),
      isDisabled: true,
    };
  }

  const errorMessage = getFolderNameValidationError(filterValue, t);
  if (errorMessage) {
    return {
      children: (
        <HelperText>
          <HelperTextItem variant="error">{errorMessage}</HelperTextItem>
        </HelperText>
      ),
      isDisabled: true,
    };
  }

  return {
    children: t(`Create group "{{filterValue}}"`, { filterValue }),
    isDisabled: false,
  };
};

export const createNewFolderOption = (filterValue: string): SelectOptionProps => ({
  children: filterValue,
  icon: <FolderIcon />,
  value: filterValue,
});

export const createProjectRootOption = (t: TFunction): SelectOptionProps => ({
  children: t('Project root'),
  icon: <ProjectDiagramIcon />,
  value: PROJECT_ROOT_FOLDER_VALUE,
});
