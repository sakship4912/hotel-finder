// Measures search quality: how often is a right hotel first, or in the top 3?
// Fails if hybrid search drops below the threshold, so CI catches a worse change.
import { readFileSync } from "node:fs";
import { createLocalDatabase, localStore } from "../lib/db.ts";
import { embed } from "../lib/embed.ts";

const MIN_TOP3 = 0.8;
const cases: { query: string; expected: string[] }[] =
  JSON.parse(readFileSync("data/eval-queries.json", "utf8"));
const store = localStore(await createLocalDatabase());
const vectors = await embed(cases.map((c) => c.query));

const modes = {
  keyword: { keywordWeight: 1, semanticWeight: 0 },
  semantic: { keywordWeight: 0, semanticWeight: 1 },
  hybrid: { keywordWeight: 1, semanticWeight: 1 },
};
const top3: Record<string, number> = {};
for (const [mode, weights] of Object.entries(modes)) {
  let first = 0, three = 0;
  const missed: string[] = [];
  for (const [i, c] of cases.entries()) {
    const found = await store.search({ text: c.query, embedding: vectors[i], limit: 3, ...weights });
    const rank = found.findIndex((h) => c.expected.includes(h.slug));
    if (rank === 0) first++;
    if (rank >= 0) three++; else missed.push(c.query);
  }
  top3[mode] = three / cases.length;
  console.log(`${mode.padEnd(9)} first: ${first}/${cases.length}  top 3: ${three}/${cases.length}`);
  if (missed.length) console.log(`          missed: ${missed.join(" | ")}`);
}
if (top3.hybrid < MIN_TOP3) {
  console.error(`Hybrid top-3 is below ${MIN_TOP3}`);
  process.exit(1);
}
process.exit(0);
