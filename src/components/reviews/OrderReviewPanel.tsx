"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { StarRating } from "@/components/reviews/StarRating";
import { fetchApi, postApi } from "@/lib/api";
import { formatDate, getApiErrorMessage } from "@/lib/utils";

interface ReviewableItem {
  orderId: string;
  orderNumber: string;
  productId: string;
  name: string;
  image?: string;
  review?: { _id: string; rating: number; comment?: string; createdAt?: string };
}

/**
 * Shown on a delivered order so the customer can rate what they actually got,
 * item by item, without hunting for each product page.
 */
export function OrderReviewPanel({ orderId }: { orderId: string }) {
  const [items, setItems] = useState<ReviewableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, { rating: number; comment: string }>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await fetchApi<ReviewableItem[]>("/reviews/pending", { orderId }));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  function draft(productId: string) {
    return drafts[productId] ?? { rating: 0, comment: "" };
  }

  function setDraft(productId: string, patch: Partial<{ rating: number; comment: string }>) {
    setDrafts((d) => ({ ...d, [productId]: { ...draft(productId), ...patch } }));
  }

  async function submit(item: ReviewableItem) {
    const { rating, comment } = draft(item.productId);
    if (!rating) {
      toast.error("Please pick a star rating");
      return;
    }
    setSaving(item.productId);
    try {
      await postApi(`/products/${item.productId}/reviews`, {
        rating,
        comment: comment.trim() || undefined,
        orderId: item.orderId,
      });
      toast.success(`Thanks for rating ${item.name}!`);
      setDrafts((d) => {
        const next = { ...d };
        delete next[item.productId];
        return next;
      });
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(null);
    }
  }

  if (loading) return <p className="text-muted small">Loading…</p>;
  if (!items.length) return null;

  return (
    <div className="order-reviews mt-4">
      <h6 className="order-reviews__heading">Rate what you received</h6>
      <ul className="order-reviews__list">
        {items.map((item) => (
          <li key={item.productId} className="order-review">
            <div className="order-review__head">
              {item.image && (
                // Product art comes from ImageKit at unknown sizes and this is a
                // 48px thumbnail, so a plain img avoids a remote-pattern round trip.
                <img className="order-review__thumb" src={item.image} alt="" aria-hidden="true" />
              )}
              <span className="order-review__name">{item.name}</span>
            </div>

            {item.review ? (
              <div className="order-review__done">
                <StarRating value={item.review.rating} size="sm" />
                <span className="order-review__done-label">
                  Reviewed{item.review.createdAt ? ` on ${formatDate(item.review.createdAt)}` : ""}
                </span>
                {item.review.comment && <p className="order-review__comment">{item.review.comment}</p>}
              </div>
            ) : (
              <div className="order-review__form">
                <StarRating
                  value={draft(item.productId).rating}
                  onChange={(r) => setDraft(item.productId, { rating: r })}
                  label={`Your rating for ${item.name}`}
                />
                <textarea
                  className="form-control mt-2"
                  rows={2}
                  placeholder="Add a comment (optional)"
                  maxLength={2000}
                  value={draft(item.productId).comment}
                  onChange={(e) => setDraft(item.productId, { comment: e.target.value })}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm mt-2"
                  disabled={saving === item.productId}
                  onClick={() => submit(item)}
                >
                  {saving === item.productId ? "Submitting…" : "Submit rating"}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
