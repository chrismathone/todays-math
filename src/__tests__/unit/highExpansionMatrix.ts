/**
 * 행렬 차시(HC10401 · HC10402) 확장 판에서 차시마다 따로 지킬 것. 검산 · 변조 · 겹침 · 상한 · 표기의 공통 검사는
 * `highExpansion.test.ts`가 차시마다 돌린다. 시험 파일(`highExpansionHC10401.test.ts` 등)이 이 함수를 부른다.
 */
import { describe, expect, it } from "vitest";
import { HIGH_EXPANSIONS, highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";

type Fam = ReturnType<typeof highItemFamilies>[number];
const sizeOf = (f: Fam) => (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0);

export function matrixLessonChecks(
  lesson: string,
  /** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
  cells: Readonly<Record<string, number>>,
  /** 뒤 차시의 도구를 찾는 함수와 그 이름. 찾은 글을 돌려준다. */
  later: { name: string; find: (text: string) => string | undefined },
  /** 서술형 채점 기준을 몇 줄 이상 보아야 하는가 */
  rubricRows = 1,
) {
  const drafts = (fs: readonly Fam[]) =>
    fs
      .filter((f) => f.high.lesson === lesson)
      .map((f) => ({ f, items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)) }));
  const v1 = drafts(highItemFamilies());
  const own = drafts(highExpansionFamilies());
  const x = HIGH_EXPANSIONS.find((e) => e.lesson === lesson)!;
  /** 글 전체(발문 · 정답 · 해설 · 채점 기준 · 오답 설명) */
  const textOf = (f: Fam, d: ReturnType<Fam["generate"]>, v: number) =>
    [
      d.content,
      d.answer,
      d.solution,
      JSON.stringify(d.rubric ?? ""),
      ...([...f.high.notes.values()][v]?.distractors ?? []),
    ].join("\n");

  describe(`${lesson} 확장 판`, () => {
    it("칸마다의 문항 수는 보고서의 표와 같다", () => {
      const got = new Map<string, number>();
      for (const { f, items } of [...v1, ...own]) {
        const k = `${f.difficulties[0]} ${f.formats[0]}`;
        got.set(k, (got.get(k) ?? 0) + items.length);
      }
      expect(Object.fromEntries(got)).toEqual(cells);
    });
    it("유형마다 열 문항 이하이고, 다섯을 넘는 유형은 갈래가 셋 이상이다(총괄 기준 2026-12-24)", () => {
      expect(own.length).toBeGreaterThan(0);
      for (const { f, items } of own) {
        expect(items.length, f.id).toBeLessThanOrEqual(10);
        if (items.length > 5) {
          const branches = new Set([...f.high.notes.values()].map((n) => n.branch));
          expect(branches.size, f.id).toBeGreaterThanOrEqual(3);
        }
      }
    });
    it("깨진 조사 · 어미가 없다", () => {
      const broken = /방향를|다이므로|없다로 답|다로 답했|을을|를를|은은|는는|이다이다|[이가]이다\.|\$[을를]\$/;
      for (const { f, items } of own)
        items.forEach((d, v) => expect(broken.exec(textOf(f, d, v))?.[0], `${f.id} #${v}`).toBeUndefined());
    });
    it("식이 통째로 빠진 자리(«$=0$», 빈 수식)가 없다(검토 HC10402 46 — 공개한 문항도 본다)", () => {
      const hole = /\$=|\$\$/;
      for (const { f, items } of [...v1, ...own])
        items.forEach((d, v) => expect(hole.exec(textOf(f, d, v))?.[0], `${f.id} #${v}`).toBeUndefined());
    });
    it(`뒤 차시의 도구(${later.name})를 쓰지 않는다`, () => {
      for (const { f, items } of own)
        items.forEach((d, v) => expect(later.find(textOf(f, d, v)), `${f.id} #${v}`).toBeUndefined());
    });
    it("객관식 정답 번호는 유형 안에서(공개한 문항 포함) 한 번호가 셋 중 하나를 넘지 않는다", () => {
      for (const { f, items } of own) {
        if (f.formats[0] !== "객관식") continue;
        const base = v1.find((b) => b.f.id === f.high.base)?.items ?? [];
        const all = [...base, ...items];
        const count = new Map<string, number>();
        for (const d of all) count.set(d.answer, (count.get(d.answer) ?? 0) + 1);
        expect(Math.max(...count.values()), `${f.id} ${all.map((d) => d.answer).join("")}`).toBeLessThanOrEqual(
          Math.ceil(all.length / 3),
        );
      }
    });
    it("오답 설명대로 다시 계산한 값이 보기의 값이다(audit가 있는 유형 모두)", () => {
      for (const { f } of own) {
        const key = f.high.spec.key.replace(/~2$/, "");
        const m = x.more[key] ?? x.extra.find((s) => s.key === key)?.more;
        if (!m?.audit) continue;
        for (const args of f.high.spec.args)
          expect((m.audit as (...a: unknown[]) => unknown)(...args), `${f.id} ${JSON.stringify(args)}`).toBe(false);
      }
    });
    it("서술형 채점의 부분 점수는 만점 줄과 다르고, 대안 · 오류는 부분 점수의 조건과 다르다", () => {
      type Row = {
        role?: string;
        alternatives?: string[];
        errors?: string[];
        scoring?: { full?: string; partial?: { condition?: string }[] };
      };
      let seen = 0;
      for (const { f, items } of own) {
        if (f.formats[0] !== "서술형") continue;
        for (const d of items) {
          const rows = ((d.rubric as { criteria?: Row[] } | undefined)?.criteria ?? []).filter(
            (r) => r.role === "method",
          );
          for (const r of rows) {
            seen++;
            const parts = (r.scoring?.partial ?? []).map((p) => p.condition);
            for (const p of parts) expect(p, f.id).not.toBe(r.scoring?.full);
            for (const a of r.alternatives ?? []) expect(parts, f.id).not.toContain(a);
            for (const e of r.errors ?? []) {
              expect(parts, f.id).not.toContain(e);
              expect(e, f.id).not.toBe(r.scoring?.full);
            }
          }
        }
      }
      expect(seen).toBeGreaterThanOrEqual(rubricRows);
    });
  });
}

/** 글의 수식 조각마다 `test`로 찾는다. 찾은 조각을 돌려준다. */
export const inMath = (test: RegExp) => (text: string) => {
  for (const [, m] of text.matchAll(/\$([^$]+)\$/g)) {
    const hit = test.exec(m);
    if (hit) return `${hit[0]} ← ${m}`;
  }
  return undefined;
};
