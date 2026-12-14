import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { grades } from "./catalog";
import { writeArtifact } from "./review";

type Expected = {
  stockId: string;
  lessonKey: string;
  contentDigest: string;
  difficulty: string;
};
type Entry = { grade: string; request: unknown; expected: Expected[] };

async function main() {
  const [directory, refreshedPath] = process.argv.slice(2);
  assert(
    directory && refreshedPath,
    "Provide the 06 directory and refreshed prior requests.",
  );
  const [promoted, branches] = await Promise.all(
    ["PROMOTION-MANIFEST.json", "BRANCH-MANIFEST.json"].map(
      async (name) =>
        JSON.parse(await readFile(resolve(directory, name), "utf8")) as {
          endpoint: unknown;
          requests: Entry[];
        },
    ),
  );
  assert.deepEqual(promoted.endpoint, branches.endpoint);
  const refreshed = (await readFile(refreshedPath, "utf8"))
    .trim()
    .split("\n")
    .map(
      (line) =>
        JSON.parse(line) as Omit<Expected, "difficulty"> & {
          grade: string;
          request: unknown;
        },
    );
  const old = refreshed.map((row) => {
    const request = reasoningAdoptionRequestSchema.parse(row.request);
    return {
      stockId: row.stockId,
      lessonKey: row.lessonKey,
      contentDigest: row.contentDigest,
      grade: row.grade,
      difficulty: request.recipe.difficulty,
      request,
      source: "previously-verified",
    };
  });
  const add = (groups: Entry[], source: string) =>
    groups.map((group) => {
      assert.equal(group.expected.length, 1);
      const request = reasoningAdoptionRequestSchema.parse(group.request);
      assert.equal(request.recipe.course, group.grade);
      return { ...group.expected[0], grade: group.grade, request, source };
    });
  const all = [
    ...old,
    ...add(promoted.requests, "promoted-05"),
    ...add(branches.requests, "new-representative"),
  ];
  assert.equal(new Set(all.map(({ stockId }) => stockId)).size, all.length);
  assert.equal(
    new Set(all.map(({ contentDigest }) => contentDigest)).size,
    all.length,
  );
  const folder = resolve(directory, "queue");
  await mkdir(folder, { recursive: true });
  const results = [];
  const rounds = [];
  for (const grade of grades) {
    const local = all.filter((row) => row.grade === grade);
    for (let from = 0; from < local.length; from += 24) {
      const round = 1 + Math.floor(from / 24);
      const rows = local
        .slice(from, from + 24)
        .map((row) => ({ ...row, round }));
      const packet = `m${grade.at(-1)}-${String(round).padStart(2, "0")}.json`;
      results.push(...rows);
      rounds.push({ grade, round, packet, count: rows.length });
      await writeArtifact(
        resolve(folder, packet),
        JSON.stringify(
          { endpoint: promoted.endpoint, grade, round, rows },
          null,
          2,
        ) + "\n",
      );
    }
  }
  assert.equal(results.length, all.length);
  const overview = {
    endpoint: promoted.endpoint,
    previouslyVerified: old.length,
    promoted: promoted.requests.length,
    newRepresentatives: branches.requests.length,
    total: results.length,
    rounds,
  };
  await writeArtifact(
    resolve(directory, "ADOPTION-READY.ndjson"),
    results.map((row) => JSON.stringify(row)).join("\n") + "\n",
  );
  await writeArtifact(
    resolve(directory, "ADOPTION-READY-INDEX.json"),
    JSON.stringify(overview, null, 2) + "\n",
  );
  await writeArtifact(
    resolve(directory, "DELTA-MANIFEST.json"),
    JSON.stringify(
      {
        endpoint: promoted.endpoint,
        requests: [...promoted.requests, ...branches.requests],
      },
      null,
      2,
    ) + "\n",
  );
  console.log(JSON.stringify({ ...overview, rounds: rounds.length }));
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "PACK_ADOPTION_QUEUE_FAILED",
  );
  process.exitCode = 1;
});
