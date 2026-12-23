import { useCallback, useEffect, useRef } from 'react';
import { createPath, parsePath, useLocation, useNavigate } from 'react-router';

type PendingTreeItemNavigation = {
  pathname: string;
  search: string;
};

type NavigateTreeItemHref = (href: string) => void;

/**
 * Changes the pathname before applying its query so the console namespace listener
 * observes the scope change without creating a duplicate history entry.
 */
const useNavigateTreeItemHref = (): NavigateTreeItemHref => {
  const location = useLocation();
  const navigate = useNavigate();
  const pendingNavigationRef = useRef<PendingTreeItemNavigation>();

  useEffect(() => {
    const pendingNavigation = pendingNavigationRef.current;
    if (pendingNavigation?.pathname !== location.pathname) return;

    // Apply the query after all effects caused by the pathname change have completed.
    queueMicrotask(() => {
      if (pendingNavigationRef.current !== pendingNavigation) return;

      pendingNavigationRef.current = undefined;
      navigate(pendingNavigation, { replace: true });
    });
  }, [location.pathname, navigate]);

  return useCallback(
    (href: string): void => {
      const { pathname = location.pathname, search = '' } = parsePath(href);
      const currentPath = createPath({ pathname: location.pathname, search: location.search });
      const targetPath = createPath({ pathname, search });

      if (currentPath === targetPath) return;

      if (location.pathname !== pathname) {
        pendingNavigationRef.current = search ? { pathname, search } : undefined;
        navigate(pathname);
        return;
      }

      pendingNavigationRef.current = undefined;
      navigate({ pathname, search }, { replace: true });
    },
    [location.pathname, location.search, navigate],
  );
};

export default useNavigateTreeItemHref;
