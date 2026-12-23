// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10107(항등식 · `common1/x07*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import { x07 } from "@/lib/examStudy/families/high/common1/x07";
import { x07Extra } from "@/lib/examStudy/families/high/common1/x07extra";

const LESSON = "HC10107";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) => (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0);
const items = (part: string) =>
  wide
    .filter((f) => f.id.includes(part))
    .flatMap((f) => Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)));

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10107_CELLS = {
  "기본 객관식": 38,
  "기본 단답형": 38,
  "기본 서술형": 38,
  "응용 객관식": 38,
  "응용 단답형": 38,
  "응용 서술형": 38,
  // 검토: 늘린 cyclic-coefficients · square-of-a-quadratic이 표시보다 쉬워 9에서 3으로 줄였다.
  "심화하 객관식": 26,
  // 검토: 늘린 product-of-two-letter-factors가 표시보다 쉬워 9에서 3으로 줄였다.
  "심화하 단답형": 32,
  // 검토: 늘린 unchanged-by-minus-x가 표시보다 쉬워 9에서 3으로 줄였다.
  "심화하 서술형": 32,
  // 검토: constant-under-a-condition은 서로 다른 문항이 |m|마다 하나뿐이라 9에서 3으로 줄였다(둘째 검토 6 · 13).
  "심화중 객관식": 32,
  // 검토: 늘린 sum-rule-with-cross-term이 표시보다 쉬워 9에서 3으로 줄였다. 새 구조 difference-over-two-steps는
  // f에 수를 곱한 짝을 막자 여덟이다(마지막 검토 1).
  "심화중 단답형": 30,
  // 새 구조 둘(consistent-fixed-point · product-with-reflection) + 공개 유형 하나. 그 공개 유형은 k의 부호를 바꾼 짝을
  // 막자 일곱이다(마지막 검토 3).
  "심화중 서술형": 37,
  // 둘째 검토 1 · 4 · 6: values-linked-by-an-identity는 서로 다른 문항이 m마다 하나라 늘리지 않는다(공개한 판이 m을
  // 다 썼다). 새 구조 composed-quadratic(4) · x-and-one-minus-x(8)는 상수항만 다른 짝을 막아 열에 못 미친다.
  "심화상 객관식": 22,
  "심화상 단답형": 38,
  // unchanged-by-reflection은 대입하는 식 s-x마다 하나(둘째 검토 3)라 셋, 새 구조는 하나
  "심화상 서술형": 23,
};

/** 검토가 «사실상 같은 문항»이라 한 짝(배수 · 평행이동 · x의 부호 · 더하는 상수 · 묻는 값만 다름) */
const SAME: [key: string, a: readonly unknown[], b: readonly unknown[]][] = [
  ["all-coefficients-zero", [2, 3], [-2, -3]],
  ["value-does-not-change", [3, 2, 4], [-3, 2, 4]],
  ["holds-at-two-values-only", [1, 2, 3, -1, 4], [1, 2, 3, 5, 3]],
  ["two-ways-to-find-constants", [2, -8, -1], [2, -8, 1]],
  ["constant-ratio", [3, 2, 4], [3, -2, -4]],
  ["replace-x-by-minus-x", [2, 1, 2, 3, 2], [2, 1, -2, 5, 3]],
  ["constant-under-a-condition", [4, 1, 2], [4, -3, -1]],
  ["square-equals-multiple-plus-quartic", [2, 1, 3, 1], [2, -1, 3, 2]],
  ["reversed-coefficients", [1, 2, 3, -2], [2, 4, 6, 3]],
  ["reversed-coefficients", [1, 2, 3, -2], [1, -2, 3, 3]],
  ["unchanged-by-reflection", [2, 3, 1], [2, 3, 5]],
  // 둘째 검토: 두 변의 차가 같음(75/69 · 72/71 · 70/공개-24)
  ["holds-at-two-values-only", [-3, 3, 1, -4, 1], [-3, 3, 2, 3, -2]],
  ["holds-at-two-values-only", [1, 2, 3, -1, 4], [1, 2, 4, 1, 3]],
  // p와 a가 같음(295/297 · 296/공개-111)
  ["root-that-ignores-the-parameter", [-3, 2, 6], [-3, 2, -1]],
  // 대입하는 식 s-x가 같음(369/370 · 365/367)
  ["unchanged-by-reflection", [-5, -2, 2], [-5, -4, 2]],
  // 완전제곱식이 같음(346/공개-138)
  ["square-equals-multiple-plus-quartic", [1, 2, 3, 1], [-4, 2, 3, 3]],
  // 우변이 같고 옮기는 수만 다름(96/98)
  ["undo-a-substitution", [4, -2, -2, 2], [2, -2, -2, 2]],
  // 분모를 평행이동 · 답이 같음(93/87)
  ["constant-ratio", [5, 2, 3], [5, -3, 3]],
  // y의 계수의 부호만 다름(229/233 · 230/231)
  ["constant-under-a-condition", [4, -1, 1], [-4, 3, -3]],
  // 마지막 검토 2: x를 λx로 바꾼 짝(87/85)
  ["constant-ratio", [6, 2, -3], [3, 2, -3]],
  // 마지막 검토 3: k의 부호를 바꾼 짝(293/296)
  ["root-that-ignores-the-parameter", [2, 2, 1], [2, -2, 3]],
];
/** 새 구조의 같은 짝(twin은 `more.twin`) */
const SAME_EXTRA: [key: string, a: readonly unknown[], b: readonly unknown[]][] = [
  // 상수항만 다름(220/224)
  ["scaled-argument", [3, 1, 3, -1, -2, -1], [3, 1, 3, -1, 3, 1]],
  // 우변의 부호만 다름(253/256)
  ["difference-over-two-steps", [2, -1, -4, 1], [-2, 1, -1, 3]],
  // f에 수를 곱한 짝(마지막 검토 1 — 254/255: s : a가 1 : 1)
  ["difference-over-two-steps", [1, -1, -1, 3], [-2, 2, 5, 1]],
  // f(x)의 상수항만 다름(313 · 305 · 311)
  ["composed-quadratic", [1, -4, -2, -2], [1, -4, 1, -2]],
  // f(x)의 상수항만 다름(322/326)
  ["x-and-one-minus-x", [-1, -3, 1, 2], [-1, -3, 3, 2]],
];

describe("HC10107 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10107_CELLS);
  });
  it("새 구조는 열일곱이고 저마다 정한 수를 고른다", () => {
    const sizes: Record<string, number> = {
      "composed-quadratic": 4,
      "x-and-one-minus-x": 8,
      // f(x)-f(0)=x(x-2)(ax+s)의 비 s : a가 아홉뿐이다(마지막 검토 1)
      "difference-over-two-steps": 8,
    };
    expect(x07Extra).toHaveLength(17);
    for (const s of x07Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(sizes[s.key] ?? 10);
    }
  });
  it("새 구조의 객관식 보기는 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는다(풀지 않고 지울 수 있는 보기)", () => {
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
  it("검토가 같은 문항이라 한 짝은 twin 열쇠가 같다(늘린 문항끼리 · 공개 문항과의 사이 모두에 쓰인다)", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    // 열쇠가 여럿인 twin(배열)은 하나라도 같으면 같은 문항으로 막는다(`twinKeys`).
    const keys = (v: unknown) => (Array.isArray(v) ? v : [v]).map((k) => JSON.stringify(k));
    const shares = (x: unknown, y: unknown) => keys(x).some((k) => keys(y).includes(k));
    for (const [key, a, b] of SAME) {
      const twin = (x07.more as unknown as Record<string, { twin?: Twin }>)[key]?.twin;
      expect(twin, key).toBeDefined();
      expect(shares(twin!(...a), twin!(...b)), `${key} ${JSON.stringify(twin!(...a))} ${JSON.stringify(twin!(...b))}`).toBe(true);
    }
    const eq = (x07Extra.find((s) => s.key === "equal-arguments")!.more as unknown as { twin: Twin }).twin;
    expect(eq(3, -1, 3, 2)).toEqual(eq(-3, 1, 3, 2));
    for (const [key, a, b] of SAME_EXTRA) {
      const twin = (x07Extra.find((s) => s.key === key)!.more as unknown as { twin: Twin }).twin;
      expect(shares(twin(...a), twin(...b)), key).toBe(true);
    }
    // values-linked-by-an-identity는 늘리지 않는다(둘째 검토 1).
    expect(wide.some((f) => f.id.includes("values-linked-by-an-identity"))).toBe(false);
  });
  it("늘린 판끼리 두 변의 차 · p와 a · 대입하는 식이 겹치지 않는다(둘째 검토 2 · 3 · 5)", () => {
    const uniq = (part: string, pick: (c: string) => string | undefined) => {
      const seen = items(part).map((d) => pick(d.content));
      expect(seen.every(Boolean), part).toBe(true);
      expect(new Set(seen).size, `${part} ${seen}`).toBe(seen.length);
    };
    uniq("holds-at-two-values-only~2", (c) => c.match(/\$x=(-?\d+)\$일 때와 \$x=(-?\d+)\$일 때/)?.slice(1).join("|"));
    uniq("unchanged-by-reflection~2", (c) => c.match(/f\((-?\d+)-x\)/)?.[1]);
    uniq("constant-under-a-condition~2", (c) => c.match(/x[+-](\d)y=/)?.[1]);
  });
  it("채점 기준이 덜 한 상태 · 그 기준의 잘못을 적는다(둘째 검토 7 · 8 · 10)", () => {
    for (const d of items("holds-at-two-values-only~2")) {
      expect(d.solution).toContain("두 값에서 성립한다는 것만으로는 항등식이라고 할 수 없다");
      expect(JSON.stringify(d.rubric)).toContain("판단을 쓰지 않았다");
    }
    for (const d of items("natural-number-coefficients~2")) {
      const r = JSON.stringify(d.rubric);
      expect(r).toContain("$c$를 $ab$ 대신 $a+b$로 구하였다");
    }
    for (const d of items("unchanged-by-reflection~2")) expect(JSON.stringify(d.rubric)).not.toContain("관계를 잘못 대입하여");
    for (const d of items("root-that-ignores-the-parameter~2")) expect(d.solution).toMatch(/따라서 \$p=.*\$a=.*\$b=.*최솟값은/);
  });
  it("늘린 판의 갈래 이름 조사가 받침에 맞는다(둘째 검토 12)", () => {
    for (const f of wide)
      for (let v = 0; v < sizeOf(f); v++)
        expect(JSON.stringify(f.generate(0, v)), f.id).not.toMatch(/(계수|[^가-힣]수)이 (양수|음수)/);
  });
  it("발문에 준 식이 정답이거나 답이 수와 관계없이 같은 문항은 만들지 않는다", () => {
    // 빈칸의 식이 발문의 괄호와 같다(검토 1 · 7).
    for (const d of items("fill-the-blank~2")) {
      const blank = String(d.answer).match(/\$(x[+-]\d+)\$/)?.[1] ?? "";
      expect(d.content.includes(`(${blank})`), d.content).toBe(false);
    }
    // 묻는 값이 x=0이면 두 상수항이 그대로 답이다(검토 67 · 69 · 70 · 73).
    for (const d of items("holds-at-two-values-only~2")) expect(d.content).not.toContain("$x=0$일 때의 좌변");
    // m=-1이면 답이 늘 0이다(검토 253 · 258). 답이 모두 서로 다르다.
    const under = items("constant-under-a-condition~2").map((d) => String(d.answer));
    expect(under.length).toBeGreaterThan(0);
    for (const d of items("constant-under-a-condition~2")) expect(d.content).not.toMatch(/x-y=/);
  });
  it("f(x-k)의 오답 설명은 «k를 더하면», f(x+k)는 «k를 빼면»이다(검토 95④ 등)", () => {
    const f = wide.find((g) => g.id.includes("undo-a-substitution~2"))!;
    for (let v = 0; v < sizeOf(f); v++) {
      const d = f.generate(0, v);
      const minus = /f\(x-(\d+)\)/.exec(d.content);
      const note = JSON.stringify([...f.high.notes.values()][v]?.distractors);
      if (minus) {
        expect(note, d.content).toContain(`식 전체에 $${minus[1]}$`);
        expect(note, d.content).not.toContain("빼면 된다고");
      } else {
        expect(note, d.content).not.toContain("더하면 된다고");
      }
    }
  });
  it("consistent-fixed-point의 첫 기준은 «k에 대한 항등식이므로 계수와 상수항이 모두 0»이다(검토 309~318)", () => {
    for (const d of items("consistent-fixed-point")) {
      expect(d.solution).toContain("$k$에 대한 항등식이므로 $k^2$, $k$의 계수와 상수항이 모두 $0$이다");
      expect(d.solution).not.toContain("$k$에 대한 이차식이고");
    }
  });
});
