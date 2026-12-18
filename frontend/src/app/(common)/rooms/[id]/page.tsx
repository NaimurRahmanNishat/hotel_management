// src/app/(common)/rooms/[id]/page.tsx
'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useGetPublicRoomTypeDetailQuery } from '@/redux/api/roomsApi';
import Image from 'next/image';

const RoomTypeDetailPage = () => {
  const params = useParams();
  const id = Number(params.id);
  const { data: roomType, isLoading } = useGetPublicRoomTypeDetailQuery(id, {
    skip: Number.isNaN(id),
  });

  if (isLoading) return <div className="p-10 text-slate-400">Loading room details...</div>;
  if (!roomType) return <div className="p-10 text-red-400">Room type not found.</div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link href="/rooms" className="text-sm text-amber-400 hover:underline">
        ← Back to all rooms
      </Link>

      <h1 className="mt-4 text-3xl font-bold text-white">{roomType.name}</h1>
      <p className="mt-1 text-sm text-slate-400">
        {roomType.size_sqft} sq ft • Max {roomType.max_adults} Adults, {roomType.max_children} Children
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {roomType.images.map((img) => (
          <Image
            key={img.id}
            src={img.image_url}
            alt={roomType.name}
            width={800}
            height={400}
            className="h-52 w-full rounded-xl object-cover"
          />
        ))}
      </div>

      <p className="mt-6 text-slate-300">{roomType.description}</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="font-semibold text-amber-400">Included Amenities</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-300">
            {roomType.amenities.map((a) => (
              <li key={a.id}>• {a.name}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="font-semibold text-amber-400">Available Rate Plans</h2>
          <div className="mt-3 space-y-2">
            {roomType.rate_plans.map((rp) => (
              <div
                key={rp.id}
                className="flex items-center justify-between rounded-lg bg-slate-800 p-3 text-sm"
              >
                <div>
                  <p className="font-medium text-white">{rp.name}</p>
                  <p className="text-xs text-slate-400">
                    {rp.is_refundable ? 'Refundable' : 'Non-Refundable'}
                  </p>
                </div>
                <span className="font-bold text-amber-400">৳{rp.rate_amount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RoomTypeDetailPage;
