// @vitest-environment node
/**
 * HC10304 확장 판 채우기 묶음(`common1/x304fill.ts`). 공통 검사(해설 · 오답 · 채점 줄의 식, 뒤 차시의 말)는
 * `highExpansionHC10304.test.ts`가 차시 전체에 돌린다. 여기서는 유형마다
 * - 이 파일에 따로 적은 셈(제품의 검산과 다른 차례로 늘어놓는 코드)으로 모든 나눔을 늘어놓아 정답을 다시 구하고,
 * - 발문의 글로 된 조건을 하나씩 뺀 셈의 값이 정답과 다른지,
 * - 발문의 판단 하나를 거꾸로 읽은 셈의 값이 정답과 다른지,
 * - 한 갈래가 절반을 넘지 않는지
 * 를 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import { x304Fill } from "@/lib/examStudy/families/high/common1/x304fill";

const wide = highExpansionFamilies().filter((f) => f.high.lesson === "HC10304");
const sizeOf = (f: (typeof wide)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const famOf = (key: string) => wide.find((f) => f.high.spec.key === key)!;
const num = (s: string) => Number(s.replace(/\$/g, ""));

/**
 * 팀 0 ~ n-1을 차례 없는 조로 나눈 것을 하나씩 만든다. 남은 팀 가운데 번호가 가장 작은 팀이 든 조를 먼저 통째로
 * 고르므로(제품의 검산은 팀을 하나씩 앞의 조에 넣는다) 같은 나눔을 두 번 만들지 않는다. 조의 크기 목록만 돌려준다.
 */
function blockSizes(n: number, k: number): number[][] {
  const out: number[][] = [];
  const go = (left: number[], sizes: number[]) => {
    if (!left.length) {
      if (sizes.length === k) out.push(sizes);
      return;
    }
    if (sizes.length === k) return;
    // 남은 팀 가운데 첫 팀과 함께 조에 들 팀을 나머지에서 고른다(부분집합을 비트로).
    const rest = left.slice(1);
    for (let mask = 0; mask < 1 << rest.length; mask++) {
      const mates = rest.filter((_, i) => mask & (1 << i));
      const next = rest.filter((_, i) => !(mask & (1 << i)));
      go(next, [...sizes, 1 + mates.length]);
    }
  };
  go(
    Array.from({ length: n }, (_, i) => i),
    [],
  );
  return out;
}
const played = (sizes: readonly number[]) =>
  sizes.reduce((s, x) => s + (x * (x - 1)) / 2, 0);

const RECOUNT: Record<
  string,
  (a: number[]) => { answer: number; drops: Record<string, number> }
> = {
  "league-games-fix-group-sizes": ([form, n, k, g]) => {
    const all = blockSizes(n, k);
    const lo = (p: number[]) => form === 0 || p.every((x) => x >= 2);
    const answer = all.filter((p) => lo(p) && played(p) === g).length;
    return {
      answer,
      drops: {
        "치르는 경기가 모두 정한 수": all.filter(lo).length,
        ...(form === 1
          ? {
              "조마다 팀은 두 개 이상": all.filter((p) => played(p) === g)
                .length,
            }
          : {}),
      },
    };
  },
};

const FLIP: Record<string, { why: string; count: (a: number[]) => number }> = {
  "league-games-fix-group-sizes": {
    why: "같은 경기 수가 되는 나눔을 하나만 찾음(조마다 두 팀 이상이면 그 조건을 빠뜨림)",
    count: ([form, n, k, g]) => {
      const all = blockSizes(n, k);
      if (form === 1) return all.filter((p) => played(p) === g).length;
      // 팀 수를 큰 것부터 쓴 나눔 가운데 가장 큰 조가 가장 큰 것 하나만 센다.
      const hit = all.filter((p) => played(p) === g);
      const key = (p: number[]) => [...p].sort((a, b) => b - a).join(",");
      const first = [...new Set(hit.map(key))].sort().reverse()[0];
      return hit.filter((p) => key(p) === first).length;
    },
  },
};

describe("HC10304 확장 판 채우기 묶음", () => {
  it("유형은 하나이고 팀 12개 이하에서 쓸 수 있는 여섯을 모두 고른다", () => {
    expect(x304Fill).toHaveLength(1);
    expect(Object.keys(RECOUNT).sort()).toEqual(
      x304Fill.map((s) => s.key).sort(),
    );
    expect(Object.keys(FLIP).sort()).toEqual(x304Fill.map((s) => s.key).sort());
    for (const s of x304Fill) {
      expect(s.more!.count, s.key).toBe(6);
      expect(sizeOf(famOf(s.key)), s.key).toBe(6);
    }
  });

  it("따로 센 정답이 문항의 정답과 같고, 글로 된 조건을 하나씩 빼면 답이 달라진다", () => {
    const bad: string[] = [];
    for (const s of x304Fill) {
      const f = famOf(s.key);
      const shown: number[] = [];
      const made: number[] = [];
      for (const [v, args] of f.high.spec.args.entries()) {
        shown.push(num(f.generate(0, v).answer));
        const mine = num(
          (s.make as (...a: unknown[]) => { answer: string })(...args).answer,
        );
        made.push(mine);
        const { answer, drops } = RECOUNT[s.key](args as number[]);
        if (answer !== mine)
          bad.push(
            `${s.key} ${JSON.stringify(args)} 정답 ${mine} ≠ 다시 센 값 ${answer}`,
          );
        for (const [why, w] of Object.entries(drops))
          if (w === answer)
            bad.push(`${s.key} ${JSON.stringify(args)} «${why}»를 빼도 ${w}`);
      }
      expect(
        [...shown].sort((a, b) => a - b),
        s.key,
      ).toEqual([...made].sort((a, b) => a - b));
    }
    expect(bad).toEqual([]);
  });

  it("발문의 판단 하나를 거꾸로 읽은 셈의 값은 정답과 다르다", () => {
    const bad: string[] = [];
    for (const s of x304Fill)
      for (const args of famOf(s.key).high.spec.args) {
        const right = num(
          (s.make as (...a: unknown[]) => { answer: string })(...args).answer,
        );
        const flipped = FLIP[s.key].count(args as number[]);
        if (flipped === right)
          bad.push(
            `${s.key} ${JSON.stringify(args)} «${FLIP[s.key].why}»로 읽어도 ${right}`,
          );
      }
    expect(bad).toEqual([]);
  });

  it("갈래가 셋이고 한 갈래가 절반을 넘지 않는다", () => {
    for (const s of x304Fill) {
      const branches = new Map<string, number>();
      for (const args of famOf(s.key).high.spec.args) {
        const b = (s.make as (...a: unknown[]) => { branch: string })(
          ...args,
        ).branch;
        branches.set(b, (branches.get(b) ?? 0) + 1);
      }
      expect(branches.size, s.key).toBe(3);
      expect(Math.max(...branches.values()), s.key).toBeLessThanOrEqual(3);
    }
  });
});
