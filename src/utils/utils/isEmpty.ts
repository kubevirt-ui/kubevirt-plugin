export const isEmpty = (obj: unknown): boolean =>
  [Array, Object].includes(((obj || {}) as object).constructor as ArrayConstructor) &&
  !Object.entries((obj || {}) as object).length;
