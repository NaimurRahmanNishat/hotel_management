// src/app/(dashboard)/front-desk/room-rack/page.tsx
'use client';
import { useState } from 'react';
import {
  FOStatus,
  HKStatus,
  useGetRoomRackQuery,
  useUpdateRoomStatusMutation,
} from '@/redux/api/roomsApi';
import { useAppSelector } from '@/redux/hooks';

const RoomRackPage = () => {
  const { user } = useAppSelector((state) => state.auth);
  const [floorFilter, setFloorFilter] = useState('');
  const [hkFilter, setHkFilter] = useState('');

  const { data: rooms = [], isLoading } = useGetRoomRackQuery({
    floor: floorFilter || undefined,
    hk_status: hkFilter || undefined,
  });
  const [updateStatus] = useUpdateRoomStatusMutation();

  const canEditFO = user && ['Admin', 'GM', 'FrontDesk'].includes(user.role);

  const getCardStyle = (fo: FOStatus, hk: HKStatus) => {
    if (fo === 'OOO') return 'border-slate-600 bg-slate-800/70';
    if (fo === 'Occupied') return 'border-red-500/50 bg-red-950/30';
    if (hk === 'Inspected') return 'border-emerald-500/50 bg-emerald-950/30';
    return 'border-amber-500/50 bg-amber-950/20';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-amber-400">Live Room Rack</h1>
          <p className="text-sm text-slate-400">Real-time Front Office & Housekeeping Status</p>
        </div>

        <div className="flex gap-3">
          <input
            type="number"
            placeholder="Filter Floor"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            className="w-32 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <select
            value={hkFilter}
            onChange={(e) => setHkFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="">All HK Status</option>
            <option value="Dirty">Dirty</option>
            <option value="Cleaning">Cleaning</option>
            <option value="Clean">Clean</option>
            <option value="Inspected">Inspected</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-400">Loading rooms...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rooms.map((room) => (
            <div
              key={room.id}
              className={`rounded-xl border p-4 transition ${getCardStyle(
                room.fo_status,
                room.hk_status
              )}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-white">Room {room.room_number}</span>
                <span className="text-xs text-slate-400">Floor {room.floor}</span>
              </div>
              <p className="mt-1 text-xs text-amber-300">{room.room_type_name}</p>

              <div className="mt-4 space-y-2">
                <div>
                  <label className="block text-[11px] text-slate-400">Front Office</label>
                  <select
                    disabled={!canEditFO}
                    value={room.fo_status}
                    onChange={(e) =>
                      updateStatus({ id: room.id, fo_status: e.target.value as FOStatus })
                    }
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs disabled:opacity-60"
                  >
                    <option value="Vacant">Vacant</option>
                    <option value="Occupied">Occupied</option>
                    <option value="OOO">OOO (Out of Order)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400">Housekeeping</label>
                  <select
                    value={room.hk_status}
                    onChange={(e) =>
                      updateStatus({ id: room.id, hk_status: e.target.value as HKStatus })
                    }
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs"
                  >
                    <option value="Dirty">Dirty</option>
                    <option value="Cleaning">Cleaning</option>
                    <option value="Clean">Clean</option>
                    <option value="Inspected">Inspected</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default RoomRackPage;