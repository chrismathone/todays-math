/**
 * node --conditions=react-server --import tsx .../prepareAdoptionManifest.ts + *   <stock.json> <held.json> <pending-inputs.json> <manifest.json> <request-dir>
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { choiceStockAdoptionRequestSchema } from "@/contracts/choiceStockAdoption.contract";
import { EXAM_STUDY_LIMITS } from "@/contracts/examStudy.contract";
import { problemCreateRequestSchema } from "@/contracts/problem.contract";
import {
  choiceStockRecipe,
  manifestDigest,
  readChoiceStockManifest,
} from "@/lib/examStudy/choiceStock/manifest";
import {
  collisionDecisions,
  excludedExport,
  proveRegistration,
  stockExport,
} from "@/lib/examStudy/choiceStock/registration";
import { loadStockReplay } from "@/lib/examStudy/choiceStock/replay";
import { sha256 } from "@/lib/examStudy/identity";

const read = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));
const publish = (file: string, value: unknown) => {
  const content = JSON.stringify(value, null, 2) + "\n";
  try {
    writeFileSync(file, content, { flag: "wx", mode: 0o600 });
  } catch (cause) {
    if (
      (cause as NodeJS.ErrnoException).code !== "EEXIST" ||
      readFileSync(file, "utf8") !== content
    )
      throw cause;
  }
};

async function main() {
  const [
    ,
    ,
    stockFile,
    heldFile,
    previewFile,
    manifestFile,
    requests,
    ...extra
  ] = process.argv;
  if (!requests || extra.length) throw Error("ADOPTION_MANIFEST_ARGUMENTS");
  const stock = stockExport.parse(read(stockFile));
  const held = new Set(
    excludedExport.parse(read(heldFile)).map(({ id }) => id),
  );
  const preview = z
    .object({
      kind: z.literal("review-preview"),
      expectedReviewStatus: z.literal("pending"),
      inputs: z.array(
        z.strictObject({
          id: z.string(),
          candidateDigest: z.string(),
          body: problemCreateRequestSchema,
        }),
      ),
    })
    .parse(read(previewFile));
  const prior = new Map(preview.inputs.map((entry) => [entry.id, entry]));
  if (
    prior.size !== stock.questions.length ||
    prior.size !== preview.inputs.length
  )
    throw Error("ADOPTION_MANIFEST_SCOPE_MISMATCH");
  const { replay, registered, authored } = await loadStockReplay();
  const verified = stock.questions
    .map((item) => {
      const proof = proveRegistration(item, registered, authored, held);
      const seen = prior.get(item.id);
      if (
        !seen ||
        sha256(seen.body) !== sha256(proof.body) ||
        seen.candidateDigest !== proof.candidateDigest
      )
        throw Error("ADOPTION_MANIFEST_PREVIEW_MISMATCH");
      const recipe = choiceStockRecipe(proof);
      replay(recipe);
      return { proof, recipe };
    })
    .sort((a, b) => a.recipe.id.localeCompare(b.recipe.id));
  const proofs = verified.map(({ proof }) => proof);
  const units = [
    ...new Map(proofs.map(({ unit }) => [unit.id, unit])).values(),
  ];
  if (
    collisionDecisions(proofs, units, []).some(
      ({ state }) => state !== "manual-pending-input",
    )
  )
    throw Error("ADOPTION_MANIFEST_INTERNAL_COLLISION");
  const entries = verified.map(({ recipe }) => recipe);
  const body = { version: 1 as const, stockSnapshot: stock.queriedAt, entries };
  const manifest = readChoiceStockManifest({
    ...body,
    manifestDigest: manifestDigest(body),
  });
  publish(manifestFile, manifest);
  mkdirSync(requests, { recursive: true, mode: 0o700 });
  const { maxQuestions, maxRequestBytes } = EXAM_STUDY_LIMITS;
  let batches = 0;
  for (let offset = 0; offset < entries.length; offset += maxQuestions) {
    const request = choiceStockAdoptionRequestSchema.parse({
      manifestDigest: manifest.manifestDigest,
      items: entries
        .slice(offset, offset + maxQuestions)
        .map(({ id, proofDigest, candidateDigest }) => ({
          id,
          proofDigest,
          candidateDigest,
        })),
    });
    if (
      Buffer.byteLength(JSON.stringify(request, null, 2) + "\n") >
      maxRequestBytes
    )
      throw Error("ADOPTION_MANIFEST_REQUEST_TOO_LARGE");
    publish(
      join(requests, `request-${String(++batches).padStart(2, "0")}.json`),
      request,
    );
  }
  console.log(
    JSON.stringify({
      verified: entries.length,
      batches,
      stockSnapshot: body.stockSnapshot,
      manifestDigest: manifest.manifestDigest,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "ADOPTION_MANIFEST_FAILED",
  );
  process.exitCode = 1;
});
