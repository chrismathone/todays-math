/**
 * 공통수학1 기출 보강 — 새 판과 대체 유형. 정답은 엔진과 다른 길로 다시 센다.
 */
import { describe, expect, it } from "vitest";
import { generateHighGapProblem } from "@/lib/high/gap";
import {
  fourMistakes,
  generateHighGapRevision,
  REVISED,
  type RevisedProblem,
  UnusableVariant,
} from "@/lib/high/gapRevision/common1";
import {
  generateHighGapReplacement,
  REPLACEMENT,
} from "@/lib/high/gapRevision/common1New";

const SEED = 20261222;
const VARIANTS = Array.from({ length: 24 }, (_, v) => v);
const usable = (id: string): { v: number; p: RevisedProblem }[] =>
  VARIANTS.flatMap((v) => {
    try {
      return [{ v, p: generateHighGapRevision(id, SEED, v) }];
    } catch (e) {
      if (e instanceof UnusableVariant) return [];
      throw e;
    }
  });

const checkChoices = (p: RevisedProblem) => {
  expect(new Set([p.answer, ...p.distractors]).size).toBe(5);
  expect(p.mistakes.map((m) => m.value)).toEqual([...p.distractors]);
  for (const m of p.mistakes) expect(m.why.length).toBeGreaterThan(5);
  // 보기마다 분수의 크기가 같다 — 정답만 큰 분수면 풀지 않고도 보인다
  for (const c of [p.answer, ...p.distractors]) expect(c).not.toMatch(/\\frac/);
};

describe.each(Object.keys(REVISED))("%s 새 판", (id) => {
  it("발문과 답은 처음 판과 같고 오답 넷에 이름 붙은 실수가 있다", () => {
    const made = usable(id);
    // 수가 작으면 실수의 값이 겹쳐 스스로 거른다(H1-067 은 24개 중 13개) — 절반은 나와야 쓸 만하다
    expect(made.length).toBeGreaterThanOrEqual(VARIANTS.length / 2);
    for (const { v, p } of made) {
      const first = generateHighGapProblem(p.firstKey, SEED, v);
      expect(p.content).toBe(first.content);
      expect(p.answer).toBe(first.answer);
      checkChoices(p);
    }
  });
});

describe("막힌 까닭이 바로잡혔다", () => {
  it("경우의 수 차시의 색칠 풀이는 순열 기호를 쓰지 않는다", () => {
    for (const { p } of usable("H1-024")) {
      expect(p.solution).not.toMatch(/mathrm|!/);
      expect(p.solution).toContain("곱의 법칙");
      expect(p.difficulty).toBe("심화하");
    }
  });

  it("삼차식을 세우는 풀이는 셋째 계수까지 셈을 보인다", () => {
    const rows = usable("H1-045").filter(({ p }) => p.branch === "계수 비교");
    expect(rows.length).toBeGreaterThan(3);
    for (const { p } of rows) {
      expect(p.solution).not.toContain("연립하여 풀면");
      for (const name of ["a", "b", "c"])
        expect(p.solution).toMatch(new RegExp(`\\$${name}=-?\\d+\\$`));
      expect(p.solution).toContain("나머지정리");
    }
  });

  it("교과서와 같은 주사위 식은 내지 않는다", () => {
    for (const { p } of usable("H1-027"))
      expect(p.content).not.toContain("$abc+a+b+c$");
  });

  it("허근의 분수식과 계수의 합은 응용이다", () => {
    for (const id of ["H1-022", "H1-029"])
      for (const { p } of usable(id)) expect(p.difficulty).toBe("응용");
  });

  it("오답이 모자라면 채우지 않고 던진다", () => {
    expect(() =>
      fourMistakes(
        "$1$",
        [
          [1, "정답과 같다"],
          [2, "가"],
          [2, "나"],
          [3, "다"],
        ],
        "x",
      ),
    ).toThrow(UnusableVariant);
  });
});

type Point = readonly [number, number];
/** 이동을 한 걸음씩 따라가 센다 */
function walk(
  steps: readonly Point[],
  goal: Point,
  shut: Point | null,
  must: Point | null,
): number {
  const at = (p: Point, q: Point | null) =>
    q !== null && p[0] === q[0] && p[1] === q[1];
  const go = (p: Point, seen: boolean): number => {
    if (at(p, shut) || p[0] > goal[0] || p[1] > goal[1]) return 0;
    const now = seen || at(p, must);
    if (at(p, goal)) return now || must === null ? 1 : 0;
    return steps.reduce((s, d) => s + go([p[0] + d[0], p[1] + d[1]], now), 0);
  };
  return go([0, 0], false);
}

describe("대체 유형", () => {
  it.each(Object.keys(REPLACEMENT))("%s 는 네 갈래를 고르게 낸다", (id) => {
    const ps = VARIANTS.map((v) => generateHighGapReplacement(id, SEED, v));
    expect(new Set(ps.slice(0, 4).map((p) => p.branch)).size).toBe(4);
    for (const p of ps) {
      checkChoices(p);
      expect(p.solution).toContain("합의 법칙");
      expect(p.solution).not.toMatch(/mathrm|순열|조합/);
    }
  });

  it("H1-901 의 답은 세 자리 수를 모두 적어 센 것과 같다", () => {
    for (const v of VARIANTS) {
      const p = generateHighGapReplacement("H1-901", SEED, v);
      const n = p.facts.n!;
      const m = /숫자의 (차|합|곱).*?\$(\d+)\$ (이상|이하)인/.exec(p.content)!;
      const k = Number(m[2]);
      const ok = (a: number, b: number) => {
        const x =
          m[1] === "차" ? Math.abs(a - b) : m[1] === "합" ? a + b : a * b;
        return m[3] === "이상" ? x >= k : x <= k;
      };
      let count = 0;
      for (let a = 1; a <= n; a += 1)
        for (let b = 1; b <= n; b += 1)
          for (let c = 1; c <= n; c += 1) if (ok(a, b) && ok(b, c)) count += 1;
      expect(p.answer).toBe(`$${count}$`);
    }
  });

  it("H1-902 의 답은 이동을 하나씩 따라가 센 것과 같다", () => {
    for (const v of VARIANTS) {
      const p = generateHighGapReplacement("H1-902", SEED, v);
      const { w, h, a, b, branch } = p.facts as Record<
        "w" | "h" | "a" | "b" | "branch",
        number
      >;
      const third: Point = branch === 3 ? [2, 0] : [1, 1];
      const count = walk(
        [[1, 0], [0, 1], third],
        [w, h],
        branch === 1 ? [a, b] : null,
        branch === 2 ? [a, b] : null,
      );
      expect(p.answer).toBe(`$${count}$`);
    }
  });
});
