/**
 * 초3~중3 등록부와 엔진 출제 자격의 지문. 고등 등록 전후의 두 작업본에서 돌려 글자 그대로 견준다.
 *   npx tsx --conditions=react-server scripts/qa/high-reasoning/identity.ts
 */
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { sha256 } from "@/lib/examStudy/identity";
import { studyManifestVersion } from "@/lib/examStudy/registryCore";
import {
  ENGINE_PROBLEM_SQL,
  engineProblemWhere,
} from "@/lib/problem/engineProvenance";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { prepareReasoningAdoption } from "@/lib/examStudy/adoptReasoning";

async function main() {
  const families = REASONING_STUDY_FAMILIES;
  const grades: Record<string, unknown> = {};
  for (const course of [
    "초3",
    "초4",
    "초5",
    "초6",
    "중1",
    "중2",
    "중3",
  ] as const) {
    const all = families.filter((f) => f.course === course);
    // 그림 없는 유형을 고르게 셋씩. 생성, 적재 준비까지 간 결과의 지문을 남긴다.
    const plain = all.filter((f) => f.representation === "text");
    const picked = [0, 0.5, 0.99].map(
      (r) => plain[Math.floor(plain.length * r)],
    );
    const current = await generateExamStudy(
      {
        course,
        familyIds: picked.map((f) => f.id),
        seed: 20261222,
        count: picked.length,
        format: "서술형",
        maxPerFamily: 1,
      },
      { prepare: async () => ({ ok: true, figureSvg: null }) },
    );
    const rows = prepareReasoningAdoption(
      reasoningAdoptionRequestSchema.parse({
        recipe: current.recipe,
        expectedDigest: current.digest,
        itemIds: current.questions.map((q) => q.id),
      }),
      current,
    );
    grades[course] = {
      families: all.length,
      versions: sha256(all.map((f) => [f.id, f.version])),
      picked: picked.map((f) => f.id),
      manifest: current.manifestVersion,
      digest: current.digest,
      prepared: sha256(rows),
    };
  }
  console.log(
    JSON.stringify(
      {
        families: families.length,
        manifest: studyManifestVersion(families),
        engineWhere: sha256(engineProblemWhere),
        engineSql: sha256(ENGINE_PROBLEM_SQL),
        grades,
      },
      null,
      2,
    ),
  );
}
void main();
