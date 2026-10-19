"use client";

// Which posts this device has opened, kept in localStorage. Only used to hide
// the "New" badge, so losing it (private window, cleared storage) just shows
// the badge again.
import { useSyncExternalStore } from "react";

/** A post counts as new for this long after it was published. */
const NEW_FOR_MS = 14 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = "blog:read-posts";
const CHANGE_EVENT = "blog:read-posts-change";
const MAX_REMEMBERED = 200;

function readSlugs(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void): () => void {
  // `storage` covers other tabs; the custom event covers this one.
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function markPostRead(slug: string): void {
  const slugs = parse(readSlugs());
  if (slugs.includes(slug)) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([slug, ...slugs].slice(0, MAX_REMEMBERED)));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage unavailable; the badge simply stays.
  }
}

/**
 * True when the post is recent and unread on this device. Always false on the
 * server and during hydration, so the badge appears only after mount.
 */
export function useIsNewPost(slug: string, publishedAt: string | null): boolean {
  const raw = useSyncExternalStore(subscribe, readSlugs, () => null);
  if (raw === null || !publishedAt) return false;
  const age = Date.now() - new Date(publishedAt).getTime();
  return age >= 0 && age < NEW_FOR_MS && !parse(raw).includes(slug);
}
