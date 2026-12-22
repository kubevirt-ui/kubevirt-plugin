// @ai-rules:
// 1. [Constraint]: Keep this null-safe. Reconciliation runs on user-editable drafts, so a malformed
//    (null) array element must yield an undefined key instead of throwing.
export const getResourceName = <T extends { name: string }>(resource: T): string => resource?.name;
