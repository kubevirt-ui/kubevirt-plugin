import { type FC, useEffect, useState } from 'react';
import { FormProvider } from 'react-hook-form';

import { ButtonVariant, ExpandableSection, Stack, StackItem } from '@patternfly/react-core';

import TabModal from '../TabModal/TabModal';
import AdvancedSettingsToggleContent from './components/AdvancedSettings/AdvancedSettingsToggleContent';
import SerialNumberInput from './components/AdvancedSettings/SerialNumberInput';
import CDROMRestartRequiredAlert from './components/CDROMRestartRequiredAlert/CDROMRestartRequiredAlert';
import CDROMSourceOptions from './components/CDROMSourceOptions/CDROMSourceOptions';
import DiskNameInput from './components/DiskNameInput/DiskNameInput';
import useAddCDROMModalState from './hooks/useAddCDROMModalState';
import { type V1SubDiskModalProps } from './utils/types';

const AddCDROMModal: FC<V1SubDiskModalProps> = (props) => {
  const { isOpen, onClose, vm } = props;

  const {
    closesOnSubmitAfterSave,
    emptyDriveOption,
    existingISOSelected,
    handleClearUploadAndFilename,
    handleFileUpload,
    handleISOSelect,
    handleModalSubmit,
    isFormValid,
    isHotPluggable,
    isoOptions,
    isSubmitting,
    isVMRunning,
    methods,
    selectedISO,
    t,
    uploadEnabled,
  } = useAddCDROMModalState(props);

  const [isAdvancedExpanded, setIsAdvancedExpanded] = useState(false);
  const hasAdvancedError = Boolean(
    methods.formState.errors.disk?.name ?? methods.formState.errors.disk?.serial,
  );

  useEffect(() => {
    if (hasAdvancedError) setIsAdvancedExpanded(true);
  }, [hasAdvancedError]);

  return (
    <FormProvider {...methods}>
      <TabModal
        closeOnSubmit={closesOnSubmitAfterSave}
        headerText={t('Add CD-ROM')}
        isDisabled={!isFormValid}
        isOpen={isOpen}
        onClose={onClose}
        onSubmit={handleModalSubmit}
        shouldWrapInForm
        submitBtnText={t('Add')}
        submitBtnVariant={ButtonVariant.primary}
      >
        <Stack hasGutter>
          <CDROMRestartRequiredAlert
            isHotPluggable={isHotPluggable}
            isVMRunning={isVMRunning}
            variant="add"
          />
          <CDROMSourceOptions
            emptyDriveOption={emptyDriveOption}
            existingISOSelected={existingISOSelected}
            isoOptions={isoOptions}
            isSubmitting={isSubmitting}
            onClearUpload={handleClearUploadAndFilename}
            onFileUpload={handleFileUpload}
            onISOSelect={handleISOSelect}
            radioNamePrefix="cdrom-source"
            selectedISO={selectedISO}
            uploadEnabled={uploadEnabled}
          />
          <StackItem>
            <ExpandableSection
              isExpanded={isAdvancedExpanded}
              isIndented
              onToggle={(_event, expanded) => setIsAdvancedExpanded(expanded)}
              toggleContent={
                <AdvancedSettingsToggleContent
                  hasError={hasAdvancedError}
                  isExpanded={isAdvancedExpanded}
                />
              }
            >
              <Stack hasGutter>
                <StackItem>
                  <DiskNameInput vm={vm} />
                </StackItem>
                <StackItem>
                  <SerialNumberInput vm={vm} />
                </StackItem>
              </Stack>
            </ExpandableSection>
          </StackItem>
        </Stack>
      </TabModal>
    </FormProvider>
  );
};

export default AddCDROMModal;
