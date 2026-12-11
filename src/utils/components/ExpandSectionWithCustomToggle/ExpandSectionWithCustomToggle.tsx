import { FC, ReactNode, useState } from 'react';
import React from 'react';
import classNames from 'classnames';

import {
  ExpandableSection,
  ExpandableSectionToggle,
  PopoverPosition,
  Split,
  SplitItem,
  Stack,
  StackItem,
} from '@patternfly/react-core';

import HelpTextIcon from '../HelpTextIcon/HelpTextIcon';

import './ExpandSectionWithCustomToggle.scss';

type ExpandSectionWithCustomToggleProps = {
  children?: ReactNode;
  className?: string;
  customContent?: ReactNode;
  expandSectionClassName?: string;
  helpTextBesideToggle?: boolean;
  helpTextContent?: ReactNode;
  id: string;
  isExpanded?: boolean;
  isIndented?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
  onToggle?: (isExpanded: boolean) => void;
  searchItemId?: string;
  toggleClassname?: string;
  toggleContent: ReactNode;
};

const ExpandSectionWithCustomToggle: FC<ExpandSectionWithCustomToggleProps> = ({
  children,
  className,
  customContent,
  expandSectionClassName = '',
  helpTextBesideToggle = false,
  helpTextContent,
  id,
  isExpanded: controlledIsExpanded,
  isIndented = false,
  onExpandedChange,
  onToggle: controlledOnToggle,
  searchItemId: _searchItemId,
  toggleClassname = '',
  toggleContent,
}) => {
  const [internalIsExpanded, setIsExpanded] = useState(false);
  const isExpanded = controlledIsExpanded ?? internalIsExpanded;

  const toggleID = `${id}--toggle`;
  const contentID = `${id}--content`;

  const onToggle = (expanded: boolean) => {
    (controlledOnToggle ?? setIsExpanded)(expanded);
    onExpandedChange?.(expanded);
  };

  return (
    <Stack className={classNames('expand-section-custom-toggle', className)}>
      <StackItem
        className={classNames({
          'expand-section-custom-toggle__toggle-container--expanded': isExpanded,
        })}
      >
        <Split>
          <SplitItem isFilled={!helpTextBesideToggle}>
            <ExpandableSectionToggle
              className={toggleClassname}
              contentId={contentID}
              isExpanded={isExpanded}
              onToggle={onToggle}
              toggleId={toggleID}
            >
              {toggleContent}
            </ExpandableSectionToggle>
          </SplitItem>
          {helpTextContent && (
            <SplitItem
              className="expand-section-custom-toggle__help-icon-container"
              isFilled={!helpTextBesideToggle}
            >
              <HelpTextIcon
                bodyContent={helpTextContent}
                helpIconClassName="expand-section-custom-toggle__help-icon"
                position={PopoverPosition.right}
              />
            </SplitItem>
          )}
          {customContent && (
            <SplitItem className="expand-section-custom-toggle__custom-content" isFilled>
              {customContent}
            </SplitItem>
          )}
        </Split>
      </StackItem>
      <StackItem>
        <ExpandableSection
          className={classNames(
            'expand-section-custom-toggle__expandable-section',
            expandSectionClassName,
          )}
          contentId={contentID}
          isDetached
          isExpanded={isExpanded}
          isIndented={isIndented}
          toggleId={toggleID}
        >
          {children}
        </ExpandableSection>
      </StackItem>
    </Stack>
  );
};

export default ExpandSectionWithCustomToggle;
