// src/app/(common)/dining-spa/page.tsx
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useGetPublicDiningSpaQuery } from '@/redux/api/posFinanceApi';

const DiningAndSpaPage = () => {
  const { data: outlets = [], isLoading } = useGetPublicDiningSpaQuery();
  const [activeOutletId, setActiveOutletId] = useState<number | 'all'>('all');

  const visibleOutlets =
    activeOutletId === 'all' ? outlets : outlets.filter((o) => o.id === activeOutletId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-400">
          Gastronomy &amp; Wellness
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-5xl">
          Fine Dining &amp; Royal Spa
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-400 sm:text-base">
          Explore curated culinary creations and rejuvenating spa rituals—all available for
          seamless in-room or outlet dining.
        </p>

        {/* Outlet Filter Tabs */}
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setActiveOutletId('all')}
            className={`rounded-full px-5 py-2 text-xs font-semibold transition ${
              activeOutletId === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400'
            }`}
          >
            All Outlets
          </button>
          {outlets.map((o) => (
            <button
              key={o.id}
              onClick={() => setActiveOutletId(o.id)}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition ${
                activeOutletId === o.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400'
              }`}
            >
              {o.name} ({o.outlet_type})
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-60 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
          ))}
        </div>
      ) : visibleOutlets.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
          Menus are currently being updated by our executive chef.
        </div>
      ) : (
        <div className="mt-12 space-y-10">
          {visibleOutlets.map((outlet) => (
            <section
              key={outlet.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                    {outlet.outlet_type}
                  </span>
                  <h2 className="text-2xl font-bold text-white">{outlet.name}</h2>
                </div>
                <Link
                  href="/guest/bookings"
                  className="rounded-lg border border-amber-500/40 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/10"
                >
                  Book Stay to Enjoy →
                </Link>
              </div>

              {outlet.items.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No items published yet.</p>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {outlet.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4 transition hover:border-amber-500/40"
                    >
                      <div>
                        <p className="font-semibold text-white">{item.name}</p>
                        <p className="text-xs text-slate-400">{item.category}</p>
                      </div>
                      <span className="font-bold text-amber-400">৳{item.price}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default DiningAndSpaPage;
