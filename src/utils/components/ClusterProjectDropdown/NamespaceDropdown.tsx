import type { FC, JSX } from 'react';
import { useCallback, useMemo } from 'react';

import Dropdown from '@kubevirt-utils/components/ClusterProjectDropdown/Dropdown/Dropdown';
import type { DropdownCreateProjectMenuFooterProps } from '@kubevirt-utils/components/ClusterProjectDropdown/Dropdown/types';
import useAllowedNamespaces from '@kubevirt-utils/hooks/useAllowedNamespaces/useAllowedNamespaces';
import useConsoleNamespaceBookmarks from '@kubevirt-utils/hooks/useConsoleNamespaceBookmarks/useConsoleNamespaceBookmarks';
import useConsoleShowSystemNamespaces from '@kubevirt-utils/hooks/useConsoleShowSystemNamespaces/useConsoleShowSystemNamespaces';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import type { K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import CreateProjectFromDropdownFooter from './components/CreateProjectFromDropdownFooter';
import useOptimisticCreatedProjects, {
  type NamespaceDropdownProjectCreatedHandler,
} from './hooks/useOptimisticCreatedProjects';
import {
  extractName,
  getNamespaceDropdownConfig,
  getVisibleNamespaces,
  hasSystemNamespaces,
} from './utils';

export type { NamespaceDropdownProjectCreatedHandler };

export type NamespaceDropdownProps = {
  bookmarkCluster?: string;
  cluster?: string;
  disabled?: boolean;
  disabledTooltip?: string;
  includeAllProjects?: boolean;
  isFullWidth?: boolean;
  isLoading?: boolean;
  onChange: (project: string) => void;
  onlyUserProjects?: boolean;
  onProjectCreated?: NamespaceDropdownProjectCreatedHandler;
  projectAccessReview?: FleetAccessReviewResourceAttributes;
  selectedProject: string;
};

const NamespaceDropdown: FC<NamespaceDropdownProps> = ({
  bookmarkCluster,
  cluster,
  disabled = false,
  disabledTooltip,
  includeAllProjects = true,
  isFullWidth = false,
  isLoading = false,
  onChange,
  onlyUserProjects = false,
  onProjectCreated,
  projectAccessReview,
  selectedProject,
}): JSX.Element => {
  const { t } = useKubevirtTranslation();
  const consoleSettingsCluster = bookmarkCluster ?? cluster;

  const { namespaces, namespacesLoaded } = useAllowedNamespaces(
    projectAccessReview ?? null,
    cluster,
  );
  const [bookmarks, updateBookmarks, bookmarksLoaded] =
    useConsoleNamespaceBookmarks(consoleSettingsCluster);
  const [showSystemNamespaces, setShowSystemNamespaces, showSystemLoaded] =
    useConsoleShowSystemNamespaces(consoleSettingsCluster);
  const { handleProjectCreated, namespacesWithCreated } = useOptimisticCreatedProjects({
    cluster,
    namespaces,
    onProjectCreated,
    projectAccessReview,
  });

  const visibleNamespaces = useMemo(
    () => getVisibleNamespaces(namespacesWithCreated, onlyUserProjects),
    [namespacesWithCreated, onlyUserProjects],
  );
  const config = useMemo(() => getNamespaceDropdownConfig(t), [t]);
  const bookmarksProp = useMemo(
    () => ({
      bookmarks: bookmarks || {},
      bookmarksLoaded,
      updateBookmarks: updateBookmarks ?? null,
    }),
    [bookmarks, bookmarksLoaded, updateBookmarks],
  );
  const onShowSystemNamespacesChange = useCallback(
    (showSystem: boolean) => {
      void setShowSystemNamespaces(showSystem);
    },
    [setShowSystemNamespaces],
  );
  const showSystemToggle = useMemo(() => {
    if (onlyUserProjects || !showSystemLoaded) {
      return undefined;
    }

    return {
      hasSystemItems: hasSystemNamespaces(namespacesWithCreated),
      onChange: onShowSystemNamespacesChange,
      show: showSystemNamespaces,
    };
  }, [
    namespacesWithCreated,
    onShowSystemNamespacesChange,
    onlyUserProjects,
    showSystemLoaded,
    showSystemNamespaces,
  ]);
  const menuFooterProps = useMemo((): DropdownCreateProjectMenuFooterProps | undefined => {
    if (!onProjectCreated) {
      return undefined;
    }
    return { initialCluster: cluster, onProjectCreated: handleProjectCreated };
  }, [cluster, handleProjectCreated, onProjectCreated]);

  return (
    <Dropdown<K8sResourceCommon>
      bookmarks={bookmarksProp}
      config={config}
      disabled={disabled}
      disabledTooltip={disabledTooltip}
      extractKey={extractName}
      extractTitle={extractName}
      includeAllItems={includeAllProjects}
      isFullWidth={isFullWidth}
      isLoading={isLoading || !namespacesLoaded}
      items={visibleNamespaces}
      itemsLoaded={namespacesLoaded}
      menuFooter={onProjectCreated ? CreateProjectFromDropdownFooter : undefined}
      menuFooterProps={menuFooterProps}
      onChange={onChange}
      preserveUnknownSelectedItem
      selectedItem={selectedProject}
      showSystemToggle={showSystemToggle}
    />
  );
};

export default NamespaceDropdown;
