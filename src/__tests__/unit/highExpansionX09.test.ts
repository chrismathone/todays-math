// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10109(나머지와 인수정리(1) · `common1/x09*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import { x09 } from "@/lib/examStudy/families/high/common1/x09";
import { x09Extra } from "@/lib/examStudy/families/high/common1/x09extra";

const LESSON = "HC10109";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) => (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0);

/**
 * 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다.
 * 총괄 2026-12-24: 상수만 달라 풀이의 판단이 같은 묶음은 늘린 것을 다섯까지 둔다. 공개 유형은 늘린 것이 5 이하이고,
 * 새 구조는 갈래가 부호만 다르면 한 묶음이라 2 : 2로 넷, 판단이 다른 두 갈래이면 5 : 5로 열이다. 그래서 칸 평균이
 * 37~38에 못 미친다 — 수만 바꾸어 채우지 않았다.
 */
const HC10109_CELLS = {
  // 총괄 2026-12-24 재검토: which-linear-factor는 발문이 고정이라 묻는 것을 못 바꾸어 늘리지 않고, 새 구조
  // quotient-value-after-finding-a-factor로 대신한다
  "기본 객관식": 23,
  "기본 단답형": 20,
  "기본 서술형": 24,
  // 공개 유형 product-from-sum-and-difference는 늘리지 않는다(답이 합의 나머지 하나로만 정해진다). undo-a-multiplier는
  // 새 구조 undo-a-multiplier-then-another-remainder로 대신한다
  "응용 객관식": 22,
  // 새 구조 coefficient-sums-from-two-remainders(두 갈래 · 열)와 quadratic-from-a-factor-and-two-remainders가 기본 ·
  // 심화하에서 옮겨 왔다(총괄 2026-12-24 재검토)
  // 새 유형 찾기(2026-12-24): remainder-of-a-large-number 5
  "응용 단답형": 43,
  "응용 서술형": 24,
  // 공개 유형 both-remainders-positive는 늘리지 않는다(실제 잘못의 오답 넷을 둘 수 없다)
  "심화하 객관식": 23,
  // 공개 유형 natural-root-and-integer-coefficient는 상수배한 발문을 빼면 셋만 남는다. cubic-through-two-remainders-and-a-factor가
  // 심화상에서 옮겨 왔다
  // 새 유형 찾기(2026-12-24): remainder-after-regrouping-a-power 5
  "심화하 단답형": 27,
  // least-remainder-over-all-divisors가 심화중에서 옮겨 왔다
  "심화하 서술형": 28,
  // 공개 유형 shared-linear-factor는 늘리지 않는다(남는 조건 하나가 변조를 통과했다)
  "심화중 객관식": 19,
  "심화중 단답형": 24,
  "심화중 서술형": 20,
  "심화상 객관식": 24,
  "심화상 단답형": 20,
  // 공개 유형 even-remainders-from-two-remainders는 늘리지 않고, largest-of-three-remainders는 늘린 것이 모두 공개한 문항을
  // 평행이동 · 상수배한 것이라 늘리지 않는다 — 간격이 다른 새 구조 largest-of-three-unequal-remainders로 대신한다
  "심화상 서술형": 18,
};

/** 새 구조마다 고르는 수. 넷이 아닌 것만 따로 적는다. */
const EXTRA_SIZES: Record<string, number> = {
  "coefficient-sums-from-two-remainders": 10,
  "remainder-of-a-large-number": 5,
  "remainder-after-regrouping-a-power": 5,
};

describe("HC10109 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10109_CELLS);
  });
  it("새 구조는 스물둘이고 저마다 정한 수를 고른다", () => {
    expect(x09Extra).toHaveLength(22);
    for (const s of x09Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(EXTRA_SIZES[s.key] ?? 4);
    }
  });
  it("늘린 공개 유형은 다섯 넘게 늘리지 않는다(총괄 2026-12-24)", () => {
    for (const f of wide) if (f.high.base) expect(sizeOf(f), f.id).toBeLessThanOrEqual(5);
  });
  it("새 구조의 수 보기는 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는다(풀지 않고 지울 수 있는 보기)", () => {
    for (const f of wide) {
      if (f.formats[0] !== "객관식" || f.high.base) continue;
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const values = [...d.content.matchAll(/^[①②③④⑤] \$(-?\d+)\$$/gmu)].map((m) => Number(m[1]));
        expect(values, f.id).toHaveLength(5);
        for (const [i, x] of values.entries()) {
          const gap = Math.min(...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y)));
          expect(gap, `${f.id} ${v} ${values}`).toBeLessThanOrEqual(12);
        }
      }
    }
  });
  it("늘린 판의 발문 · 해설 · 채점 기준에 뒤 차시의 이름(나머지정리 · 인수정리 · 근과 계수)이 없다", () => {
    // 조립제법은 HC10106에서 배우므로 막지 않는다(총괄 바로잡음 2026-12-24).
    for (const f of wide)
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const text = JSON.stringify([d.content, d.answer, d.solution, d.rubric ?? null]);
        expect(text, f.id).not.toMatch(/나머지정리|인수정리|근과 계수/);
      }
  });
  it("새 구조의 난도 근거에 숫자만 수식으로 감싼 글(«f($0$)» · «$1$-k»)이 없다 — 식 전체를 한 수식으로 쓴다", () => {
    // 늘린 공개 유형의 난도 근거는 공개한 글에서 오므로 고치지 않는다(공개 판이 바뀐다).
    for (const f of wide.filter((g) => !g.high.base))
      for (let v = 0; v < sizeOf(f); v++)
        for (const t of f.generate(0, v).difficultyBasis)
          expect(t, f.id).not.toMatch(/[A-Za-z(=+\-/^]\$-?\d+\$|\$-?\d+\$[A-Za-z()+\-=²³/^]/);
  });
  it("갈래 이름의 조사가 받침에 맞는다(«계수이 양수» 같은 글이 없다)", () => {
    for (const f of wide)
      for (let v = 0; v < sizeOf(f); v++)
        expect(JSON.stringify(f.generate(0, v)), f.id).not.toMatch(/(계수|[^가-힣]수|차)이 (양수|음수)/);
  });
  it("같은 문항으로 보는 짝은 twin 열쇠가 같다(배수 · 부호 · 평행이동)", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    const same = (twin: Twin | undefined, a: readonly unknown[], b: readonly unknown[], key: string) => {
      expect(twin, key).toBeDefined();
      expect(JSON.stringify(twin!(...a)), key).toBe(JSON.stringify(twin!(...b)));
    };
    const extra = (key: string) => (x09Extra.find((s) => s.key === key)!.more as unknown as { twin: Twin }).twin;
    // 두 나머지를 함께 상수배 · 부호를 바꾼 짝
    same(extra("coefficient-sums-from-two-remainders"), [3, 7, 0], [-6, -14, 0], "coefficient-sums");
    // x를 -x로 바꾸면 두 나머지가 바뀐다
    same(extra("coefficient-sums-from-two-remainders"), [3, 7, 1], [7, 3, 1], "coefficient-sums");
    // 세 값과 묻는 값을 함께 옮긴 짝 · x를 -x로 바꾼 짝 · 간격을 배로 한 짝
    same(extra("three-remainders-of-equal-size"), [-1, 0, 2, 1], [1, 2, 4, 3], "three-remainders");
    same(extra("three-remainders-of-equal-size"), [-1, 0, 2, 1], [-2, 0, 1, -1], "three-remainders");
    same(extra("three-remainders-of-equal-size"), [-1, 0, 2, 1], [-2, 0, 4, 2], "three-remainders");
    // 나누는 차례를 바꾼 문항: 옮긴 짝 · 상수배한 짝
    same(extra("divide-in-the-other-order"), [1, 3, 2, 2], [-1, 3, 0, 2], "divide-in-the-other-order");
    same(extra("divide-in-the-other-order"), [1, 3, 2, 2], [1, 6, 2, 4], "divide-in-the-other-order");
    // 간격이 다른 세 나머지: 옮긴 짝 · 좌우를 바꾼 짝 · 간격을 배로 한 짝 · x²의 계수만 다른 짝
    const gap = extra("largest-of-three-unequal-remainders");
    same(gap, [2, 0, 1, 2], [2, -3, 1, 2], "largest-of-three-unequal");
    same(gap, [2, 0, 1, 2], [2, 0, 2, 1], "largest-of-three-unequal");
    same(gap, [2, 0, 1, 2], [1, 0, 2, 4], "largest-of-three-unequal");
    same(gap, [2, 0, 1, 2], [3, 1, 1, 2], "largest-of-three-unequal");
    // 공개 유형: 판단이 같은 짝(가운데 값만 다름 · 상수배)을 늘린 판에서 걷었다
    const more = x09.more as unknown as Record<string, { twin?: Twin }>;
    expect(more["largest-of-three-remainders"]).toBeUndefined();
    expect(more["which-linear-factor"]).toBeUndefined();
    expect(more["undo-a-multiplier"]).toBeUndefined();
  });
  it("두 다항식이 서로의 인수를 품는 문항은 묻는 값을 두 등식에 바로 넣어서는 풀리지 않는다(총괄 2026-12-24 재검토)", () => {
    // (t-a)f(t)=(t-b)g(t), f(t)+g(t)=H(t)의 계수 행렬식은 (t-a)+(t-b)이다. 0이 아니면 바로 넣은 연립으로 끝난다.
    const rootOf = (s: string) => (s === "x" ? 0 : -Number(s.slice(1)));
    const f = wide.find((g) => g.high.spec.key === "two-polynomials-sharing-factors")!;
    for (let v = 0; v < sizeOf(f); v++) {
      const c = f.generate(0, v).content;
      const m = c.match(/\$\((x[+-]\d+)\)f\(x\)=\((x[+-]\d+)\)g\(x\)/u);
      const asked = c.match(/f\(x\)\$를 \$(x(?:[+-]\d+)?)\$(?:으로|로) 나누었을 때의 나머지를 구하고/u);
      expect(m, `${v} ${c}`).toBeTruthy();
      expect(asked, `${v} ${c}`).toBeTruthy();
      const [a, b, t] = [rootOf(m![1]), rootOf(m![2]), rootOf(asked![1])];
      expect(t - a + (t - b), `${v} ${c}`).toBe(0);
    }
  });
  it("수의 나머지 두 구조는 문항마다 나누는 수가 다르고, 답이 0 이상 나누는 수 미만이며 실제 나머지와 같다", () => {
    for (const key of ["remainder-of-a-large-number", "remainder-after-regrouping-a-power"]) {
      const f = wide.find((g) => g.high.spec.key === key)!;
      const seen = new Set<string>();
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const m = d.content.match(/^\$(.+)\$의 값을 \$(\d+)\$로 나누었을 때의 나머지를 구하시오\.$/u);
        expect(m, `${key} ${v} ${d.content}`).toBeTruthy();
        const [N, M] = [m![1], BigInt(m![2])];
        // 발문의 수를 직접 BigInt로 계산하여 견준다(검산과 다른 길: 항을 «+» · «-»로 나누어 곱셈 · 거듭제곱만 푼다).
        const terms = N.replaceAll("\\times ", "*").match(/[+-]?[^+-]+/gu)!;
        const value = terms.reduce((sum, t) => {
          const sign = t.startsWith("-") ? BigInt(-1) : BigInt(1);
          const body = t.replace(/^[+-]/u, "");
          const prod = body.split("*").reduce((p, f2) => {
            const [b, e] = f2.replace(/[{}]/gu, "").split("^");
            return p * (e ? BigInt(b) ** BigInt(e) : BigInt(b));
          }, BigInt(1));
          return sum + sign * prod;
        }, BigInt(0));
        const want = ((value % M) + M) % M;
        expect(d.answer, `${key} ${v}`).toBe(`$${want}$`);
        expect(seen.has(m![2]), `${key} 나누는 수 ${m![2]} 겹침`).toBe(false);
        seen.add(m![2]);
      }
    }
  });
  it("새 구조의 묻는 값은 발문에 고정된 인수가 0이 되는 값이 아니다(핵심 단계를 건너뛰는 발문)", () => {
    for (const key of ["quadratic-from-a-factor-and-two-remainders", "cubic-through-two-remainders-and-a-factor"]) {
      const f = wide.find((g) => g.high.spec.key === key)!;
      for (let v = 0; v < sizeOf(f); v++) {
        const c = f.generate(0, v).content;
        const factor = c.match(/\$(x[+-]\d+)\$(?:으로|로) 나누어떨어[지진]/u)?.[1];
        const asked = [...c.matchAll(/\$(x[+-]\d+)\$(?:으로|로) 나누었을 때의 나머지를 구하시오/gu)].map((m) => m[1]);
        expect(factor, `${key} ${v}`).toBeTruthy();
        expect(asked, `${key} ${v}`).toHaveLength(1);
        expect(asked[0], `${key} ${v}`).not.toBe(factor);
      }
    }
  });
});
