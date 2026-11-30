import type { FC, ReactNode } from 'react';
import type { TFunction } from 'i18next';

import type { ColumnConfig } from '@kubevirt-utils/hooks/useDataViewTableSort/types';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { humanizeBinaryBytes } from '@kubevirt-utils/utils/humanize.js';
import Status from '@openshift-console/dynamic-plugin-sdk/lib/app/components/status/Status';
import { Label, Radio } from '@patternfly/react-core';

import type { NodeData } from '../../utils/types';

export type NodesTableCallbacks = {
  handleNodeSelection: (node: string) => void;
  selectedNode: string;
};

type SelectionCellProps = {
  callbacks: NodesTableCallbacks;
  row: NodeData;
};

const SelectionCell: FC<SelectionCellProps> = ({ callbacks, row }) => {
  const { t } = useKubevirtTranslation();
  const { handleNodeSelection, selectedNode } = callbacks;
  return (
    <Radio
      aria-label={t('Select node {{name}}', { name: row.name })}
      id={`select-${row.name}`}
      isChecked={selectedNode === row.name}
      label=""
      name="compute-migration-node-selection"
      onChange={() => handleNodeSelection(row.name)}
    />
  );
};

type CPUCellProps = {
  row: NodeData;
};

const CPUCell: FC<CPUCellProps> = ({ row }) => {
  const { t } = useKubevirtTranslation();
  const { totalCPU, usedCPU } = row;
  const parsedUsedCPU = parseFloat(usedCPU);

  if (!totalCPU || Number.isNaN(parsedUsedCPU)) {
    return <span data-test={`node-cpu-${row.name}`}>{t('N/A')}</span>;
  }

  const usedCPUString = t('{{used}} cores / {{total}} cores', {
    total: totalCPU,
    used: parsedUsedCPU.toFixed(1),
  });
  return <span data-test={`node-cpu-${row.name}`}>{usedCPUString}</span>;
};

type MemoryCellProps = {
  row: NodeData;
};

const MemoryCell: FC<MemoryCellProps> = ({ row }) => {
  const { t } = useKubevirtTranslation();
  const { totalMemory, usedMemory } = row;

  if (!totalMemory || usedMemory == null) {
    return <span data-test={`node-memory-${row.name}`}>{t('N/A')}</span>;
  }

  const { unit: usedMemoryUnits, value: usedMemoryValue } = humanizeBinaryBytes(
    usedMemory,
    'B',
    'GiB',
  );
  const { unit: totalMemoryUnits, value: totalMemoryValue } = humanizeBinaryBytes(
    totalMemory,
    'B',
    'GiB',
  );

  const usedMemoryString = t('{{usedValue}} {{usedUnit}} / {{totalValue}} {{totalUnit}}', {
    totalUnit: totalMemoryUnits,
    totalValue: totalMemoryValue,
    usedUnit: usedMemoryUnits,
    usedValue: usedMemoryValue,
  });
  return <span data-test={`node-memory-${row.name}`}>{usedMemoryString}</span>;
};

const renderSelectionCell = (row: NodeData, callbacks: NodesTableCallbacks): ReactNode => (
  <SelectionCell callbacks={callbacks} row={row} />
);

type NameCellProps = {
  nodeName: string;
  priorFailedTargetNode?: string;
};

const NameCell: FC<NameCellProps> = ({ nodeName, priorFailedTargetNode }) => {
  const { t } = useKubevirtTranslation();
  const showPriorFailedLabel = priorFailedTargetNode && priorFailedTargetNode === nodeName;

  return (
    <span data-test={`node-name-${nodeName}`}>
      {nodeName}
      {showPriorFailedLabel && (
        <Label className="pf-v6-u-ml-sm" color="red" data-test={`node-prior-failed-${nodeName}`}>
          {t('Previously failed')}
        </Label>
      )}
    </span>
  );
};

export const getNodesTableColumns = (
  t: TFunction,
  priorFailedTargetNode?: string,
): ColumnConfig<NodeData, NodesTableCallbacks>[] => [
  {
    key: 'selection',
    label: '',
    props: { className: 'pf-v6-c-table__check' },
    renderCell: renderSelectionCell,
  },
  {
    getValue: (row) => row.name ?? '',
    key: 'name',
    label: t('Name'),
    renderCell: (row) => (
      <NameCell nodeName={row.name} priorFailedTargetNode={priorFailedTargetNode} />
    ),
    sortable: true,
  },
  {
    getValue: (row) => row.status ?? '',
    key: 'status',
    label: t('Status'),
    renderCell: (row) => (
      <span data-test={`node-status-${row.name}`}>
        <Status status={row.status} />
      </span>
    ),
    sortable: true,
  },
  {
    getValue: (row) => row.cpuUtilization ?? '',
    key: 'cpu',
    label: t('CPU'),
    renderCell: (row) => <CPUCell row={row} />,
    sortable: true,
  },
  {
    getValue: (row) => row.memoryUtilization ?? '',
    key: 'memory',
    label: t('Memory'),
    renderCell: (row) => <MemoryCell row={row} />,
    sortable: true,
  },
];

export const getNodeRowId = (node: NodeData): string => node.name ?? 'unknown-node';
