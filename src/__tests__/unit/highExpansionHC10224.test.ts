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

  it("자연수 순서쌍: a, b를 하나씩 넣어 센 개수가 정답이고, 오답은 그 설명대로 센 값이다", () => {
    // 2026-12-24 검토 120 ~ 123: integer-set-two-letters~2 와 한 갈래라 내지 않는다(x224extra.ts 의 count 0).
    const list = rows("natural-pairs-integer-set");
    expect(list.length).toBe(0);
    for (const { a, m } of list) {
      const [p, c1, in1, q, c2, in2, lo, hi] = a as [
        number,
        number,
        boolean,
        number,
        number,
        boolean,
        number,
        number,
      ];
      /** 정수인 해가 lo~hi 뿐인 (a, b)의 수. 끝의 등호 · 자연수 · 계수를 바꾸어 오답의 설명을 따른다. */
      const count = (opt: {
        all?: boolean;
        none?: boolean;
        allA?: boolean;
        noneB?: boolean;
        whole?: boolean;
        unit?: boolean;
        sum?: boolean;
      }) => {
        const P = opt.unit ? 1 : p;
        const Q = opt.unit ? 1 : q;
        const from = opt.whole ? -100 : 1;
        // 첫째: Px-a (rel) c1 의 해의 가장 작은 정수가 lo. 끝점 (a+c1)/P 가 정수일 때의 판단만 바꾼다.
        const okA = (av: number) => {
          const e = (av + c1) / P;
          const isInt = Number.isInteger(e);
          if (isInt && (opt.all || opt.allA || opt.none))
            return opt.all || opt.allA ? e === lo - 1 || e === lo : false;
          const inHere = (x: number) =>
            in1 ? P * x - av >= c1 : P * x - av > c1;
          return inHere(lo) && !inHere(lo - 1);
        };
        const okB = (bv: number) => {
          const e = (bv + c2) / Q;
          const isInt = Number.isInteger(e);
          if (isInt && (opt.all || opt.none || opt.noneB))
            return opt.all ? e === hi || e === hi + 1 : false;
          const inHere = (x: number) =>
            in2 ? Q * x - bv <= c2 : Q * x - bv < c2;
          return inHere(hi) && !inHere(hi + 1);
        };
        let A = 0;
        let B = 0;
        for (let v = from; v <= 100; v++) {
          if (okA(v)) A++;
          if (okB(v)) B++;
        }
        return opt.sum ? A + B : A * B;
      };
      expect(num(m.answer)).toBe(count({}));
      const rules: [RegExp, Parameters<typeof count>[0]][] = [
        // 한쪽만의 잘못을 먼저 본다(«양 끝을 모두 넣어»가 함께 맞는다).
        [/\$a\$의 범위에서만 양 끝을 모두 넣어/, { allA: true }],
        [/\$b\$의 범위에서만 양 끝을 모두 빼고/, { noneB: true }],
        [/양 끝을 모두 넣어/, { all: true }],
        [/양 끝을 모두 빼고/, { none: true }],
        [/자연수라는 조건을 빠뜨리고/, { whole: true }],
        [/합으로 구했다/, { sum: true }],
        [/계수로 나누는 것을 빠뜨려/, { unit: true }],
      ];
      for (const [v, why] of m.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(String(why)));
        expect(rule, String(why)).toBeDefined();
        expect(num(v), String(why)).toBe(count(rule![1]));
        expect(String(v)).not.toBe(m.answer);
      }
    }
  });
});
