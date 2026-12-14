import React, { FC, useState } from 'react';

import { VirtualMachineSnapshotModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  V1beta1VirtualMachineSnapshot,
  V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  generateBulkSnapshotName,
  generateSnapshot,
  generateSnapshotSuffix,
} from '@kubevirt-utils/components/SnapshotModal/utils/utils';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName } from '@kubevirt-utils/resources/shared';
import { getDNS1123SubdomainError } from '@kubevirt-utils/utils/dns1123SubdomainValidation';
import { getRandomChars } from '@kubevirt-utils/utils/utils';
import PopoverContentWithLightspeedButton from '@lightspeed/components/PopoverContentWithLightspeedButton/PopoverContentWithLightspeedButton';
import { OLSPromptType } from '@lightspeed/utils/prompts';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sCreate } from '@multicluster/k8sRequests';
import {
  FormGroup,
  List,
  ListItem,
  Stack,
  StackItem,
  TextArea,
  TextInput,
  ValidatedOptions,
} from '@patternfly/react-core';
import { deadlineUnits } from '@virtualmachines/details/tabs/snapshots/utils/consts';
import { getVolumeSnapshotStatusesPartitionPerVM } from '@virtualmachines/details/tabs/snapshots/utils/helpers';

import FormGroupHelperText from '../FormGroupHelperText/FormGroupHelperText';
import HelpTextIcon from '../HelpTextIcon/HelpTextIcon';
import TabModal from '../TabModal/TabModal';

import BulkUnsupportedVolumesAlert from './alerts/BulkUnsupportedVolumesAlert';
import { useSuffixValidation } from './hooks/useSuffixValidation';
import SnapshotDeadlineFormField from './SnapshotFormFields/SnapshotDeadlineFormField';
import SnapshotSupportedVolumeList from './SnapshotFormFields/SnapshotSupportedVolumeList';

import './BulkSnapshotModal.scss';

type BulkSnapshotModalProps = {
  isOpen: boolean;
  onClose: () => void;
  vms: V1VirtualMachine[];
};

const BulkSnapshotModal: FC<BulkSnapshotModalProps> = ({ isOpen, onClose, vms }) => {
  const { t } = useKubevirtTranslation();

  const [snapshotSuffix, setSnapshotSuffix] = useState<string>(() => generateSnapshotSuffix());
  const { isSuffixValid, isSuffixValidDNS1123Subdomain, isSuffixValidLength, maxSuffixLength } =
    useSuffixValidation(vms, snapshotSuffix);

  const [description, setDescription] = useState<string>(undefined);
  const [deadline, setDeadline] = useState<string>(undefined);
  const [deadlineUnit, setDeadlineUnit] = useState<deadlineUnits>(deadlineUnits.Seconds);

  const [isSubmitDisabled, setIsSubmitDisabled] = useState<boolean>(false);

  const { supportedVolumes, unsupportedVolumes } = getVolumeSnapshotStatusesPartitionPerVM(vms);

  const onSubmit = () => {
    return Promise.all(
      vms.map((vm) => {
        const snapshotName = generateBulkSnapshotName(
          getName(vm),
          snapshotSuffix,
          getRandomChars(),
        );
        const snapshot = generateSnapshot(vm, snapshotName, description, deadline, deadlineUnit);

        return kubevirtK8sCreate<V1beta1VirtualMachineSnapshot>({
          cluster: getCluster(vm),
          data: snapshot,
          model: VirtualMachineSnapshotModel,
        });
      }),
    );
  };

  return (
    <TabModal
      headerText={t('Take snapshots')}
      isDisabled={isSubmitDisabled || !isSuffixValid}
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={onSubmit}
      shouldWrapInForm
    >
      <FormGroup
        labelHelp={
          <HelpTextIcon
            bodyContent={(hide) => (
              <PopoverContentWithLightspeedButton
                content={t(
                  'The resulting snapshot name will be formatted as {VM name}-{random 6 characters}-{suffix}.',
                )}
                hide={hide}
                promptType={OLSPromptType.SNAPSHOTS}
              />
            )}
          />
        }
        fieldId="suffix"
        isRequired
        label={t('Suffix')}
      >
        <TextInput
          id="suffix"
          onChange={(_, newName: string) => setSnapshotSuffix(newName)}
          type="text"
          validated={isSuffixValid ? ValidatedOptions.default : ValidatedOptions.error}
          value={snapshotSuffix}
        />
        {!snapshotSuffix && (
          <FormGroupHelperText validated={ValidatedOptions.error}>
            {t('Suffix cannot be empty')}
          </FormGroupHelperText>
        )}
        {!isSuffixValidLength && (
          <FormGroupHelperText validated={ValidatedOptions.error}>
            {t('Suffix cannot be longer than {{maxSuffixLength}} characters', {
              maxSuffixLength,
            })}
          </FormGroupHelperText>
        )}
        {snapshotSuffix && !isSuffixValidDNS1123Subdomain && (
          <FormGroupHelperText validated={ValidatedOptions.error}>
            {getDNS1123SubdomainError(snapshotSuffix)?.(t)}
          </FormGroupHelperText>
        )}
      </FormGroup>
      <FormGroup fieldId="description" label={t('Description')}>
        <TextArea
          id="description"
          onChange={(_, newDescription: string) => setDescription(newDescription)}
          resizeOrientation="vertical"
          value={description}
        />
      </FormGroup>
      <SnapshotDeadlineFormField
        deadline={deadline}
        deadlineUnit={deadlineUnit}
        setDeadline={setDeadline}
        setDeadlineUnit={setDeadlineUnit}
        setIsError={setIsSubmitDisabled}
      />
      <SnapshotSupportedVolumeList volumesCount={Object.values(supportedVolumes).flat().length}>
        <Stack className="vm-disks-list" hasGutter>
          {Object.entries(supportedVolumes).map(([vmName, volumes]) => (
            <StackItem key={vmName}>
              <div>{vmName}</div>
              <List>
                {volumes?.map((vol) => (
                  <ListItem className="pf-v6-u-font-weight-bold" key={vol.name}>
                    {vol.name}
                  </ListItem>
                ))}
              </List>
            </StackItem>
          ))}
        </Stack>
      </SnapshotSupportedVolumeList>
      <BulkUnsupportedVolumesAlert unsupportedVolumes={unsupportedVolumes} />
    </TabModal>
  );
};

export default BulkSnapshotModal;
