/* eslint-disable @typescript-eslint/no-explicit-any */
import { type V1Condition } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type K8sResourceCommon, type Selector } from '@openshift-console/dynamic-plugin-sdk';

import {
  type APIServiceDefinition,
  type CRDDescription,
  type InstallModeType,
  type K8sResourceKind,
} from './olm';

export enum InstallPlanApproval {
  Automatic = 'Automatic',
  Manual = 'Manual',
}

type ObjectReference = {
  apiVersion?: string;
  fieldPath?: string;
  kind?: string;
  name?: string;
  namespace?: string;
  resourceVersion?: string;
  uid?: string;
};

export enum SubscriptionState {
  SubscriptionStateAtLatest = 'AtLatestKnown',
  SubscriptionStateFailed = 'UpgradeFailed',
  SubscriptionStateNone = '',
  SubscriptionStateUpgradeAvailable = 'UpgradeAvailable',
  SubscriptionStateUpgradePending = 'UpgradePending',
}

export type SubscriptionKind = {
  apiVersion: 'operators.coreos.com/v1alpha1';
  kind: 'Subscription';
  spec: {
    channel?: string;
    installPlanApproval?: InstallPlanApproval;
    name: string;
    source: string;
    sourceNamespace?: string;
    startingCSV?: string;
  };
  status?: {
    catalogHealth?: {
      catalogSourceRef?: ObjectReference;
      healthy?: boolean;
      lastUpdated?: string;
    }[];
    conditions?: V1Condition[];
    currentCSV?: string;
    installedCSV?: string;
    installPlanRef?: ObjectReference;
    lastUpdated?: string;
    state?: SubscriptionState;
  };
} & K8sResourceCommon;

export type CatalogSourceKind = {
  apiVersion: 'operators.coreos.com/v1alpha1';
  kind: 'CatalogSource';
  spec: {
    configMap?: string;
    description?: string;
    displayName?: string;
    icon?: { data: string; mediatype: string };
    name: string;
    publisher?: string;
    secrets?: string[];
    sourceType: 'configMap' | 'grpc' | 'internal';
    updateStrategy?: { registryPoll: { interval: string } };
  };
} & K8sResourceKind;

export type PackageManifestKind = {
  apiVersion: 'packages.operators.coreos.com/v1';
  kind: 'PackageManifest';
  spec: any;
  status: {
    catalogSource: string;
    catalogSourceDisplayName: string;
    catalogSourceNamespace: string;
    catalogSourcePublisher: string;
    channels: {
      currentCSV: string;
      currentCSVDesc: {
        annotations?: any;
        apiservicedefinitions?: {
          owned?: APIServiceDefinition[];
          required?: APIServiceDefinition[];
        };
        customresourcedefinitions?: { owned?: CRDDescription[]; required?: CRDDescription[] };
        description?: string;
        displayName: string;
        icon: { base64data: string; mediatype: string }[];
        installModes: { supported: boolean; type: InstallModeType }[];
        keywords?: string[];
        provider: {
          name: string;
        };
        version: string;
      };
      deprecation?: { message: string };
      entries?: {
        deprecation?: { message: string };
        name: string;
        version: string;
      }[];
      name: string;
    }[];
    defaultChannel: string;
    deprecation?: { message: string };
    packageName: string;
    provider: {
      name: string;
    };
  };
} & K8sResourceKind;

export type OperatorGroupKind = {
  apiVersion: 'operators.coreos.com/v1';
  kind: 'OperatorGroup';
  spec?: {
    selector?: Selector;
    serviceAccount?: K8sResourceKind;
    targetNamespaces?: string[];
  };
  status?: {
    lastUpdated: string;
    namespaces?: string[];
  };
} & K8sResourceKind;
