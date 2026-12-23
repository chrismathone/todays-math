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

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10201_CELLS = {
  "기본 객관식": 39,
  "기본 단답형": 38,
  "기본 서술형": 38,
  // 정답 번호 한 곳이 삼분의 일을 넘지 않게 sign-of-parts-sum을 여섯으로
  "응용 객관식": 34,
  "응용 단답형": 38,
  "응용 서술형": 38,
  // 같은 까닭으로 grid-neither-count를 여섯, count-neither-real-nor-pure는 늘리지 않음
  "심화하 객관식": 29,
  "심화하 단답형": 38,
  "심화하 서술형": 38,
  // natural-pairs-from-parts는 늘리지 않음(갈래 상한과 정답 자리), 새 구조 squares는 걷음(보기 간격과 정답 자리)
  "심화중 객관식": 16,
  "심화중 단답형": 38,
  "심화중 서술형": 38,
  // lattice-circle-hyperbola를 여섯으로
  "심화상 객관식": 35,
  "심화상 단답형": 38,
  "심화상 서술형": 38,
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
  it("새 구조는 열일곱이고 저마다 열 문항을 고른다(정답 자리를 고르게 하느라 모자란 셋은 보고)", () => {
    const short: Record<string, number> = {
      "lattice-circle-hyperbola": 6,
      "sign-of-parts-sum": 6,
      "grid-neither-count": 6,
    };
    expect(x01Extra).toHaveLength(17);
    for (const s of x01Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(short[s.key] ?? 10);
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
      const twin = (s?.more as unknown as { twin?: Twin } | undefined)?.twin;
      expect(twin, key).toBeDefined();
      expect(JSON.stringify(twin!(...a)), key).toBe(
        JSON.stringify(twin!(...b)),
      );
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
  ["chain-classification", [3, 1, 2], [-3, -1, -2]],
  // x를 -x로: 허수부분의 두 근의 부호를 바꾼다
  ["abs-quadratic-pure", [3, -2, 1, 4], [3, -2, -4, -1]],
];
