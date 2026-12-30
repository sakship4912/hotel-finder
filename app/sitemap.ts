import type { MetadataRoute } from "next";
import { getStore } from "../lib/db.ts";
import { citySlug, siteUrl } from "../lib/site.ts";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hotels = await (await getStore()).all();
  const cities = new Set(hotels.map((h) => citySlug(h.city)));
  return ["/", ...hotels.map((h) => `/hotels/${h.slug}`), ...[...cities].map((c) => `/destinations/${c}`)]
    .map((path) => ({ url: siteUrl() + path }));
}
