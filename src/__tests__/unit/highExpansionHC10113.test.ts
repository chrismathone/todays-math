// @vitest-environment node
/**
 * HC10113 여러 가지 인수분해 2 — 확장 판(`common1/x13.ts` · `x13extra.ts`)의 차시 시험.
 * 공통 검사(검산 · 변조 · 겹침 · 상한 · 표기)는 `highExpansion.test.ts`가 모든 차시에 돌린다. 여기서는 이 차시의
 * 칸별 문항 수, 깨진 조사 · 어미, 해설의 개수 합, 뒤 차시 도구가 없음을 지킨다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";

const LESSON = "HC10113";
const sizeOf = (f: ReturnType<typeof highItemFamilies>[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const drafts = (fs: ReturnType<typeof highItemFamilies>) =>
  fs
    .filter((f) => f.high.lesson === LESSON)
    .map((f) => ({
      f,
      items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
    }));
const v1 = drafts(highItemFamilies());
const wide = drafts(highExpansionFamilies());
/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const CELLS = {
  "기본 객관식": 28,
  "기본 단답형": 28,
  "기본 서술형": 28,
  "응용 객관식": 26,
  "응용 단답형": 28,
  "응용 서술형": 28,
  "심화하 객관식": 19,
  "심화하 단답형": 19,
  "심화하 서술형": 19,
  "심화중 객관식": 24,
  "심화중 단답형": 20,
  "심화중 서술형": 15,
  "심화상 객관식": 10,
  "심화상 단답형": 19,
  "심화상 서술형": 20,
};
const textOf = (
  f: (typeof wide)[number]["f"],
  d: (typeof wide)[number]["items"][number],
  v: number,
) => {
  const note = [...f.high.notes.values()][v];
  return [
    d.content,
    d.answer,
    d.solution,
    JSON.stringify(d.rubric ?? ""),
    ...(note?.distractors ?? []),
  ].join("\n");
};

describe("HC10113 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });
  it("깨진 조사 · 어미가 없다(«방향를», «두 점이다이므로», «없다로 답했다» 꼴)", () => {
    const bad: string[] = [];
    // 받침 없는 글자 뒤의 «을 · 은 · 이» 대신 «를 · 는 · 가»가 붙은 것과 그 반대, 어미가 겹친 것
    const broken =
      /[가-힣](?:이다|다)(?:이므로|이고|이며)|없다로|있다로|이다로|\$\$|를를|을를|를을|은는|는은/;
    const josa = /([가-힣])(를|을)(?=[\s.,])/g;
    const hasCoda = (ch: string) => (ch.charCodeAt(0) - 0xac00) % 28 !== 0;
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v);
        const hit = broken.exec(text);
        if (hit)
          bad.push(
            `${f.id} ${v + 1}: ${text.slice(Math.max(0, hit.index - 20), hit.index + 20)}`,
          );
        for (const m of text.replace(/\$[^$]*\$/g, " ").matchAll(josa)) {
          const [, ch, j] = m;
          if ((j === "를") === hasCoda(ch))
            bad.push(`${f.id} ${v + 1}: ${ch}${j}`);
        }
      }
    expect(bad).toEqual([]);
  });
  it("개수를 묻는 새 구조는 해설에 늘어놓은 것의 수가 답과 같다", () => {
    const bad: string[] = [];
    let seen = 0;
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const answer = Number(/-?\d+/.exec(d.answer)?.[0]);
        let listed: number | undefined;
        if (f.id.endsWith("integers-making-a-polynomial-quotient-integer"))
          listed = (
            /알맞은 정수는 (.+?)이고 개수는/
              .exec(d.solution)?.[1]
              .match(/\$-?\d+\$/g) ?? []
          ).length;
        if (f.id.endsWith("constants-splitting-into-three-linear-factors"))
          listed = (d.solution.match(/에서 \$k=-?\d+\$/g) ?? []).length;
        if (f.id.endsWith("natural-pairs-of-xy-plus-linear"))
          listed = Number(/모두 \$(\d+)\$개/.exec(d.solution)?.[1] ?? -1);
        if (listed === undefined) continue;
        seen++;
        const want = f.id.endsWith("natural-pairs-of-xy-plus-linear")
          ? (d.answer.match(/\$\(\d+, \d+\)\$/g) ?? []).length
          : answer;
        if (listed !== want) bad.push(`${f.id} ${v + 1}: ${listed} ≠ ${want}`);
      }
    expect(seen).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });
  it("뒤 차시의 도구(근의 공식 · 판별식 · 허수)를 해설과 채점 기준에 쓰지 않는다", () => {
    const bad: string[] = [];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v);
        if (/근의 공식|판별식|허수|\\sqrt\{-|b\^2-4ac/.test(text))
          bad.push(`${f.id} ${v + 1}`);
      }
    expect(bad).toEqual([]);
  });
});
