// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10109(나머지와 인수정리(1) · `common1/x09*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x09 } from "@/lib/examStudy/families/high/common1/x09";
import { x09Extra } from "@/lib/examStudy/families/high/common1/x09extra";
import { E, put, val } from "@/lib/examStudy/families/high/check";

const LESSON = "HC10109";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;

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
  // 둘째 재검토(2026-12-24): two-polynomials-sharing-factors가 심화상에서 옮겨 왔다(g를 없애면 f가 바로 나온다)
  "응용 서술형": 28,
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
  "심화상 서술형": 14,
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
    for (const f of wide)
      if (f.high.base) expect(sizeOf(f), f.id).toBeLessThanOrEqual(5);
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
  it("늘린 판의 발문 · 해설 · 채점 기준에 뒤 차시의 이름(나머지정리 · 인수정리 · 근과 계수)이 없다", () => {
    // 조립제법은 HC10106에서 배우므로 막지 않는다(총괄 바로잡음 2026-12-24).
    for (const f of wide)
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const text = JSON.stringify([
          d.content,
          d.answer,
          d.solution,
          d.rubric ?? null,
        ]);
        expect(text, f.id).not.toMatch(/나머지정리|인수정리|근과 계수/);
      }
  });
  it("새 구조의 난도 근거에 숫자만 수식으로 감싼 글(«f($0$)» · «$1$-k»)이 없다 — 식 전체를 한 수식으로 쓴다", () => {
    // 늘린 공개 유형의 난도 근거는 공개한 글에서 오므로 고치지 않는다(공개 판이 바뀐다).
    for (const f of wide.filter((g) => !g.high.base))
      for (let v = 0; v < sizeOf(f); v++)
        for (const t of f.generate(0, v).difficultyBasis)
          expect(t, f.id).not.toMatch(
            /[A-Za-z(=+\-/^]\$-?\d+\$|\$-?\d+\$[A-Za-z()+\-=²³/^]/,
          );
  });
  it("갈래 이름의 조사가 받침에 맞는다(«계수이 양수» 같은 글이 없다)", () => {
    for (const f of wide)
      for (let v = 0; v < sizeOf(f); v++)
        expect(JSON.stringify(f.generate(0, v)), f.id).not.toMatch(
          /(계수|[^가-힣]수|차)이 (양수|음수)/,
        );
  });
  it("같은 문항으로 보는 짝은 twin 열쇠가 같다(배수 · 부호 · 평행이동)", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    const same = (
      twin: Twin | undefined,
      a: readonly unknown[],
      b: readonly unknown[],
      key: string,
    ) => {
      expect(twin, key).toBeDefined();
      expect(JSON.stringify(twin!(...a)), key).toBe(
        JSON.stringify(twin!(...b)),
      );
    };
    const extra = (key: string) =>
      (x09Extra.find((s) => s.key === key)!.more as unknown as { twin: Twin })
        .twin;
    // 두 나머지를 함께 상수배 · 부호를 바꾼 짝
    same(
      extra("coefficient-sums-from-two-remainders"),
      [3, 7, 0],
      [-6, -14, 0],
      "coefficient-sums",
    );
    // x를 -x로 바꾸면 두 나머지가 바뀐다
    same(
      extra("coefficient-sums-from-two-remainders"),
      [3, 7, 1],
      [7, 3, 1],
      "coefficient-sums",
    );
    // 세 값과 묻는 값을 함께 옮긴 짝 · x를 -x로 바꾼 짝 · 간격을 배로 한 짝
    same(
      extra("three-remainders-of-equal-size"),
      [-1, 0, 2, 1],
      [1, 2, 4, 3],
      "three-remainders",
    );
    same(
      extra("three-remainders-of-equal-size"),
      [-1, 0, 2, 1],
      [-2, 0, 1, -1],
      "three-remainders",
    );
    same(
      extra("three-remainders-of-equal-size"),
      [-1, 0, 2, 1],
      [-2, 0, 4, 2],
      "three-remainders",
    );
    // 나누는 차례를 바꾼 문항: 옮긴 짝 · 상수배한 짝
    same(
      extra("divide-in-the-other-order"),
      [1, 3, 2, 2],
      [-1, 3, 0, 2],
      "divide-in-the-other-order",
    );
    same(
      extra("divide-in-the-other-order"),
      [1, 3, 2, 2],
      [1, 6, 2, 4],
      "divide-in-the-other-order",
    );
    // 간격이 다른 세 나머지: 옮긴 짝 · 좌우를 바꾼 짝 · 간격을 배로 한 짝 · x²의 계수만 다른 짝
    const gap = extra("largest-of-three-unequal-remainders");
    same(gap, [2, 0, 1, 2], [2, -3, 1, 2], "largest-of-three-unequal");
    same(gap, [2, 0, 1, 2], [2, 0, 2, 1], "largest-of-three-unequal");
    same(gap, [2, 0, 1, 2], [1, 0, 2, 4], "largest-of-three-unequal");
    same(gap, [2, 0, 1, 2], [3, 1, 1, 2], "largest-of-three-unequal");
    // 마지막 재검토(2026-12-24): 열쇠 가운데 하나만 같아도 같은 문항이다.
    const shared = (
      twin: Twin,
      a: readonly unknown[],
      b: readonly unknown[],
      key: string,
    ) => {
      const keys = (x: unknown) => (Array.isArray(x) ? x : [x]).map(String);
      const [p, q] = [keys(twin(...a)), keys(twin(...b))];
      expect(
        p.some((k) => q.includes(k)),
        `${key} ${p} / ${q}`,
      ).toBe(true);
    };
    // 묻는 값만 다르고 세 나누는 식을 x를 -x로 바꾼 짝(x+3, x, x-5와 x+5, x, x-3)
    shared(
      extra("three-remainders-of-equal-size"),
      [-3, 0, 5, 2],
      [-5, 0, 3, 2],
      "three-remainders",
    );
    const more = x09.more as unknown as Record<string, { twin?: Twin }>;
    // 주어진 식이 같은 짝(x³+ax²+4x+4) · x를 -x로 바꾸어 상수항의 부호만 바뀐 짝
    shared(
      more["coefficient-then-another-remainder"].twin!,
      [3, 4, 4, 2, 1],
      [1, 4, 4, -1, 2],
      "coefficient-then",
    );
    shared(
      more["coefficient-then-another-remainder"].twin!,
      [3, 4, 4, 2, 1],
      [-2, 4, -4, 3, 1],
      "coefficient-then",
    );
    // 주어진 식이 같은 짝(x³+ax-6)
    shared(
      extra("undo-a-multiplier-then-another-remainder"),
      [2, -6, "x+4", 2, -1],
      [6, -6, "x^2+x", -2, -1],
      "undo-then",
    );
    // 공개 유형: 판단이 같은 짝(가운데 값만 다름 · 상수배)을 늘린 판에서 걷었다
    expect(more["largest-of-three-remainders"]).toBeUndefined();
    expect(more["which-linear-factor"]).toBeUndefined();
    expect(more["undo-a-multiplier"]).toBeUndefined();
  });
  it("두 다항식이 서로의 인수를 품는 문항은 묻는 값을 두 등식에 바로 넣어서는 풀리지 않는다(총괄 2026-12-24 재검토)", () => {
    // (t-a)f(t)=(t-b)g(t), f(t)+g(t)=H(t)의 계수 행렬식은 (t-a)+(t-b)이다. 0이 아니면 바로 넣은 연립으로 끝난다.
    const rootOf = (s: string) => (s === "x" ? 0 : -Number(s.slice(1)));
    const f = wide.find(
      (g) => g.high.spec.key === "two-polynomials-sharing-factors",
    )!;
    for (let v = 0; v < sizeOf(f); v++) {
      const c = f.generate(0, v).content;
      const m = c.match(/\$\((x[+-]\d+)\)f\(x\)=\((x[+-]\d+)\)g\(x\)/u);
      const asked = c.match(
        /f\(x\)\$를 \$(x(?:[+-]\d+)?)\$(?:으로|로) 나누었을 때의 나머지를 구하고/u,
      );
      expect(m, `${v} ${c}`).toBeTruthy();
      expect(asked, `${v} ${c}`).toBeTruthy();
      const [a, b, t] = [rootOf(m![1]), rootOf(m![2]), rootOf(asked![1])];
      expect(t - a + (t - b), `${v} ${c}`).toBe(0);
    }
  });
  it("수의 나머지 두 구조는 문항마다 나누는 수가 다르고, 답이 0 이상 나누는 수 미만이며 실제 나머지와 같다", () => {
    for (const key of [
      "remainder-of-a-large-number",
      "remainder-after-regrouping-a-power",
    ]) {
      const f = wide.find((g) => g.high.spec.key === key)!;
      const seen = new Set<string>();
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const m = d.content.match(
          /^\$(.+)\$의 값을 \$(\d+)\$로 나누었을 때의 나머지를 구하시오\.$/u,
        );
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
  it("늘린 서술형의 흔한 오류는 멈춘 자리가 아니라 끝까지 따라 할 수 있는 잘못이다(둘째 재검토 2026-12-24)", () => {
    // «a가 남았다» · «구하지 못하였다»는 다음 단계로 갈 수 없어 틀린 최종 답이 나오지 않는다. 그런 글은 부분 점수 칸에 둔다.
    type Rubric = { criteria: { role: string; errors: string[] }[] };
    for (const f of wide.filter((g) => g.formats[0] === "서술형"))
      for (let v = 0; v < sizeOf(f); v++) {
        const r = f.generate(0, v).rubric as Rubric;
        for (const c of r.criteria.filter((x) => x.role === "method"))
          for (const e of c.errors)
            expect(e, `${f.id} ${v}`).not.toMatch(
              /남았다|못하였다|못했다|멈추었다/u,
            );
      }
  });
  it("간격이 다른 세 나머지의 기준 1 오류는 그대로 따라 하면 정답과 다른 M이 나온다", () => {
    type Rubric = { criteria: { role: string; errors: string[] }[] };
    const f = wide.find(
      (g) => g.high.spec.key === "largest-of-three-unequal-remainders",
    )!;
    for (let v = 0; v < sizeOf(f); v++) {
      const d = f.generate(0, v);
      const want = Number(d.answer.match(/M=(\d+)/u)![1]);
      // 발문에서 x²의 계수와 세 값을 읽어 오류를 따로 따라간다.
      const k = Number(d.content.match(/계수가 \$(\d+)\$인/u)![1]);
      const [u, c, w] = [...d.content.matchAll(/\$(x[+-]\d+)\$/gu)]
        .slice(0, 3)
        .map((m) => -Number(m[1].slice(1)));
      const error = (d.rubric as Rubric).criteria[0].errors[0];
      const got = error.match(/M\\geq (-?\d+|\\frac\{(\d+)\}\{(\d+)\})\$/u)!;
      const value = got[2] ? Number(got[2]) / Number(got[3]) : Number(got[1]);
      const X = k * (u * u - 2 * c * c + w * w);
      // 상수만 남긴 결합이면 X/4, x²의 계수를 빠뜨렸으면 M/k
      expect([X / 4, want / k], `${v} ${error}`).toContain(value);
      expect(value, `${v} ${error}`).not.toBe(want);
      expect(
        [u, c, w],
        `${v} 나누는 식 x는 three-remainders-of-equal-size의 몫`,
      ).not.toContain(0);
    }
  });
  it("세 나머지의 절댓값이 같은 문항은 늘 x로 나누고, 간격이 다른 세 나머지 문항은 x로 나누지 않는다(나누는 세 식이 겹치지 않게)", () => {
    const triple = (c: string) =>
      [...c.matchAll(/\$(x(?:[+-]\d+)?)\$/gu)].slice(0, 3).map((m) => m[1]);
    const equal = wide.find(
      (g) => g.high.spec.key === "three-remainders-of-equal-size",
    )!;
    const unequal = wide.find(
      (g) => g.high.spec.key === "largest-of-three-unequal-remainders",
    )!;
    for (let v = 0; v < sizeOf(equal); v++)
      expect(triple(equal.generate(0, v).content)).toContain("x");
    for (let v = 0; v < sizeOf(unequal); v++)
      expect(triple(unequal.generate(0, v).content)).not.toContain("x");
  });
  it("f(x)와 f(c-x)의 항등식은 짝의 함숫값이 0이 아니다 — 그 항을 빠뜨린 풀이로 정답이 나오지 않는다", () => {
    const f = wide.find(
      (g) => g.high.spec.key === "remainder-from-a-mirrored-identity",
    )!;
    for (let v = 0; v < sizeOf(f); v++) {
      const d = f.generate(0, v);
      const m = d.solution.match(
        /f\((-?\d+)\)=(-?\d+)\$, \$f\((-?\d+)\)=(-?\d+)\$이다/u,
      )!;
      expect(m, `${v} ${d.solution}`).toBeTruthy();
      expect(Number(m[4]), `${v}`).not.toBe(0);
    }
  });
  it("지수를 묶는 거듭제곱의 나머지는 남는 거듭제곱이 있고, 다항식의 나머지를 범위에 맞게 고쳐 써야 한다(둘째 재검토)", () => {
    const f = wide.find(
      (g) => g.high.spec.key === "remainder-after-regrouping-a-power",
    )!;
    for (let v = 0; v < sizeOf(f); v++) {
      const d = f.generate(0, v);
      expect(d.solution, `${v}`).toMatch(/\\times\(\d+\^\d+\)\^/u);
      expect(d.solution, `${v}`).toMatch(/고쳐 쓴다/u);
    }
  });
  it("두 나머지의 합이 최소인 문항은 k가 0이 아니다 — 더한 식이 이미 완전제곱식이면 두 기준이 같은 식이 된다", () => {
    const f = wide.find((g) => g.id.includes("least-sum-of-remainders"))!;
    expect(f).toBeDefined();
    for (let v = 0; v < sizeOf(f); v++)
      expect(f.generate(0, v).answer, `${v}`).not.toMatch(/k=0\$/u);
  });
  it("몫의 계수가 정수인 까닭은 «나누는 식의 x의 계수가 1»이다(«두 식의 계수가 정수»로는 모자란다)", () => {
    for (const f of wide)
      for (let v = 0; v < sizeOf(f); v++)
        expect(f.generate(0, v).solution, `${f.id} ${v}`).not.toMatch(
          /의 계수가 모두 정수이므로 \$Q\(x\)\$의 계수도/u,
        );
  });
  it("발문의 수로 된 다항식은 공개 문항과 늘린 문항 전체에서 겹치지 않는다(x를 -x로 바꾼 것 · 배수를 같게 본다)", () => {
    // 둘째 재검토(2026-12-24): twin 열쇠는 한 유형 안에서만 견주어, 공개한 다른 유형과 다항식이 같은 것(공개-2와 1 ·
    // 공개-111과 172)과 좌우로 뒤집거나 배수인 것을 놓쳤다. 문자(a, b, k …)가 든 틀 «x²+ax+b»는 견주지 않는다.
    const gcdOf = (a: number, b: number): number =>
      b ? gcdOf(b, a % b) : Math.abs(a);
    const norm = (v: number[]) => {
      const g = v.reduce((a, b) => gcdOf(a, b), 0) || 1;
      const s = (v.find((t) => t !== 0) ?? 1) < 0 ? -1 : 1;
      return v.map((t) => (s * t) / g).join(",");
    };
    const sig = (part: string): string | null => {
      if (/[a-wyz]/u.test(part.replace(/\\[a-z]+/gu, ""))) return null;
      try {
        const e = E(part);
        const at = (t: number) => {
          const q = val(put(e, "x", t));
          return Number(q.n) / Number(q.d);
        };
        const [p, m] = [
          [1, 2, 3, 4, 5].map(at),
          [1, 2, 3, 4, 5].map((t) => at(-t)),
        ];
        return [norm(p), norm(m)].sort()[0];
      } catch {
        return null;
      }
    };
    const seen = new Map<string, string>();
    const clash: string[] = [];
    for (const [f, pub] of [
      ...v1.map((g) => [g, true] as const),
      ...wide.map((g) => [g, false] as const),
    ])
      for (let v = 0; v < sizeOf(f); v++) {
        const own = new Set<string>();
        for (const m of f.generate(0, v).content.matchAll(/\$([^$]+)\$/gu))
          for (const part of m[1].split("="))
            if (
              part.includes("x^") &&
              /.[+-]/u.test(part.trim()) &&
              !/[fgQPRS]\(/u.test(part)
            ) {
              const s = sig(part);
              if (s) own.add(s);
            }
        const id = `${pub ? "공개" : "늘림"} ${f.high.spec.key} ${v}`;
        for (const s of own) {
          const before = seen.get(s);
          if (before && !(pub && before.startsWith("공개")))
            clash.push(`${before} = ${id}`);
          if (!before) seen.set(s, id);
        }
      }
    expect(clash).toEqual([]);
  });
  it("계수를 구해 넣은 식과 묻는 나누는 식이 다른 유형의 문항(나머지가 함숫값인 까닭)과 같지 않다(마지막 재검토)", () => {
    // 마지막 재검토(2026-12-24): x³+ax²+4x+4에서 a=3을 구해 x-1로 나눈 나머지 12를 묻는 문항이, 다항식 x³+3x²+4x+4를
    // x-1로 나눈 나머지를 묻는 문항과 같은 계산이었다. twin 열쇠는 한 유형 안에서만 견주므로 여기서 견준다.
    const at = (cs: number[], t: number) => cs.reduce((s, c) => s * t + c, 0);
    const keyOf = (values: number[], by: string) => `${values.join(",")}|${by}`;
    const why = new Map<string, string>();
    for (const [f, pub] of [
      ...v1.map((g) => [g, true] as const),
      ...wide.map((g) => [g, false] as const),
    ]) {
      if (f.high.spec.key !== "why-the-remainder-is-a-value") continue;
      for (let v = 0; v < sizeOf(f); v++) {
        const m = f
          .generate(0, v)
          .content.match(
            /다항식 \$([^$]+)\$[을를] \$([^$]+)\$(?:으로|로) 나누었을 때의 나머지를 구하/u,
          );
        expect(m, f.id).not.toBeNull();
        const e = E(m![1]);
        const values = [1, 2, 3, 4, 5].map((t) => {
          const q = val(put(e, "x", t));
          return Number(q.n) / Number(q.d);
        });
        why.set(keyOf(values, m![2]), `${pub ? "공개" : "늘림"} ${v}`);
      }
    }
    const clash: string[] = [];
    for (const [f, pub] of [
      ...v1.map((g) => [g, true] as const),
      ...wide.map((g) => [g, false] as const),
    ]) {
      if (f.high.spec.key !== "coefficient-then-another-remainder") continue;
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        // 일차항의 계수가 ±1이면 «-x»처럼 숫자 없이 쓴다(공개 21번).
        const m = d.content.match(/f\(x\)=x\^3\+ax\^2([+-]\d*)x([+-]\d+)\$/u);
        const by = [
          ...d.content.matchAll(
            /\$([^$]+)\$(?:으로|로) 나누었을 때의 나머지를 구하/gu,
          ),
        ].at(-1)?.[1];
        const a = d.answer.match(/a=(-?\d+)/u)?.[1];
        expect([m, by, a].every(Boolean), `${f.id} ${v}`).toBe(true);
        const b = /^[+-]$/u.test(m![1]) ? Number(`${m![1]}1`) : Number(m![1]);
        const cs = [1, Number(a), b, Number(m![2])];
        const hit = why.get(
          keyOf(
            [1, 2, 3, 4, 5].map((t) => at(cs, t)),
            by!,
          ),
        );
        if (hit && !(pub && hit.startsWith("공개")))
          clash.push(`${pub ? "공개" : "늘림"} ${v} = ${hit}`);
      }
    }
    expect(clash).toEqual([]);
  });
  it("세 나머지의 절댓값이 같은 문항의 어느 경우의 식도 공개한 «세 나머지의 최솟값» 문항의 답이 아니다(마지막 재검토)", () => {
    const answers = v1
      .filter((f) => f.high.spec.key === "largest-of-three-remainders")
      .flatMap((f) =>
        Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v).answer),
      )
      .map((a) => {
        const e = E(a.match(/f\(x\)=([^$]+)\$/u)![1]);
        return [0, 1, 2].map((t) => {
          const q = val(put(e, "x", t));
          return Number(q.n) / Number(q.d);
        });
      });
    expect(answers).toHaveLength(5);
    const f = wide.find(
      (g) => g.high.spec.key === "three-remainders-of-equal-size",
    )!;
    for (let v = 0; v < sizeOf(f); v++) {
      const sol = f.generate(0, v).solution;
      const cases = [
        ...sol.matchAll(/\$a=(-?\d+)\$이고.*?\$b=(-?\d+)\$이다/gu),
      ];
      expect(cases, `${v}`).toHaveLength(3);
      for (const [, a, b] of cases) {
        const own = [0, 1, 2].map((t) => 2 * t * t + Number(a) * t + Number(b));
        expect(
          answers.some((p) => p.join() === own.join()),
          `${v} a=${a} b=${b}`,
        ).toBe(false);
      }
    }
  });
  it("세 나머지의 절댓값이 같은 문항은 경우를 하나씩 빠뜨린 합이 모두 정답과 다르다(총괄 2026-12-24)", () => {
    // 한 경우의 값이 0이면 그 경우를 빠뜨린 풀이도 정답을 낸다(x+3, x, x-1 · x+2 의 -8, -3, 0).
    const f = wide.find(
      (g) => g.high.spec.key === "three-remainders-of-equal-size",
    )!;
    for (let v = 0; v < sizeOf(f); v++) {
      const values = [
        ...f
          .generate(0, v)
          .solution.matchAll(/이때 \$f\(-?\d+\)=(?:[^$]*=)?(-?\d+)\$이다/gu),
      ].map((m) => Number(m[1]));
      expect(values, `${v}`).toHaveLength(3);
      const choices = [
        ...f.generate(0, v).content.matchAll(/^[①②③④⑤] \$(-?\d+)\$$/gmu),
      ].map((m) => m[1]);
      expect(new Set(choices).size, `${v} ${choices}`).toBe(5);
      const sum = values.reduce((s, x) => s + x, 0);
      for (const [i] of values.entries())
        expect(
          values.filter((_, j) => j !== i).reduce((s, x) => s + x, 0),
          `${v} ${values}`,
        ).not.toBe(sum);
    }
  });
  it("새 구조의 묻는 값은 발문에 고정된 인수가 0이 되는 값이 아니다(핵심 단계를 건너뛰는 발문)", () => {
    for (const key of [
      "quadratic-from-a-factor-and-two-remainders",
      "cubic-through-two-remainders-and-a-factor",
    ]) {
      const f = wide.find((g) => g.high.spec.key === key)!;
      for (let v = 0; v < sizeOf(f); v++) {
        const c = f.generate(0, v).content;
        const factor = c.match(
          /\$(x[+-]\d+)\$(?:으로|로) 나누어떨어[지진]/u,
        )?.[1];
        const asked = [
          ...c.matchAll(
            /\$(x[+-]\d+)\$(?:으로|로) 나누었을 때의 나머지를 구하시오/gu,
          ),
        ].map((m) => m[1]);
        expect(factor, `${key} ${v}`).toBeTruthy();
        expect(asked, `${key} ${v}`).toHaveLength(1);
        expect(asked[0], `${key} ${v}`).not.toBe(factor);
      }
    }
  });
});
