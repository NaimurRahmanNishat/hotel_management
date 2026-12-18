// src/components/auth/AuthInitializer.tsx
'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useGetMeQuery } from '@/redux/api/authApi';
import { setAuthInitialized } from '@/redux/features/auth/authSlice';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';

const AUTH_ROUTES = ['/login', '/register', '/2fa'];

export default function AuthInitializer({children}: {children: React.ReactNode;}) {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const { isInitialized, isAuthenticated } = useAppSelector(
    (state) => state.auth
  );

  const hasSessionCookie =
    typeof document !== 'undefined' &&
    document.cookie.includes('has_auth_session=1');

  const isAuthPage = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const shouldSkip =
    isAuthPage || !hasSessionCookie || (isInitialized && !isAuthenticated);

  useEffect(() => {
    if (!hasSessionCookie && !isInitialized) {
      dispatch(setAuthInitialized());
    }
  }, [hasSessionCookie, isInitialized, dispatch]);

  useGetMeQuery(undefined, { skip: shouldSkip });

  return <>{children}</>;
}
