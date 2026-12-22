import { type OLSPromptType } from '@lightspeed/utils/prompts';

export type LightspeedHelpButtonProps = {
  className?: string;
  isTroubleshootContext?: boolean;
  obj?: K8sResourceCommon;
  onClick: () => void;
  promptType: OLSPromptType;
};
