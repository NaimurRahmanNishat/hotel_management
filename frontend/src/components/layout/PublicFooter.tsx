// src/components/layout/PublicFooter.tsx
import Link from 'next/link';

const PublicFooter = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <h3 className="text-base font-bold tracking-[0.2em] text-amber-400">
            GRAND HOTEL &amp; RESORTS
          </h3>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
            Experience timeless luxury, private ocean-view suites, Michelin-inspired fine
            dining, and world-class hospitality backed by enterprise-grade guest privacy.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
            Explore
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/rooms" className="hover:text-amber-400">
                Luxury Suites
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-amber-400">
                Guest &amp; Staff Portal
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-amber-400">
                Create Guest Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
            24/7 Concierge
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>Ocean Drive, Cox&apos;s Bazar / Dhaka</li>
            <li>+880 1700-000000</li>
            <li>concierge@grandhotel.com</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-900 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Grand Hotel Enterprise PMS. All rights reserved.
      </div>
    </footer>
  );
};

export default PublicFooter;
