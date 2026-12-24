// @vitest-environment node
/**
 * HC10223(일차부등식 · 연립일차부등식) 확장 판(`inequalities/x223.ts` · `inequalities/x223extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고, 여기서는 이 차시의
 * 칸 수 · 정답 자리 · 오답을 그 설명대로 다시 계산한 것 · 새 구조의 답을 수를 넣어 다시 센 것 · 해설의 셈 · 깨진
 * 조사를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";
import { badDoubles } from "./doubleOrder";

const LESSON = "HC10223";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof wide)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const drafts = (fs: typeof wide) =>
  fs.map((f) => ({
    f,
    items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
  }));
const xDrafts = drafts(wide);
const v1Drafts = drafts(v1);
const spec = (key: string): HighSpec =>
  wide.find((f) => f.id.endsWith(`-${key}`))!.high.spec;
const rows = (key: string) =>
  spec(key).args.map((a) => ({
    a: a as unknown[],
    m: spec(key).make(...(a as never[])),
  }));
const num = (v: unknown) => Number(String(v).replaceAll("$", ""));

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-p-20261224.md)의 표도 고친다. */
const HC10223_CELLS = {
  "기본 객관식": 15,
  "기본 단답형": 20,
  "기본 서술형": 15,
  "응용 객관식": 24,
  "응용 단답형": 23,
  "응용 서술형": 17,
  "심화하 객관식": 15,
  "심화하 단답형": 20,
  "심화하 서술형": 18,
  "심화중 객관식": 15,
  "심화중 단답형": 24,
  "심화중 서술형": 20,
  "심화상 객관식": 16,
  "심화상 단답형": 24,
  "심화상 서술형": 16,
};

/** 해의 글 «x<-\dfrac{1}{4}»을 부등호와 끝값으로 */
function ray(text: string): [string, number] {
  const m =
    /^\$x(<|>|\\le |\\ge )(-?)(?:\\dfrac\{(\d+)\}\{(\d+)\}|(\d+))\$$/.exec(
      text,
    );
  if (!m) throw Error(`해의 글이 아닙니다: ${text}`);
  const v = m[5] !== undefined ? Number(m[5]) : Number(m[3]) / Number(m[4]);
  return [m[1].trim(), m[2] ? -v : v];
}
const flipRel = (r: string) =>
  ({ "<": ">", ">": "<", "\\le": "\\ge", "\\ge": "\\le" })[r]!;
const toggleRel = (r: string) =>
  ({ "<": "\\le", "\\le": "<", ">": "\\ge", "\\ge": ">" })[r]!;
const RELMAP: Record<string, string> = {
  "<": "<",
  ">": ">",
  "\\le": "\\le",
  "\\ge": "\\ge",
};

describe("HC10223 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10223_CELLS);
  });

  it("겹부등식의 왼쪽 끝이 오른쪽 끝보다 크지 않다(늘린 문항 · 공개한 문항, 발문 · 해설 · 보기 · 채점 기준 — 2026-12-24 검토 공통 결정 나)", () => {
    const bad: string[] = [];
    for (const { f, items } of [...xDrafts, ...v1Drafts])
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          JSON.stringify(d).replace(/\\\\/g, "\\"),
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const b of badDoubles(text)) bad.push(`${f.id} ${v + 1} ${b}`);
      }
    expect(bad).toEqual([]);
  });

  it("객관식 한 유형에서 한 정답 번호가 삼분의 일을 넘지 않는다(공개한 판과 합쳐)", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식") continue;
      const base = v1Drafts.find((d) => d.f.id === f.high.base);
      const all = [...items, ...(base?.items ?? [])];
      const seats = new Map<string, number>();
      for (const d of all) seats.set(d.answer, (seats.get(d.answer) ?? 0) + 1);
      for (const [s, c] of seats)
        if (c > Math.ceil(all.length / 3))
          bad.push(`${f.id} ${s} ${c}/${all.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("깨진 조사 · 어미, 1로 나누기 · 1을 곱하기, 같은 식의 되풀이, 0에서 빼는 셈이 없다", () => {
    const broken = [
      /이이\s/,
      /이다이므로/,
      /없다로/,
      /있다로/,
      /방향를/,
      /(을|를)(을|를)\s/,
      /가가\s/,
      /\$(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
      /계수이 /,
      /[a-z]이 (양수|음수)/,
      /\$1\$로 나누면/,
      /\$1\$을 곱하면/,
      /\\dfrac\{[^}]*\}\{1\}/,
      /(-?\d*[a-z])=\1=\1/,
      /\+-|\+ -|-\+/,
      /[^0-9]1x/,
      /\$0-/,
      /=0-\(/,
      /\(-[a-z]\)x/,
    ];
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.solution,
          JSON.stringify(d.rubric ?? ""),
          note?.branch ?? "",
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const re of broken)
          if (re.test(text)) bad.push(`${f.id} ${v + 1} ${re}`);
      }
    expect(bad).toEqual([]);
  });

  it("해설에 쓴 정수의 개수 셈(끝-처음+1)은 맞게 계산되어 있다", () => {
    const bad: string[] = [];
    let seen = 0;
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        for (const m of d.solution.matchAll(
          /\$(-?\d+)-\(?(-?\d+)\)?\+1=(\d+)\$/g,
        )) {
          seen++;
          if (Number(m[1]) - Number(m[2]) + 1 !== Number(m[3]))
            bad.push(`${f.id} ${v + 1} ${m[0]}`);
        }
        for (const m of d.solution.matchAll(/\$(\d+)\+1=(\d+)\$/g)) {
          seen++;
          if (Number(m[1]) + 1 !== Number(m[2]))
            bad.push(`${f.id} ${v + 1} ${m[0]}`);
        }
      }
    expect(seen).toBeGreaterThan(10);
    expect(bad).toEqual([]);
  });

  it("상수항을 잘못 본 풀이: 오답의 해는 그 설명대로 다시 푼 해이다", () => {
    const list = rows("misread-constant-solution");
    expect(list.length).toBeGreaterThan(0);
    for (const { a, m } of list) {
      const [, tt, b, rel, e, d] = a as [
        number,
        number,
        number,
        string,
        number,
        number,
      ];
      const solRel = tt > 0 ? rel : flipRel(rel);
      const [ar, av] = ray(m.answer);
      expect([ar, av]).toEqual([RELMAP[solRel], (d - b) / tt]);
      const rules: [RegExp, [string, number]][] = [
        [/그대로 답했다/, [solRel, e]],
        [/부등호의 방향을 바꾸(었|지 않았)다/, [flipRel(solRel), (d - b) / tt]],
        [/등호가 성립하는지를 반대로/, [toggleRel(solRel), (d - b) / tt]],
        [/좌변의 상수항을 이항하면서/, [solRel, (d + b) / tt]],
        [/부호를 반대로 구해/, [-tt > 0 ? rel : flipRel(rel), (d - b) / -tt]],
      ];
      for (const [v, why] of m.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(String(why)));
        expect(rule, String(why)).toBeDefined();
        const [r, x] = ray(String(v));
        expect(r).toBe(rule![1][0]);
        expect(x).toBeCloseTo(rule![1][1], 9);
        expect(String(v)).not.toBe(m.answer);
      }
    }
  });

  it("식의 범위를 거꾸로 옮기는 문항: 수를 넣어 센 정수의 개수가 정답이다", () => {
    for (const { a, m } of rows("expression-range-inverse")) {
      const [lo, loIn, hi, hiIn, p, q, r, c] = a as [
        number,
        boolean,
        number,
        boolean,
        number,
        number,
        number,
        number,
      ];
      const ok = (v: number) =>
        (loIn ? lo <= v : lo < v) && (hiIn ? v <= hi : v < hi);
      const got = new Set<number>();
      // rx+c=k(정수) 가 되는 x를 직접 구해 px+q의 조건을 넣어 본다.
      for (let k = -60; k <= 60; k++) if (ok((p * (k - c)) / r + q)) got.add(k);
      expect(num(m.answer)).toBe(got.size);
    }
  });

  it("관계식으로 한 문자를 지우는 문항: 수를 넣어 센 정수의 개수가 정답이다", () => {
    for (const { a, m } of rows("substitution-range-count")) {
      const [s, x0, xIn, y0, yIn, al, be] = a as [
        number,
        number,
        boolean,
        number,
        boolean,
        number,
        number,
      ];
      const got = new Set<number>();
      // αx+β(s-x)=k 인 x를 구해 두 조건을 넣어 본다.
      for (let k = -80; k <= 80; k++) {
        const x = (k - be * s) / (al - be);
        const y = s - x;
        if ((xIn ? x >= x0 : x > x0) && (yIn ? y >= y0 : y > y0)) got.add(k);
      }
      expect(num(m.answer)).toBe(got.size);
    }
  });

  it("해가 같은 두 부등식: 구한 a를 넣으면 두 부등식이 같은 x에서 참이고, a를 1 바꾸면 달라진다", () => {
    const holds = (l: number, r: string, rr: number) =>
      r === "<"
        ? l < rr
        : r === ">"
          ? l > rr
          : r === "\\le"
            ? l <= rr
            : l >= rr;
    for (const { m } of rows("same-solution-constant")) {
      const a = num(m.answer);
      const [T1, T2] = m.slots.map(String);
      const parse = (T: string, av: number) => {
        const [L, R] = T.split(/\\ge |\\le |<|>/);
        const rel = T.slice(L.length, T.length - R.length).trim();
        const val = (side: string, x: number) =>
          Function(
            "x",
            "a",
            `return ${side.replace(/(\d)([xa])/g, "$1*$2").replace(/([xa])([xa])/g, "$1*$2")};`,
          )(x, av) as number;
        return (x: number) => holds(val(L, x), rel, val(R, x));
      };
      const xs = Array.from({ length: 481 }, (_, i) => -12 + i / 20);
      const same = (av: number) =>
        xs.every((x) => parse(T1, av)(x) === parse(T2, av)(x));
      expect(same(a), `${T1} ${T2} a=${a}`).toBe(true);
      expect(same(a + 1)).toBe(false);
      expect(same(a - 1)).toBe(false);
    }
  });
});
