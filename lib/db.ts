// Reads hotels from Supabase when it is configured, otherwise from a local PGlite
// database. Both run the SQL in supabase/migrations.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { PGlite } from "@electric-sql/pglite";
import type { Hotel } from "./types.ts";

const COLUMNS = "slug, name, city, country, price_usd, highlights, description";

export type SearchOptions = {
  text: string;
  embedding: number[];
  maxPrice?: number;
  country?: string;
  limit?: number;
  keywordWeight?: number;
  semanticWeight?: number;
};

export interface HotelStore {
  all(): Promise<Hotel[]>;
  search(options: SearchOptions): Promise<Hotel[]>;
  recommend(savedSlugs: string[], limit?: number): Promise<Hotel[]>;
}

export function supabaseStore(url: string, key: string): HotelStore {
  const client = createClient(url, key, { auth: { persistSession: false } });
  return {
    async all() {
      const { data, error } = await client.from("hotels").select(COLUMNS).order("name");
      if (error) throw new Error(`Could not load hotels: ${error.message}`);
      return data as unknown as Hotel[];
    },
    async search(o) {
      const { data, error } = await client.rpc("search_hotels", {
        query_text: o.text,
        query_embedding: JSON.stringify(o.embedding),
        max_price: o.maxPrice ?? null,
        match_count: o.limit ?? 6,
        keyword_weight: o.keywordWeight ?? 1,
        semantic_weight: o.semanticWeight ?? 1,
        only_country: o.country ?? null,
      });
      if (error) throw new Error(`Search failed: ${error.message}`);
      return data as Hotel[];
    },
    async recommend(savedSlugs, limit = 3) {
      const { data, error } = await client.rpc("recommend_hotels", {
        saved_slugs: savedSlugs,
        match_count: limit,
      });
      if (error) throw new Error(`Recommendations failed: ${error.message}`);
      return data as Hotel[];
    },
  };
}

/** The sample hotels joined with their stored embeddings. */
export async function hotelRows(): Promise<(Hotel & { embedding: string })[]> {
  const read = async (file: string) => JSON.parse(await readFile(resolve("data", file), "utf8"));
  const hotels: Hotel[] = await read("hotels.json");
  const embeddings: Record<string, number[]> = await read("embeddings.json");
  return hotels.map((h) => {
    if (!embeddings[h.slug]) throw new Error(`No embedding for ${h.slug}. Run: npm run embed`);
    return { ...h, embedding: JSON.stringify(embeddings[h.slug]) };
  });
}

export async function createLocalDatabase(): Promise<PGlite> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { vector } = await import("@electric-sql/pglite-pgvector");
  const db = await PGlite.create({ extensions: { vector } });
  // Supabase creates these roles itself.
  await db.exec("create role anon; create role service_role;");
  await db.exec(await readFile(resolve("supabase/migrations/001_hotels.sql"), "utf8"));
  for (const h of await hotelRows()) {
    await db.query(
      `insert into hotels (${COLUMNS}, embedding) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [h.slug, h.name, h.city, h.country, h.price_usd, h.highlights, h.description, h.embedding],
    );
  }
  return db;
}

export function localStore(db: PGlite): HotelStore {
  return {
    async all() {
      return (await db.query<Hotel>(`select ${COLUMNS} from hotels order by name`)).rows;
    },
    async search(o) {
      const { rows } = await db.query<Hotel>(
        "select * from search_hotels($1, $2::vector, $3, $4, $5, $6, $7)",
        [o.text, JSON.stringify(o.embedding), o.maxPrice ?? null, o.limit ?? 6,
          o.keywordWeight ?? 1, o.semanticWeight ?? 1, o.country ?? null],
      );
      return rows;
    },
    async recommend(savedSlugs, limit = 3) {
      const { rows } = await db.query<Hotel>(
        "select * from recommend_hotels($1::text[], $2)", [savedSlugs, limit]);
      return rows;
    },
  };
}

let store: Promise<HotelStore> | undefined;

export function getStore(): Promise<HotelStore> {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  store ??= url && key
    ? Promise.resolve(supabaseStore(url, key))
    : createLocalDatabase().then(localStore);
  return store;
}
