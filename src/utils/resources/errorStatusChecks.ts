const HTTP_NOT_FOUND = 404;
const HTTP_FORBIDDEN = 403;

type K8sError = {
  code?: number | string;
  json?: { code?: number | string };
  message?: string;
  response?: { status?: number | string };
  status?: number | string;
  statusCode?: number | string;
};

const hasHttpStatus = (value: unknown, status: number): boolean =>
  value === status || value === String(status);

export const isK8sNotFoundError = (error: unknown): boolean => {
  const err = error as K8sError | null | undefined;
  return (
    hasHttpStatus(err?.code, HTTP_NOT_FOUND) ||
    hasHttpStatus(err?.response?.status, HTTP_NOT_FOUND) ||
    hasHttpStatus(err?.json?.code, HTTP_NOT_FOUND)
  );
};

export const isForbiddenError = (error: unknown): boolean => {
  if (!error) {
    return false;
  }

  if (typeof error === 'string') {
    return /forbidden/i.test(error);
  }

  const err = error as K8sError;
  if (
    hasHttpStatus(err.code, HTTP_FORBIDDEN) ||
    hasHttpStatus(err.status, HTTP_FORBIDDEN) ||
    hasHttpStatus(err.statusCode, HTTP_FORBIDDEN) ||
    hasHttpStatus(err.response?.status, HTTP_FORBIDDEN) ||
    hasHttpStatus(err.json?.code, HTTP_FORBIDDEN)
  ) {
    return true;
  }

  const message = err.message ?? (error instanceof Error ? error.message : '');
  return /forbidden/i.test(message);
};
