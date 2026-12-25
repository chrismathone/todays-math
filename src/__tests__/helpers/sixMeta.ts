/**
 * 공통수학1 여섯 단원 보강(2026-12-26) 시험의 공통 검사 — 싣는 수 · 수식 밖 TeX · 해설 등식 · 정답의 크기 순위.
 * 값 검산(발문에서 다시 풀기)은 단원마다 `gap2Six*.test.ts` 에 따로 있다.
 */
import { describe, expect, it } from "vitest";

import type { Candidate } from "@/lib/engine/gapCatalog";
import { collectDistinctVariants } from "@/lib/engine/variants";
import { generateHighGapProblem } from "@/lib/high/gap";
import type { GapBody } from "@/lib/high/gap/shared";
import type { HighTypeEntry } from "@/lib/high/types";
import { describeGapPages, type GapProblem } from "./gapPage";
import { latexValue } from "./latexValue";
import { checkSolutionEquations } from "./solutionEquations";
import { strayTex } from "./strayTex";

type Plan = {
  seedBase: number;
  targets: { typeKeys: string[]; variants: number }[];
};
type Cat = { catalog: () => { items: readonly Candidate<GapBody>[] } };

export const valOf = (t: string) => latexValue(t.replace(/\$/g, "").trim());

export function sixPlanned(
  entries: readonly HighTypeEntry[],
  plan: Plan,
  id: string,
): GapProblem[] {
  const e = entries.find((x) => x.rpmType === id)!;
  const t = plan.targets.find((x) => x.typeKeys.includes(e.key))!;
  return collectDistinctVariants(
    (v) => generateHighGapProblem(e.key, plan.seedBase, v),
    t.variants,
  );
}

export function describeSixMeta(
  name: string,
  entries: readonly HighTypeEntry[],
  plan: Plan,
  cats: Readonly<Record<string, Cat>>,
  /** 객관식이 없는(단답형만) 유형 */
  shortOnly: readonly string[] = [],
) {
  const ids = Object.keys(cats);
  describeGapPages(
    name,
    entries,
    ids,
    Object.fromEntries(
      ids.map((id) => [id, Math.ceil(cats[id]!.catalog().items.length * 0.8)]),
    ),
  );
  describe(`${name} — 싣는 수 · 지면 · 해설`, () => {
    it.each(ids)("%s — 목록의 수 = 계획의 수 ≤ 12", (id) => {
      const n = cats[id]!.catalog().items.length;
      const e = entries.find((x) => x.rpmType === id)!;
      const t = plan.targets.find((x) => x.typeKeys.includes(e.key))!;
      expect(n).toBeLessThanOrEqual(12);
      expect(t.variants).toBe(n);
      expect(sixPlanned(entries, plan, id).length).toBe(n);
    });
    it.each(ids)("%s — 수식 밖 TeX 없음 · 해설 등식이 참", (id) => {
      for (const p of sixPlanned(entries, plan, id)) {
        for (const t of [
          p.content,
          p.answer,
          p.solution,
          ...(p.distractors ?? []),
        ])
          expect(strayTex(t), t).toEqual([]);
        const r = checkSolutionEquations(p.solution, p.answer, p.content);
        expect(r.false, p.solution).toEqual([]);
      }
    });
    it.each(ids)("%s — 객관식이면 정답의 크기 순위가 꼴마다 갈린다", (id) => {
      const items = cats[id]!.catalog().items;
      if (shortOnly.includes(id)) {
        for (const c of items) expect(c.body.distractors ?? []).toEqual([]);
        return;
      }
      const byTag = new Map<string, number[]>();
      for (const c of items) {
        const vals = [c.body.answer, ...(c.body.distractors ?? [])].map(valOf);
        const rank = vals.filter((v) => v < vals[0]!).length;
        byTag.set(c.tag, [...(byTag.get(c.tag) ?? []), rank]);
      }
      for (const [tag, ranks] of byTag) {
        const most = Math.max(
          ...[0, 1, 2, 3, 4].map((r) => ranks.filter((x) => x === r).length),
        );
        expect(most, `${tag}: ${ranks}`).toBeLessThanOrEqual(
          Math.ceil(ranks.length / 2),
        );
      }
    });
  });
}
