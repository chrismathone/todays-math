/**
 * 공통수학1 기출 보강 2차 — 새 판 26유형과 대체 유형 셋.
 * 처음 판과 발문 · 답이 같은지, 고쳐 쓴 해설이 «발문의 그 식»을 푸는지, 대체 유형의 답이 다른 길로도 같은지 본다.
 */
import { describe, expect, it } from "vitest";
import { generateHighGapProblem } from "@/lib/high/gap";
import {
  type RevisedProblem,
  UnusableVariant,
} from "@/lib/high/gapRevision/common1";
import {
  generateHighGapReplacementRound2,
  REPLACEMENT_ROUND2,
} from "@/lib/high/gapRevision/common1NewRound2";
import {
  generateHighGapRevisionRound2,
  REVISED_ROUND2,
} from "@/lib/high/gapRevision/common1Round2";

const SEED = 20261222;
const VARIANTS = Array.from({ length: 11 }, (_, v) => v);
const usable = (id: string): { v: number; p: RevisedProblem }[] =>
  VARIANTS.flatMap((v) => {
    try {
      return [{ v, p: generateHighGapRevisionRound2(id, SEED, v) }];
    } catch (e) {
      // H1-078 은 정수를 묻는 꼴만 고쳤다 — 다른 꼴은 발문을 못 읽고 멈춘다
      if (e instanceof UnusableVariant || id === "H1-078") return [];
      throw e;
    }
  });
const checkChoices = (p: RevisedProblem) => {
  expect(new Set([p.answer, ...p.distractors]).size).toBe(5);
  expect(p.mistakes.map((m) => m.value)).toEqual([...p.distractors]);
  for (const m of p.mistakes) expect(m.why).toMatch(/다$/);
};
/** `1-6+15`, `(-2)^{2}` 같은 수식의 값 — 글자가 있으면 null */
const value = (tex: string): number | null => {
  const s = tex
    .replaceAll("\\times", "*")
    .replace(/\^\{(\d)\}/g, "**$1")
    .replaceAll(" ", "");
  if (!/^[\d+\-*()]+$/.test(s) || /\d\(|\)\(|\)\d/.test(s)) return null;
  return Number(new Function(`return ${s}`)());
};
const evalPoly = (tex: string, x: number): number =>
  Number(
    new Function(
      "x",
      `return ${tex.replace(/\^\{(\d)\}/g, "**$1").replace(/(\d)x/g, "$1*x")}`,
    )(x),
  );

describe.each(Object.keys(REVISED_ROUND2))("%s 2차 새 판", (id) => {
  it("발문과 답은 처음 판과 같고 오답 넷에 이름 붙은 실수가 있다", () => {
    const made = usable(id);
    expect(made.length).toBeGreaterThanOrEqual(id === "H1-078" ? 3 : 9);
    for (const { v, p } of made) {
      const first = generateHighGapProblem(p.firstKey, SEED, v);
      expect(p.content).toBe(first.content);
      expect(p.answer).toBe(first.answer);
      checkChoices(p);
    }
  });
});

describe("고쳐 쓴 해설", () => {
  it("H1-072 의 해설이 구한 a, b 로 만든 식에 주어진 허근을 넣으면 0이다", () => {
    for (const { p } of usable("H1-072")) {
      const [a, b] = ["a", "b"].map((n) =>
        Number(new RegExp(`\\$${n}=[^$]*?=?(-?\\d+)\\$`).exec(p.solution)![1]),
      ) as [number, number];
      const cubic = /삼차방정식 \$x\^\{3\}(.*)=0\$/.exec(p.content)![1]!;
      const [, re, im] = /한 근이 \$(-?\d+)([+-]\d*)i\$/.exec(p.content)!;
      const [u, v] = [
        Number(re),
        Number(/\d/.test(im!) ? im : `${im}1`),
      ] as const;
      // (u+vi)² 과 (u+vi)³ 을 실수부분 · 허수부분으로 셈한다
      const z2 = [u * u - v * v, 2 * u * v] as const;
      const z3 = [z2[0] * u - z2[1] * v, z2[0] * v + z2[1] * u] as const;
      const known = cubic.startsWith("+ax");
      const c2 = known ? a : Number(/^([+-]\d+)x/.exec(cubic)![1]);
      const c1 = known ? b : a;
      const c0 = known ? Number(/([+-]\d+)$/.exec(cubic)![1]) : b;
      expect(z3[0] + c2 * z2[0] + c1 * u + c0).toBe(0);
      expect(z3[1] + c2 * z2[1] + c1 * v).toBe(0);
    }
  });

  it.each(["H1-036", "H1-047", "H1-048", "H1-019"])(
    "%s 의 수 등식은 모두 맞는다",
    (id) => {
      let seen = 0;
      for (const { p } of usable(id))
        for (const [, body] of p.solution.matchAll(/\$([^$]*=[^$]*)\$/g)) {
          const vs = body!
            .split("=")
            .map(value)
            .filter((x) => x !== null);
          if (vs.length < 2) continue;
          seen += 1;
          expect(new Set(vs).size, body).toBe(1);
        }
      expect(seen).toBeGreaterThan(5);
    },
  );

  it("인수를 찾는 풀이는 발문의 식에 대입하고 조립제법의 셈을 보인다", () => {
    for (const id of ["H1-036", "H1-047"])
      for (const { p } of usable(id)) {
        if (p.branch === "미정 계수") continue;
        const poly = /식 \$(x\^\{4\}[^$=]*)(?:=0)?\$/.exec(p.content)![1]!;
        const at = Number(/\$P\((-?\d+)\)=[^$]*=0\$/.exec(p.solution)![1]);
        expect(evalPoly(poly, at)).toBe(0);
        expect(p.solution.match(/조립제법/g)).toHaveLength(2);
      }
  });

  it("H1-047 의 인수분해는 전개하면 발문의 식이 된다", () => {
    for (const { p } of usable("H1-047")) {
      const poly = /다항식 \$([^$]*)\$/.exec(p.content)![1]!;
      const a = /에서 \$a=(-?\d+)\$/.exec(p.solution)?.[1] ?? "0";
      const f = /^\$P\(x\)=(\(x.*\))\$이므로/m.exec(p.solution)![1]!;
      for (const x of [-3, -1, 0, 2, 5])
        expect(
          evalPoly(f.replaceAll(")(", ")*("), x) -
            evalPoly(poly.replace("ax", `(${a})*x`), x),
        ).toBeCloseTo(0, 9);
    }
  });

  it("H1-072 는 삼차방정식의 근과 계수의 관계를 쓰지 않는다", () => {
    for (const { p } of usable("H1-072")) {
      expect(p.unitSection).toBe("삼차방정식과 사차방정식(2)");
      expect(p.solution).not.toMatch(/근과 계수|켤레|세 근/);
      expect(p.solution).toContain("항등식");
      expect(p.solution).toContain("실수이므로 허수부분에서");
    }
  });

  it("H1-048 은 성분끼리의 셈을 보인다", () => {
    for (const { p } of usable("H1-048")) {
      expect(p.solution).toContain("같은 자리의 성분끼리");
      expect(p.solution).not.toMatch(/[+-]0(?!\d)/);
    }
  });

  it("H1-002 는 나머지와 인수정리(2)로 옮긴다", () => {
    for (const { p } of usable("H1-002")) {
      expect(p.unitSection).toBe("나머지와 인수정리(2)");
      expect(p.firstKey).toContain("나머지와 인수정리(1)");
    }
  });
});

const num = (p: RevisedProblem) => Number(p.answer.slice(1, -1));
const REPLACED = Array.from({ length: 24 }, (_, v) => v);
const replaced = (id: string) =>
  REPLACED.map((v) => generateHighGapReplacementRound2(id, SEED, v));

describe("대체 유형", () => {
  it.each(Object.keys(REPLACEMENT_ROUND2))("%s 는 갈래를 고르게 낸다", (id) => {
    const [section, branches] = REPLACEMENT_ROUND2[id]!;
    const ps = replaced(id);
    expect(new Set(ps.map((p) => p.branch)).size).toBe(branches);
    for (const p of ps) {
      checkChoices(p);
      expect(p.unitSection).toBe(section);
      expect(p.difficulty).toBe("심화하");
    }
  });

  it("H1-903 — 두 실수를 근의 공식으로 구해 조건과 묻는 값을 확인한다", () => {
    for (const p of replaced("H1-903")) {
      const { s, m, V, cube } = p.facts as Record<string, number>;
      const root = Math.sqrt(s! * s! - 4 * m!);
      const [a, b] = [(s! + root) / 2, (s! - root) / 2];
      const e = cube ? -1 : 1;
      expect(a * b).toBeLessThan(0);
      expect((a * a + e) * (b * b + e)).toBeCloseTo(V!, 6);
      expect(p.content).toContain(`=${V}$일 때`);
      const k = cube ? 3 : 2;
      expect(a ** k + b ** k).toBeCloseTo(num(p), 6);
    }
  });

  it("H1-904 — 두 직선에서 잰 길이가 조건과 같다", () => {
    const width = (a: number, b: number, c: number) =>
      Math.sqrt(b * b - 4 * a * c) / a;
    for (const p of replaced("H1-904")) {
      const f = p.facts as Record<string, number>;
      const k = num(p);
      if (f.branch === 0) {
        const at = (y: number) => width(1, -2 * f.h!, f.c! - y);
        expect(at(k)).toBeCloseTo(f.r! * at(0), 6);
      } else
        for (const a of [0, 3, -8]) {
          const b = (a * a - (f.L! * f.p!) ** 2) / (4 * f.L!);
          expect(width(f.L!, a, b)).toBeCloseTo(f.p!, 6);
          expect(width(f.L!, a, b - k)).toBeCloseTo(f.d!, 6);
        }
    }
  });

  it("H1-905 — n 을 차례로 넣으면 소수가 되는 값은 하나뿐이다", () => {
    const prime = (v: number) => {
      for (let d = 2; d * d <= v; d += 1) if (v % d === 0) return false;
      return v > 1;
    };
    for (const p of replaced("H1-905")) {
      const { c2, c0 } = p.facts as Record<string, number>;
      const hits = Array.from({ length: 200 }, (_, i) => i + 1)
        .map((n) => [n, n ** 4 + c2! * n * n + c0!] as const)
        .filter(([, v]) => prime(v));
      expect(hits).toHaveLength(1);
      expect(hits[0]![0] + hits[0]![1]).toBe(num(p));
    }
  });
});
