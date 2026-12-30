// Creates data/embeddings.json. Run again after changing data/hotels.json.
import { readFileSync, writeFileSync } from "node:fs";
import { embed } from "../lib/embed.ts";
import type { Hotel } from "../lib/types.ts";

const hotels: Hotel[] = JSON.parse(readFileSync("data/hotels.json", "utf8"));
const vectors = await embed(
  hotels.map((h) => `${h.name}, ${h.city}, ${h.country}. ${h.highlights}. ${h.description}`));
const lines = hotels.map((h, i) =>
  `${JSON.stringify(h.slug)}: [${vectors[i].map((x) => Number(x.toFixed(6))).join(",")}]`);
writeFileSync("data/embeddings.json", `{\n${lines.join(",\n")}\n}\n`);
console.log(`Embedded ${hotels.length} hotels.`);
