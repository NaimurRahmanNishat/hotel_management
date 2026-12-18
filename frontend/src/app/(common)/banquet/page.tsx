// src/app/(common)/banquet/page.tsx
'use client';
import Link from 'next/link';
import { useGetPublicBanquetHallsQuery } from '@/redux/api/posFinanceApi';

const PublicBanquetPage = () => {
  const { data: halls = [], isLoading } = useGetPublicBanquetHallsQuery();

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-400">
          Royal Events &amp; Conferences
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-5xl">
          Banquet Halls &amp; Grand Venues
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-400 sm:text-base">
          Host unforgettable weddings, diplomatic summits, and corporate galas in our
          acoustically engineered luxury halls.
        </p>
      </div>

      {isLoading ? (
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
          ))}
        </div>
      ) : halls.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
          Banquet venues are being prepared. Check back soon or contact concierge.
        </div>
      ) : (
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {halls.map((hall) => (
            <div
              key={hall.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-linear-to-br from-slate-900 to-amber-950/15 p-8 transition hover:-translate-y-1 hover:border-amber-500/50"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-2xl font-bold text-white">{hall.name}</h2>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                    Up to {hall.max_capacity} Guests
                  </span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  {hall.description ||
                    'Pillarless luxury ballroom equipped with crystal chandeliers, bespoke staging, 4K AV systems, and dedicated banquet catering.'}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
                <div>
                  <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                    Starting Slot Rate
                  </span>
                  <span className="text-xl font-bold text-amber-400">৳{hall.slot_rate}</span>
                </div>
                <Link
                  href="/concierge"
                  className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
                >
                  Inquire for Event →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PublicBanquetPage;
