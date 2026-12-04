export const ENVIRONMENT_DISK_PREFIX = 'environment-disk-';

export enum EnvironmentKind {
  configMap = 'configMap',
  secret = 'secret',
  serviceAccount = 'serviceAccount',
}

export type EnvironmentVariable = {
  diskName: string;
  kind: EnvironmentKind | null;
  name?: string;
  serial?: string;
};

export const MapKindToAbbr = {
  [EnvironmentKind.configMap]: 'CM',
  [EnvironmentKind.secret]: 'S',
  [EnvironmentKind.serviceAccount]: 'SA',
};
