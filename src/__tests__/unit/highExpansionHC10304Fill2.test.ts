// @vitest-environment node
/**
 * HC10304 확장 판 마지막 채우기(`common1/x304fill2.ts`). 공통 검사(해설 · 오답 · 채점 줄의 식, 뒤 차시의 말)는
 * `highExpansionHC10304.test.ts`가 차시 전체에 돌린다. 여기서는 유형마다
 * - 이 파일에 따로 적은 셈(남은 학생 가운데 번호가 가장 작은 학생의 조를 통째로 고르는 차례 — 제품의 검산은 조마다
 *   이름을 붙여 늘어놓은 뒤 열쇠로 모은다)으로 모든 나눔을 늘어놓아 정답을 다시 구하고,
 * - 발문의 글로 된 조건을 하나씩 뺀 셈의 값이 정답과 다른지,
 * - 발문의 판단 하나를 거꾸로 읽은 셈의 값이 정답과 다른지,
 * - 갈래가 둘 이상이고 한 갈래가 절반을 넘지 않는지, 객관식 정답 자리가 셋 이상인지
 * 를 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import {
  backSlip,
  x304Fill2,
} from "@/lib/examStudy/families/high/common1/x304fill2";

const wide = highExpansionFamilies().filter((f) => f.high.lesson === "HC10304");
const famOf = (key: string) => wide.find((f) => f.high.spec.key === key)!;
const num = (s: string) => Number(s.replace(/\$/g, ""));
/** 조건으로 만든 문항의 정답 값(객관식도 보기 번호가 아니라 값). 낸 문항의 차례는 조건의 차례와 다르다. */
const made = (s: (typeof x304Fill2)[number], args: readonly unknown[]) =>
  num((s.make as (...a: unknown[]) => { answer: string })(...args).answer);

/**
 * 학생 0 ~ n-1 을 크기 목록 sizes(차례 없음)의 조로 나눈 것을 하나씩 만든다. 남은 학생 가운데 번호가 가장 작은 학생이 든
 * 조의 크기와 함께 들 학생을 고르므로 같은 나눔을 두 번 만들지 않는다.
 */
function blocks(n: number, sizes: readonly number[]): number[][][] {
  const out: number[][][] = [];
  const go = (left: number[], need: number[], cur: number[][]) => {
    if (!left.length) {
      if (!need.length) out.push(cur);
      return;
    }
    const [first, ...rest] = left;
    for (const s of [...new Set(need)]) {
      const i = need.indexOf(s);
      const after = [...need.slice(0, i), ...need.slice(i + 1)];
      // rest 에서 s-1 명을 고른다.
      const pick = (from: number, chosen: number[]) => {
        if (chosen.length === s - 1) {
          go(
            rest.filter((x) => !chosen.includes(x)),
            after,
            [...cur, [first!, ...chosen]],
          );
          return;
        }
        for (let j = from; j < rest.length; j++)
          pick(j + 1, [...chosen, rest[j]!]);
      };
      pick(0, []);
    }
  };
  go(
    Array.from({ length: n }, (_, i) => i),
    [...sizes],
    [],
  );
  return out;
}
const same = (m: number, k: number) => Array.from({ length: k }, () => m);
const ofWho = (g: number[][], x: number) => g.find((b) => b.includes(x))!;

/** 꼴마다 학생 n명일 때 따로 센 나눔의 수 */
const shape = (form: number, n: number) =>
  form === 0 ? [n / 2, n / 2] : form === 1 ? [2, 2, n - 4] : same(2, n / 2);
const studentRange = (form: number) =>
  form === 1 ? [5, 6, 7, 8, 9, 10, 11, 12] : [2, 4, 6, 8, 10, 12, 14];
const findN = (form: number, N: number, ways: (n: number) => number) =>
  studentRange(form).filter((n) => ways(n) === N);

const RECOUNT: Record<
  string,
  (a: number[]) => { answer: number; drops: Record<string, number | string> }
> = {
  "student-count-from-ways": ([form, n]) => {
    const N = blocks(n!, shape(form!, n!)).length;
    const hit = findN(form!, N, (x) => blocks(x, shape(form!, x)).length);
    expect(hit).toHaveLength(1);
    // «인원이 같은 두 조» · «두 명씩 짝»을 빼면 두 조 · 짝의 크기가 정해지지 않는다: 크기가 아무래도 되는 두 조로 나눔.
    const anyTwo = (x: number) => (2 ** x - 2) / 2;
    const drops: Record<string, string> =
      form === 1
        ? {
            "두 명인 조 두 개": JSON.stringify(
              findN(1, N, (x) => blocks(x, [x - 2, 1, 1]).length),
            ),
          }
        : { "인원이 같은 · 두 명씩": JSON.stringify(findN(form!, N, anyTwo)) };
    return { answer: hit[0]!, drops };
  },
  "tasks-for-some-groups": ([m, k, t]) => {
    const n = m! * k!;
    const all = blocks(n, same(m!, k!));
    // 과제 t개를 서로 다른 조에 하나씩: 조의 차례 있는 고르기를 늘어놓는다.
    const ordered = (g: number[][]) => {
      let c = 0;
      const go = (used: number[], left: number) => {
        if (!left) {
          c++;
          return;
        }
        for (let i = 0; i < g.length; i++)
          if (!used.includes(i)) go([...used, i], left - 1);
      };
      go([], t!);
      return c;
    };
    const unordered = (g: number[][]) => {
      // 같은 과제(차례 없음)이면 조 t개를 고르기만 한다.
      let c = 0;
      const go = (from: number, left: number) => {
        if (!left) {
          c++;
          return;
        }
        for (let i = from; i < g.length; i++) go(i + 1, left - 1);
      };
      go(0, t!);
      return c;
    };
    const answer = all.reduce((s, g) => s + ordered(g), 0);
    return {
      answer,
      drops: {
        "과제를 맡기기": all.length,
        ...(t! >= 2
          ? { "서로 다른 과제": all.reduce((s, g) => s + unordered(g), 0) }
          : {}),
      },
    };
  },
  "apart-from-two-classmates": ([m, k]) => {
    const all = blocks(m! * k!, same(m!, k!));
    // A = 0, B = 1, D = 2
    const away = (g: number[][], x: number) => !ofWho(g, 1).includes(x);
    return {
      answer: all.filter((g) => away(g, 0) && away(g, 2)).length,
      drops: {
        "A와 같은 조가 될 수 없고": all.filter((g) => away(g, 2)).length,
        "D와도 같은 조가 될 수 없을": all.filter((g) => away(g, 0)).length,
      },
    };
  },
};

const FLIP: Record<
  string,
  { why: string; count: (a: number[]) => number | null }
> = {
  "student-count-from-ways": {
    why: "인원이 같은 조끼리의 차례를 지우지 않음",
    count: ([form, n]) => backSlip(form!, blocks(n!, shape(form!, n!)).length),
  },
  "tasks-for-some-groups": {
    why: "과제를 맡지 않는 조도 서로 구별된다고 봄",
    count: ([m, k, t]) => {
      const all = blocks(m! * k!, same(m!, k!));
      // 모든 조에 이름이 있는 셈: 나눔마다 조의 차례 k! 가지
      let f = 1;
      for (let i = 2; i <= k!; i++) f *= i;
      let p = 1;
      for (let i = 0; i < t!; i++) p *= k! - i;
      let r = 1;
      for (let i = 2; i <= k! - t!; i++) r *= i;
      expect(p * r).toBe(f);
      return all.length * f;
    },
  },
  "apart-from-two-classmates": {
    why: "A와 D도 서로 다른 조에 들어야 한다고 봄",
    count: ([m, k]) =>
      blocks(m! * k!, same(m!, k!)).filter(
        (g) => new Set([0, 1, 2].map((x) => ofWho(g, x))).size === 3,
      ).length,
  },
};

describe("HC10304 확장 판 마지막 채우기", () => {
  it("유형은 셋이고 정한 수를 모두 고른다", () => {
    expect(x304Fill2.map((s) => s.key)).toEqual([
      "student-count-from-ways",
      "tasks-for-some-groups",
      "apart-from-two-classmates",
    ]);
    expect(Object.keys(RECOUNT).sort()).toEqual(
      x304Fill2.map((s) => s.key).sort(),
    );
    const want: Record<string, number> = {
      "student-count-from-ways": 10,
      "tasks-for-some-groups": 8,
      "apart-from-two-classmates": 6,
    };
    for (const s of x304Fill2) {
      const f = famOf(s.key);
      expect(
        f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
        s.key,
      ).toBe(want[s.key]);
    }
  });

  it("따로 센 정답이 문항의 정답과 같고, 글로 된 조건을 하나씩 빼면 답이 달라진다", () => {
    const bad: string[] = [];
    for (const s of x304Fill2) {
      const f = famOf(s.key);
      if (s.format !== "객관식")
        expect(
          f.high.spec.args
            .map((_, v) => num(f.generate(0, v).answer))
            .sort((a, b) => a - b),
          s.key,
        ).toEqual(
          f.high.spec.args.map((a) => made(s, a)).sort((a, b) => a - b),
        );
      for (const args of f.high.spec.args) {
        const shown = made(s, args);
        const { answer, drops } = RECOUNT[s.key](args as number[]);
        if (answer !== shown)
          bad.push(
            `${s.key} ${JSON.stringify(args)} 정답 ${shown} ≠ 다시 센 값 ${answer}`,
          );
        for (const [why, w] of Object.entries(drops))
          if (w === answer || w === JSON.stringify([answer]))
            bad.push(`${s.key} ${JSON.stringify(args)} «${why}»를 빼도 ${w}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("발문의 판단 하나를 거꾸로 읽은 셈의 값은 정답과 다르다", () => {
    const bad: string[] = [];
    for (const s of x304Fill2) {
      const f = famOf(s.key);
      for (const args of f.high.spec.args) {
        const right = made(s, args);
        const flipped = FLIP[s.key].count(args as number[]);
        if (flipped === right)
          bad.push(
            `${s.key} ${JSON.stringify(args)} «${FLIP[s.key].why}»로 읽어도 ${right}`,
          );
      }
    }
    expect(bad).toEqual([]);
  });

  it("갈래가 둘 이상이고 한 갈래가 절반을 넘지 않으며, 객관식 정답 자리가 셋 이상이다", () => {
    for (const s of x304Fill2) {
      const f = famOf(s.key);
      const branches = new Map<string, number>();
      const marks = new Set<string>();
      for (const [v, args] of f.high.spec.args.entries()) {
        const b = (s.make as (...a: unknown[]) => { branch: string })(
          ...args,
        ).branch;
        branches.set(b, (branches.get(b) ?? 0) + 1);
        if (s.format === "객관식") marks.add(f.generate(0, v).answer.trim());
      }
      const total = f.high.spec.args.length;
      expect(branches.size, s.key).toBeGreaterThanOrEqual(2);
      expect(Math.max(...branches.values()), s.key).toBeLessThanOrEqual(
        Math.floor(total / 2),
      );
      if (s.format === "객관식")
        expect(marks.size, s.key).toBeGreaterThanOrEqual(3);
    }
  });

  it("과제를 맡지 않는 조가 하나뿐인 조건(모든 조가 구별되어 이름 있는 방과 같음)은 쓰지 않는다", () => {
    for (const args of famOf("tasks-for-some-groups").high.spec.args) {
      const [, k, t] = args as number[];
      expect(k! - t!).toBeGreaterThanOrEqual(2);
    }
  });
});
