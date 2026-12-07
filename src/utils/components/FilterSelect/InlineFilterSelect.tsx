import {
  type FC,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
  useMemo,
  useState,
} from 'react';

import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import {
  Divider,
  MenuSearch,
  MenuSearchInput,
  type PopperOptions,
  SearchInput,
  Select,
  SelectList,
  type SelectProps,
} from '@patternfly/react-core';

import SelectToggle, { type MenuTogglePropsWithTestId } from '../toggles/SelectToggle';
import InlineFilterSelectOptionContent from './components/InlineFilterSelectOptionContent';
import InlineFilterSelectOptions from './components/InlineFilterSelectOptions';
import { NO_RESULTS } from './utils/constants';
import { type EnhancedSelectOptionProps } from './utils/types';
import { getGroupedOptions } from './utils/utils';

import './inline-filter-select.scss';

type InlineFilterSelectProps = {
  className?: string;
  menuFooter?: ReactNode;
  menuHeader?: ReactNode;
  optionLabelText?: string;
  options: EnhancedSelectOptionProps[];
  placeholder?: string;
  popperProps?: PopperOptions;
  searchPlaceholder?: string;
  selected?: string;
  selectProps?: Omit<SelectProps, 'toggle'>;
  setSelected: (val: string) => void;
  showSearch?: boolean;
  toggleProps?: MenuTogglePropsWithTestId;
};

const InlineFilterSelect: FC<InlineFilterSelectProps> = ({
  className,
  menuFooter,
  menuHeader,
  options = [],
  placeholder,
  popperProps,
  searchPlaceholder,
  selected,
  selectProps,
  setSelected,
  showSearch = true,
  toggleProps,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [filterValue, setFilterValue] = useState<string>('');
  const [focusedItemIndex, setFocusedItemIndex] = useState<null | number>(null);

  const onToggle = (): void => setIsOpen((prevIsOpen) => !prevIsOpen);

  const onSelect = (_event: MouseEvent, value: string): void => {
    if (value && value !== NO_RESULTS) {
      setFilterValue('');
    }
    setIsOpen(false);
    setFocusedItemIndex(null);
    setSelected(value);
  };

  const selectedComponent = useMemo(() => {
    if (isEmpty(selected)) return placeholder;

    const selectOption = options?.find((opt) => opt?.value === selected);
    if (!selectOption) return selected;

    return <InlineFilterSelectOptionContent option={selectOption} />;
  }, [selected, placeholder, options]);

  const filterOptions = useMemo(
    () =>
      options.filter((option) =>
        (option.valueForFilter ?? option.value).toLowerCase().includes(filterValue.toLowerCase()),
      ),
    [options, filterValue],
  );

  const groupedOptions = useMemo(
    () => getGroupedOptions(filterOptions, options),
    [filterOptions, options],
  );

  const toggle = SelectToggle({
    isExpanded: isOpen,
    onClick: onToggle,
    selected: selectedComponent,
    ...toggleProps,
  });

  return (
    <Select
      className={className}
      id="select-inline-filter"
      isOpen={isOpen}
      isScrollable
      onOpenChange={setIsOpen}
      onSelect={onSelect}
      popperProps={popperProps}
      selected={selected}
      toggle={toggle}
      {...selectProps}
    >
      {showSearch && (
        <>
          <MenuSearch>
            <MenuSearchInput>
              <SearchInput
                onChange={(_event, newFilterValue) => {
                  if (filterValue !== newFilterValue) {
                    setFilterValue(newFilterValue);
                  }

                  setFocusedItemIndex(null);
                }}
                onClear={(event: SyntheticEvent<HTMLButtonElement>) => {
                  event.stopPropagation();
                  setFilterValue('');
                }}
                placeholder={searchPlaceholder ?? placeholder}
                value={filterValue}
              />
            </MenuSearchInput>
          </MenuSearch>
          <Divider />
        </>
      )}
      {menuHeader}
      <SelectList id="select-inline-filter-listbox">
        <InlineFilterSelectOptions
          filterOptions={filterOptions}
          filterValue={filterValue}
          focusedItemIndex={focusedItemIndex}
          groupedOptions={groupedOptions}
        />
      </SelectList>
      {menuFooter}
    </Select>
  );
};

export default InlineFilterSelect;
