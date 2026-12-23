// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10202(복소수의 연산 · `common1/equations/x02*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x02Extra } from "@/lib/examStudy/families/high/common1/equations/x02extra";
import { x02 } from "@/lib/examStudy/families/high/common1/equations/x02";

const LESSON = "HC10202";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10202_CELLS = {
  // 새 유형은 넷(총괄 2026-12-24 «유형마다 다섯» — 갈래 둘이 절반을 넘지 않아 넷), 판단이 같은(부호만 가르는)
  // 늘린 유형은 다섯 이하
  "기본 객관식": 28,
  "기본 단답형": 32,
  "기본 서술형": 28,
  // real-coefficients-of-combination은 늘리지 않음(공개 답 6이 셋 · 정답 번호가 ①, ⑤에 몰림), real-shift-and-pure-product는 셋
  "응용 객관식": 23,
  "응용 단답형": 32,
  "응용 서술형": 32,
  "심화하 객관식": 32,
  "심화하 단답형": 32,
  "심화하 서술형": 32,
  // 새 구조 둘(제곱한 결과로 구하는 x²+y² · 제곱이 순허수가 되는 두 k의 합)은 같은 문항을 묶으면 셋뿐이라 걷음
  "심화중 객관식": 13,
  "심화중 단답형": 28,
  "심화중 서술형": 28,
  // 개수를 세는 새 구조 둘은 정답 자리가 둘셋뿐이라 셋씩, natural-parts-with-pure-product는 늘리지 않음(공개 다섯 가운데
  // 넷이 한 갈래)
  "심화상 객관식": 17,
  "심화상 단답형": 28,
  "심화상 서술형": 28,
};

/** 새 구조 가운데 넷이 아닌 것과 그 수(까닭은 각 구조의 `count` 주석) */
const SHORT: Record<string, number> = {
  "natural-quotient-pairs": 3,
  "integer-quotient-of-natural": 3,
};

describe("HC10202 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10202_CELLS);
  });
  it("새 구조는 열다섯이고 저마다 넷을 고른다(정답 자리가 모자란 둘은 셋)", () => {
    expect(x02Extra).toHaveLength(15);
    for (const s of x02Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(SHORT[s.key] ?? 4);
    }
  });
  it("늘린 문항은 유형마다 한 갈래에 다섯을 넘지 않는다(상수만 다른 같은 판단의 묶음)", () => {
    for (const f of wide) {
      const by = new Map<string, number>();
      for (const n of f.high.notes.values())
        by.set(n.branch, (by.get(n.branch) ?? 0) + 1);
      for (const [b, k] of by) expect(k, `${f.id} ${b}`).toBeLessThanOrEqual(5);
    }
  });
  it("새 구조의 수 보기는 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는다(풀지 않고 지울 수 있는 보기)", () => {
    for (const f of wide) {
      if (f.formats[0] !== "객관식" || f.high.base) continue;
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const values = [...d.content.matchAll(/^[①②③④⑤] \$(-?\d+)\$$/gmu)].map(
          (m) => Number(m[1]),
        );
        expect(values, f.id).toHaveLength(5);
        for (const [i, x] of values.entries()) {
          const gap = Math.min(
            ...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y)),
          );
          expect(gap, `${f.id} ${v} ${values}`).toBeLessThanOrEqual(12);
        }
      }
    }
  });
  // 하나 · 둘만 늘린 유형은 정답 번호가 겹치지 않으면 된다(셋으로 나눈 몫이 0이라).
  it("늘린 객관식 유형마다 정답 번호 한 곳이 삼분의 일을 넘지 않는다", () => {
    for (const f of wide) {
      if (f.formats[0] !== "객관식") continue;
      const at = new Map<string, number>();
      for (let v = 0; v < sizeOf(f); v++) {
        const a = f.generate(0, v).answer;
        at.set(a, (at.get(a) ?? 0) + 1);
      }
      expect(
        Math.max(...at.values()) * 3,
        `${f.id} ${[...at]}`,
      ).toBeLessThanOrEqual(Math.max(3, sizeOf(f)));
    }
  });
  it("같은 문항(차례 · 부호 · 실수배 · 범위만 다름)은 새 구조의 twin 열쇠가 같다", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    for (const [key, a, b] of SAME) {
      const s = x02Extra.find((t) => t.key === key);
      const twin = (s?.more as unknown as { twin?: Twin } | undefined)?.twin;
      expect(twin, key).toBeDefined();
      expect(JSON.stringify(twin!(...a)), key).toBe(
        JSON.stringify(twin!(...b)),
      );
    }
  });
  it("확장한 공개 유형은 모두 처음 판에 있는 유형이다", () => {
    const keys = new Set(v1.map((f) => f.high.spec.key));
    for (const key of Object.keys(x02.more))
      expect(keys.has(key), key).toBe(true);
  });
});

/** 같은 문항이라 볼 짝 */
const SAME: [key: string, a: readonly unknown[], b: readonly unknown[]][] = [
  // w를 -w로: 합과 차가 바뀌고 곱은 같다
  ["sum-times-difference", [1, 2, 3, 1], [1, 2, -3, -1]],
  // 곱하는 수와 a, p를 함께 실수배
  ["parts-relation-of-product", [0, 2, 3, 1], [0, 4, 6, 2]],
  // 몫과 나누는 수의 부호를 함께 바꿈
  ["check-quotient-by-product", [0, 1, 2, 1, 3], [0, -1, -2, -1, -3]],
  // 분자와 분모를 각각 실수배
  ["quotient-parts-sum-k", [1, 1, 2, 3], [2, 2, 4, 6]],
  // z, w의 차례를 바꿈
  ["product-from-sum-and-difference", [1, 2, 3, 1], [3, 1, 1, 2]],
  // m의 부호를 바꿈
  ["square-plus-multiple-is-real", [0, 2, 3], [0, -2, 3]],
  // 나누는 수를 실수배(z가 같다)
  ["real-quotient-then-product", [2, 1, 2, 1, 3], [1, 2, 4, 1, 3]],
  ["number-and-reciprocal-kind", [0, 3, 4], [0, -3, 4]],
  // 세 수를 실수배 · 곱하는 수의 허수부분의 부호를 바꿈
  ["pure-square-linear", [1, 2, 3], [2, 4, 6]],
  ["pure-square-linear", [1, 2, 3], [1, -2, 3]],
  // 답 z의 부호만 다름
  ["from-product-and-quotient", [1, 1, 1, 2], [-1, -1, 1, 2]],
  // μ만 다름(답이 실수배)
  ["two-products-real-and-pure", [1, 1, 2, 1, 1], [2, 1, 2, 1, 1]],
  // 범위만 다름
  ["natural-quotient-pairs", [3, 4, 27, 20], [3, 4, 30, 22]],
  ["square-real-part-pairs", [15], [-15]],
  ["negative-real-count", [6, 5], [6, 7]],
];
