// src/app/(common)/concierge/page.tsx
'use client';

import Link from 'next/link';
import { useAppSelector } from '@/redux/hooks';

const CONCIERGE_SERVICES = [
  {
    code: 'Airport_Pickup',
    title: 'VIP Chauffeur & Airport Transfer',
    desc: 'Private Mercedes-Benz & BMW fleet with dedicated airport meet-and-greet and luggage handling.',
    timing: '24/7 On-Demand',
  },
  {
    code: 'Butler',
    title: 'Dedicated Personal Butler',
    desc: 'Garment pressing, unpacking, private in-suite espresso service, and bespoke itinerary curation.',
    timing: 'Round-the-Clock',
  },
  {
    code: 'Extra_Bed',
    title: 'Bespoke Room & Family Setup',
    desc: 'Hypoallergenic pillow menu, extra luxury beds, baby cribs, and custom floral arrangements.',
    timing: '15-Min Turnaround',
  },
  {
    code: 'Wakeup_Call',
    title: 'Executive Wake-Up & Travel Desk',
    desc: 'Personalized wake-up calls paired with morning coffee, press delivery, and helicopter/yacht charters.',
    timing: 'Scheduled Precision',
  },
];

const PublicConciergePage = () => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-400">
          White-Glove Hospitality
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-5xl">
          24/7 Les Clefs d&apos;Or Concierge
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-400 sm:text-base">
          Every detail of your stay is orchestrated with effortless precision—from private
          airport pickups to customized suite setups.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {CONCIERGE_SERVICES.map((srv) => (
          <div
            key={srv.code}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-7 transition hover:border-amber-500/40"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">{srv.title}</h2>
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-300">
                {srv.timing}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">{srv.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-2xl border border-amber-500/30 bg-slate-900 p-8 sm:flex-row">
        <div>
          <h3 className="text-xl font-bold text-white">Already Have a Reservation?</h3>
          <p className="mt-1 text-sm text-slate-400">
            Sign in to your Guest Portal to request airport pickup, extra beds, or butler service directly.
          </p>
        </div>
        <Link
          href={isAuthenticated && user ? '/guest/bookings' : '/login'}
          className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
        >
          {isAuthenticated ? 'Go to Guest Portal →' : 'Sign In to Request →'}
        </Link>
      </div>
    </div>
  );
};

export default PublicConciergePage;
