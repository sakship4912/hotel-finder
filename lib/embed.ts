// Turns text into a 384-number vector with the MiniLM model, on this machine.
// Texts with similar meaning get vectors that point in similar directions.
import { resolve } from "node:path";
import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

env.allowRemoteModels = false;
env.localModelPath = resolve("models");

let model: Promise<FeatureExtractionPipeline> | undefined;

export async function embed(texts: string[]): Promise<number[][]> {
  model ??= pipeline("feature-extraction", "all-MiniLM-L6-v2", { dtype: "fp32" });
  const output = await (await model)(texts, { pooling: "mean", normalize: true });
  return output.tolist();
}
