// Downloads the MiniLM embedding model (about 80 MB) once and checks its hash.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";

const URL = "https://chroma-onnx-models.s3.amazonaws.com/all-MiniLM-L6-v2/onnx.tar.gz";
const SHA256 = "913d7300ceae3b2dbc2c50d1de4baacab4be7b9380491c27fab7418616a16ec3";
const dir = "models/all-MiniLM-L6-v2";

if (existsSync(`${dir}/onnx/model.onnx`)) {
  console.log("Model already downloaded.");
} else {
  console.log("Downloading the embedding model...");
  const response = await fetch(URL);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  const file = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(file).digest("hex") !== SHA256) throw new Error("Hash mismatch");
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/onnx.tar.gz`, file);
  // Run inside the folder: a Windows path such as C:\ confuses some versions of tar.
  execFileSync("tar", ["-xzf", "onnx.tar.gz"], { cwd: dir });
  for (const f of ["config.json", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "vocab.txt"])
    renameSync(`${dir}/onnx/${f}`, `${dir}/${f}`);
  rmSync(`${dir}/onnx.tar.gz`);
  console.log("Done.");
}
