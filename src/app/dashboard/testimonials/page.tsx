"use client";

import { useCallback, useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi, fetchApi, postApi, putApi } from "@/lib/api";
import { uploadDashboardFile } from "@/lib/dashboard/api";

interface TestimonialRow {
  _id: string;
  name: string;
  role?: string;
  content: string;
  rating?: number;
  avatar?: { url?: string };
  isActive?: boolean;
  sortOrder?: number;
}

const emptyForm = {
  name: "",
  role: "",
  content: "",
  rating: 5,
  isActive: true,
  sortOrder: 0,
  avatarUrl: "",
};

export default function TestimonialsPage() {
  const [rows, setRows] = useState<TestimonialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchApi<TestimonialRow[]>("/cms/testimonials/list");
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(row: TestimonialRow) {
    setEditing(row);
    setForm({
      name: row.name,
      role: row.role ?? "",
      content: row.content,
      rating: row.rating ?? 5,
      isActive: row.isActive !== false,
      sortOrder: row.sortOrder ?? 0,
      avatarUrl: row.avatar?.url ?? "",
    });
    setModalOpen(true);
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadDashboardFile(file, "avatars");
      setForm((f) => ({ ...f, avatarUrl: res.url }));
    } catch {
      /* ignore */
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      role: form.role,
      content: form.content,
      rating: form.rating,
      isActive: form.isActive,
      sortOrder: form.sortOrder,
      avatar: form.avatarUrl ? { url: form.avatarUrl } : undefined,
    };
    try {
      if (editing) {
        await putApi(`/cms/testimonials/${editing._id}`, payload);
      } else {
        await postApi("/cms/testimonials", payload);
      }
      setModalOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteApi(`/cms/testimonials/${deleteId}`);
      setDeleteId(null);
      load();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <DashboardShell title="Testimonials">
      <div className="flex justify-end mb-4">
        <button type="button" className="dash-btn-primary text-sm" onClick={openCreate}>
          + Add testimonial
        </button>
      </div>

      {loading ? (
        <div className="dash-skeleton h-48 rounded-lg" />
      ) : rows.length === 0 ? (
        <p className="text-gray-400 text-center py-10">No testimonials yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => (
            <div key={row._id} className="dash-card">
              <div className="flex gap-3">
                {row.avatar?.url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.avatar.url} alt="" className="dash-thumb w-12 h-12 rounded-full" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{row.name}</p>
                  {row.role && <p className="text-xs text-gray-500">{row.role}</p>}
                  <p className="text-sm text-gray-400 mt-2 line-clamp-3">{row.content}</p>
                  <p className="text-xs text-gray-500 mt-1">★ {row.rating ?? 5}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button type="button" className="dash-btn-ghost text-xs" onClick={() => openEdit(row)}>
                  Edit
                </button>
                <button type="button" className="dash-btn-danger text-xs" onClick={() => setDeleteId(row._id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="dash-modal-overlay" role="dialog" aria-modal="true">
          <div className="dash-modal max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">
              {editing ? "Edit testimonial" : "New testimonial"}
            </h3>
            <form onSubmit={save} className="dash-form-grid">
              <div>
                <label className="dash-label">Name *</label>
                <input
                  className="dash-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Role</label>
                <input
                  className="dash-input"
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                />
              </div>
              <div className="col-span-full">
                <label className="dash-label">Content *</label>
                <textarea
                  className="dash-input min-h-[80px]"
                  required
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Rating</label>
                <input
                  className="dash-input"
                  type="number"
                  min={1}
                  max={5}
                  value={form.rating}
                  onChange={(e) => setForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="dash-label">Sort order</label>
                <input
                  className="dash-input"
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                />
              </div>
              <div className="col-span-full">
                <label className="dash-label">Avatar</label>
                {form.avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.avatarUrl} alt="" className="dash-thumb w-12 h-12 rounded-full mb-2" />
                )}
                <input type="file" accept="image/*" onChange={onAvatar} />
              </div>
              <div className="flex justify-end gap-2 col-span-full">
                <button type="button" className="dash-btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="dash-btn-primary" disabled={saving}>
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete testimonial"
        message="Remove this testimonial from the website?"
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </DashboardShell>
  );
}
