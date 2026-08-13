"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchApi, postApi } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/utils";

export interface BlogComment {
  _id: string;
  name: string;
  email?: string;
  message: string;
  parent?: string | null;
  createdAt?: string;
}

interface BlogCommentsProps {
  blogId: string;
}

export function BlogComments({ blogId }: BlogCommentsProps) {
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchApi<BlogComment[]>(`/blogs/${blogId}/comments`);
      setComments(Array.isArray(data) ? data : []);
    } catch {
      setComments([]);
    }
  }, [blogId]);

  useEffect(() => {
    void load();
  }, [load]);

  const roots = comments.filter((c) => !c.parent);
  const replies = (parentId: string) => comments.filter((c) => c.parent === parentId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await postApi(`/blogs/${blogId}/comments`, {
        ...form,
        parent: replyTo || undefined,
      });
      toast.success("Comment submitted");
      setForm({ name: "", email: "", message: "" });
      setReplyTo(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="blog-comments mt-5 pt-4 border-top">
      <h4 className="mb-4">{comments.length} Comments</h4>
      <ul className="list-unstyled mb-5">
        {roots.map((c) => (
          <li key={c._id} className="mb-4 pb-3 border-bottom">
            <div className="d-flex justify-content-between">
              <strong>{c.name}</strong>
              {c.createdAt && <small className="text-muted">{formatDate(c.createdAt)}</small>}
            </div>
            <p className="mb-2 mt-1">{c.message}</p>
            <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setReplyTo(c._id)}>
              Reply
            </button>
            <ul className="list-unstyled ms-4 mt-3">
              {replies(c._id).map((r) => (
                <li key={r._id} className="mb-3">
                  <strong>{r.name}</strong>
                  {r.createdAt && <small className="text-muted ms-2">{formatDate(r.createdAt)}</small>}
                  <p className="mb-0 mt-1">{r.message}</p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <div className="comment-respond">
        <h4 className="mb-3">{replyTo ? "Write a Reply" : "Write a Review"}</h4>
        <form onSubmit={submit} className="row g-3">
          <div className="col-md-6">
            <input className="form-control" placeholder="Name *" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="col-md-6">
            <input className="form-control" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </div>
          <div className="col-12">
            <textarea className="form-control" rows={4} placeholder="Message *" required value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} />
          </div>
          <div className="col-12 d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Posting…" : "Post Comment"}
            </button>
            {replyTo && (
              <button type="button" className="btn btn-outline-secondary" onClick={() => setReplyTo(null)}>
                Cancel reply
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
