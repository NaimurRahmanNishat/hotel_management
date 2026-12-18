// src/app/(common)/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useLazyCheckAvailabilityQuery } from '@/redux/api/bookingsApi';
import { useGetPublicCatalogQuery } from '@/redux/api/roomsApi';
import { useAppSelector } from '@/redux/hooks';
import Image from 'next/image';

const EXPERIENCES = [
  {
    tag: 'MICHELIN-INSPIRED DINING',
    title: 'Skyline Fine Dining & Bar',
    desc: 'Indulge in dry-aged Wagyu cuts, coastal seafood, and handcrafted mocktails with seamless bill-to-room posting.',
    accent: 'from-amber-500/20 to-orange-500/5',
  },
  {
    tag: 'HOLISTIC SANCTUARY',
    title: 'Royal Spa & Thermal Suites',
    desc: 'Private aromatherapy suites, Himalayan salt saunas, and bespoke wellness rituals tailored to your stay.',
    accent: 'from-emerald-500/20 to-teal-500/5',
  },
  {
    tag: 'GRAND CELEBRATIONS',
    title: 'The Grand Ballroom',
    desc: 'A pillarless 500-guest luxury venue for royal weddings, diplomatic summits, and executive conferences.',
    accent: 'from-purple-500/20 to-amber-500/5',
  },
];

const CONCIERGE_HIGHLIGHTS = [
  {
    title: 'Chauffeur Airport Transfer',
    desc: 'Private Mercedes-Benz fleet greeting you directly at the arrival terminal.',
  },
  {
    title: '24/7 Dedicated Butler',
    desc: 'Personalized pillow menu, espresso service, and instant digital concierge requests.',
  },
  {
    title: 'VIP Loyalty Rewards',
    desc: 'Ascend from Silver to VVIP tier with priority suite upgrades and private lounge access.',
  },
  {
    title: 'Zero-Trust Guest Privacy',
    desc: 'Bank-grade encrypted guest identity and discreet check-in protocols.',
  },
];

const HomePage = () => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const { data: roomTypes = [], isLoading } = useGetPublicCatalogQuery();
  const [checkAvailability, { data: availRooms, isFetching: checkingAvail }] =
    useLazyCheckAvailabilityQuery();

  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [selectedSuiteId, setSelectedSuiteId] = useState('');
  const [availError, setAvailError] = useState('');

  const heroBgImage =
    roomTypes[0]?.images.find((i) => i.is_primary)?.image_url ||
    roomTypes[0]?.images[0]?.image_url;

  const handleAvailabilitySearch = async (e: FormEvent) => {
    e.preventDefault();
    setAvailError('');
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setAvailError('Check-out date must be after check-in date.');
      return;
    }
    try {
      await checkAvailability({
        check_in: checkIn,
        check_out: checkOut,
        room_type_id: selectedSuiteId ? Number(selectedSuiteId) : undefined,
      }).unwrap();
    } catch {
      setAvailError('Could not check availability right now.');
    }
  };

  return (
    <div className="overflow-x-hidden bg-slate-950 text-white">
      {/* =================================================================
          1. CINEMATIC LUXURY HERO WITH KEN BURNS ANIMATION
         ================================================================= */}
      <section className="relative flex min-h-[88vh] items-center justify-center overflow-hidden border-b border-slate-800/80 px-4 py-20 sm:px-6 lg:px-8">
        {/* Animated Background Image Layer */}
        {heroBgImage ? (
          <div className="absolute inset-0 -z-20 overflow-hidden">
            <Image
              src={heroBgImage}
              alt="Grand Hotel Luxury Suite"
              width={800}
              height={400}
              className="animate-ken-burns h-full w-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-linear-to-b from-slate-950/90 via-slate-950/75 to-slate-950" />
          </div>
        ) : (
          <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-amber-500/20 via-slate-950 to-slate-950" />
        )}

        {/* Golden Radial Spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/4 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-500/15 blur-[120px]"
        />

        <div className="mx-auto w-full max-w-6xl">
          <div className="text-center">
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold tracking-[0.25em] text-amber-300 backdrop-blur-md">
              <span className="text-amber-400">★★★★★</span>
              <span>FORBES FIVE-STAR HOSPITALITY</span>
            </div>

            <h1 className="animate-fade-up-delay-1 mx-auto mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-6xl lg:text-7xl">
              Sanctuary of{' '}
              <span className="bg-linear-to-r from-amber-200 via-amber-400 to-amber-500 bg-clip-text text-transparent">
                Timeless Luxury
              </span>
            </h1>

            <p className="animate-fade-up-delay-2 mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Experience ocean-view Presidential Suites, private butler service, Michelin-inspired
              gastronomy, and effortless digital check-in.
            </p>

            <div className="animate-fade-up-delay-2 mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/rooms"
                className="w-full rounded-xl bg-linear-to-r from-amber-400 to-amber-500 px-8 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-amber-500/25 transition duration-300 hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-400 sm:w-auto"
              >
                Explore Suites &amp; Rates
              </Link>
              {isAuthenticated && user ? (
                <Link
                  href={user.user_type === 'STAFF' ? '/dashboard' : '/guest/bookings'}
                  className="w-full rounded-xl border border-amber-400/40 bg-slate-900/70 px-8 py-3.5 text-sm font-semibold text-amber-300 backdrop-blur transition hover:bg-amber-500/15 sm:w-auto"
                >
                  Open {user.user_type === 'STAFF' ? 'Staff Control Center' : 'My Stays'} →
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-8 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-amber-400 sm:w-auto"
                >
                  Guest &amp; Staff Portal
                </Link>
              )}
            </div>
          </div>

          {/* LIVE AVAILABILITY SEARCH WIDGET (Glassmorphic) */}
          <div className="animate-fade-up-delay-2 mx-auto mt-14 max-w-4xl rounded-2xl border border-slate-700/70 bg-slate-900/75 p-4 shadow-2xl backdrop-blur-xl sm:p-6">
            <form
              onSubmit={handleAvailabilitySearch}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  Check-In
                </label>
                <input
                  type="date"
                  required
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  Check-Out
                </label>
                <input
                  type="date"
                  required
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  Suite Preference
                </label>
                <select
                  value={selectedSuiteId}
                  onChange={(e) => setSelectedSuiteId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="">All Luxury Suites</option>
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={checkingAvail}
                  className="w-full rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
                >
                  {checkingAvail ? 'Checking...' : 'Check Availability'}
                </button>
              </div>
            </form>

            {availError && <p className="mt-3 text-xs text-red-400">{availError}</p>}

            {availRooms && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm">
                <span className="text-emerald-300">
                  ✓ <strong>{availRooms.length}</strong> luxury room(s) available from{' '}
                  <strong>{checkIn}</strong> to <strong>{checkOut}</strong>!
                </span>
                <Link
                  href={isAuthenticated ? '/guest/bookings' : '/register'}
                  className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Book Now →
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =================================================================
          2. SIGNATURE SUITES SHOWCASE (LIVE FROM DATABASE)
         ================================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-400">
              Private Accommodations
            </p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Curated Suites &amp; Residences
            </h2>
          </div>
          <Link
            href="/rooms"
            className="rounded-lg border border-amber-500/30 px-4 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/10"
          >
            View Complete Catalog →
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {roomTypes.slice(0, 3).map((rt) => {
              const primaryImg =
                rt.images.find((i) => i.is_primary)?.image_url || rt.images[0]?.image_url;

              return (
                <div
                  key={rt.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-lg transition duration-300 hover:-translate-y-2 hover:border-amber-500/60 hover:shadow-amber-500/10"
                >
                  <div className="relative h-64 overflow-hidden bg-slate-800">
                    {primaryImg ? (
                      <Image
                        src={primaryImg}
                        alt={rt.name}
                        width={600}
                        height={400}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-linear-to-br from-slate-800 to-slate-900 text-xs text-slate-500">
                        Grand Hotel Luxury Suite
                      </div>
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-4 rounded-full border border-amber-400/30 bg-slate-950/85 px-3.5 py-1 text-xs font-bold text-amber-400 backdrop-blur">
                      ৳{rt.base_price} / night
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="text-xl font-bold text-white transition group-hover:text-amber-300">
                        {rt.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        {rt.size_sqft} sq ft • {rt.max_adults} Adults, {rt.max_children} Children
                      </p>
                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300">
                        {rt.description}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {rt.amenities.slice(0, 4).map((a) => (
                          <span
                            key={a.id}
                            className="rounded-md border border-slate-700/80 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300"
                          >
                            {a.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                      <span className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                        </span>
                        {rt.available_rooms_count ?? 0} Vacant Now
                      </span>

                      <Link
                        href={`/rooms/${rt.id}`}
                        className="rounded-lg bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-400 transition hover:bg-amber-500 hover:text-slate-950"
                      >
                        Explore Suite →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =================================================================
          3. DINING, ROYAL SPA & GRAND BALLROOM
         ================================================================= */}
      <section
        id="experiences"
        className="border-y border-slate-800/80 bg-slate-900/30 px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-400">
              World-Class Amenities
            </p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Beyond an Ordinary Stay
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {EXPERIENCES.map((exp) => (
              <div
                key={exp.title}
                className={`rounded-2xl border border-slate-800 bg-linear-to-br ${exp.accent} p-8 transition duration-300 hover:-translate-y-1.5 hover:border-amber-500/50`}
              >
                <span className="text-[11px] font-bold tracking-[0.2em] text-amber-400">
                  {exp.tag}
                </span>
                <h3 className="mt-3 text-xl font-bold text-white">{exp.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{exp.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          4. FLOATING CONCIERGE & SERVICE EXCELLENCE
         ================================================================= */}
      <section id="services" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-3 lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-400">
              White-Glove Precision
            </p>
            <h2 className="mt-2 text-3xl font-bold text-white">
              Crafted Around Your Every Preference
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              From pre-arrival airport transfers to automated smart room folios, our hospitality
              team delivers bespoke 5-star care with enterprise security.
            </p>
            <div className="animate-float-slow mt-6 inline-block rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
              ✦ 99.8% Guest Satisfaction • Forbes Five-Star Standard
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {CONCIERGE_HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 transition hover:border-amber-500/40"
              >
                <h3 className="font-bold text-amber-300">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          5. FINAL LUXURY CTA BANNER
         ================================================================= */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 rounded-3xl border border-amber-500/30 bg-linear-to-r from-slate-900 via-slate-900 to-amber-950/40 p-8 text-center shadow-2xl sm:p-12 md:flex-row md:text-left">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Begin Your Five-Star Journey
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Reserve your suite online or sign in to access your personal stay portal.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/rooms"
              className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
            >
              Browse Suites
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-white transition hover:border-amber-400"
            >
              Join VIP Portal
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
