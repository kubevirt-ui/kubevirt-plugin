export const getResourceName = <T extends { name: string }>(resource: T): string => resource.name;
