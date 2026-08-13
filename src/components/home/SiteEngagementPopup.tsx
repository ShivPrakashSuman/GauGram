"use client";

import { useEffect, useState } from "react";
import {
  getSiteStats,
  addSiteView,
  addSiteLike,
  type SiteStats,
} from "@/lib/services/cms";

const VISITED_KEY = "gaugram_site_visited";
const LIKED_KEY = "gaugram_site_liked";

/**
 * Small bottom popup shown to a first-time visitor (per device). It counts a
 * unique view, displays total views + likes, and lets the visitor like the
 * site once. The same totals are visible to the super-admin on the dashboard.
 */
export function SiteEngagementPopup() {
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [show, setShow] = useState(false);
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setLiked(localStorage.getItem(LIKED_KEY) === "1");
    const firstVisit = !localStorage.getItem(VISITED_KEY);

    (async () => {
      if (firstVisit) {
        // First time on this device → count the view and pop up.
        localStorage.setItem(VISITED_KEY, "1");
        const updated = await addSiteView().catch(() => getSiteStats());
        setStats(updated);
        setShow(true);
      } else {
        // Returning visitor: still show current totals, no popup auto-open.
        setStats(await getSiteStats());
      }
    })();
  }, []);

  const handleLike = async () => {
    if (liked || liking) return;
    setLiking(true);
    try {
      const updated = await addSiteLike();
      setStats(updated);
      setLiked(true);
      localStorage.setItem(LIKED_KEY, "1");
    } catch {
      /* ignore — non-critical */
    } finally {
      setLiking(false);
    }
  };

  if (!show || !stats) return null;

  const fmt = (n: number) => n.toLocaleString("en-IN");

  return (
    <div className="site-engage-popup" role="dialog" aria-label="Website engagement">
      <button
        className="site-engage-close"
        onClick={() => setShow(false)}
        aria-label="Close"
      >
        <i className="fa-solid fa-xmark" />
      </button>

      <div className="site-engage-body">
        <span className="site-engage-wave">👋</span>
        <div>
          <p className="site-engage-title">Welcome to GauGram!</p>
          <div className="site-engage-stats">
            <span title="Total views">
              <i className="fa-solid fa-eye" /> {fmt(stats.views)} views
            </span>
            <span title="Total likes">
              <i className="fa-solid fa-heart" /> {fmt(stats.likes)} likes
            </span>
          </div>
        </div>
        <button
          className={`site-engage-like ${liked ? "liked" : ""}`}
          onClick={handleLike}
          disabled={liked || liking}
        >
          <i className={liked ? "fa-solid fa-heart" : "fa-regular fa-heart"} />
          {liked ? "Liked" : "Like"}
        </button>
      </div>

      <style>{`
        .site-engage-popup {
          position: fixed;
          left: 50%;
          /* Sits above the mobile bar rather than on top of it — at bottom:18px it
             covered the nav icons on phones. --mobile-footer-clear is 0 on desktop. */
          bottom: calc(var(--mobile-footer-clear, 0px) + 18px);
          transform: translateX(-50%);
          z-index: var(--z-overlay-panel);
          width: min(92vw, 420px);
          background: #ffffff;
          border: 1px solid rgba(0,0,0,0.06);
          border-radius: 14px;
          box-shadow: 0 12px 40px rgba(0,0,0,0.18);
          padding: 14px 16px 14px 16px;
          animation: siteEngageUp 0.4s ease both;
        }
        @keyframes siteEngageUp {
          from { opacity: 0; transform: translate(-50%, 24px); }
          to   { opacity: 1; transform: translate(-50%, 0); }
        }
        .site-engage-close {
          position: absolute;
          top: 2px; right: 2px;
          background: transparent; border: 0;
          color: #9ca3af; font-size: 1rem; cursor: pointer; line-height: 1;
          /* A 16px glyph is far below the 44px minimum for a reliable tap. */
          width: 40px; height: 40px;
          display: grid; place-items: center;
          border-radius: 999px;
        }
        .site-engage-close:hover { color: #4b5563; }
        .site-engage-body {
          display: flex; align-items: center; gap: 12px;
          padding-right: 28px; /* keep text clear of the close button */
        }
        .site-engage-wave { font-size: 1.75rem; }
        .site-engage-title {
          font-weight: 700; margin: 0 0 2px; color: #1f2937; font-size: 0.95rem;
        }
        .site-engage-stats {
          display: flex; gap: 14px; font-size: 0.82rem; color: #6b7280;
        }
        .site-engage-stats i { color: #f97316; margin-right: 3px; }
        .site-engage-stats i.fa-heart { color: #ef4444; }
        .site-engage-like {
          margin-left: auto;
          display: inline-flex; align-items: center; gap: 6px;
          background: #f97316; color: #fff; border: 0;
          padding: 8px 14px; border-radius: 999px;
          font-size: 0.85rem; font-weight: 600; cursor: pointer;
          transition: background 0.2s ease, transform 0.15s ease;
          white-space: nowrap;
        }
        .site-engage-like:hover:not(:disabled) { background: #ea580c; transform: translateY(-1px); }
        .site-engage-like.liked { background: #ef4444; cursor: default; }
        .site-engage-like:disabled { opacity: 0.9; }
        .site-engage-like:focus-visible,
        .site-engage-close:focus-visible {
          outline: 2px solid #f97316; outline-offset: 2px;
        }

        /* On a narrow phone the row runs out of width, so the wave, the text and
           the button stop competing and stack. */
        @media (max-width: 380px) {
          .site-engage-body { flex-wrap: wrap; }
          .site-engage-like { margin-left: 0; width: 100%; justify-content: center; }
        }

        @media (prefers-reduced-motion: reduce) {
          .site-engage-popup { animation: none; }
          .site-engage-like:hover:not(:disabled) { transform: none; }
        }
      `}</style>
    </div>
  );
}
