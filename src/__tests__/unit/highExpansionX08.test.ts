// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10108(다항식의 나눗셈과 항등식 · `common1/x08*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import { x08Extra } from "@/lib/examStudy/families/high/common1/x08extra";

const LESSON = "HC10108";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) => (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0);

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10108_CELLS = {
  "기본 객관식": 38,
  "기본 단답형": 38,
  "기본 서술형": 38,
  "응용 객관식": 38,
  "응용 단답형": 38,
  "응용 서술형": 38,
  "심화하 객관식": 38,
  "심화하 단답형": 38,
  // 새 구조 둘(divide-the-divisor-again · remainder-by-a-product-from-its-factor) + 공개 유형 하나
  "심화하 서술형": 39,
  // 공개 유형 count-exponents-that-divide는 서로 다른 지수 집합이 여덟뿐이다
  "심화중 객관식": 37,
  "심화중 단답형": 38,
  "심화중 서술형": 38,
  "심화상 객관식": 38,
  // 새 구조 둘(composite-over-shifted-self · remainder-from-its-square) + 공개 유형 하나
  "심화상 단답형": 39,
  "심화상 서술형": 38,
};

describe("HC10108 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10108_CELLS);
  });
  it("새 구조는 열일곱이고 저마다 열 문항을 고른다", () => {
    expect(x08Extra).toHaveLength(17);
    for (const s of x08Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(10);
    }
  });
  it("새 구조의 수 보기는 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는다(풀지 않고 지울 수 있는 보기)", () => {
    for (const f of wide) {
      if (f.formats[0] !== "객관식" || f.high.base) continue;
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const values = [...d.content.matchAll(/^[①②③④⑤] \$(-?\d+)\$$/gmu)].map((m) => Number(m[1]));
        // 식 보기(divide-the-quotient-again · power-of-a-remainder)는 견주지 않는다.
        if (!values.length) continue;
        expect(values, f.id).toHaveLength(5);
        for (const [i, x] of values.entries()) {
          const gap = Math.min(...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y)));
          expect(gap, `${f.id} ${v} ${values}`).toBeLessThanOrEqual(12);
        }
      }
    }
  });
  it("나머지가 상수가 되는 문자 문항은 x의 계수가 답에 닿는 값을 묻는다(합만 물으면 x의 계수를 바꾼 발문도 같은 답)", () => {
    const f = wide.find((g) => g.high.spec.key === "constant-remainder-for-a-varying-divisor")!;
    const asks = new Set<string>();
    for (let v = 0; v < sizeOf(f); v++) {
      const ask = f.generate(0, v).content.match(/가장 (큰|작은) 것은/)?.[0];
      expect(ask, `${v}`).toBeTruthy();
      asks.add(ask!);
    }
    // 최댓값 · 최솟값을 둘 다 물어 정답 자리가 한쪽에 몰리지 않는다.
    expect(asks.size).toBe(2);
  });
});
