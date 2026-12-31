import { useMemo } from 'react';
import useMultipleAccessReviews from 'src/views/cdi-upload-provider/hooks/useMultipleAccessReviews';

import {
  type AccessReviewResourceAttributes,
  type K8sVerb,
} from '@openshift-console/dynamic-plugin-sdk';

type ResourceAccessReview = {
  group?: string;
  resource: string;
  verb?: K8sVerb;
};

type UseAllowedNamespacesForResource = {
  allowedNamespaces: string[];
  loading: boolean;
};

/**
 * Filters visible projects to namespaces where the user can perform the given verb on a resource.
 * Prevents per-namespace 403 watch storms for projects the user can see but cannot list in.
 */
export const useAllowedNamespacesForResource = (
  enabled: boolean,
  projectNames: string[],
  { group, resource, verb = 'list' }: ResourceAccessReview,
): UseAllowedNamespacesForResource => {
  const accessReviewAttributes = useMemo<AccessReviewResourceAttributes[]>(
    () =>
      enabled
        ? (projectNames || []).map((namespace) => ({
            group,
            namespace,
            resource,
            verb,
          }))
        : [],
    [enabled, group, projectNames, resource, verb],
  );

  const [accessReviews, loading] = useMultipleAccessReviews(accessReviewAttributes);

  const allowedNamespaces = useMemo(
    () =>
      (accessReviews || [])
        .filter((review) => review.allowed)
        .map((review) => review.resourceAttributes?.namespace)
        .filter((namespace): namespace is string => Boolean(namespace)),
    [accessReviews],
  );

  return { allowedNamespaces, loading };
};
