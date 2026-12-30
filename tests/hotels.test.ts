import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createLocalDatabase, hotelRows, localStore, type HotelStore } from "../lib/db.ts";
import { parseMaxPrice, parseQuery, parseSaved } from "../lib/params.ts";
import { hotelJsonLd, jsonForScript } from "../lib/site.ts";

let db: PGlite;
let store: HotelStore;
let vectorOf: (slug: string) => number[];

beforeAll(async () => {
  db = await createLocalDatabase();
  store = localStore(db);
  const rows = await hotelRows();
  vectorOf = (slug) => JSON.parse(rows.find((r) => r.slug === slug)!.embedding);
});

describe("search", () => {
  it("ranks a hotel first when both its words and its meaning match", async () => {
    const found = await store.search({ text: "glass cabins northern lights", embedding: vectorOf("aurora-fjellhus") });
    expect(found[0].slug).toBe("aurora-fjellhus");
  });
  it("finds a hotel by meaning when no word matches", async () => {
    const found = await store.search({ text: "zzzz", embedding: vectorOf("ryokan-hisui") });
    expect(found[0].slug).toBe("ryokan-hisui");
  });
  it("never returns a hotel above the highest price", async () => {
    const found = await store.search({ text: "Dubai", embedding: vectorOf("burj-safwa"), maxPrice: 200, limit: 50 });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((h) => h.price_usd <= 200)).toBe(true);
  });
  it("returns only hotels in the chosen country", async () => {
    const found = await store.search({ text: "beach", embedding: vectorOf("casa-brisa"), country: "India", limit: 50 });
    expect(found).toHaveLength(4);
    expect(found.every((h) => h.country === "India")).toBe(true);
  });
  it("treats SQL in the search box as plain text", async () => {
    await store.search({ text: "'; drop table hotels; --", embedding: vectorOf("casa-brisa") });
    expect((await store.all()).length).toBe(40);
  });
});

describe("recommendations", () => {
  it("leaves out hotels already saved", async () => {
    const saved = ["chalet-brevent", "berghof-alma"];
    const found = await store.recommend(saved, 5);
    expect(found).toHaveLength(5);
    expect(found.some((h) => saved.includes(h.slug))).toBe(false);
  });
  it("changes with what the traveller saved", async () => {
    const [a] = await store.recommend(["pulau-senja"]);
    const [b] = await store.recommend(["hotel-pixel"]);
    expect(a.slug).not.toBe(b.slug);
  });
  it("returns nothing when nothing valid is saved", async () => {
    expect(await store.recommend(["no-such-hotel"])).toEqual([]);
  });
});

describe("access rules", () => {
  it("lets visitors read but not write", async () => {
    await db.exec("set role anon");
    try {
      expect((await db.query("select 1 from hotels")).rows).toHaveLength(40);
      await expect(db.query("delete from hotels")).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec("reset role");
    }
  });
});

describe("input and structured data", () => {
  it("cleans the query, price and saved list", () => {
    expect(parseQuery("  spa  ")).toBe("spa");
    expect(parseQuery("x".repeat(999))).toHaveLength(200);
    expect(parseMaxPrice("-5")).toBeUndefined();
    expect(parseMaxPrice("250")).toBe(250);
    expect(parseSaved("a-b.<script>.a-b.c")).toEqual(["a-b", "c"]);
  });
  it("describes a hotel to search engines and cannot break out of its tag", async () => {
    const h = { ...(await store.all())[0], name: "</script><b>" };
    expect(hotelJsonLd(h)["@type"]).toBe("Hotel");
    expect(jsonForScript(hotelJsonLd(h))).not.toContain("</script>");
  });
});
