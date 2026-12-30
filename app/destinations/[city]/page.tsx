import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HotelList } from "../../../components/HotelList.tsx";
import { getStore } from "../../../lib/db.ts";
import { citySlug } from "../../../lib/site.ts";

type Props = { params: Promise<{ city: string }> };

export const revalidate = 3600;
export async function generateStaticParams() {
  const cities = new Set((await (await getStore()).all()).map((h) => citySlug(h.city)));
  return [...cities].map((city) => ({ city }));
}

async function findHotels(params: Props["params"]) {
  const { city } = await params;
  const hotels = (await (await getStore()).all()).filter((h) => citySlug(h.city) === city);
  return hotels.length ? hotels : notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hotels = await findHotels(params);
  const { city, country } = hotels[0];
  return {
    title: `Hotels in ${city}`,
    description: `${hotels.map((h) => h.name).join(", ")}: compare hotels in ${city}, ${country}.`,
    alternates: { canonical: `/destinations/${citySlug(city)}` },
  };
}

export default async function DestinationPage({ params }: Props) {
  const hotels = await findHotels(params);
  return (
    <>
      <h1>Hotels in {hotels[0].city}</h1>
      <h2>{hotels.length} {hotels.length === 1 ? "hotel" : "hotels"}</h2>
      <HotelList hotels={hotels} />
    </>
  );
}
