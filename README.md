# Hotel Finder

Describe the stay you want ("bring my dog", "somewhere romantic by the ocean") and get matching hotels. Built with Next.js, TypeScript and Supabase (PostgreSQL with pgvector).

- **Search** by meaning and by exact words, in one SQL function, with price and country filters.
- **Recommendations** from the hotels a visitor has saved.
- **SEO**: pre-built hotel and city pages, page titles and descriptions, canonical links, sitemap and schema.org Hotel data.

The 40 hotels are invented sample data.

**Live demo:** https://hotel-finder-7vf3.onrender.com (free hosting, so the first visit can take about a minute)

## Run it
Needs Node.js 22.18 or newer. No account is needed: without Supabase keys it uses a built-in local database.

    npm install
    npm run setup    # downloads the embedding model once, about 80 MB
    npm run dev      # http://localhost:3000

`npm test` runs the tests. `npm run eval` measures search quality.

## Search quality
42 test searches, counted as correct when a right hotel is in the top 3. Most describe a stay in ordinary words; eight are hotel names or exact words.

| Method | First result | Top 3 |
|---|---|---|
| Keywords only | 8/42 | 8/42 |
| Meaning only | 37/42 | 40/42 |
| Both (used by the site) | 37/42 | 40/42 |

The test is small, and the searches were written by the author of the listings, so results for real visitors would probably be lower. Adding keywords made no difference here.

## Use Supabase
`.env.production` points the live site at its own Supabase project, with a public, read-only key. To use yours:

1. Create a project at supabase.com, open the SQL editor and run `supabase/migrations/001_hotels.sql`.
2. Copy `.env.example` to `.env.local` and fill in the URL, publishable key and secret key.
3. Run `npm run seed`, then `npm run dev`. For a live site, put your own URL and publishable key in `.env.production`.

Row-level security lets visitors read hotels and nothing else.
