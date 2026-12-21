import { expect, it } from "vitest";
import { loadStudyFamilies, loadStudyCatalog } from "@/lib/examStudy/runtime";
import { generateExamStudy } from "@/lib/examStudy/generate";

it("비동기 로더와 저작 목록이 일치하고 대상 밖의 재생 버전을 보존한다", async () => {
  const [first, second] = await Promise.all([
    loadStudyFamilies(),
    loadStudyFamilies(),
  ]);
  // Import the synchronous CLI only after the two cold production requests.
  // Static imports here would pre-populate the shared cache and bypass splitting.
  const { examStudyFamilies, getExamStudyCatalog } =
    await import("@/lib/examStudy/registry");
  expect(first).toBe(second);
  expect(first).toBe(examStudyFamilies());
  const catalog = await loadStudyCatalog("초4");
  expect(catalog).toEqual(getExamStudyCatalog("초4"));
  const graph = catalog.families.find(
    (f) => f.id === "reasoning-g4-hidden-reading",
  );
  expect(graph).toBeDefined();
  const output = await generateExamStudy({
    course: "초4",
    count: 1,
    maxPerFamily: 1,
    format: "서술형",
    seed: 20261213,
    familyIds: [graph!.id],
  });
  expect(output.questions).toHaveLength(1);
  expect(output.questions[0].familyId).toBe(graph!.id);
  const previousVersions = new Map([
    ["reasoning-g4-split-triangles", "1-ab4b0df188ba"],
    ["reasoning-g4-lesson-middle-duplicate-ticket", "1-fb73e64b3c04"],
    ["reasoning-g4-lesson-middle-parallel-crossings", "1-af00b5407d95"],
    ["reasoning-g4-lesson-middle-tile-inventory", "1-f9e1dcc22a19"],
  ]);
  const previousFamilies = first.map((family) => {
    const version = previousVersions.get(family.id);
    return version ? { ...family, version } : family;
  });
  expect(
    await generateExamStudy(output.recipe, { families: previousFamilies }),
  ).toEqual(output);
  const replay = await generateExamStudy(output.recipe);
  expect(replay.digest).toBe(output.digest);
}, 45_000);
