"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { fetchApi, postApi, putApi } from "@/lib/api";

interface StoreRow {
  _id: string;
  name: string;
  address?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
  openingHours?: string;
  isActive?: boolean;
}

// Coordinates start blank, and are kept as strings on purpose.
//
// They used to default to 25.18 / 75.86 — a generic Kota point. Because the
// server only checked that a number was present, every store saved without
// touching those two boxes went live pinned to that placeholder, looking like
// real data. Blank forces a deliberate answer.
//
// Strings because `Number("")` is 0: with number state, clearing the box
// silently became a valid-looking 0, and 0/0 is in the Atlantic.
const EMPTY_FORM = {
  name: "",
  address: "",
  phone: "",
  lat: "",
  lng: "",
  openingHours: "",
  isActive: true,
};

function normalizeStore(row: StoreRow): StoreRow {
  return {
    ...row,
    lat: row.lat ?? row.latitude,
    lng: row.lng ?? row.longitude,
  };
}

export default function LocationsPage() {
  const [stores, setStores] = useState<StoreRow[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    fetchApi<StoreRow[]>("/cms/stores/list")
      .then((data) => setStores((Array.isArray(data) ? data : []).map(normalizeStore)))
      .catch(() => setStores([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();

    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!form.lat.trim() || !form.lng.trim() || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      toast.error("Enter the store's latitude and longitude");
      return;
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      toast.error("Coordinates out of range — check they aren't swapped");
      return;
    }

    const payload = {
      name: form.name,
      address: form.address,
      phone: form.phone,
      lat,
      lng,
      openingHours: form.openingHours,
      isActive: form.isActive,
    };
    try {
      if (editingId) {
        await putApi(`/cms/stores/${editingId}`, payload);
        toast.success("Location updated");
      } else {
        await postApi("/cms/stores", payload);
        toast.success("Location created");
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      load();
    } catch {
      toast.error("Failed to save location");
    }
  };

  const columns: ColumnDef<StoreRow, unknown>[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "address", header: "Address" },
    { accessorKey: "phone", header: "Phone" },
    {
      id: "coords",
      header: "Coordinates",
      cell: ({ row }) =>
        row.original.lat != null && row.original.lng != null
          ? `${row.original.lat.toFixed(4)}, ${row.original.lng.toFixed(4)}`
          : "—",
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="dash-btn-ghost text-xs py-1 px-2"
            onClick={() => {
              const s = normalizeStore(row.original);
              setEditingId(s._id);
              setForm({
                name: s.name,
                address: s.address ?? "",
                phone: s.phone ?? "",
                lat: s.lat != null ? String(s.lat) : "",
                lng: s.lng != null ? String(s.lng) : "",
                openingHours: s.openingHours ?? "",
                isActive: s.isActive !== false,
              });
            }}
          >
            Edit
          </button>
          <button
            type="button"
            className="dash-btn-danger text-xs py-1 px-2"
            onClick={() => setDeleteId(row.original._id)}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardShell title="Store Locations">
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 min-w-0">
        <div className="dash-card xl:col-span-2 xl:sticky xl:top-4 xl:self-start">
          <h3 className="text-sm font-medium text-gray-400 mb-4">
            {editingId ? "Edit location" : "Add location"}
          </h3>
          <form onSubmit={save} className="space-y-3">
            <div>
              <label className="dash-label">Store name *</label>
              <input
                className="dash-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="dash-label">Address</label>
              <textarea
                className="dash-input min-h-[72px]"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div>
              <label className="dash-label">Phone</label>
              <input
                className="dash-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="dash-label">Opening hours</label>
              <input
                className="dash-input"
                placeholder="e.g. 8 AM – 10 PM"
                value={form.openingHours}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="dash-label">Latitude *</label>
                <input
                  type="number"
                  step="any"
                  className="dash-input"
                  placeholder="e.g. 25.1043"
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="dash-label">Longitude *</label>
                <input
                  type="number"
                  step="any"
                  className="dash-input"
                  placeholder="e.g. 75.8473"
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  required
                />
              </div>
            </div>
            <button
              type="button"
              className="dash-btn-ghost text-sm w-full"
              onClick={() => {
                if (!navigator.geolocation) {
                  toast.error("This browser can't share a location");
                  return;
                }
                navigator.geolocation.getCurrentPosition(
                  (pos) => {
                    setForm((f) => ({
                      ...f,
                      lat: String(pos.coords.latitude),
                      lng: String(pos.coords.longitude),
                    }));
                    toast.success("Filled in from your current position");
                  },
                  // Without this the button did nothing at all when permission
                  // was denied, which reads as a broken button.
                  (err) =>
                    toast.error(
                      err.code === err.PERMISSION_DENIED
                        ? "Location permission denied — enter the coordinates manually"
                        : "Could not read your location"
                    )
                );
              }}
            >
              Use current location
            </button>
            {Number.isFinite(Number(form.lat)) &&
              Number.isFinite(Number(form.lng)) &&
              form.lat.trim() !== "" &&
              form.lng.trim() !== "" && (
              <div className="rounded-lg overflow-hidden border border-white/10 aspect-video max-h-[180px]">
                <iframe
                  title="Map preview"
                  className="w-full h-full min-h-[160px]"
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${form.lat},${form.lng}&z=15&output=embed`}
                />
              </div>
            )}
            <div className="flex gap-2 pt-2">
              <button type="submit" className="dash-btn-primary flex-1">
                {editingId ? "Update" : "Add location"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="dash-btn-ghost"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
        <div className="xl:col-span-3 min-w-0">
          <ResourceTable
            data={stores}
            columns={columns}
            loading={loading}
            emptyMessage="No store locations yet."
          />
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Deactivate location"
        message="Set this store as inactive? (Soft-deleted from public list)"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          try {
            await putApi(`/cms/stores/${deleteId}`, { isActive: false });
            setDeleteId(null);
            load();
          } catch {
            toast.error("Could not remove location");
          }
        }}
      />
    </DashboardShell>
  );
}
