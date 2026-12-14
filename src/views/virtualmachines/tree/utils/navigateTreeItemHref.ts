import { type NavigateFunction } from 'react-router';

const splitHref = (href: string): { pathname: string; search: string } => {
  const questionMarkIndex = href.indexOf('?');
  if (questionMarkIndex === -1) {
    return { pathname: href, search: '' };
  }

  return {
    pathname: href.slice(0, questionMarkIndex),
    search: href.slice(questionMarkIndex + 1),
  };
};

/**
 * The console namespace listener pushes a second history entry when a namespace
 * change already has a query string (it compares pathname to pathname + search).
 * Change the path with an empty query, then replace the query on the next turn.
 */
export const navigateTreeItemHref = (navigate: NavigateFunction, href: string): void => {
  const { pathname, search } = splitHref(href);
  const current = `${window.location.pathname}${window.location.search}`;
  const target = search ? `${pathname}?${search}` : pathname;

  if (current === target) {
    return;
  }

  if (window.location.pathname !== pathname) {
    navigate(pathname);
    if (search) {
      window.setTimeout(() => {
        navigate({ pathname, search }, { replace: true });
      }, 0);
    }
    return;
  }

  navigate({ pathname, search }, { replace: true });
};
