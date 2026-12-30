// Loads the sample hotels into your Supabase project. Safe to run more than once.
import { createClient } from "@supabase/supabase-js";
import { hotelRows } from "../lib/db.ts";

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local");

const rows = await hotelRows();
const { error } = await createClient(url, key).from("hotels").upsert(rows, { onConflict: "slug" });
if (error) throw new Error(error.message);
console.log(`Loaded ${rows.length} hotels.`);
