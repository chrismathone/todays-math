import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { sha256 } from "@/lib/examStudy/identity";
import { studyManifestVersion } from "@/lib/examStudy/registryCore";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { editorialSolution } from "./catalog";
import { writeArtifact } from "./review";

const releasePath = "src/app/review/stock/release-20261214.json";
const endpoint = {
  method: "POST",
  path: "/api/problems/reasoning/adopt",
  contentType: "application/json",
};
const http = new Request("http://localhost" + endpoint.path);
type Recipe = ReturnType<typeof reasoningAdoptionRequestSchema.parse>["recipe"];
const readJson = async (path: string) =>
  JSON.parse(await readFile(path, "utf8"));
const writeJson = async (path: string, data: unknown) =>
  writeArtifact(path, JSON.stringify(data, null, 2) + "\n");

async function main() {
  const [mode, output, input, evidenceOutput] = process.argv.slice(2);
  assert(output && ["baseline", "refresh", "manifest"].includes(mode));
  const checks = await loadReasoningChecks();
  const families = await loadStudyFamilies();
  const manifestVersion = studyManifestVersion(families);

  async function prepare(recipe: Recipe) {
    const served = await generate(http, recipe);
    assert.equal(served.status, "complete", recipe.familyIds.join(", "));
    const request = reasoningAdoptionRequestSchema.parse({
      recipe: served.recipe,
      expectedDigest: served.digest,
      itemIds: served.questions.map((item) => item.id),
    });
    const mapped = checks.prepareReasoningAdoption(request, served);
    const expected = mapped.map((item, index) => ({
      stockId: item.externalId,
      lessonKey: [item.unit.grade, item.unit.chapter, item.unit.section].join(
        "::",
      ),
      difficulty: item.difficulty,
      familyVersion: served.questions[index].familyVersion,
      contentDigest: served.questions[index].contentDigest,
    }));
    return {
      request,
      expected,
      grade: recipe.course,
      questions: served.questions,
    };
  }

  if (mode === "manifest") {
    assert(input, "Pass the prepared comparison to select the verified stock.");
    const { comparisons } = (await readJson(input)) as {
      comparisons: {
        familyId: string;
        id: string;
        lessonCode: string;
        lessonKey: string;
        difficulty: Recipe["difficulty"];
      }[];
    };
    assert(comparisons.length > 0 && comparisons.length <= 24);
    assert.equal(
      new Set(comparisons.map((item) => item.id)).size,
      comparisons.length,
    );
    const requests = [];
    const packet = [
      "# 중3 서술형 신규 검토 배치",
      "",
      "각 문항의 채점 기준은 풀이 근거 두 항목 각 2점과 결론 1점이다.",
    ];
    for (const item of comparisons) {
      const family = families.find((f) => f.id === item.familyId);
      assert(family);
      const { questions, ...row } = await prepare({
        course: "중3",
        seed: 0,
        count: 1,
        familyIds: [item.familyId],
        format: "서술형",
        maxPerFamily: 1,
        difficulty: item.difficulty,
      });
      assert.equal(row.expected[0].stockId, item.id);
      assert.equal(row.expected[0].lessonKey, item.lessonKey);
      assert.equal(row.expected[0].difficulty, item.difficulty);
      const domain = family.paramDomain;
      if (domain.kind === "finite" && domain.size === 1) {
        const regenerated = await prepare({ ...row.request.recipe, seed: 1 });
        assert.deepEqual(regenerated.expected, row.expected);
        assert.notEqual(
          regenerated.request.expectedDigest,
          row.request.expectedDigest,
        );
        requests.push({ ...row, reseededRequest: regenerated.request });
      } else {
        requests.push(row);
      }
      if (evidenceOutput) {
        const [question] = questions;
        const { solution, needsEdit } = editorialSolution(question.solution);
        assert(!needsEdit && question.rubric?.revision === 2);
        packet.push(
          "",
          "## " + family.title,
          "",
          item.lessonCode +
            " · " +
            item.lessonKey.split("::").at(-1) +
            " · " +
            item.difficulty,
          "",
          question.content,
          "",
          "**정답** " + question.answer,
          "",
          solution,
          "",
          "**채점 기준**",
          "",
          ...question.rubric.criteria
            .filter((mark) => mark.role === "method")
            .flatMap((mark) => [
              "- 2점. " + mark.scoring.full,
              "  1점. " + mark.scoring.partial[0].condition,
              "  다른 풀이. " + mark.alternatives[0],
            ]),
          "- 1점. 요구한 결론을 모두 정확히 제시한다.",
        );
      }
    }
    await writeJson(output, { manifestVersion, endpoint, requests });
    if (evidenceOutput)
      await writeArtifact(evidenceOutput, packet.join("\n") + "\n");
    return;
  }

  const release = (await readJson(releasePath)) as {
    written: unknown[];
    choices: unknown[];
  };
  const prior =
    mode === "refresh"
      ? ((await readJson(input)) as {
          manifestVersion: string;
          releaseSignature: string;
          identities: string[];
        })
      : null;
  const releaseSignature = sha256(release);
  if (prior) assert.equal(prior.releaseSignature, releaseSignature);
  const identities: string[] = [];
  const written = [];
  let changed = 0;
  let originallyCurrent = 0;
  for (const raw of release.written) {
    const old = reasoningAdoptionRequestSchema.parse(raw);
    const row = await prepare(old.recipe);
    const digest = sha256(row.expected);
    if (prior) assert.equal(digest, prior.identities[written.length]);
    identities.push(digest);
    const wasCurrent =
      old.expectedDigest === row.request.expectedDigest &&
      old.itemIds.join() === row.request.itemIds.join();
    if (wasCurrent) originallyCurrent++;
    else changed++;
    written.push(row.request);
  }
  assert(written.length > 0);
  if (prior) {
    assert.equal(prior.identities.length, written.length);
    assert.notEqual(prior.manifestVersion, manifestVersion);
    await writeJson(output, { written });
    assert(evidenceOutput);
    await writeJson(evidenceOutput, {
      previousManifestVersion: prior.manifestVersion,
      manifestVersion,
      releaseSignature,
      reissued: written.length,
      changed,
      stillCurrent: originallyCurrent,
      verifiedUnchanged: [
        "stockId",
        "lessonKey",
        "difficulty",
        "familyVersion",
        "contentDigest",
      ],
      identitiesSignature: sha256(identities),
    });
  } else {
    assert.equal(originallyCurrent, written.length);
    await writeJson(output, { manifestVersion, releaseSignature, identities });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
