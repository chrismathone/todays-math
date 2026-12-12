import { expect, it } from "vitest";
import { loadStudyFamilies, loadStudyCatalog } from "@/lib/examStudy/runtime";
import { generateExamStudy } from "@/lib/examStudy/generate";

it("비동기 서버와 저작 도구가 같은 순서, 목록, 재생용 버전을 사용한다", async () => {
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
  expect(output.manifestVersion).toBe(catalog.manifestVersion);
  expect(output.questions).toHaveLength(1);
  expect(output.questions[0].familyId).toBe(graph!.id);
  const replay = await generateExamStudy(output.recipe);
  expect(replay.digest).toBe(output.digest);
}, 20000);
