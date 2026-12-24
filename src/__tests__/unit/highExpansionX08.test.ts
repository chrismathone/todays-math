// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10108(다항식의 나눗셈과 항등식 · `common1/x08*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import { x08 } from "@/lib/examStudy/families/high/common1/x08";
import { x08Extra } from "@/lib/examStudy/families/high/common1/x08extra";

const LESSON = "HC10108";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) => (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0);

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10108_CELLS = {
  "기본 객관식": 38,
  "기본 단답형": 38,
  // 새 구조 divisor-from-quotient-and-remainder(검토 21 — product-of-two-remainders를 응용으로 옮긴 자리)
  "기본 서술형": 38,
  // quotient-equals-remainder는 나누는 식의 한 계수만 다른 짝을 막자 두 갈래를 고르게 채우는 조건이 일곱뿐이다(검토 20)
  "응용 객관식": 36,
  // remainder-from-a-multiple은 다시 나누어야 하는 이차식만 남겼다(검토 19)
  "응용 단답형": 37,
  // product-of-two-remainders가 옮겨 와 공개 유형 둘의 늘린 수를 줄였다
  "응용 서술형": 38,
  // 마지막 검토: divisor-that-contains-a-factor는 풀이의 판단이 같은 묶음이라 늘린 수를 다섯으로 줄였다
  "심화하 객관식": 34,
  // product-with-the-reflected-polynomial은 답이 한 줄로 나와 늘린 수를 줄였다(검토 22) — 채울 구조가 없다
  "심화하 단답형": 34,
  // 새 구조 둘(divide-the-divisor-again · remainder-by-a-product-from-its-factor) + 공개 유형 하나
  "심화하 서술형": 39,
  // 공개 유형 count-exponents-that-divide는 서로 다른 지수 집합이 여덟뿐이다. 마지막 검토: square-divided-by-a-
  // shifted-polynomial은 풀이의 판단이 같은 묶음이라 늘린 수를 다섯으로 줄였다
  "심화중 객관식": 33,
  "심화중 단답형": 38,
  // cubic-divisible-by-some-square는 늘리지 않는다(검토 18 — 두 근의 차마다 하나인데 남는 차가 한 갈래뿐이다).
  // 마지막 검토 6: 새 구조 same-quotient-for-two-divisors를 심화상에서 옮겨 왔다
  "심화중 서술형": 39,
  "심화상 객관식": 38,
  // cube-over-shifted-self-is-constant는 x를 -x로 바꾼 짝을 빼면 조건이 열둘 남짓이고, remainder-from-its-square는
  // 상수배한 짝을 막자 x²-4 갈래가 넷뿐이다
  "심화상 단답형": 35,
  // 마지막 검토 6: same-quotient-for-two-divisors는 경우 나누기가 하나라 심화중으로 옮겼다 — 채울 구조가 없다
  "심화상 서술형": 28,
};

/** 새 구조마다 고르는 수. 칸을 맞추느라 열보다 적은 것만 따로 적는다. */
const EXTRA_SIZES: Record<string, number> = {
  "find-the-divisor": 6,
  "cube-over-shifted-self-is-constant": 8,
  "remainder-from-its-square": 8,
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
  it("새 구조는 열여덟이고 저마다 정한 수를 고른다", () => {
    expect(x08Extra).toHaveLength(18);
    for (const s of x08Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(EXTRA_SIZES[s.key] ?? 10);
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
  it("갈래 이름의 조사가 받침에 맞는다(«계수이 양수» 같은 글이 없다)", () => {
    for (const f of wide)
      for (let v = 0; v < sizeOf(f); v++)
        expect(JSON.stringify(f.generate(0, v)), f.id).not.toMatch(/(계수|[^가-힣]수)이 (양수|음수)/);
  });
  it("검토가 같은 문항이라 한 짝은 twin 열쇠가 같다(늘린 문항끼리 · 공개 문항과의 사이 모두에 쓰인다)", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    const same = (twin: Twin | undefined, a: readonly unknown[], b: readonly unknown[], key: string) => {
      expect(twin, key).toBeDefined();
      // 열쇠가 여럿인 twin(배열)은 하나라도 같으면 같은 문항으로 막는다(`twinKeys`).
      const keys = (v: unknown) => (Array.isArray(v) ? v : [v]).map((k) => JSON.stringify(k));
      const [x, y] = [keys(twin!(...a)), keys(twin!(...b))];
      expect(x.some((k) => y.includes(k)), `${key} ${x} ${y}`).toBe(true);
    };
    const more = x08.more as unknown as Record<string, { twin?: Twin }>;
    // 나누는 식이 같고 a · d만 다름(395/397 · 394/399)
    same(more["difference-is-a-multiple"].twin, [-1, 4, 2, -3], [-1, 4, -1, 5], "difference-is-a-multiple");
    // 두 나누는 식이 같고 나머지만 다름 · 두 조건의 차례를 바꿈 · x를 -x로 바꿈(419/공개-147)
    same(more["when-two-remainders-can-coexist"].twin, [-2, 1, 3, -2, -3, -4], [-2, 3, 1, -1, 2, 5], "when-two-remainders");
    same(more["when-two-remainders-can-coexist"].twin, [-2, 1, 3, -2, -3, -4], [2, -1, -3, 1, 2, 3], "when-two-remainders");
    const extra = (key: string) => (x08Extra.find((s) => s.key === key)!.more as unknown as { twin: Twin }).twin;
    // 나머지를 상수배한 것(385/387) · 다른 해를 고른 것
    same(extra("remainder-from-its-square"), [1, 1, 2, -2], [1, 2, 4, -2], "remainder-from-its-square");
    same(extra("remainder-from-its-square"), [2, 1, 4, -1], [2, 2, 8, -3], "remainder-from-its-square");
    // 마지막 검토: x를 -x로 바꾼 뒤 f의 부호를 바꾼 짝(321/328 · 323/330) — h와 b의 부호만 다르다
    same(extra("power-of-a-remainder"), [1, 2, 2, 3], [-1, 2, -2, 3], "power-of-a-remainder");
    // 마지막 검토 1: 곱하는 식의 나머지의 부호만 달라 답의 부호만 반대(229/235)
    same(
      more["multiplier-that-acts-like-a-number"].twin,
      ["x^2-2x-1", 1, 1, -3, "-3x-2"],
      ["x^2-2x-1", 1, 1, 3, "-3x-2"],
      "multiplier-that-acts-like-a-number",
    );
  });
  it("마지막 검토의 채점 기준 고침이 늘린 문항에 들어 있다", () => {
    const texts = (part: string) =>
      wide
        .filter((f) => f.id.includes(part))
        .flatMap((f) => Array.from({ length: sizeOf(f) }, (_, v) => JSON.stringify(f.generate(0, v))));
    // 2: 검산 줄을 채점하지 않는다 — «한 수만 넣어 확인»을 대안으로 받지 않는다
    for (const t of texts("divisor-from-quotient-and-remainder")) expect(t).not.toMatch(/한 수를 넣어/);
    // 6: «s는 0이 아니므로» · «x의 계수가 …이므로»를 걷었다
    for (const t of texts("same-quotient-for-two-divisors")) expect(t).not.toMatch(/0\$이 아니므로|계수가 \$-?\d+\$이므로/);
    // 8: «이 일차식이 0이려면» · «(-3)(…)»
    for (const t of texts("what-to-add-to-divide-exactly")) expect(t).not.toMatch(/이 일차식이/);
    for (const t of texts("multiplier-that-acts-like-a-number")) expect(t).not.toMatch(/\(-?\d+\)\(/);
  });
  it("묻는 값에서 고정된 인수가 0이 되지 않는다(핵심 단계를 건너뛰는 발문)", () => {
    const written = wide.find((g) => g.high.spec.key === "remainder-written-in-the-divisor~2")!;
    for (let v = 0; v < sizeOf(written); v++) {
      const c = written.generate(0, v).content;
      const u = c.match(/^\$(-?\d+)\$[이가] 아닌/mu)?.[1];
      const asked = c.match(/\$f\((-?\d+)\)\$의 값은/u)?.[1];
      expect(u !== undefined && asked !== undefined && u !== asked, `${written.id} ${v}`).toBe(true);
    }
  });
});
