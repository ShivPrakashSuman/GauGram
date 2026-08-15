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

  const replyingTo = replyTo ? comments.find((c) => c._id === replyTo)?.name : null;

  return (
    <div className="blog-comments mt-5 pt-4 border-top">
      <h4 className="blog-comments__heading">
        {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
      </h4>

      {roots.length === 0 ? (
        <p className="blog-comments__empty">No comments yet — be the first to share your thoughts.</p>
      ) : (
        <ul className="comment-list">
          {roots.map((c) => (
            <li key={c._id} className="comment-item">
              <span className="comment-avatar" aria-hidden="true">
                {initial(c.name)}
              </span>
              <div className="comment-body">
                <div className="comment-head">
                  <strong className="comment-name">{c.name}</strong>
                  {c.createdAt && <span className="comment-date">{formatDate(c.createdAt)}</span>}
                </div>
                <p className="comment-text">{c.message}</p>
                <button type="button" className="comment-reply-btn" onClick={() => setReplyTo(c._id)}>
                  <i className="fa-solid fa-reply" aria-hidden="true" /> Reply
                </button>

                {replies(c._id).length > 0 && (
                  <ul className="comment-list comment-list--nested">
                    {replies(c._id).map((r) => (
                      <li key={r._id} className="comment-item">
                        <span className="comment-avatar comment-avatar--sm" aria-hidden="true">
                          {initial(r.name)}
                        </span>
                        <div className="comment-body">
                          <div className="comment-head">
                            <strong className="comment-name">{r.name}</strong>
                            {r.createdAt && <span className="comment-date">{formatDate(r.createdAt)}</span>}
                          </div>
                          <p className="comment-text">{r.message}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="comment-respond">
        <h4 className="comment-respond__heading">{replyTo ? "Write a Reply" : "Leave a Comment"}</h4>
        {replyingTo && (
          <p className="comment-respond__replying">
            Replying to <strong>{replyingTo}</strong>
          </p>
        )}
        <form onSubmit={submit} className="row g-3">
          <div className="col-md-6">
            <label className="comment-label" htmlFor="comment-name">
              Name <span aria-hidden="true">*</span>
            </label>
            <input
              id="comment-name"
              className="form-control"
              placeholder="Your name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="col-md-6">
            <label className="comment-label" htmlFor="comment-email">
              Email
            </label>
            <input
              id="comment-email"
              className="form-control"
              type="email"
              placeholder="Not published"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <label className="comment-label" htmlFor="comment-message">
              Message <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="comment-message"
              className="form-control"
              rows={4}
              placeholder="Share your thoughts…"
              required
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
            />
          </div>
          <div className="col-12 d-flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Posting…" : replyTo ? "Post Reply" : "Post Comment"}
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

function initial(name: string) {
  return (name || "?").trim().charAt(0).toUpperCase();
}
