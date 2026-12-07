import type { FC } from 'react';

import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import type { LabelProps } from '@patternfly/react-core';
import { Label } from '@patternfly/react-core';

import { getArchitectureLabelColor } from './constants';

type ArchitectureLabelProps = {
  architecture?: string;
} & Omit<LabelProps, 'color' | 'isCompact'>;

const ArchitectureLabel: FC<ArchitectureLabelProps> = ({ architecture, ...rest }) => {
  if (isEmpty(architecture)) return <>{NO_DATA_DASH}</>;

  return (
    <Label color={getArchitectureLabelColor(architecture)} isCompact {...rest}>
      {architecture}
    </Label>
  );
};

export default ArchitectureLabel;
