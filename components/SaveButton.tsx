"use client";
import { useSyncExternalStore } from "react";
import { SAVED_COOKIE, parseSaved } from "../lib/params.ts";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const readCookie = () =>
  document.cookie.split("; ").find((c) => c.startsWith(`${SAVED_COOKIE}=`))?.split("=")[1] ?? "";

/** Saves a hotel in a cookie, so the server can recommend similar ones on /saved. */
export function SaveButton({ slug, name }: { slug: string; name: string }) {
  const saved = parseSaved(useSyncExternalStore(subscribe, readCookie, () => ""));
  const isSaved = saved.includes(slug);

  function toggle() {
    const next = isSaved ? saved.filter((s) => s !== slug) : [...saved, slug];
    document.cookie = `${SAVED_COOKIE}=${next.join(".")}; path=/; max-age=31536000; samesite=lax`;
    listeners.forEach((fn) => fn());
  }
  return (
    <button type="button" aria-pressed={isSaved} onClick={toggle}>
      {isSaved ? "Saved" : "Save"}<span className="skip"> {name}</span>
    </button>
  );
}
