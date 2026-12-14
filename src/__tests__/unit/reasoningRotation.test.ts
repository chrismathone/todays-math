import { describe, it, expect } from "vitest";
import { DIFFICULTY_LADDER } from "@/contracts/difficulty";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  EXAM_STUDY_LIMITS,
  type ExamStudyDraft,
} from "@/contracts/examStudy.contract";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { REASONING_STUDY_FAMILIES as families } from "@/lib/examStudy/families/reasoning";
import { verifyDraft } from "@/lib/examStudy/evidence";

const grades = [...new Set(families.map((f) => f.course))];
// Replays reuse identical printed diagrams. Never bypass verification of
// the grid ink, even when measuring only the rotation of strategies.
const rendered = new Map<string, string>();
async function prepare({ figureSpec }: ExamStudyDraft) {
  if (!figureSpec) throw Error("그림 조건이 없습니다.");
  const key = JSON.stringify(figureSpec);
  let svg = rendered.get(key);
  if (!svg) {
    const result = await renderFigureSpec(figureSpec, { strict: true });
    if (!result.ok || result.droppedDimensions?.length)
      throw Error("렌더링 실패");
    svg = result.svg;
    rendered.set(key, svg);
  }
  return { ok: true as const, figureSvg: svg };
}

describe("서술형 추론 · 유형별 순환과 명시적 선택", () => {
  for (const course of grades) {
    const all = families
      .filter((f) => f.course === course)
      .sort((a, b) => a.difficulties[0].localeCompare(b.difficulties[0]));
    const opts = { families: all, prepare };
    const max = Math.min(
      EXAM_STUDY_LIMITS.maxQuestions,
      EXAM_STUDY_LIMITS.maxFamilies,
    );
    const batches = Math.ceil(all.length / max);
    if (batches > 1)
      it(`${course} · does not silently truncate an oversized request`, async () => {
        await expect(
          generateExamStudy(
            {
              course,
              count: max + 1,
              familyIds: all.slice(0, max + 1).map((f) => f.id),
              format: "서술형",
              maxPerFamily: 1,
              seed: 0,
            },
            opts,
          ),
        ).rejects.toMatchObject({ code: "invalid-request" });
      });
    // Keep every method in the available catalog, and spread each tier over
    // disjoint requests that fit the real practice endpoint.
    for (let batch = 0; batch < batches; batch++) {
      const label = `${course} (${batch + 1}/${batches})`;
      const group = all.filter((_, i) => i % batches === batch);
      const recipe = {
        course,
        count: group.length,
        familyIds: group.map((f) => f.id),
        format: "서술형",
        maxPerFamily: 1,
        seed: 20261213,
      };
      it(`${label} · uses every variant before any repeat with adjacent seeds`, async () => {
        const lengths = group.map((f) =>
          f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
        );
        const chosen = new Map(group.map((f) => [f.id, [] as string[]]));
        const texts = new Map(group.map((f) => [f.id, new Set<string>()]));
        for (let turn = 0; turn <= Math.max(...lengths); turn++) {
          const result = await generateExamStudy(
            { ...recipe, seed: recipe.seed + turn },
            opts,
          );
          expect(result.questions).toHaveLength(group.length);
          const order = result.questions.map((q) =>
            DIFFICULTY_LADDER.indexOf(q.difficulty),
          );
          expect(order).toEqual([...order].sort());
          expect(new Set(result.questions.map((q) => q.familyId)).size).toBe(
            group.length,
          );
          for (const q of result.questions) {
            const pos = group.findIndex((f) => f.id === q.familyId);
            expect(q.questionType).toBe("서술형");
            expect(q.variant).toBe(0);
            const before = chosen.get(q.familyId)!;
            const digests = texts.get(q.familyId)!;
            if (turn < lengths[pos]) {
              expect(before).not.toContain(q.logicalKey);
              expect(digests.has(q.contentDigest)).toBe(false);
            } else expect(q.logicalKey).toBe(before[turn % lengths[pos]]);
            before.push(q.logicalKey);
            digests.add(q.contentDigest);
            if (turn === 0) {
              const copy = group[pos].generate(q.seed, q.variant);
              expect(copy.content).toBe(q.content);
              expect(verifyDraft(group[pos], copy).valid).toBe(true);
            }
          }
        }
      }, 60_000);

      it(`${label} · does not appear in unselected practice or inflate school coverage`, async () => {
        expect(group.every((f) => !f.fulfills.length)).toBe(true);
        const implicit = await generateExamStudy(
          { course, count: 1, seed: 0 },
          opts,
        );
        expect(implicit.questions).toHaveLength(0);
        const one = await generateExamStudy(recipe, opts);
        const replay = await generateExamStudy(one.recipe, opts);
        expect(one.digest).toBe(replay.digest);
        for (const level of ["심화중", "심화상"] as const) {
          const wanted = group.filter((f) =>
            f.difficulties.includes(level),
          ).length;
          expect(wanted).toBeGreaterThanOrEqual(1);
          const out = await generateExamStudy(
            { ...recipe, difficulty: level, count: wanted },
            opts,
          );
          expect(out.questions).toHaveLength(wanted);
          expect(out.questions.every((q) => q.difficulty === level)).toBe(true);
        }
      });
    }
  }
});
