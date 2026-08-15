"use client";

import { useState } from "react";

interface StarRatingProps {
  value: number;
  /** Omit to render a read-only row of stars. */
  onChange?: (value: number) => void;
  size?: "sm" | "md" | "lg";
  label?: string;
}

/**
 * Read-only it is decorative and the number beside it carries the meaning, so
 * the stars are hidden from screen readers. Interactive it becomes a real radio
 * group — keyboard users can tab in and pick a rating with the arrow keys,
 * which a row of clickable icons would not give them.
 */
export function StarRating({ value, onChange, size = "md", label = "Rating" }: StarRatingProps) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  if (!onChange) {
    return (
      <span className={`stars stars--${size}`} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <i
            key={star}
            className={`fa-${star <= Math.round(value) ? "solid" : "regular"} fa-star${
              star <= Math.round(value) ? " is-filled" : ""
            }`}
          />
        ))}
      </span>
    );
  }

  return (
    <span
      className={`stars stars--${size} stars--input`}
      role="radiogroup"
      aria-label={label}
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          className="stars__btn"
          onMouseEnter={() => setHover(star)}
          onFocus={() => setHover(star)}
          onBlur={() => setHover(0)}
          onClick={() => onChange(star)}
        >
          <i className={`fa-${star <= shown ? "solid" : "regular"} fa-star${star <= shown ? " is-filled" : ""}`} />
        </button>
      ))}
    </span>
  );
}
