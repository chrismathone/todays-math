/**
 * 연립이차방정식 차시(HC10219 ~ HC10221)의 확장 판에서 따로 지킬 것(확장 o). 검산 · 변조 · 겹침 · 상한 · 표기의
 * 공통 검사는 `highExpansion.test.ts`가 차시마다 돌린다. 시험 파일(`highExpansionO19.test.ts` 등)이 이 함수를 부른다.
 */
import { describe, expect, it } from "vitest";
import {
  HIGH_EXPANSIONS,
  highExpansionFamilies,
  highItemFamilies,
  publishedSame,
} from "@/lib/examStudy/families/high";

type Fam = ReturnType<typeof highItemFamilies>[number];
const sizeOf = (f: Fam) => (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0);

export function systemsLessonChecks(
  lesson: string,
  /** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
  cells: Readonly<Record<string, number>>,
  /** 뒤 차시의 도구 · 쓰지 않는 말을 찾는 식과 그 이름 */
  later: { name: string; pattern: RegExp },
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
    [d.content, d.answer, d.solution, JSON.stringify(d.rubric ?? ""), ...([...f.high.notes.values()][v]?.distractors ?? [])].join(
      "\n",
    );

  describe(`${lesson} 확장 판(연립이차방정식)`, () => {
    it("칸마다의 문항 수는 보고서의 표와 같다", () => {
      const got = new Map<string, number>();
      for (const { f, items } of [...v1, ...own]) {
        const k = `${f.difficulties[0]} ${f.formats[0]}`;
        got.set(k, (got.get(k) ?? 0) + items.length);
      }
      expect(Object.fromEntries([...got].sort())).toEqual(Object.fromEntries(Object.entries(cells).sort()));
    });
    it("늘린 유형 · 새 구조는 유형마다 다섯 문항 이하이다", () => {
      expect(own.length).toBeGreaterThan(0);
      for (const { f, items } of own) expect(items.length, f.id).toBeLessThanOrEqual(5);
    });
    it("깨진 조사 · 어미가 없다", () => {
      const broken = /방향를|다이므로|없다로 답|다로 답했|을을|를를|은은|는는|이다이다|\$[이가]이다|\$[을를]\$|(?<![0-9._])1[xyk]|\+-|\+ -|\(\)/;
      for (const { f, items } of own)
        items.forEach((d, v) => expect(broken.exec(textOf(f, d, v))?.[0], `${f.id} #${v}`).toBeUndefined());
    });
    it(`뒤 차시의 도구 · 쓰지 않는 말(${later.name})이 없다`, () => {
      for (const { f, items } of own)
        items.forEach((d, v) => expect(later.pattern.exec(textOf(f, d, v))?.[0], `${f.id} #${v}`).toBeUndefined());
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
    it("고른 조건의 «같은 수» 열쇠는 차시 안에서(공개한 문항 포함) 겹치지 않는다", () => {
      const seen = new Map<string, string>();
      for (const k of publishedSame(lesson)) seen.set(k, "공개");
      for (const { f } of own) {
        const key = f.high.spec.key.replace(/~2$/, "");
        const m = x.more[key] ?? x.extra.find((s) => s.key === key)?.more;
        if (!m?.same) continue;
        for (const args of f.high.spec.args)
          for (const k of (m.same as (...a: unknown[]) => string[])(...args)) {
            expect(k.startsWith("!"), `${f.id} ${JSON.stringify(args)} ${k}`).toBe(false);
            expect(seen.get(k), `${f.id} ${JSON.stringify(args)} ${k}`).toBeUndefined();
            seen.set(k, f.id);
          }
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
          const rows = ((d.rubric as { criteria?: Row[] } | undefined)?.criteria ?? []).filter((r) => r.role === "method");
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
      expect(seen).toBeGreaterThan(0);
    });
  });
}
