import { type FC, useMemo, useState } from 'react';

import { VirtualMachineInstancetypeModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import { VirtualMachineClusterInstancetypeModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { isRedHatInstanceType } from '@kubevirt-utils/components/AddBootableVolumeModal/components/VolumeMetadata/components/InstanceTypeDrilldownSelect/utils/utils';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { VirtualMachineClusterInstancetypeModelGroupVersionKind } from '@kubevirt-utils/models';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { ResourceIcon } from '@openshift-console/dynamic-plugin-sdk';
import { MenuItem, MenuSearch, MenuSearchInput, SearchInput } from '@patternfly/react-core';
import { type InstanceTypes } from '@virtualmachines/wizard/utils/types';

type UserInstanceTypeMenuProps = {
  allInstanceTypes: InstanceTypes;
  onSelect: (kind: string, value: string) => void;
  selected: string;
  selectedKind: string;
};

const UserInstanceTypeMenu: FC<UserInstanceTypeMenuProps> = ({
  allInstanceTypes,
  onSelect,
  selected,
  selectedKind,
}) => {
  const { t } = useKubevirtTranslation();

  const [searchInput, setSearchInput] = useState('');

  const userCreatedInstanceTypes = allInstanceTypes.filter(
    (instanceType) => !isRedHatInstanceType(instanceType),
  );

  const filteredItems = useMemo(
    () =>
      userCreatedInstanceTypes.filter(
        (instanceType) =>
          isEmpty(searchInput) ||
          getName(instanceType).toLowerCase().includes(searchInput.toString().toLowerCase()),
      ),
    [userCreatedInstanceTypes, searchInput],
  );

  if (isEmpty(filteredItems)) return <MenuItem isDisabled>{t('No results found')}</MenuItem>;

  return (
    <>
      {filteredItems.length > 5 && (
        <MenuSearch>
          <MenuSearchInput>
            <SearchInput
              aria-label="Filter menu items"
              onChange={(_event, value) => setSearchInput(value)}
              type="search"
              value={searchInput}
            />
          </MenuSearchInput>
        </MenuSearch>
      )}
      {filteredItems.map((instanceType) => {
        const itName = getName(instanceType);
        const itKind = instanceType?.kind;
        return (
          <MenuItem
            icon={
              <ResourceIcon
                groupVersionKind={
                  itKind === VirtualMachineClusterInstancetypeModel.kind
                    ? VirtualMachineClusterInstancetypeModelGroupVersionKind
                    : VirtualMachineInstancetypeModelGroupVersionKind
                }
              />
            }
            isSelected={selected === itName && selectedKind === itKind}
            itemId={itName}
            key={itName}
            onClick={() => onSelect(itKind, itName)}
          >
            {itName}
          </MenuItem>
        );
      })}
    </>
  );
};
export default UserInstanceTypeMenu;
