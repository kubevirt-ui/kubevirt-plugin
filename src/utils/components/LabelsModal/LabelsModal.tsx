import { type FC } from 'react';

import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import { LegacyLabelsModal } from './LegacyLabelsModal';
import RowLabelsModal from './RowLabelsModal';

export type LabelsModalProps = {
  allowSystemKeys?: boolean;
  enableAutoAppliedLabels?: boolean;
  initialLabels?: Record<string, string>;
  /** When true, renders the classic tags-input modal (Advanced view). */
  isLegacy?: boolean;
  isOpen: boolean;
  labelClassName?: string;
  modalDescriptionText?: string;
  obj: K8sResourceCommon;
  onClose: () => void;
  onLabelsSubmit: (labels: Record<string, string>) => Promise<unknown>;
};

/**
 * Edit labels modal. Defaults to the row-based editor.
 * Pass `isLegacy` for the classic tags-input modal.
 */
export const LabelsModal: FC<LabelsModalProps> = ({
  allowSystemKeys,
  enableAutoAppliedLabels,
  initialLabels,
  isLegacy = false,
  isOpen,
  labelClassName,
  modalDescriptionText,
  obj,
  onClose,
  onLabelsSubmit,
}) => {
  if (isLegacy) {
    return (
      <LegacyLabelsModal
        initialLabels={initialLabels}
        isOpen={isOpen}
        labelClassName={labelClassName}
        modalDescriptionText={modalDescriptionText}
        obj={obj}
        onClose={onClose}
        onLabelsSubmit={onLabelsSubmit}
      />
    );
  }

  return (
    <RowLabelsModal
      allowSystemKeys={allowSystemKeys}
      enableAutoAppliedLabels={enableAutoAppliedLabels}
      initialLabels={initialLabels}
      isOpen={isOpen}
      obj={obj}
      onClose={onClose}
      onLabelsSubmit={onLabelsSubmit}
    />
  );
};

export default LabelsModal;
