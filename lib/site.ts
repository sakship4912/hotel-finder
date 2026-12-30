import type { Hotel } from "./types.ts";

export const SITE_NAME = "Hotel Finder";
export const siteUrl = () => (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/$/, "");
export const citySlug = (city: string) => city.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Structured data that tells search engines this page describes a hotel. */
export function hotelJsonLd(h: Hotel) {
  return {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: h.name,
    description: h.description,
    url: `${siteUrl()}/hotels/${h.slug}`,
    priceRange: `From $${h.price_usd} per night`,
    address: { "@type": "PostalAddress", addressLocality: h.city, addressCountry: h.country },
    amenityFeature: h.highlights.split(", ").map((name) => ({
      "@type": "LocationFeatureSpecification", name, value: true,
    })),
  };
}

/** JSON for a <script> tag. Escaping "<" stops text from closing the tag early. */
export const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
