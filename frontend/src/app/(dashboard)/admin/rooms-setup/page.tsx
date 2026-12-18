// src/app/(dashboard)/admin/rooms-setup/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useCreateAmenityMutation,
  useCreateRatePlanMutation,
  useCreateRoomMutation,
  useCreateRoomTypeMutation,
  useGetAmenitiesQuery,
  useGetRatePlansQuery,
  useGetRoomRackQuery,
  useGetRoomTypesQuery,
  useUploadRoomImageMutation,
} from '@/redux/api/roomsApi';

const RoomsSetupPage = () => {
  const { data: amenities = [] } = useGetAmenitiesQuery();
  const { data: roomTypes = [] } = useGetRoomTypesQuery();
  const { data: ratePlans = [] } = useGetRatePlansQuery();
  const { data: rooms = [] } = useGetRoomRackQuery();

  const [createAmenity] = useCreateAmenityMutation();
  const [createRoomType, { isLoading: savingType }] = useCreateRoomTypeMutation();
  const [uploadRoomImage, { isLoading: uploadingImg }] = useUploadRoomImageMutation();
  const [createRatePlan] = useCreateRatePlanMutation();
  const [createRoom] = useCreateRoomMutation();

  const [msg, setMsg] = useState('');

  // Amenity State
  const [amenityForm, setAmenityForm] = useState({ name: '', category: 'Room', icon_name: '' });

  // RoomType State
  const [typeForm, setTypeForm] = useState({
    name: '',
    max_adults: 2,
    max_children: 1,
    size_sqft: 450,
    base_price: '',
    description: '',
    amenity_ids: [] as number[],
  });

  // Image Upload State
  const [imgRoomTypeId, setImgRoomTypeId] = useState('');
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgPrimary, setImgPrimary] = useState(true);

  // RatePlan State
  const [rateForm, setRateForm] = useState({
    room_type: '',
    name: '',
    rate_amount: '',
    valid_from: '',
    valid_to: '',
    is_refundable: true,
  });

  // Physical Room State
  const [roomForm, setRoomForm] = useState({ room_type: '', room_number: '', floor: '1' });

  const handleAmenitySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createAmenity(amenityForm).unwrap();
      setAmenityForm({ name: '', category: 'Room', icon_name: '' });
      setMsg('Amenity added!');
    } catch {
      setMsg('Failed to add amenity (name may already exist).');
    }
  };

  const toggleAmenity = (id: number) => {
    setTypeForm((prev) => ({
      ...prev,
      amenity_ids: prev.amenity_ids.includes(id)
        ? prev.amenity_ids.filter((x) => x !== id)
        : [...prev.amenity_ids, id],
    }));
  };

  const handleRoomTypeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createRoomType(typeForm).unwrap();
      setTypeForm({
        name: '',
        max_adults: 2,
        max_children: 1,
        size_sqft: 450,
        base_price: '',
        description: '',
        amenity_ids: [],
      });
      setMsg('Room Type created!');
    } catch {
      setMsg('Failed to create room type.');
    }
  };

  const handleImageUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!imgRoomTypeId || !imgFile) return;
    setMsg('');
    const formData = new FormData();
    formData.append('image', imgFile);
    formData.append('is_primary', String(imgPrimary));
    formData.append('sort_order', '0');
    try {
      await uploadRoomImage({ roomTypeId: Number(imgRoomTypeId), formData }).unwrap();
      setImgFile(null);
      setMsg('Room image uploaded safely!');
    } catch {
      setMsg('Image upload failed (Max 5MB, JPG/PNG/WEBP only).');
    }
  };

  const handleRateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createRatePlan({ ...rateForm, room_type: Number(rateForm.room_type) }).unwrap();
      setRateForm({
        room_type: '',
        name: '',
        rate_amount: '',
        valid_from: '',
        valid_to: '',
        is_refundable: true,
      });
      setMsg('Rate Plan added!');
    } catch {
      setMsg('Failed to add rate plan.');
    }
  };

  const handleRoomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createRoom({
        room_type: Number(roomForm.room_type),
        room_number: roomForm.room_number,
        floor: Number(roomForm.floor),
      }).unwrap();
      setRoomForm({ room_type: '', room_number: '', floor: '1' });
      setMsg('Physical Room created!');
    } catch {
      setMsg('Failed to create room (room number may already exist).');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-amber-400">Rooms, Amenities & Rates Setup</h1>
        {msg && (
          <span className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
            {msg}
          </span>
        )}
      </div>

      {/* 1. Amenities */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-lg font-semibold text-white">1. Amenities</h2>
        <form onSubmit={handleAmenitySubmit} className="mt-4 flex flex-wrap gap-3">
          <input
            required
            placeholder="Amenity Name (e.g. Ocean View, Jacuzzi)"
            value={amenityForm.name}
            onChange={(e) => setAmenityForm({ ...amenityForm, name: e.target.value })}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Category (Room / Luxury / Tech)"
            value={amenityForm.category}
            onChange={(e) => setAmenityForm({ ...amenityForm, category: e.target.value })}
            className="w-48 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950">
            Add Amenity
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {amenities.map((a) => (
            <span
              key={a.id}
              className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-300"
            >
              {a.name} ({a.category})
            </span>
          ))}
        </div>
      </section>

      {/* 2. Room Types */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-lg font-semibold text-white">2. Create Room Type</h2>
        <form onSubmit={handleRoomTypeSubmit} className="mt-4 grid gap-4 md:grid-cols-3">
          <input
            required
            placeholder="Name (e.g. Presidential Suite)"
            value={typeForm.name}
            onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Base Price (BDT)"
            value={typeForm.base_price}
            onChange={(e) => setTypeForm({ ...typeForm, base_price: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Size (Sq Ft)"
            value={typeForm.size_sqft}
            onChange={(e) => setTypeForm({ ...typeForm, size_sqft: Number(e.target.value) })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Max Adults"
            value={typeForm.max_adults}
            onChange={(e) => setTypeForm({ ...typeForm, max_adults: Number(e.target.value) })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Max Children"
            value={typeForm.max_children}
            onChange={(e) => setTypeForm({ ...typeForm, max_children: Number(e.target.value) })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            placeholder="Description"
            value={typeForm.description}
            onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />

          <div className="md:col-span-3">
            <p className="mb-2 text-xs text-slate-400">Select Amenities:</p>
            <div className="flex flex-wrap gap-3">
              {amenities.map((a) => (
                <label key={a.id} className="flex items-center gap-1.5 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={typeForm.amenity_ids.includes(a.id)}
                    onChange={() => toggleAmenity(a.id)}
                  />
                  {a.name}
                </label>
              ))}
            </div>
          </div>

          <button
            disabled={savingType}
            className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950 md:col-span-3"
          >
            {savingType ? 'Saving...' : 'Create Room Type'}
          </button>
        </form>
      </section>

      {/* 3. Upload Room Image & Create Rate Plan */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-white">3. Upload Room Image</h2>
          <form onSubmit={handleImageUpload} className="mt-4 space-y-3">
            <select
              required
              value={imgRoomTypeId}
              onChange={(e) => setImgRoomTypeId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">Select Room Type</option>
              {roomTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name}
                </option>
              ))}
            </select>
            <input
              type="file"
              required
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImgFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-300"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={imgPrimary}
                onChange={(e) => setImgPrimary(e.target.checked)}
              />
              Set as Primary Image
            </label>
            <button
              disabled={uploadingImg}
              className="w-full rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950"
            >
              {uploadingImg ? 'Uploading...' : 'Upload Image'}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-white">4. Add Rate Plan</h2>
          <form onSubmit={handleRateSubmit} className="mt-4 grid gap-3">
            <select
              required
              value={rateForm.room_type}
              onChange={(e) => setRateForm({ ...rateForm, room_type: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">Select Room Type</option>
              {roomTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Plan Name (e.g. Rack Rate)"
                value={rateForm.name}
                onChange={(e) => setRateForm({ ...rateForm, name: e.target.value })}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                placeholder="Rate Amount"
                value={rateForm.rate_amount}
                onChange={(e) => setRateForm({ ...rateForm, rate_amount: e.target.value })}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <input
                required
                type="date"
                value={rateForm.valid_from}
                onChange={(e) => setRateForm({ ...rateForm, valid_from: e.target.value })}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <input
                required
                type="date"
                value={rateForm.valid_to}
                onChange={(e) => setRateForm({ ...rateForm, valid_to: e.target.value })}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <button className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950">
              Create Rate Plan ({ratePlans.length})
            </button>
          </form>
        </section>
      </div>

      {/* 5. Physical Rooms */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-lg font-semibold text-white">5. Physical Rooms ({rooms.length})</h2>
        <form onSubmit={handleRoomSubmit} className="mt-4 flex flex-wrap gap-3">
          <select
            required
            value={roomForm.room_type}
            onChange={(e) => setRoomForm({ ...roomForm, room_type: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          >
            <option value="">Select Room Type</option>
            {roomTypes.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {rt.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Room No (e.g. 101)"
            value={roomForm.room_number}
            onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })}
            className="w-40 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Floor"
            value={roomForm.floor}
            onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
            className="w-28 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-amber-500 px-5 py-2 text-sm font-semibold text-slate-950">
            Add Room
          </button>
        </form>
      </section>
    </div>
  );
}

export default RoomsSetupPage;
