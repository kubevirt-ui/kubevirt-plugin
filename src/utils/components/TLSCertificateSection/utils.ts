import { ConfigMapModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import type { IoK8sApiCoreV1ConfigMap } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { getRandomChars } from '@kubevirt-utils/utils/nameGenerators';
import { kubevirtK8sCreate, kubevirtK8sGet } from '@multicluster/k8sRequests';

import type { TLSCertSourceType } from './constants';
import { TLS_CERT_CONFIGMAP_KEY, TLS_CERT_SOURCE_EXISTING } from './constants';

export type TLSCertConfig = {
  cluster?: string;
  tlsCertConfigMapName?: string;
  tlsCertificate?: string;
  tlsCertificateRequired?: boolean;
  tlsCertProject?: string;
  tlsCertSource?: TLSCertSourceType;
};

const createTLSCertConfigMap = async (
  cluster: string | undefined,
  namespace: string,
  name: string,
  tlsCertificate: string,
): Promise<string> => {
  const configMap: IoK8sApiCoreV1ConfigMap = {
    apiVersion: 'v1',
    data: { [TLS_CERT_CONFIGMAP_KEY]: tlsCertificate.trim() },
    kind: 'ConfigMap',
    metadata: { name, namespace },
  };
  await kubevirtK8sCreate({
    cluster,
    data: configMap,
    model: ConfigMapModel,
    ns: namespace,
  });
  return name;
};

export type TLSCertConfigMapResult = {
  configMapName?: string;
  created: boolean;
};

/**
 * Resolves or creates a TLS certificate ConfigMap for an HTTP DataVolume source.
 * Returns the ConfigMap name for `spec.source.http.certConfigMap`, or undefined if not needed.
 * @param tlsConfig
 * @param targetNamespace
 */
export const getOrCreateTLSCertConfigMapName = async (
  tlsConfig: TLSCertConfig,
  targetNamespace: string,
): Promise<TLSCertConfigMapResult> => {
  if (!tlsConfig?.tlsCertificateRequired) return { created: false };

  const { cluster, tlsCertConfigMapName, tlsCertificate, tlsCertProject, tlsCertSource } =
    tlsConfig;

  const useExisting = tlsCertSource === TLS_CERT_SOURCE_EXISTING;

  if (useExisting && tlsCertConfigMapName?.trim()) {
    const trimmedName = tlsCertConfigMapName.trim();
    if (tlsCertProject === targetNamespace) {
      return { configMapName: trimmedName, created: false };
    }
    if (!tlsCertProject) {
      return { created: false };
    }
    const sourceConfigMap = await kubevirtK8sGet<IoK8sApiCoreV1ConfigMap>({
      cluster,
      model: ConfigMapModel,
      name: trimmedName,
      ns: tlsCertProject,
    });
    const certData = sourceConfigMap?.data?.[TLS_CERT_CONFIGMAP_KEY];
    if (!certData) {
      throw new Error(
        `ConfigMap "${trimmedName}" in namespace "${tlsCertProject}" does not contain key "${TLS_CERT_CONFIGMAP_KEY}"`,
      );
    }
    const newName = `tls-cert-${getRandomChars()}`;
    await createTLSCertConfigMap(cluster, targetNamespace, newName, certData);
    return { configMapName: newName, created: true };
  }

  if (!useExisting && tlsCertificate?.trim()) {
    const name = `tls-cert-${getRandomChars()}`;
    await createTLSCertConfigMap(cluster, targetNamespace, name, tlsCertificate.trim());
    return { configMapName: name, created: true };
  }

  return { created: false };
};
