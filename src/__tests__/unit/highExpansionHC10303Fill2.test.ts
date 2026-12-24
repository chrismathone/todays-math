// @vitest-environment node
/**
 * HC10303 확장 판 셋째 묶음(`common1/x303fill2.ts`). 공통 검사(해설 · 오답 · 채점 줄의 식, 뒤 차시의 말)는
 * `highExpansionHC10303.test.ts`가 차시 전체에 돌린다. 여기서는 유형마다
 * - 이 파일에 따로 적은 셈(제품의 검산과 다른 코드)으로 모든 경우를 늘어놓아 정답을 다시 구하고,
 * - 발문의 글로 된 조건을 하나씩 뺀 셈의 값이 정답과 다른지(쓰이지 않는 조건이 없는지),
 * - 발문의 판단 하나를 거꾸로 읽은 셈의 값이 정답과 다른지(빠뜨려도 답이 같은 조건이 없는지),
 * - 열 문항이면 갈래가 셋 이상이고 한 갈래가 절반을 넘지 않는지, 객관식 정답 자리가 세 곳 이상인지
 * 를 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import { x303Fill2 } from "@/lib/examStudy/families/high/common1/x303fill2";

const wide = highExpansionFamilies().filter((f) => f.high.lesson === "HC10303");
const sizeOf = (f: (typeof wide)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const famOf = (key: string) => wide.find((f) => f.high.spec.key === key)!;

/* ── 늘어놓아 세는 도구(제품 코드를 부르지 않는다) ─────────────────────── */
const range = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
function choose<T>(xs: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (xs.length < k) return [];
  const [h, ...t] = xs;
  return [...choose(t, k - 1).map((c) => [h, ...c]), ...choose(t, k)];
}
/** 서로 다른 것을 차례 있게 k개 늘어놓는 방법을 하나씩 만들어 센다 */
function arrangements(n: number, k: number): number {
  const walk = (used: Set<number>, left: number): number =>
    left === 0
      ? 1
      : range(1, n)
          .filter((x) => !used.has(x))
          .reduce((s, x) => s + walk(new Set([...used, x]), left - 1), 0);
  return walk(new Set(), k);
}
const num = (s: string) => Number(s.replace(/\$/g, ""));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 두 점을 잇는 방향을 약분하고 부호를 맞춘 것(같은 직선 위의 세 점은 두 쌍의 방향이 같다) */
function dirOf(p: readonly number[], q: readonly number[]) {
  let [x, y] = [q[0] - p[0], q[1] - p[1]];
  const g = gcd(x, y);
  [x, y] = [x / g, y / g];
  if (x < 0 || (x === 0 && y < 0)) [x, y] = [-x, -y];
  return `${x},${y}`;
}

/** 유형마다: 정답을 다시 세는 셈과, 글로 된 조건 하나를 뺀 셈들 */
const RECOUNT: Record<
  string,
  (a: number[]) => { answer: number; drops: Record<string, number | undefined> }
> = {
  "permutation-over-combination": ([n, r]) => {
    const p = arrangements(n, r);
    const c = choose(range(1, n), r).length;
    // 두 수를 함께 만족시키는 (n, r)를 모두 찾는다. n개에서 r개를 늘어놓는 수는 n 이상이므로 n은 순열의 수 이하이다.
    const fall = (m: number, s: number) =>
      range(0, s - 1).reduce((t, i) => t * (m - i), 1);
    const both: number[] = [];
    const onlyP: number[] = [];
    for (const m of range(1, p))
      for (let s = 1; s <= m && fall(m, s) <= p; s++) {
        if (fall(m, s) !== p) continue;
        onlyP.push(m + s);
        if (fall(m, s) / fall(s, s) === c) both.push(m + s);
      }
    expect(both, `${n},${r}`).toHaveLength(1);
    return {
      answer: both[0],
      // 순열의 수만으로는 (n, r)가 하나로 정해지지 않는다(n = 순열의 수, r = 1 도 맞는다).
      drops: { "조합의 수": onlyP.length > 1 ? Number.NaN : onlyP[0] },
    };
  },
  "cells-in-different-rows-and-columns": ([form, w, h, k]) => {
    const cells = range(0, h - 1).flatMap((y) =>
      range(0, w - 1).map((x) => [x, y]),
    );
    const all = choose(cells, k);
    const rowsApart = (t: number[][]) =>
      new Set(t.map((c) => c[1])).size === t.length;
    const colsApart = (t: number[][]) =>
      new Set(t.map((c) => c[0])).size === t.length;
    const answer = all.filter(
      (t) => rowsApart(t) && (form === 1 || colsApart(t)),
    ).length;
    return {
      answer,
      drops:
        form === 0
          ? {
              "같은 가로줄에 있지 않음": all.filter(colsApart).length,
              "같은 세로줄에 있지 않음": all.filter(rowsApart).length,
            }
          : { "같은 가로줄에 있지 않음": all.length },
    };
  },
  "circles-and-lines-most-intersections": ([form, a, b, k]) => {
    // 도형마다 [종류, 평행한 무리] — 짝마다 많아야 몇 점에서 만나는지 더하고, 한 점을 지나는 직선끼리는 한 점으로 모은다.
    const shapes = [
      ...range(1, a).map(() => ["원", -1] as const),
      ...range(1, b).map(
        (i) => ["직선", form === 1 && i <= k ? 0 : i] as const,
      ),
    ];
    const meet = (concurrent: boolean, parallel: boolean) => {
      let pts = 0;
      let lineLine = 0;
      for (const [p, q] of choose(shapes, 2)) {
        if (p[0] === "원" || q[0] === "원") pts += 2;
        else if (parallel && p[1] === q[1]) continue;
        else lineLine++;
      }
      return pts + (concurrent ? Math.min(lineLine, 1) : lineLine);
    };
    return {
      answer: meet(form === 2, form === 1),
      drops:
        form === 1
          ? { "직선 가운데 몇 개는 평행": meet(false, false) }
          : form === 2
            ? { "모두 한 점을 지남": meet(false, false) }
            : {},
    };
  },
  "triangles-from-lattice-points": ([a, b]) => {
    const pts = range(0, b - 1).flatMap((y) =>
      range(0, a - 1).map((x) => [x, y]),
    );
    const all = choose(pts, 3);
    const flat = all.filter(([p, q, r]) => dirOf(p, q) === dirOf(p, r)).length;
    return {
      answer: all.length - flat,
      drops: { "세 점이 한 직선 위에 있으면 삼각형이 아님": all.length },
    };
  },
  "two-classifications-both-mixed": ([form, a, b, c, d, r]) => {
    // 사람마다 [학년, 성별(남 0 · 여 1)]
    const people = [
      ...range(1, a).map(() => [1, 0]),
      ...range(1, b).map(() => [1, 1]),
      ...range(1, c).map(() => [2, 0]),
      ...range(1, d).map(() => [2, 1]),
    ];
    const picks =
      form === 2
        ? choose(people, 4).filter(
            (t) => t.filter((p) => p[1] === 0).length === 2,
          )
        : choose(people, r);
    const grades = (t: number[][]) => new Set(t.map((p) => p[0])).size === 2;
    const sexes = (t: number[][]) => new Set(t.map((p) => p[1])).size === 2;
    const girl = (t: number[][]) => t.some((p) => p[1] === 1);
    const ok = form === 0 ? sexes : form === 1 ? girl : () => true;
    return {
      answer: picks.filter((t) => grades(t) && ok(t)).length,
      drops: {
        "1학년과 2학년이 모두": picks.filter(ok).length,
        ...(form === 0
          ? { "남학생과 여학생도 모두": picks.filter(grades).length }
          : {}),
        ...(form === 1
          ? { "여학생이 적어도 한 명": picks.filter(grades).length }
          : {}),
      },
    };
  },
};

/** 발문의 판단 하나를 거꾸로 읽은 셈(빠뜨리거나 맞바꾸어도 답이 같으면 그 판단은 문항이 묻지 않는다) */
const FLIP: Record<string, { why: string; count: (a: number[]) => number }> = {
  "permutation-over-combination": {
    why: "순열의 수를 조합의 수의 r배로 봄",
    count: ([n, r]) => {
      const p = arrangements(n, r);
      const c = choose(range(1, n), r).length;
      const s = p / c; // r! 대신 r 로 읽은 r
      const fall = (m: number, t: number) =>
        range(0, t - 1).reduce((u, i) => u * (m - i), 1);
      const m = range(1, 30).find(
        (x) => Number.isInteger(s) && fall(x, s) === p,
      );
      return m === undefined ? Number.NaN : m + s;
    },
  },
  "cells-in-different-rows-and-columns": {
    why: "«어느 두 칸도»를 «어떤 두 칸은»으로(가로줄만 다름은 세로줄로)",
    count: ([form, w, h, k]) => {
      const cells = range(0, h - 1).flatMap((y) =>
        range(0, w - 1).map((x) => [x, y]),
      );
      const all = choose(cells, k);
      if (form === 1)
        return all.filter((t) => new Set(t.map((c) => c[0])).size === t.length)
          .length;
      // 같은 가로줄의 짝도 같은 세로줄의 짝도 없는 것 대신, 그런 짝이 하나라도 있는 것
      return all.filter((t) =>
        choose(t, 2).some(([p, q]) => p[0] === q[0] || p[1] === q[1]),
      ).length;
    },
  },
  "circles-and-lines-most-intersections": {
    why: "두 원과 원과 직선도 한 점에서만 만난다고 봄",
    count: ([form, a, b, k]) => {
      const cc = choose(range(1, a), 2).length;
      const ll =
        form === 0
          ? choose(range(1, b), 2).length
          : form === 1
            ? choose(range(1, b), 2).length - choose(range(1, k), 2).length
            : 1;
      return cc + a * b + ll;
    },
  },
  "triangles-from-lattice-points": {
    why: "가로 · 세로와 기울기가 ±1인 줄만 직선으로 봄",
    count: ([a, b]) => {
      const pts = range(0, b - 1).flatMap((y) =>
        range(0, a - 1).map((x) => [x, y]),
      );
      const all = choose(pts, 3);
      const plain = new Set(["1,0", "0,1", "1,1", "1,-1"]);
      return all.filter(
        ([p, q, r]) => !(dirOf(p, q) === dirOf(p, r) && plain.has(dirOf(p, q))),
      ).length;
    },
  },
  "two-classifications-both-mixed": {
    why: "두 번 빠진 «한 칸에서만 뽑는 경우»를 되돌려 더하지 않음(남녀 두 명씩이면 한 학년에서만 뽑는 경우를 남녀를 가리지 않고 셈)",
    count: ([form, a, b, c, d, r]) => {
      const n = (m: number, s: number) => choose(range(1, m), s).length;
      if (form === 2)
        return n(a + c, 2) * n(b + d, 2) - n(a + b, 4) - n(c + d, 4);
      const all = n(a + b + c + d, r) - n(a + b, r) - n(c + d, r);
      return form === 0 ? all - n(a + c, r) - n(b + d, r) : all - n(a + c, r);
    },
  },
};

describe("HC10303 확장 판 셋째 묶음", () => {
  it("유형은 다섯이고 저마다 열 문항을 고른다", () => {
    expect(x303Fill2).toHaveLength(5);
    expect(Object.keys(RECOUNT).sort()).toEqual(
      x303Fill2.map((s) => s.key).sort(),
    );
    expect(Object.keys(FLIP).sort()).toEqual(
      x303Fill2.map((s) => s.key).sort(),
    );
    for (const s of x303Fill2) {
      expect(s.more!.count, s.key).toBe(10);
      expect(sizeOf(famOf(s.key)), s.key).toBe(10);
    }
  });

  it("따로 센 정답이 문항의 정답과 같고, 글로 된 조건을 하나씩 빼면 답이 달라진다", () => {
    const bad: string[] = [];
    for (const s of x303Fill2) {
      const f = famOf(s.key);
      const shown: number[] = [];
      const made: number[] = [];
      for (const [v, args] of f.high.spec.args.entries()) {
        const d = f.generate(0, v);
        shown.push(
          s.format === "객관식"
            ? num(
                d.content.match(
                  new RegExp(`^${d.answer} (\\$-?\\d+\\$)$`, "mu"),
                )![1],
              )
            : num(d.answer),
        );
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
    for (const s of x303Fill2)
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

  it("열 문항은 갈래가 셋 이상이고, 한 갈래가 절반을 넘지 않으며, 객관식 정답은 세 자리 이상에 있다", () => {
    for (const s of x303Fill2) {
      const f = famOf(s.key);
      const branches = new Map<string, number>();
      const marks = new Set<string>();
      for (const [v, args] of f.high.spec.args.entries()) {
        const b = (s.make as (...a: unknown[]) => { branch: string })(
          ...args,
        ).branch;
        branches.set(b, (branches.get(b) ?? 0) + 1);
        if (s.format === "객관식") marks.add(f.generate(0, v).answer);
      }
      expect(branches.size, s.key).toBeGreaterThanOrEqual(3);
      expect(Math.max(...branches.values()), s.key).toBeLessThanOrEqual(5);
      if (s.format === "객관식")
        expect(marks.size, s.key).toBeGreaterThanOrEqual(3);
    }
  });

  it("순열의 수와 조합의 수는 r이 셋 이상이고, 격자점에는 기울기가 ±1이 아닌 세 점의 줄이 있다", () => {
    for (const args of famOf("permutation-over-combination").high.spec.args)
      expect((args as number[])[1]).toBeGreaterThanOrEqual(3);
    for (const [a, b] of famOf("triangles-from-lattice-points").high.spec
      .args as number[][]) {
      const pts = range(0, b - 1).flatMap((y) =>
        range(0, a - 1).map((x) => [x, y]),
      );
      const plain = new Set(["1,0", "0,1", "1,1", "1,-1"]);
      const other = choose(pts, 3).some(
        ([p, q, r]) => dirOf(p, q) === dirOf(p, r) && !plain.has(dirOf(p, q)),
      );
      expect(other, `${a},${b}`).toBe(true);
    }
  });
});
