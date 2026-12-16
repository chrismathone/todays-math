import {
  EXAM_STUDY_COURSES,
  type ExamStudyGenerateRequest,
  type ExamStudyFamily,
} from "@/contracts/examStudy.contract";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { contentDigest, logicalKey, sha256 } from "@/lib/examStudy/identity";
import { EXAM_STUDY_PROFILES } from "@/lib/examStudy/profiles";
import { loadStudyCatalog, loadStudyFamilies } from "@/lib/examStudy/runtime";
import { createHash } from "node:crypto";

// B2's replay samples. Emit hashes, not authored questions or generated data files.
async function outputHash(family: ExamStudyFamily) {
  const domain = family.paramDomain;
  if (domain.kind !== "finite") throw new Error(`유한 영역 누락: ${family.id}`);
  const drafts = [
    [0, 0],
    [17, 2],
    [271828, 1],
    [0, domain.size - 1],
    [0, domain.size],
  ].map(([seed, variant]) => {
    const draft = family.generate(seed, variant);
    const parameters = family.canonicalParams(draft);
    return {
      seed,
      variant,
      draft,
      parameters,
      logicalKey: logicalKey(family, parameters),
      digest: contentDigest(draft),
    };
  });
  const replay = [];
  for (const seed of [17, 271828])
    replay.push(
      await generateExamStudy(
        {
          course: family.course,
          familyIds: [family.id],
          count: 1,
          format: "서술형",
          seed,
        },
        { families: [family] },
      ),
    );
  return sha256({ version: family.version, drafts, replay });
}

async function main() {
  const families = await loadStudyFamilies();
  const reasoning = families.filter(
    ({ practiceGroup }) => practiceGroup === "reasoning",
  );
  const catalogs = {};
  for (const course of [undefined, ...EXAM_STUDY_COURSES]) {
    Object.assign(catalogs, {
      [course ?? "all"]: createHash("sha256")
        .update(JSON.stringify(await loadStudyCatalog(course)))
        .digest("hex"),
    });
  }
  const requests: Array<
    Partial<ExamStudyGenerateRequest> & Pick<ExamStudyGenerateRequest, "course">
  > = [];
  for (const course of EXAM_STUDY_COURSES) {
    requests.push({ course });
    const scoped = reasoning.find(
      (f) => f.course === course && f.recipeScopedVersion,
    );
    const ordinary = reasoning.find(
      (f) => f.course === course && !f.recipeScopedVersion,
    );
    if (ordinary)
      requests.push({ course, familyIds: [ordinary.id], format: "서술형" });
    if (!scoped) continue;
    requests.push(
      {
        course,
        familyIds: [scoped.id],
        format: "서술형",
        difficulty: scoped.difficulties[0],
      },
      { course, familyIds: [scoped.id], format: "단답형" },
      { course, familyIds: [scoped.id], format: "서술형", difficulty: "연산" },
      {
        course,
        familyIds: [scoped.id],
        requirementIds: ["algebra.linear-simplify"],
      },
    );
    if (ordinary)
      requests.push({
        course,
        familyIds: [scoped.id, ordinary.id],
        format: "서술형",
      });
  }
  for (const profile of EXAM_STUDY_PROFILES)
    requests.push({ course: profile.course, profileId: profile.id });

  const pools = [];
  for (const request of requests)
    pools.push(
      (
        await generateExamStudy({
          format: "혼합",
          count: 1,
          seed: 17,
          ...request,
        })
      ).manifestVersion,
    );
  const outputs = [];
  for (const family of reasoning)
    outputs.push({ id: family.id, digest: await outputHash(family) });
  console.log(JSON.stringify({ catalogs, pools, outputs }));
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
