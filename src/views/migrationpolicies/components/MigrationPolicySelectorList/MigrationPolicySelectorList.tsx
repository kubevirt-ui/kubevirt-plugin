import type { FC } from 'react';
import { memo } from 'react';

import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { LabelGroup } from '@patternfly/react-core';

import { MigrationPolicySelector } from './MigrationPolicySelector';

type MigrationPolicySelectorListProps = {
  isVMILabel?: boolean;
  selector: { [key: string]: string };
};

export const MigrationPolicySelectorList: FC<MigrationPolicySelectorListProps> = memo(
  ({ isVMILabel, selector }) => {
    if (isEmpty(selector)) return null;
    return (
      <LabelGroup>
        {Object.entries(selector)?.map(([key, value]) => (
          <MigrationPolicySelector isVMILabel={isVMILabel} key={key} matchKey={key} value={value} />
        ))}
      </LabelGroup>
    );
  },
);
