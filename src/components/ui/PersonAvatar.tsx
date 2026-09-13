"use client";

import { useState } from "react";
import { SafeImage } from "@/components/ui/SafeImage";

interface PersonAvatarProps {
  /** Avatar URL, or nothing when the person has no picture on file. */
  src?: string | null;
  name: string;
  width?: number;
  height?: number;
}

/**
 * A team member's or farmer's picture, with the person's initial standing in
 * when there isn't one.
 *
 * The team and farmer sections both used to fall back to
 * `/assets/images/teams/team-1.png` — a file that has never existed in this
 * repo, so every person without an avatar produced a 404 and next/image's
 * "isn't a valid image ... received null". A placeholder file would only move
 * the problem: avatars are ImageKit URLs, so a deleted or renamed upload breaks
 * the same way. Drawing the fallback instead means there is nothing left to
 * 404, and `onError` catches the ImageKit case too.
 *
 * Not an SVG placeholder: next/image refuses to serve SVG unless
 * `dangerouslyAllowSVG` is turned on, so one would fail as loudly as the
 * missing PNG did.
 */
export function PersonAvatar({ src, name, width = 280, height = 320 }: PersonAvatarProps) {
  const [failed, setFailed] = useState(false);
  const trimmed = typeof src === "string" ? src.trim() : "";

  if (!trimmed || failed) {
    const initial = name.trim().charAt(0).toUpperCase() || "?";
    return (
      <span className="person-avatar-fallback" role="img" aria-label={name}>
        <span aria-hidden="true">{initial}</span>
      </span>
    );
  }

  return (
    <SafeImage
      src={trimmed}
      alt={name}
      width={width}
      height={height}
      onError={() => setFailed(true)}
    />
  );
}
