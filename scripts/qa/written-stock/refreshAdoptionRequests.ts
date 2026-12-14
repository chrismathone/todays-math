import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  reasoningAdoptionRequestSchema,
  type ReasoningAdoptionRequest,
} from "@/contracts/reasoningAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { sha256 } from "@/lib/examStudy/identity";
import { studyManifestVersion } from "@/lib/examStudy/registryCore";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { writeArtifact } from "./review";

type Prior = {
  stockId: string;
  grade: string;
  round: number;
  lessonKey: string;
  contentDigest: string;
  familyVersion: string;
  request?: unknown;
  previousRepresentative: boolean;
};

type Refreshed = Omit<Prior, "request"> & {
  request: ReasoningAdoptionRequest;
  tokenChanged: boolean;
};

async function main() {
  const [baseline, output, promotionManifest, promotionIndex] =
    process.argv.slice(2);
  assert(
    baseline && output,
    "Provide the 04 decisions and an output directory.",
  );
  assert(
    !process.env.STUDIO_ENGINE_URL && process.env.VERCEL !== "1",
    "Use the local renderer.",
  );
  const source = await readFile(baseline, "utf8");
  const selected: Prior[] = source
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as Prior)
    .filter((row) => row.request);
  if (promotionManifest) {
    assert(promotionIndex);
    const manifest: {
      requests: {
        grade: string;
        request: unknown;
        expected: {
          stockId: string;
          contentDigest: string;
          lessonKey: string;
        }[];
      }[];
    } = JSON.parse(await readFile(promotionManifest, "utf8"));
    const index: {
      registration: { stockId: string; familyVersion: string }[];
    } = JSON.parse(await readFile(promotionIndex, "utf8"));
    const versions = new Map(
      index.registration.map((row) => [row.stockId, row.familyVersion]),
    );
    const nextRounds = new Map(
      [...Map.groupBy(selected, (row) => row.grade)].map(([grade, rows]) => [
        grade,
        Math.max(...rows.map((row) => row.round)) + 1,
      ]),
    );
    for (const group of manifest.requests) {
      const [expected] = group.expected;
      assert.equal(group.expected.length, 1);
      const familyVersion = versions.get(expected.stockId),
        round = nextRounds.get(group.grade);
      assert(familyVersion && round);
      selected.push({
        ...expected,
        grade: group.grade,
        round,
        familyVersion,
        request: group.request,
        previousRepresentative: false,
      });
    }
    assert.equal(manifest.requests.length, index.registration.length);
  }
  assert.equal(
    new Set(selected.map((row) => row.stockId)).size,
    selected.length,
  );
  const families = await loadStudyFamilies();
  const manifestVersion = studyManifestVersion(families);
  const fingerprint = sha256([selected, manifestVersion]);
  const checks = await loadReasoningChecks();
  await mkdir(output, { recursive: true });
  const endpoint = {
    method: "POST",
    path: "/api/problems/reasoning/adopt",
    contentType: "application/json",
  };
  const http = new Request(`http://localhost${endpoint.path}`);
  const results: Refreshed[] = [];
  const packets = Map.groupBy(
    selected,
    ({ grade, round }) =>
      `m${grade.at(-1)}-${String(round).padStart(2, "0")}.json`,
  );
  for (const [name, chapter] of packets) {
    const path = resolve(output, name);
    const content = await readFile(path, "utf8").catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
        return undefined;
      },
    );
    if (content) {
      const saved: { fingerprint: string; rows: Refreshed[] } =
        JSON.parse(content);
      assert.equal(
        saved.fingerprint,
        fingerprint,
        `${name}: use a new output directory for the new manifest version.`,
      );
      assert.deepEqual(
        saved.rows.map(({ stockId }) => stockId),
        chapter.map(({ stockId }) => stockId),
      );
      results.push(...saved.rows);
      continue;
    }
    const rows = [];
    for (const row of chapter) {
      const old = reasoningAdoptionRequestSchema.parse(row.request);
      assert.equal(old.recipe.count, 1);
      const served = await generate(http, old.recipe);
      assert.equal(served.status, "complete", row.stockId);
      const [item] = served.questions;
      assert.equal(item.contentDigest, row.contentDigest, row.stockId);
      assert.equal(item.familyVersion, row.familyVersion, row.stockId);
      const request = reasoningAdoptionRequestSchema.parse({
        recipe: served.recipe,
        expectedDigest: served.digest,
        itemIds: [item.id],
      });
      const [mapped] = checks.prepareReasoningAdoption(request, served);
      assert.equal(mapped.externalId, row.stockId);
      assert.equal(
        [mapped.unit.grade, mapped.unit.chapter, mapped.unit.section].join(
          "::",
        ),
        row.lessonKey,
      );
      rows.push({
        ...row,
        request,
        tokenChanged:
          old.expectedDigest !== request.expectedDigest ||
          old.itemIds[0] !== item.id,
      });
    }
    await writeArtifact(path, JSON.stringify({ fingerprint, rows }) + "\n");
    results.push(...rows);
  }
  const representatives = results.filter((row) => row.previousRepresentative);
  const report = {
    manifestVersion,
    priorStock: results.length,
    tokenChanges: results.filter(({ tokenChanged }) => tokenChanged).length,
    packets: packets.size,
    representatives: representatives.length,
  };
  await writeArtifact(
    resolve(output, "REFRESHED-REQUESTS.ndjson"),
    results.map((row) => JSON.stringify(row)).join("\n") + "\n",
  );
  await writeArtifact(
    resolve(output, "REFRESHED-INDEX.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  await writeArtifact(
    resolve(output, "REFRESHED-REPRESENTATIVES.json"),
    JSON.stringify(
      {
        endpoint,
        requests: representatives.map((row) => ({
          grade: row.grade,
          request: row.request,
          expected: [
            {
              stockId: row.stockId,
              lessonKey: row.lessonKey,
              contentDigest: row.contentDigest,
              difficulty: row.request.recipe.difficulty,
            },
          ],
        })),
      },
      null,
      2,
    ) + "\n",
  );
  console.log(JSON.stringify(report));
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "REFRESH_ADOPTION_FAILED",
  );
  process.exitCode = 1;
});
