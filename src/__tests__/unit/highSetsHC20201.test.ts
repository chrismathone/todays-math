/**
 * HC20201 집합의 뜻과 표현 — 기본 · 응용 유형의 순수 함수(저작 쪽 `h20201.ts` · 검산 `h20201check.ts`).
 *
 * 바탕(spec.ts)이 올라오기 전의 시험이다: 저작 쪽의 답이 검산의 전수 풀이와 같은가, 오답이 그 잘못된 생각대로
 * 다시 계산한 값인가, 흔한 오류가 끝까지 이어져 다른 답이 되는가, 겹침 열쇠로 거른 뒤에 유형마다 열(또는 설계에
 * 적은 수) 문항과 갈래 셋이 서는가.
 */
import { describe, expect, it } from "vitest";
import {
  H20201_BASIC_APPLIED,
  SET_PHRASES,
  NOT_SET_PHRASES,
  absValuesSet,
  collectionIsASet,
  conditionToRosterExplain,
  errorA7,
  errorB5,
  integerQuotientSet,
  integerSolutionsRoster,
  membershipTrue,
  operationSetExplain,
  operationSetPick,
  opWrongs,
  OPS,
  powersOfIRoster,
  rootIsAnElement,
  rosterSumFromCondition,
  rosterToCondition,
  rulesB6,
  smallSet,
  targetB6,
  vennCells,
  vennReadTwo,
} from "@/lib/examStudy/families/high/common2/sets/h20201";
import {
  absSetSum,
  belongs,
  integerSolutions,
  opSum,
  otherRoot,
  powerSetSum,
  quotientRoster,
  readRule,
  readVenn,
  rosterExplain,
  rosterSum,
  sameRoster,
} from "@/lib/examStudy/families/high/common2/sets/h20201check";

/** 설계에 적은 문항 수(3절) — 열이 아닌 것만 */
const WANT: Record<string, number> = { "collection-is-a-set": 7, "powers-of-i-roster": 8 };
const add = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

describe("HC20201 기본 · 응용 — 순수 함수", () => {
  it("겹침 열쇠로 거른 뒤에도 유형마다 설계의 문항 수와 갈래 셋이 선다", () => {
    const short: string[] = [];
    for (const t of H20201_BASIC_APPLIED) {
      const all = (t.each as () => unknown[][])();
      const twins = new Map<string, unknown[]>();
      for (const a of all) {
        const k = (t.twin as (...x: unknown[]) => string)(...a);
        if (!twins.has(k)) twins.set(k, a);
      }
      const branches = new Set([...twins.values()].map((a) => (t.branch as (...x: unknown[]) => string)(...a)));
      const want = WANT[t.key] ?? 10;
      if (twins.size < want || branches.size < 3) short.push(`${t.key} ${twins.size}/${want} 갈래 ${branches.size}`);
    }
    expect(short).toEqual([]);
  });

  it("객관식은 서로 다르고 정답과 다른 오답 넷이 있다", () => {
    const bad: string[] = [];
    for (const t of H20201_BASIC_APPLIED) {
      if (!t.wrongs) continue;
      for (const a of (t.each as () => unknown[][])()) {
        const ans = String((t.answer as (...x: unknown[]) => unknown)(...a));
        const ws = (t.wrongs as (...x: unknown[]) => (readonly [unknown, string])[])(...a);
        const vs = ws.map(([v]) => String(v));
        if (ws.length < 4 || new Set(vs).size !== vs.length || vs.includes(ans)) bad.push(`${t.key} ${a}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("collection-is-a-set: 정답은 집합(또는 집합이 아님) 하나이고 오답은 그 반대 꼴", () => {
    const sets = new Set(SET_PHRASES.flat().map((f) => f(7).replace(/\d+/g, "#")));
    const nots = new Set(NOT_SET_PHRASES.map(([f]) => f(7).replace(/\d+/g, "#")));
    for (const a of collectionIsASet.each()) {
      const shape = (s: string | number) => String(s).replace(/\d+/g, "#");
      const [ask] = a;
      expect((ask ? nots : sets).has(shape(collectionIsASet.answer(...a)))).toBe(true);
      for (const [v] of collectionIsASet.wrongs!(...a)) expect((ask ? sets : nots).has(shape(v))).toBe(true);
    }
  });

  it("membership-true: 문장의 참 거짓을 전수로 — 정답만 묻는 쪽이다", () => {
    const truth = (kind: number, n: number, s: string) => {
      const m = /^\$(-?\d+)\\(in|notin) A\$$/.exec(s)!;
      const inside = belongs(kind, n, Number(m[1]));
      return m[2] === "in" ? inside : !inside;
    };
    for (const a of membershipTrue.each()) {
      const [kind, n, ask] = a;
      expect(truth(kind, n, String(membershipTrue.answer(...a))), String(a)).toBe(!ask);
      for (const [v] of membershipTrue.wrongs!(...a)) expect(truth(kind, n, String(v)), String(a)).toBe(!!ask);
    }
  });

  it("roster-sum-from-condition · condition-to-roster-explain: 전수와 같고, 서술형의 흔한 오류는 다른 합이 된다", () => {
    for (const a of rosterSumFromCondition.each()) expect(rosterSumFromCondition.answer(...a)).toBe(rosterSum(...a));
    for (const a of conditionToRosterExplain.each()) {
      expect(conditionToRosterExplain.answer(...a)).toBe(rosterExplain(...a));
      expect(errorB5(...a), String(a)).not.toBe(conditionToRosterExplain.answer(...a));
    }
  });

  it("root-is-an-element: 근의 공식으로 구한 다른 근과 같다 · 중근과 a=0 은 없다", () => {
    for (const a of rootIsAnElement.each()) {
      const [c, r, s] = a;
      const other = otherRoot(c, r, c * r * s);
      expect(Math.abs(other - s)).toBeLessThan(1e-9);
      expect(c * (r + s)).not.toBe(0);
      const ans = String(rootIsAnElement.answer(...a));
      if (Number.isInteger(s)) expect(ans).toBe(String(s));
      else expect(ans).toMatch(/dfrac/);
    }
  });

  it("roster-to-condition: 찍힌 조건을 읽어 만든 원소 — 정답만 목표와 같다", () => {
    for (const a of rosterToCondition.each()) {
      const target = targetB6(...a);
      expect(sameRoster(readRule(String(rosterToCondition.answer(...a))), target), String(a)).toBe(true);
      for (const [v] of rosterToCondition.wrongs!(...a))
        expect(sameRoster(readRule(String(v)), target), `${a} ${v}`).toBe(false);
      expect(rulesB6(...a)).toHaveLength(5);
    }
  });

  it("venn-read-two: 칸을 읽은 집합과 같고 «겹친 칸을 빠뜨림» 오답이 늘 있다", () => {
    for (const a of vennReadTwo.each()) {
      const { cells, ask } = vennCells(...a);
      expect(ask.tex).toBe(`$\\{${readVenn(cells.onlyA, cells.both, cells.onlyB, a[3]).join(", ")}\\}$`);
      expect(vennReadTwo.wrongs!(...a).some(([, why]) => /겹친 칸의 원소를 빠뜨렸다/.test(why))).toBe(true);
    }
  });

  it("operation-set-pick · operation-set-explain: 전수와 같고 «같은 값을 다시 더함»이 다른 답이다", () => {
    for (const t of [operationSetPick, operationSetExplain])
      for (const a of t.each()) {
        const [op, i, j] = a;
        const [A, B] = [smallSet(i), smallSet(j)];
        const sym = OPS[op][0] === "\\times" ? "*" : OPS[op][0];
        expect(t.answer(...a)).toBe(opSum(sym, A, B));
        const f = OPS[op][1];
        const withRepeats = add(A.flatMap((x) => B.map((y) => f(x, y))));
        expect(withRepeats, `${t.key} ${a}`).not.toBe(t.answer(...a));
      }
    // 오답은 그 생각대로 다시 계산한 값
    for (const a of operationSetPick.each()) {
      const [op, i, j] = a;
      const [A, B, f] = [smallSet(i), smallSet(j), OPS[op][1]];
      for (const [v, why] of opWrongs(...a)) {
        if (/다시 더했다/.test(why)) expect(v).toBe(add(A.flatMap((x) => B.map((y) => f(x, y)))));
        if (/A 의 원소끼리/.test(why)) expect(v).toBe(opSum(OPS[op][0] === "\\times" ? "*" : OPS[op][0], A, A));
        if (/B 의 원소끼리/.test(why)) expect(v).toBe(opSum(OPS[op][0] === "\\times" ? "*" : OPS[op][0], B, B));
      }
    }
  });

  it("operation-set-pick 과 operation-set-explain 은 같은 겹침 열쇠를 함께 쓰지 않게 고를 수 있다", () => {
    const pick = new Set(operationSetPick.each().map((a) => operationSetPick.twin(...a)));
    const rest = new Set(operationSetExplain.each().map((a) => operationSetExplain.twin(...a)).filter((k) => !pick.has(k)));
    // 둘을 나누어 써도 서술형에 열 개의 서로 다른 열쇠가 남는다
    expect(pick.size + rest.size).toBeGreaterThanOrEqual(20);
  });

  it("integer-solutions-roster: 식을 전개해 [-60, 60] 의 정수를 모두 대 본 것과 같다", () => {
    for (const a of integerSolutionsRoster.each()) {
      const [form, p, q, u] = a;
      const xs =
        form === 2
          ? integerSolutions(2, -(u + 2 * q), u * q, false)
          : integerSolutions(1, -(p + q), p * q, form === 1);
      expect(integerSolutionsRoster.answer(...a)).toBe(add(xs));
      // 끝을 포함 · 제외를 바꾸면 합이 달라진다
      const flip =
        form === 2 ? integerSolutions(2, -(u + 2 * q), u * q, true) : integerSolutions(1, -(p + q), p * q, form !== 1);
      expect(add(flip), String(a)).not.toBe(add(xs));
    }
  });

  it("powers-of-i-roster: i 를 곱해 가며 구한 합과 같다", () => {
    for (const a of powersOfIRoster.each()) {
      const [re, im] = powerSetSum(...a);
      const tex = im === 0 ? `${re}` : `${re === 0 ? "" : re}${re !== 0 && im > 0 ? "+" : ""}${im === 1 ? "" : im === -1 ? "-" : im}i`;
      expect(powersOfIRoster.answer(...a)).toBe(tex);
    }
  });

  it("abs-values-set: 전수와 같고 «같은 값을 다시 더함»이 다른 답이다", () => {
    for (const a of absValuesSet.each()) {
      expect(absValuesSet.answer(...a)).toBe(absSetSum(...a));
      const [form, x, y, lo, hi] = a;
      const all: number[] = [];
      for (let v = lo; v <= hi; v += 1) all.push(Math.abs(v - x) + (form ? -1 : 1) * Math.abs(v - y));
      expect(add(all), String(a)).not.toBe(absValuesSet.answer(...a));
    }
  });

  it("integer-quotient-set: 정수 x 를 전수로 대 본 것과 같고, 흔한 오류(양의 약수만 · 음의 약수도)는 다른 합", () => {
    for (const a of integerQuotientSet.each()) {
      expect(integerQuotientSet.answer(...a)).toBe(add(quotientRoster(...a)));
      expect(errorA7(...a), String(a)).not.toBe(integerQuotientSet.answer(...a));
    }
  });
});
