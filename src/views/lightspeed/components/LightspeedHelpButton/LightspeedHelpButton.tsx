import { type FC } from 'react';

import { FLAG_LIGHTSPEED_PLUGIN } from '@kubevirt-utils/flags/consts';
import { useFlag } from '@openshift-console/dynamic-plugin-sdk';

import LightspeedHelpButtonContent from './components/LightspeedHelpButtonContent';
import { type LightspeedHelpButtonProps } from './types/types';

const LightspeedHelpButton: FC<LightspeedHelpButtonProps> = (props) => {
  const hasOLSConsole = useFlag(FLAG_LIGHTSPEED_PLUGIN);

  return hasOLSConsole ? <LightspeedHelpButtonContent {...props} /> : null;
};

export default LightspeedHelpButton;
