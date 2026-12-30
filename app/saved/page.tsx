import type { Metadata } from "next";
import { cookies } from "next/headers";
import { HotelList } from "../../components/HotelList.tsx";
import { getStore } from "../../lib/db.ts";
import { SAVED_COOKIE, parseSaved } from "../../lib/params.ts";

export const metadata: Metadata = { title: "Saved hotels", robots: { index: false } };

export default async function SavedPage() {
  const slugs = parseSaved((await cookies()).get(SAVED_COOKIE)?.value);
  const store = await getStore();
  const saved = (await store.all()).filter((h) => slugs.includes(h.slug));
  if (!saved.length) return <><h1>Saved hotels</h1><p>Save a hotel to get recommendations.</p></>;
  return (
    <>
      <h1>Saved hotels</h1>
      <HotelList hotels={saved} />
      <h2>Recommended for you</h2>
      <p className="muted">Hotels closest to what you have saved.</p>
      <HotelList hotels={await store.recommend(slugs)} />
    </>
  );
}
