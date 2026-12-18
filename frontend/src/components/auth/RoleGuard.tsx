// src/components/auth/RoleGuard.tsx
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/redux/hooks';
import { useGetMeQuery } from '@/redux/api/authApi';
import { StaffRole, UserType } from '@/redux/features/auth/authSlice';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedUserTypes?: UserType[];
  allowedRoles?: StaffRole[];
}

export default function RoleGuard({children, allowedUserTypes = ['STAFF'], allowedRoles = []}: RoleGuardProps) {
  const router = useRouter();
  const { user, isAuthenticated, isInitialized, requires2FA } = useAppSelector((state) => state.auth);
  const { isLoading, isFetching, isError } = useGetMeQuery(undefined, {
    skip: isInitialized && !isAuthenticated,
  });

  const isCheckingSession = !isInitialized || (!isAuthenticated && (isLoading || isFetching));

  const isAuthorized =
    isAuthenticated &&
    user !== null &&
    allowedUserTypes.includes(user.user_type) &&
    (!allowedRoles || allowedRoles.length === 0 || allowedRoles.includes(user.role));

  useEffect(() => {
    if (isCheckingSession) return;

    if (requires2FA) {
      router.replace('/2fa');
      return;
    }

    if (!isAuthenticated || !user) {
      if (isError) {
        router.replace('/login');
      }
      return;
    }

    if (!isAuthorized) {
      router.replace('/unauthorized');
    }
  }, [
    isCheckingSession,
    isAuthenticated,
    isError,
    requires2FA,
    user,
    isAuthorized,
    router,
  ]);

  if (isCheckingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <p className="text-sm">Verifying security session...</p>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <p className="text-sm">Checking permissions...</p>
      </div>
    );
  }

  return <>{children}</>;
};
