// src/app/(common)/rooms/page.tsx
'use client';
import Link from 'next/link';
import { useGetPublicCatalogQuery } from '@/redux/api/roomsApi';
import Image from 'next/image';

const PublicRoomsPage = () => {
  const { data: roomTypes = [], isLoading } = useGetPublicCatalogQuery();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-amber-400">Luxury Suites & Rooms</h1>
          <p className="mt-1 text-sm text-slate-400">Select your sanctuary at Grand Hotel</p>
        </div>
        <Link href="/" className="text-sm text-slate-300 hover:text-amber-400">
          ← Home
        </Link>
      </div>

      {isLoading ? (
        <p className="mt-8 text-slate-400">Loading suites...</p>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {roomTypes.map((rt) => {
            const primaryImg =
              rt.images.find((i) => i.is_primary)?.image_url || rt.images[0]?.image_url;

            return (
              <div
                key={rt.id}
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
              >
                <div className="h-48 bg-slate-800">
                  {primaryImg ? (
                    <Image
                      src={primaryImg}
                      alt={rt.name}
                      width={400}
                      height={200}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-500">
                      No Image
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-white">{rt.name}</h2>
                    <span className="text-sm font-semibold text-amber-400">
                      ৳{rt.base_price}/night
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {rt.size_sqft} sq ft • Up to {rt.max_adults} Adults, {rt.max_children} Children
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-300">{rt.description}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {rt.amenities.slice(0, 4).map((a) => (
                      <span
                        key={a.id}
                        className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300"
                      >
                        {a.name}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-xs text-emerald-400">
                      {rt.available_rooms_count ?? 0} rooms vacant
                    </span>
                    <Link
                      href={`/rooms/${rt.id}`}
                      className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PublicRoomsPage;
