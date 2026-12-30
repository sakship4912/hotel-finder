import type { Metadata } from "next";
import Link from "next/link";
import { HotelList } from "../components/HotelList.tsx";
import { getStore } from "../lib/db.ts";
import { embed } from "../lib/embed.ts";
import { MAX_QUERY_LENGTH, parseMaxPrice, parseQuery } from "../lib/params.ts";
import { citySlug } from "../lib/site.ts";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  // Search result pages are endless and thin, so keep them out of search engines.
  return parseQuery((await searchParams).q)
    ? { title: "Search results", robots: { index: false, follow: true } }
    : { alternates: { canonical: "/" } };
}

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const query = parseQuery(params.q);
  const maxPrice = parseMaxPrice(params.max);
  const store = await getStore();
  const all = await store.all();
  const countries = [...new Set(all.map((h) => h.country))].sort();
  const country = countries.find((c) => c === params.country);
  const hotels = query
    ? await store.search({ text: query, embedding: (await embed([query]))[0], maxPrice, country })
    : all.filter((h) => (!maxPrice || h.price_usd <= maxPrice) && (!country || h.country === country));
  const cities = query ? [] : [...new Set(all.map((h) => h.city))].sort();

  return (
    <>
      <h1>Describe the stay you want</h1>
      <p className="muted">Try “somewhere romantic by the ocean” or “bring my dog”.</p>
      <form className="search" action="/" role="search">
        <label className="grow">What are you looking for?
          <input type="search" name="q" defaultValue={query} maxLength={MAX_QUERY_LENGTH} />
        </label>
        <label>Country
          <select name="country" defaultValue={country ?? ""}>
            <option value="">Any country</option>
            {countries.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Highest price a night (USD)
          <input type="number" name="max" min="1" defaultValue={maxPrice} />
        </label>
        <button type="submit">Search</button>
      </form>
      <h2>{query ? `Best matches for “${query}”` : country || maxPrice ? "Matching hotels" : "All hotels"}</h2>
      {hotels.length ? <HotelList hotels={hotels} /> : <p>No hotels match. Try a higher price or another country.</p>}
      {cities.length > 0 && (
        <nav aria-label="Destinations">
          <h2>Destinations</h2>
          <p>{cities.map((c, i) => (
            <span key={c}>{i > 0 && " · "}<Link href={`/destinations/${citySlug(c)}`} prefetch={false}>{c}</Link></span>
          ))}</p>
        </nav>
      )}
    </>
  );
}
