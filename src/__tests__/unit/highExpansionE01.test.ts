// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10201(복소수의 뜻과 서로 같을 조건 · `common1/equations/x01*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x01Extra } from "@/lib/examStudy/families/high/common1/equations/x01extra";
import { x01 } from "@/lib/examStudy/families/high/common1/equations/x01";

const LESSON = "HC10201";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
/** 두 twin 열쇠(글 하나나 글 목록)가 하나라도 같은가. `pickMore`는 열쇠 하나만 겹쳐도 같은 문항으로 본다. */
const shared = (x: unknown, y: unknown) => {
  const xs = [x].flat().map(String);
  return [y].flat().some((k) => xs.includes(String(k)));
};

/**
 * 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. 고침 요청(판단이 같은 묶음 다섯까지 · 새 구조 넷 ·
 * 배수 · 부호 · 평행이동으로 같은 문항을 공개한 문항까지 막음)으로 처음 판(칸마다 29~39)보다 줄었다.
 */
// 기본 객관식 · 심화하 객관식은 판단이 같은 묶음을 다섯 아래로 줄여 둘씩 줄었다(검토 11~16 · 82~87).
const HC10201_CELLS = {
  "기본 객관식": 24,
  "기본 단답형": 24,
  "기본 서술형": 19,
  "응용 객관식": 22,
  "응용 단답형": 19,
  "응용 서술형": 24,
  // digits-pure-count · negative-real-part-sum을 심화중 · 심화상에서 내려 받았다
  "심화하 객관식": 21,
  "심화하 단답형": 26,
  "심화하 서술형": 18,
  "심화중 객관식": 16,
  // self-reference-parts를 심화상에서 내려 받았다
  "심화중 단답형": 19,
  "심화중 서술형": 22,
  "심화상 객관식": 19,
  "심화상 단답형": 16,
  "심화상 서술형": 24,
};

describe("HC10201 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10201_CELLS);
  });
  it("새 구조는 열일곱이고 저마다 네 문항을 고른다(정답 자리 셋뿐인 객관식은 여섯, 꼴이 셋뿐인 것은 셋)", () => {
    // two-numbers-same-real-part · perfect-square-two-cases는 판단이 같은 묶음이라 다섯 아래로 줄였다(검토 11~16 ·
    // 82~87). 갈래가 둘이라 저마다 절반을 넘지 않으려면 넷이다.
    const other: Record<string, number> = {
      "lattice-circle-hyperbola": 6,
      "sign-of-parts-sum": 6,
      "grid-neither-count": 6,
      "abs-cases": 3,
    };
    expect(x01Extra).toHaveLength(17);
    for (const s of x01Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(other[s.key] ?? 4);
    }
  });
  it("«가능한 모든 값의 합»을 묻는 문항은 두 경우의 값이 서로 다르다(같으면 값이 하나뿐이다)", () => {
    const f = wide.find((g) => g.high.spec.key === "perfect-square-two-cases")!;
    for (let v = 0; v < sizeOf(f); v++) {
      const products = [
        ...f.generate(0, v).solution.matchAll(/이므로 \$xy=(-?\d+)\$이다/g),
      ].map((m) => m[1]);
      expect(products, `${v}`).toHaveLength(2);
      expect(products[0], `${v}`).not.toBe(products[1]);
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
  it("늘린 객관식 유형마다 정답 번호 한 곳이 삼분의 일을 넘지 않는다", () => {
    // two-numbers-same-real-part는 정답이 ①, ④, ⑤에만 온다. 검토(11~16)대로 여섯에서 줄이면 갈래마다 절반이라 넷이고,
    // 넷을 세 자리에 두면 한 자리에 둘이 온다. 이 유형만 둘까지 둔다.
    const twice = new Set(["two-numbers-same-real-part"]);
    for (const f of wide) {
      if (f.formats[0] !== "객관식") continue;
      const at = new Map<string, number>();
      for (let v = 0; v < sizeOf(f); v++) {
        const a = f.generate(0, v).answer;
        at.set(a, (at.get(a) ?? 0) + 1);
      }
      if (twice.has(f.high.spec.key)) {
        expect(
          Math.max(...at.values()),
          `${f.id} ${[...at]}`,
        ).toBeLessThanOrEqual(2);
        continue;
      }
      expect(
        Math.max(...at.values()) * 3,
        `${f.id} ${[...at]}`,
      ).toBeLessThanOrEqual(sizeOf(f));
    }
  });
  it("«허수» 조건이 b=0인 해를 버리는 문항은 모든 문항에서 그 해를 실제로 버린다(쓰이지 않는 조건이 아니다)", () => {
    const f = wide.find((g) => g.high.spec.key === "self-reference-parts")!;
    for (let v = 0; v < sizeOf(f); v++)
      expect(f.generate(0, v).solution, `${v}`).toMatch(/\$b=0\$이면/);
  });
  it("같은 문항(k의 부호 · x의 부호 · 차례 · 묻는 조건만 다름)은 새 구조의 twin 열쇠가 같다", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    for (const [key, a, b] of SAME) {
      const s = x01Extra.find((t) => t.key === key);
      const twin = (
        (s?.more ?? (x01.more as Record<string, unknown>)[key]) as unknown as
          { twin?: Twin } | undefined
      )?.twin;
      expect(twin, key).toBeDefined();
      expect(shared(twin!(...a), twin!(...b)), key).toBe(true);
    }
  });
  it("확장한 공개 유형은 모두 처음 판에 있는 유형이다", () => {
    const keys = new Set(v1.map((f) => f.high.spec.key));
    for (const key of Object.keys(x01.more))
      expect(keys.has(key), key).toBe(true);
  });
});

/** 같은 문항이라 볼 짝 */
const SAME: [key: string, a: readonly unknown[], b: readonly unknown[]][] = [
  // k를 -k로: p, q의 부호를 바꾼다
  ["parts-equal-k", [0, 1, 2, 3, 4], [0, -1, 2, -3, 4]],
  ["one-letter-two-parts", [2, -3, 1, 1], [-2, 3, 1, 5]],
  // 묻는 조건(실수부분이 큼 · 음수)만 다르고 두 부분이 같다
  ["sum-product-of-parts", [0, 5, -2], [1, 5, -2]],
  // k를 k+1로, k를 -k로
  ["chain-classification", [3, 1, 2, 5], [4, 2, 3, 6]],
  ["chain-classification", [3, 1, 2, 5], [-3, -1, -2, -5]],
  // w=0이 되는 값을 버리는 갈래는 두 근의 거리만 남는다(검토 138~146)
  ["chain-classification", [3, -3, -3, -3], [4, -2, -2, -2]],
  // 등식의 꼴이 같고 우변만 다르다(검토 218 · 220)
  ["abs-cases", [1, 2, 12, -12], [1, -2, 4, -10]],
  // 남는 b가 같다(검토 341 · 345)
  ["self-reference-parts", [0, -6, -2, 0], [-1, 3, -2, 0]],
  // x를 -x로: 허수부분의 두 근의 부호를 바꾼다
  ["abs-quadratic-pure", [3, -2, 1, 4], [3, -2, -4, -1]],
  // 늘린 공개 유형: y의 부호를 바꾸면 합이 차가 된다(검토 263)
  ["sum-of-absolute-values", [0, 5, 3], [1, 5, -3]],
  // x, y를 함께 실수배(검토 123 · 125)
  ["sum-of-absolute-values", [0, 5, 3], [0, 10, 6]],
  // (m, a)를 같은 배로(검토 295 · 300)
  ["zero-at-a-common-root", [1, 2], [2, 4]],
  ["zero-at-a-common-root", [1, 2], [-3, -6]],
  // 실수부분이 정하는 (a, b)가 같다(검토 194 · 200)
  ["pure-by-completing-squares", [2, 3, 1, 1, 1], [2, 3, 2, -1, 0]],
  // 상수 c만 다르다(검토 347~355)
  ["symmetric-pair-of-equations", [2, 10], [-2, 20]],
  // 남은 두 인수가 같다(검토 377 · 382)
  ["zero-for-every-k-and-once-more", [1, 2, 2, 3], [3, 2, 2, 3]],
  // 합의 부호만 바꾼 것(검토 162 · 165)
  ["ratio-and-sum-of-parts", ["x", "y", 2, 6], ["x+y", "y", 2, -6]],
];
