'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter, useParams as useNextParams, useSearchParams as useNextSearchParams } from 'next/navigation';

/**
 * Minimal react-router-dom compatible shim built on next/navigation, used by the
 * migrated laboratory admin console so existing admin pages stay unchanged.
 */

interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to?: string;
  href?: string;
  replace?: boolean;
}

export function Link({ to, href, replace, children, ...rest }: LinkProps) {
  return (
    <NextLink href={to ?? href ?? '#'} replace={replace} {...(rest as Record<string, unknown>)}>
      {children}
    </NextLink>
  );
}

interface NavLinkProps extends Omit<LinkProps, 'className'> {
  className?: string | ((state: { isActive: boolean }) => string);
  end?: boolean;
}

export function NavLink({ to, href, replace, className, end, children, ...rest }: NavLinkProps) {
  const pathname = usePathname() || '';
  const target = to ?? href ?? '#';
  const isActive = end ? pathname === target : pathname === target || pathname.startsWith(`${target}/`);
  const cls = typeof className === 'function' ? className({ isActive }) : [className, isActive ? 'active' : ''].filter(Boolean).join(' ');
  return (
    <NextLink href={target} replace={replace} className={cls} {...(rest as Record<string, unknown>)}>
      {children}
    </NextLink>
  );
}

export function Navigate({ to, replace }: { to: string; replace?: boolean; state?: unknown }) {
  const router = useRouter();
  React.useEffect(() => {
    if (replace) router.replace(to);
    else router.push(to);
  }, [router, to, replace]);
  return null;
}

export function useNavigate() {
  const router = useRouter();
  return React.useCallback(
    (to: string | number, options?: { replace?: boolean }) => {
      if (typeof to === 'number') {
        window.history.go(to);
        return;
      }
      if (options?.replace) router.replace(to);
      else router.push(to);
    },
    [router],
  );
}

export function useLocation() {
  const pathname = usePathname() || '';
  const searchParams = useNextSearchParams();
  const search = searchParams?.toString();
  return React.useMemo(() => ({ pathname, search: search ? `?${search}` : '', state: null as unknown }), [pathname, search]);
}

export function useSearchParams(): [URLSearchParams, (next: URLSearchParams | Record<string, string>, options?: { replace?: boolean }) => void] {
  const searchParams = useNextSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '';
  const current = React.useMemo(() => new URLSearchParams(searchParams?.toString() || ''), [searchParams]);
  const setSearchParams = React.useCallback(
    (next: URLSearchParams | Record<string, string>, options?: { replace?: boolean }) => {
      const params = next instanceof URLSearchParams ? next : new URLSearchParams(next);
      const qs = params.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (options?.replace) router.replace(url);
      else router.push(url);
    },
    [router, pathname],
  );
  return [current, setSearchParams];
}

export function useParams(): Record<string, string | undefined> {
  const routeParams = (useNextParams() || {}) as Record<string, string | undefined>;
  const searchParams = useNextSearchParams();
  return React.useMemo(() => {
    const merged: Record<string, string | undefined> = { ...routeParams };
    const id = searchParams?.get('id');
    if (!merged.id && id) merged.id = id;
    const slug = searchParams?.get('slug');
    if (!merged.slug && slug) merged.slug = slug;
    return merged;
  }, [routeParams, searchParams]);
}

export function Outlet({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}
