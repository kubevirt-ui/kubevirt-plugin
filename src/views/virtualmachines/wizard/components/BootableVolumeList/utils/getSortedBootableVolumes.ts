import { type IoK8sApiCoreV1PersistentVolumeClaim } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { type VolumeSnapshotKind } from '@kubevirt-utils/components/SelectSnapshot/types';
import { getDataVolumeForDataSource } from '@kubevirt-utils/resources/bootableresources/getDataVolumeForDataSource';
import {
  getBootableVolumePVCSource,
  getDataVolumeForPVC,
  isBootableVolumePVCKind,
} from '@kubevirt-utils/resources/bootableresources/helpers';
import {
  getDiskSize,
  getPVCStorageClassName,
  getVolumeSnapshotStorageClass,
} from '@kubevirt-utils/resources/bootableresources/selectors';
import { type BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { getAnnotation, getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { ANNOTATIONS } from '@kubevirt-utils/resources/template/utils/annotations';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getOSFromDefaultPreference } from '@virtualmachines/wizard/components/BootableVolumeList/utils/utils';
import { type BootVolumeTableRow } from '@virtualmachines/wizard/utils/types';

import { type BootableVolumeResolvedSources, type BootableVolumeSortContext } from '../types';

type BootableVolumeSourcesContext = Pick<
  BootableVolumeSortContext,
  'dvSources' | 'pvcSources' | 'volumeSnapshotSources'
>;

const getBootableVolumeResolvedSources = (
  bootableVolume: BootableVolume,
  { dvSources, pvcSources, volumeSnapshotSources }: BootableVolumeSourcesContext,
): BootableVolumeResolvedSources => {
  const pvcSource: IoK8sApiCoreV1PersistentVolumeClaim | null = getBootableVolumePVCSource(
    bootableVolume,
    pvcSources,
  );
  const dataVolumeFromPVC = getDataVolumeForPVC(pvcSource, dvSources);
  const dataVolumeFromDataSource = isBootableVolumePVCKind(bootableVolume)
    ? undefined
    : getDataVolumeForDataSource(bootableVolume, dvSources);
  const dvSource = dataVolumeFromPVC ?? dataVolumeFromDataSource;

  return {
    dvSource,
    pvcSource,
    volumeSnapshotSource: volumeSnapshotSources?.[getName(bootableVolume)] as VolumeSnapshotKind,
  };
};

export const getBootableVolumeSortDiskSize = (
  bootableVolume: BootableVolume,
  context: BootableVolumeSourcesContext,
): string => {
  const { dvSource, pvcSource, volumeSnapshotSource } = getBootableVolumeResolvedSources(
    bootableVolume,
    context,
  );

  return getDiskSize(dvSource, pvcSource, volumeSnapshotSource);
};

export const getBootableVolumeSortStorageClass = (
  bootableVolume: BootableVolume,
  context: BootableVolumeSourcesContext,
): string => {
  const { pvcSource, volumeSnapshotSource } = getBootableVolumeResolvedSources(
    bootableVolume,
    context,
  );

  return getPVCStorageClassName(pvcSource) ?? getVolumeSnapshotStorageClass(volumeSnapshotSource);
};

export type BootableVolumeSortValueGetter = (row: BootVolumeTableRow) => string;

export const getBootableVolumeSortCriteria = (
  context: BootableVolumeSortContext,
): { columnIndex: number; columnToSortBy: BootableVolumeSortValueGetter }[] => [
  { columnIndex: 0, columnToSortBy: (row) => getName(row.volume) },
  { columnIndex: 1, columnToSortBy: (row) => row.variant },
  ...(context.includeNamespaceColumn
    ? [{ columnIndex: 2, columnToSortBy: (row: BootVolumeTableRow) => getNamespace(row.volume) }]
    : []),
  {
    columnIndex: 3,
    columnToSortBy: (row) =>
      getOSFromDefaultPreference(
        row.volume,
        context.clusterPreferencesMap,
        context.userPreferencesMap,
      ),
  },
  {
    columnIndex: 4,
    columnToSortBy: (row) => getBootableVolumeSortStorageClass(row.volume, context),
  },
  {
    columnIndex: 5,
    columnToSortBy: (row) => getBootableVolumeSortDiskSize(row.volume, context),
  },
  {
    columnIndex: 6,
    columnToSortBy: (row) => getAnnotation(row.volume, ANNOTATIONS.description),
  },
];

type SortDirection = 'asc' | 'desc';

export type BootableVolumeSortCriterion = {
  columnIndex: number;
  direction: SortDirection;
};

const sortByAscDirection = (firstValue: string, secondValue: string): number =>
  (firstValue ?? '').localeCompare(secondValue ?? '', undefined, {
    numeric: true,
    sensitivity: 'base',
  });

const sortByDescDirection = (firstValue: string, secondValue: string): number =>
  (secondValue ?? '').localeCompare(firstValue ?? '', undefined, {
    numeric: true,
    sensitivity: 'base',
  });

const sortFunctionByDirection: Record<
  SortDirection,
  (firstValue: string, secondValue: string) => number
> = {
  asc: sortByAscDirection,
  desc: sortByDescDirection,
};

const sortBootableVolumesByCriterion = (
  rows: BootVolumeTableRow[],
  sortCriteria: BootableVolumeSortCriterion,
  columnToSortBy: BootableVolumeSortValueGetter,
): BootVolumeTableRow[] =>
  [...rows].sort((firstRow, secondRow) => {
    const firstColumnValue = columnToSortBy(firstRow);
    const secondColumnValue = columnToSortBy(secondRow);

    return sortFunctionByDirection[sortCriteria.direction](firstColumnValue, secondColumnValue);
  });

export const sortBootableVolumesWithColumnGetters = (
  rows: BootVolumeTableRow[],
  sortCriteria: BootableVolumeSortCriterion,
  context: BootableVolumeSortContext,
): BootVolumeTableRow[] => {
  if (isEmpty(sortCriteria)) {
    return [...rows];
  }

  const sortCriterion = getBootableVolumeSortCriteria(context).find(
    (criteria) => criteria.columnIndex === sortCriteria.columnIndex,
  );

  if (!sortCriterion) {
    return [...rows];
  }

  return sortBootableVolumesByCriterion(rows, sortCriteria, sortCriterion.columnToSortBy);
};
