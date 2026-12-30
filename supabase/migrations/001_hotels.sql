-- Hotels, hybrid search and recommendations.
-- Runs unchanged on Supabase and on the local PGlite database.

create extension if not exists vector;

create table hotels (
  id          bigint generated always as identity primary key,
  slug        text not null unique,
  name        text not null,
  city        text not null,
  country     text not null,
  price_usd   integer not null check (price_usd > 0),
  highlights  text not null,
  description text not null,
  embedding   vector(384) not null,
  -- Text index for keyword search, kept up to date by the database.
  fts tsvector generated always as (
    to_tsvector('english',
      name || ' ' || city || ' ' || country || ' ' || highlights || ' ' || description)
  ) stored
);

create index hotels_fts_idx on hotels using gin (fts);
create index hotels_embedding_idx on hotels using hnsw (embedding vector_cosine_ops);

-- Visitors may read hotels and nothing else.
alter table hotels enable row level security;
create policy "Anyone can read hotels" on hotels for select using (true);
grant select on hotels to anon;
grant select, insert, update, delete on hotels to service_role;

-- Hybrid search. Each method ranks the hotels, and a hotel's score is the sum of
-- 1 / (60 + rank) over both lists (reciprocal rank fusion). Ranks are used because
-- keyword scores and vector distances are not on the same scale.
create function search_hotels(
  query_text      text,
  query_embedding vector(384),
  max_price       integer default null,
  match_count     integer default 6,
  keyword_weight  float default 1,
  semantic_weight float default 1,
  only_country    text default null
)
returns table (
  slug text, name text, city text, country text,
  price_usd integer, highlights text, description text, score float
)
language sql stable
as $$
  with candidates as (
    select * from hotels h
    where (max_price is null or h.price_usd <= max_price)
      and (only_country is null or h.country = only_country)
  ),
  q as (
    -- Keywords count only when a hotel contains every word, as with a hotel's name.
    -- Matching any word was tried: common words such as "night" pushed good hotels down.
    select plainto_tsquery('english', query_text) as words
  ),
  keyword as (
    select c.id, row_number() over (order by ts_rank_cd(c.fts, q.words) desc, c.id) as rank
    from candidates c, q
    where c.fts @@ q.words
  ),
  semantic as (
    select c.id, row_number() over (order by c.embedding <=> query_embedding, c.id) as rank
    from candidates c
  )
  select c.slug, c.name, c.city, c.country, c.price_usd, c.highlights, c.description,
         (coalesce(keyword_weight / (60 + k.rank), 0)
          + coalesce(semantic_weight / (60 + s.rank), 0))::float as score
  from candidates c
  left join keyword k on k.id = c.id
  left join semantic s on s.id = c.id
  where (keyword_weight > 0 and k.id is not null) or semantic_weight > 0
  order by score desc, c.id
  limit least(match_count, 50);
$$;

-- Recommendations. Averages the embeddings of the hotels a traveller saved and
-- returns the closest hotels they have not saved.
create function recommend_hotels(saved_slugs text[], match_count integer default 3)
returns table (
  slug text, name text, city text, country text,
  price_usd integer, highlights text, description text
)
language sql stable
as $$
  with taste as (
    select avg(h.embedding) as centre from hotels h where h.slug = any(saved_slugs)
  )
  select h.slug, h.name, h.city, h.country, h.price_usd, h.highlights, h.description
  from hotels h, taste
  where taste.centre is not null and h.slug <> all(saved_slugs)
  order by h.embedding <=> taste.centre, h.id
  limit least(match_count, 50);
$$;
