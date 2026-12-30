import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HotelList } from "../../../components/HotelList.tsx";
import { SaveButton } from "../../../components/SaveButton.tsx";
import { getStore } from "../../../lib/db.ts";
import { citySlug, hotelJsonLd, jsonForScript } from "../../../lib/site.ts";

type Props = { params: Promise<{ slug: string }> };

// Build every hotel page ahead of time, and refresh it at most once an hour.
export const revalidate = 3600;
export async function generateStaticParams() {
  return (await (await getStore()).all()).map(({ slug }) => ({ slug }));
}

async function findHotel(params: Props["params"]) {
  const { slug } = await params;
  return (await (await getStore()).all()).find((h) => h.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const h = await findHotel(params);
  const title = `${h.name}, ${h.city}`;
  const url = `/hotels/${h.slug}`;
  return {
    title, description: h.description, alternates: { canonical: url },
    openGraph: { title, description: h.description, url, type: "website" },
  };
}

export default async function HotelPage({ params }: Props) {
  const h = await findHotel(params);
  const similar = await (await getStore()).recommend([h.slug]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(hotelJsonLd(h)) }} />
      <h1>{h.name}</h1>
      <p className="muted">
        <Link href={`/destinations/${citySlug(h.city)}`}>{h.city}</Link>, {h.country} · from ${h.price_usd} a night
      </p>
      <p>{h.description}</p>
      <p><strong>Highlights:</strong> {h.highlights}</p>
      <SaveButton slug={h.slug} name={h.name} />
      <h2>Similar hotels</h2>
      <HotelList hotels={similar} />
    </>
  );
}
