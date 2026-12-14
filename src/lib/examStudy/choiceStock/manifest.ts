import {
  type ChoiceStockManifest,
  type ChoiceStockRecipe,
  choiceStockManifestSchema,
} from "@/contracts/choiceStockAdoption.contract";
import { sha256 } from "@/lib/examStudy/identity";
import type { Registration } from "./registration";

export function manifestDigest(
  manifest: Omit<ChoiceStockManifest, "manifestDigest">,
) {
  return sha256(["mcq-reviewed-manifest-v1", manifest]);
}

export function choiceStockRecipe(entry: Registration): ChoiceStockRecipe {
  const {
    id,
    unit,
    familyKey,
    familyVersion,
    seed,
    variant,
    origin,
    candidateDigest,
    proof,
  } = entry;
  return {
    id,
    unit,
    familyKey,
    familyVersion,
    seed,
    variant,
    origin,
    candidateDigest,
    proofDigest: sha256(proof),
    difficulty: entry.body.difficulty as ChoiceStockRecipe["difficulty"],
  };
}

export function readChoiceStockManifest(raw: unknown) {
  const { manifestDigest: digest, ...manifest } =
    choiceStockManifestSchema.parse(raw);
  if (digest !== manifestDigest(manifest))
    throw Error("MCQ_MANIFEST_DIGEST_MISMATCH");
  return { ...manifest, manifestDigest: digest };
}
