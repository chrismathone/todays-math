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
  "응용 서술형": 22,
  "심화하 객관식": 19,
  "심화하 단답형": 23,
  "심화하 서술형": 17,
  "심화중 객관식": 20,
  "심화중 단답형": 11,
  "심화중 서술형": 15,
  "심화상 객관식": 10,
  "심화상 단답형": 19,
  "심화상 서술형": 18,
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
  it("검토(2026-12-24)가 찾은 흠이 다시 나지 않는다", () => {
    const rules: [string, RegExp][] = [
      ["답이 0개인 조건(«짝은 이고»)", /짝은 이고|짝은 \$?\s*\$?이다/],
      [
        "계수의 합이 0인 대칭 사차식의 «(x+1/x)»",
        /\\dfrac\{1\}\{x\^2\}\\left\(x\+/,
      ],
      ["계수의 합이 0인 대칭 사차식의 «t²-2t»", /괄호 안의 식은 \$t\^2-2t/],
      ["합이 0일 때의 «0-2t»", /0-2t/],
      // 해설의 식에서만 본다(오답 설명의 «-1×(-1)로 계산했다»는 그 잘못을 적은 것이다).
      [
        "계수 1을 곱한 표기(«-1×(-2)²»)",
        /(?:\^\d+|\))[+-]1\\times |=[+-]?1\\times \(/,
      ],
      ["값이 하나인데 «차례로»", /의 값은 차례로 \$[^$]*\$이므로/],
      ["값이 하나인데 «이 가운데 … 없다»", /이 가운데 소수인 것은 없다/],
      ["되풀이한 «다른 인수는»", /다른 인수는 \$/],
      ["쓰이지 않는 «a<b<c»(세 수의 곱 유형)", /\(\$a<b<c\$\)가 \$a\+b\+c=/],
      ["괄호 없는 음수의 제곱(«-4^2/2»)", /\\dfrac\{-\d+\^2\}/],
      ["«두 인수의 차에서 0을 뺀»", /차에서 \$0\$을 뺀/],
      [
        "까닭 없는 부등식의 해(«이 부등식을 만족시키는 정수는»)",
        /이 부등식을 만족시키는 정수는/,
      ],
      [
        "만점과 같은 부분 점수(«…바르게 구했다»)",
        /"condition":"[^"]*(바르게 구했다|바르게 인수분해했다|빠짐없이 골랐다|하나가 \$1\$이어야 함을 밝혔다|알맞은 \$n\$을 골랐다)\."/,
      ],
    ];
    const bad: string[] = [];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v);
        for (const [name, re] of rules)
          if (re.test(name.startsWith("계수 1") ? d.solution : text))
            bad.push(`${f.id} ${v + 1}: ${name}`);
      }
    expect(bad).toEqual([]);
  });
  it("검토로 뺀 유형은 늘리지 않고, 세 수의 식은 정수가 아닌 세 수만 쓴다", () => {
    const ids = wide.map(({ f }) => f.id);
    expect(
      ids.some((id) => id.endsWith("reciprocal-quartic-with-a-square-factor")),
    ).toBe(false);
    expect(
      ids.some((id) => id.includes("primes-of-a-palindromic-number")),
    ).toBe(false);
    const cube = wide.find(({ f }) =>
      f.id.endsWith("cube-cycle-from-gaps-and-sum"),
    )!;
    for (const d of cube.items) {
      const [p, q, s] = (
        /a-b=(-?\d+)\$, \$b-c=(-?\d+)\$, \$a\+b\+c=(-?\d+)/.exec(d.content) ??
        []
      )
        .slice(1)
        .map(Number);
      expect((((s - p - 2 * q) % 3) + 3) % 3).not.toBe(0);
    }
  });
  it("재검토(12-24)의 흠이 다시 나지 않는다", () => {
    const bad: string[] = [];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v);
        // 149: 오른쪽이 음수인데 까닭을 «홀수»로 댔다.
        if (/\\le -\d+\$인데 \$2n[+-]\d+\$는 홀수/.test(text))
          bad.push(`${f.id} ${v + 1}: 음수 쪽의 까닭이 홀수`);
        // 96 · 100: 일차항이 없는 이차식의 «x^2+3=x^2+3».
        if (/\$x\^2\+(\d+)=x\^2\+\1\$/.test(text))
          bad.push(`${f.id} ${v + 1}: 깨진 완전제곱 꼴`);
        if (/어느 것도 나머지 둘의 합보다 작아야/.test(text))
          bad.push(`${f.id} ${v + 1}: 어긋난 문장`);
        // 41~45 · 123~125: 부분 점수가 만점의 내용과 같았다.
        if (
          /"제곱의 차를 인수분해하였다\."|"몫을 다시 인수분해하였다\."/.test(
            text,
          )
        )
          bad.push(`${f.id} ${v + 1}: 빠진 것을 적지 않은 부분 점수`);
      }
    expect(bad).toEqual([]);
    // 119~122: 세 수를 좁히는 까닭이 있고, 범위가 거르는 짝이 문항마다 있다.
    const three = wide.find(({ f }) =>
      f.id.endsWith("product-of-three-from-sum-and-pair-sums"),
    )!;
    expect(three.items.length).toBe(4);
    for (const d of three.items) {
      expect(d.solution).toMatch(/이하의 자연수이다/);
      expect(d.solution).toMatch(/보다 커서 맞지 않는다/);
    }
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
