"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { StarRating } from "@/components/reviews/StarRating";
import { fetchApi, postApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { formatDate, getApiErrorMessage } from "@/lib/utils";

export interface ProductReview {
  _id: string;
  name: string;
  rating: number;
  comment?: string;
  createdAt?: string;
}

interface ReviewsPayload {
  items: ProductReview[];
  summary: {
    average: number;
    count: number;
    breakdown: Record<string, number>;
  };
  canReview: boolean;
  eligibleOrderId: string | null;
}

const EMPTY: ReviewsPayload = {
  items: [],
  summary: { average: 0, count: 0, breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
  canReview: false,
  eligibleOrderId: null,
};

export function ProductReviews({ productId }: { productId: string }) {
  const [data, setData] = useState<ReviewsPayload>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const load = useCallback(async () => {
    try {
      setData(await fetchApi<ReviewsPayload>(`/products/${productId}/reviews`));
    } catch {
      setData(EMPTY);
    } finally {
      setLoading(false);
    }
    // `isAuthenticated` is a dependency because `canReview` is answered per
    // viewer — signing in has to re-ask whether the form should appear.
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load, isAuthenticated]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) {
      toast.error("Please pick a star rating");
      return;
    }
    setSaving(true);
    try {
      await postApi(`/products/${productId}/reviews`, {
        rating,
        comment: comment.trim() || undefined,
        orderId: data.eligibleOrderId || undefined,
      });
      toast.success("Thanks for your review!");
      setRating(0);
      setComment("");
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const { summary, items } = data;

  return (
    <div className="product-reviews">
      <h4 className="product-reviews__heading">Ratings &amp; Reviews</h4>

      {loading ? (
        <p className="text-muted">Loading reviews…</p>
      ) : (
        <>
          <div className="review-summary">
            <div className="review-summary__score">
              <span className="review-summary__average">{summary.average || "—"}</span>
              <StarRating value={summary.average} size="lg" />
              <span className="review-summary__count">
                {summary.count === 0
                  ? "No ratings yet"
                  : `${summary.count} ${summary.count === 1 ? "rating" : "ratings"}`}
              </span>
            </div>
            <div className="review-summary__bars">
              {[5, 4, 3, 2, 1].map((star) => {
                const n = Number(summary.breakdown?.[star] ?? 0);
                const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
                return (
                  <div key={star} className="review-bar">
                    <span className="review-bar__label">{star}★</span>
                    <span className="review-bar__track">
                      <span className="review-bar__fill" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="review-bar__count">{n}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {data.canReview ? (
            <form className="review-form" onSubmit={submit}>
              <h5 className="review-form__heading">Write your review</h5>
              <p className="review-form__hint">
                You received this product in a delivered order, so you can rate it.
              </p>
              <div className="review-form__stars">
                <StarRating value={rating} onChange={setRating} size="lg" label="Your rating" />
                {rating > 0 && <span className="review-form__picked">{rating} / 5</span>}
              </div>
              <textarea
                className="form-control"
                rows={4}
                placeholder="How was it? (optional)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={2000}
              />
              <button type="submit" className="btn btn-primary mt-3" disabled={saving}>
                {saving ? "Submitting…" : "Submit review"}
              </button>
            </form>
          ) : (
            <p className="review-locked">
              <i className="fa-solid fa-circle-info" aria-hidden="true" />{" "}
              {isAuthenticated ? (
                <>Only customers who have received this product can rate it.</>
              ) : (
                <>
                  <Link href={`/login?redirect=/shop/${productId}`}>Sign in</Link> to rate a product
                  you have received.
                </>
              )}
            </p>
          )}

          {items.length > 0 && (
            <ul className="review-list">
              {items.map((r) => (
                <li key={r._id} className="review-item">
                  <span className="comment-avatar" aria-hidden="true">
                    {(r.name || "?").trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="comment-body">
                    <div className="comment-head">
                      <strong className="comment-name">{r.name}</strong>
                      <span className="review-item__verified">
                        <i className="fa-solid fa-circle-check" aria-hidden="true" /> Verified purchase
                      </span>
                      {r.createdAt && <span className="comment-date">{formatDate(r.createdAt)}</span>}
                    </div>
                    <StarRating value={r.rating} size="sm" />
                    {r.comment && <p className="comment-text mt-2">{r.comment}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
