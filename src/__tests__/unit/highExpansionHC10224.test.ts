// @vitest-environment node
/**
 * HC10224(연립일차부등식의 활용) 확장 판(`inequalities/x224.ts` · `inequalities/x224extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고, 여기서는 이 차시의
 * 칸 수 · 정답 자리 · 해설의 셈 · 깨진 조사 · 새 구조의 답과 오답을 수를 넣어 다시 센 것을 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";
import { badDoubles } from "./doubleOrder";

const LESSON = "HC10224";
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
const HC10224_CELLS = {
  "기본 객관식": 20,
  "기본 단답형": 20,
  "기본 서술형": 20,
  "응용 객관식": 20,
  "응용 단답형": 24,
  "응용 서술형": 18,
  "심화하 객관식": 15,
  "심화하 단답형": 20,
  "심화하 서술형": 15,
  "심화중 객관식": 16,
  "심화중 단답형": 17,
  "심화중 서술형": 15,
  "심화상 객관식": 15,
  "심화상 단답형": 20,
  "심화상 서술형": 15,
};

describe("HC10224 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10224_CELLS);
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
      /\$1\$로 나누면/,
      /\$1\$을 곱하면/,
      /\\dfrac\{[^}]*\}\{1\}/,
      /(-?\d*[a-z])=\1=\1/,
      /\+-|\+ -|-\+/,
      /[^0-9]1x/,
      /\$0-/,
      /=0-\(/,
      /\(-[a-z]\)x/,
      /(\$[^$]+\$)이므로 \1/,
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
    expect(seen).toBeGreaterThan(5);
    expect(bad).toEqual([]);
  });

  // 아래 둘은 2026-12-24 재검토(37⑤ · 39④ · 103)의 시험이다. 부등식 [x, l, c, rel, X, C]는
  // x·x + l·a + c (rel) X·x + C 이고, 정수 x를 하나씩 넣어 센다(제품의 풀이 함수를 쓰지 않는다).
  type L = [number, number, number, string, number, number];
  /** a = an/ad (ad > 0)일 때 x = v 가 부등식을 만족시키는가. 양변에 ad 를 곱해 정수로 견준다. */
  const holdsAt = ([x, l, c, rel, X, C]: L, v: number, an: number, ad = 1) => {
    const [lhs, rhs] = [(x * v + c) * ad + l * an, (X * v + C) * ad];
    return rel === "<"
      ? lhs < rhs
      : rel === ">"
        ? lhs > rhs
        : rel === "\\le"
          ? lhs <= rhs
          : lhs >= rhs;
  };
  /** 정수인 해. 끝없이 이어지면 null */
  const intsAt = (A: L, B: L, an: number, ad = 1) => {
    const xs: number[] = [];
    for (let v = -300; v <= 300; v++)
      if (holdsAt(A, v, an, ad) && holdsAt(B, v, an, ad)) xs.push(v);
    return xs.length && (xs[0] === -300 || xs.at(-1) === 300) ? null : xs;
  };
  const flipEq = ([x, l, c, rel, X, C]: L): L => [
    x,
    l,
    c,
    { "<": "\\le", "\\le": "<", ">": "\\ge", "\\ge": ">" }[rel]!,
    X,
    C,
  ];
  const picked = (key: string) => {
    const f = wide.find((w) => w.id.endsWith(`-${key}~2`))!;
    const notes = [...f.high.notes.values()];
    return f.high.spec.args.map((a, v) => ({
      a: a as unknown[],
      wrong: notes[v]?.distractors ?? [],
    }));
  };

  it("정수인 해의 개수(아래 끝에 문자): «두 끝을 모두 등호로» 오답의 까닭이 실제로 더해진 끝값과 같다(재검토 37⑤ · 39④)", () => {
    const list = picked("integer-count-lower-letter");
    expect(list.length).toBe(5);
    for (const { a, wrong } of list) {
      const [A, B, k] = a as [L, L, number];
      const text = wrong.find((w) => w.includes("두 끝을 모두 등호로 썼다"));
      expect(text, JSON.stringify(a)).toBeDefined();
      let top = -Infinity;
      for (let v = -100; v <= 100; v++) if (holdsAt(B, v, 0)) top = v;
      const want = new Set(Array.from({ length: k }, (_, i) => top - i));
      // 첫째 부등식의 끝점이 n 이 되는 a(분자, 분모)
      const letterAt = (n: number): [number, number] => {
        const num = A[4] * n + A[5] - A[0] * n - A[2];
        return A[1] < 0 ? [-num, -A[1]] : [num, A[1]];
      };
      // 두 끝을 모두 등호로 쓰면 끝점이 top-k 인 a 와 top-k+1 인 a 를 함께 넣는다. 그 가운데 정답이 아닌 하나가 잘못 더한 값이다.
      const added = [top - k, top - k + 1].filter(
        (n) => intsAt(A, B, ...letterAt(n))?.length !== k,
      );
      expect(added.length, JSON.stringify(a)).toBe(1);
      const n = added[0];
      const said = /해에 속해야 할 정수 \$(-?\d+)\$/.exec(text!);
      if (want.has(n)) expect(said?.[1], text).toBe(String(n));
      else {
        expect(said, text).toBeNull();
        expect(text).toContain("해에 속하지 않아야 할 정수와 같은 경우");
      }
    }
  });

  it("양 끝에 문자(정수 a의 합): 한 부등식의 등호를 거꾸로 따진 합은 정답과 다르다(끝점이 정수가 될 수 없는 부등식은 빼고 — 재검토 103)", () => {
    const list = picked("integer-letter-both-ends");
    expect(list.length).toBe(5);
    for (const { a } of list) {
      const [A, B, k] = a as [L, L, number];
      const sum = (P: L, Q: L) => {
        let s = 0;
        for (let v = -40; v <= 40; v++)
          if (intsAt(P, Q, v)?.length === k) s += v;
        return s;
      };
      const right = sum(A, B);
      // 끝점 x = (C - c - l·a)/(x - X) 이 정수가 되는 정수 a 가 있는가
      const meant = ([x, l, c, , X, C]: L) =>
        Array.from({ length: 81 }, (_, i) => i - 40).some(
          (v) => (C - c - l * v) % (x - X) === 0,
        );
      if (meant(A))
        expect(sum(flipEq(A), B), JSON.stringify(a)).not.toBe(right);
      if (meant(B))
        expect(sum(A, flipEq(B)), JSON.stringify(a)).not.toBe(right);
      expect(meant(A) || meant(B)).toBe(true);
    }
  });

  it("두 부등식 가운데 하나만: 정수를 하나씩 넣어 센 개수가 정답이다", () => {
    type C = [number, boolean, number, number, boolean, number];
    const holds = ([lo, in1, k, c, in2, hi]: C, x: number) => {
      const v = k * x + c;
      return (in1 ? lo <= v : lo < v) && (in2 ? v <= hi : v < hi);
    };
    const list = rows("only-one-of-two-integers");
    expect(list.length).toBeGreaterThan(0);
    for (const { a, m } of list) {
      const [one, two] = a as [C, C];
      let got = 0;
      for (let x = -60; x <= 60; x++)
        if (holds(one, x) !== holds(two, x)) got++;
      expect(num(m.answer)).toBe(got);
    }
  });
});
