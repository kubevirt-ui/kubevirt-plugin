import { useCallback, useState } from 'react';

import { DataImportCronModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type V1beta1DataImportCron,
  type V1beta1DataSource,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { kubevirtK8sGet } from '@multicluster/k8sRequests';

import { getDataSourceCronJob, isDataResourceOwnedBySSP } from '../utils';

type UseLazyLoadDataImportCronReturn = {
  clearDataImportCron: () => void;
  dataImportCron: V1beta1DataImportCron | undefined;
  isLoading: boolean;
  isOwnedBySSP: boolean;
  lazyLoadDataImportCron: () => void;
};

const useLazyLoadDataImportCron = (
  dataSource: V1beta1DataSource,
): UseLazyLoadDataImportCronReturn => {
  const [dataImportCron, setDataImportCron] = useState<V1beta1DataImportCron>();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const isOwnedBySSP = isDataResourceOwnedBySSP(dataSource);
  const dataImportCronName = getDataSourceCronJob(dataSource);

  const lazyLoadDataImportCron = useCallback(() => {
    if (dataImportCronName && !dataImportCron && !isOwnedBySSP) {
      setIsLoading(true);
      kubevirtK8sGet<V1beta1DataImportCron>({
        model: DataImportCronModel,
        name: dataImportCronName,
        ns: dataSource?.metadata?.namespace,
      })
        .then((dic) => setDataImportCron(dic))
        .catch(kubevirtConsole.error)
        .finally(() => setIsLoading(false));
    }
  }, [dataImportCron, dataImportCronName, dataSource?.metadata?.namespace, isOwnedBySSP]);

  const clearDataImportCron = useCallback(() => {
    setDataImportCron(undefined);
  }, []);

  return {
    clearDataImportCron,
    dataImportCron,
    isLoading,
    isOwnedBySSP,
    lazyLoadDataImportCron,
  };
};

export default useLazyLoadDataImportCron;
