// src/app/(auth)/2fa/page.tsx
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useVerify2FAMutation } from '@/redux/api/authApi';

const twoFaSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Please enter a valid 6-digit numeric code'),
});

type TwoFaFormValues = z.infer<typeof twoFaSchema>;

const TwoFactorPage = () => {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const [verify2FA, { isLoading }] = useVerify2FAMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TwoFaFormValues>({
    resolver: zodResolver(twoFaSchema),
    defaultValues: { code: '' },
  });

  const onSubmit = async (values: TwoFaFormValues) => {
    setServerError('');
    try {
      const res = await verify2FA(values).unwrap();
      router.push(res.user.user_type === 'STAFF' ? '/dashboard' : '/guest/bookings');
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: string } };
      setServerError(apiErr?.data?.detail || 'Invalid or expired 6-digit OTP code.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <h1 className="text-xl font-bold text-amber-400">Two-Factor Verification</h1>
        <p className="mt-1 text-sm text-slate-400">
          Enter the 6-digit code from your Authenticator app
        </p>

        {serverError && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <div>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              {...register('code')}
              placeholder="000000"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-center text-2xl tracking-[0.5em] text-white focus:border-amber-400 focus:outline-none"
            />
            {errors.code && (
              <p className="mt-2 text-center text-xs text-red-400">{errors.code.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || isSubmitting}
            className="w-full rounded-lg bg-amber-500 py-2.5 font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {isLoading || isSubmitting ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/login" className="text-xs text-slate-400 hover:text-amber-400">
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default TwoFactorPage;
