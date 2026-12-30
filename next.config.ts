import type { NextConfig } from "next";

const config: NextConfig = {
  // These load native or WebAssembly files at run time, so they must not be bundled.
  serverExternalPackages: [
    "@huggingface/transformers",
    "@electric-sql/pglite",
    "@electric-sql/pglite-pgvector",
  ],
};
export default config;
