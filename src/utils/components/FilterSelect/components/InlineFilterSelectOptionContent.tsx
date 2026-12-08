import { type FC, type JSX } from 'react';

import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { ResourceLink } from '@openshift-console/dynamic-plugin-sdk';

import { type EnhancedSelectOptionProps } from '../utils/types';

type InlineFilterSelectOptionContentProps = {
  option: EnhancedSelectOptionProps;
};

const InlineFilterSelectOptionContent: FC<InlineFilterSelectOptionContentProps> = ({
  option,
}): JSX.Element => {
  if (!option) return null;

  const name = String(option.label ?? option.value);

  return !isEmpty(option?.groupVersionKind) ? (
    <ResourceLink groupVersionKind={option.groupVersionKind} linkTo={false} name={name} />
  ) : (
    <>{option?.children}</>
  );
};

export default InlineFilterSelectOptionContent;
