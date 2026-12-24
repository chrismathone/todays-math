// @vitest-environment node
/**
 * HC10303 확장 판 둘째 묶음(`common1/x303fill.ts`). 공통 검사(해설 · 오답 · 채점 줄의 식, 뒤 차시의 말)는
 * `highExpansionHC10303.test.ts`가 차시 전체에 돌린다. 여기서는 유형마다
 * - 이 파일에 따로 적은 셈(제품의 검산과 다른 코드)으로 모든 경우를 늘어놓아 정답을 다시 구하고,
 * - 발문의 글로 된 조건을 하나씩 뺀 셈의 값이 정답과 다른지(쓰이지 않는 조건이 없는지),
 * - 열 문항이면 갈래가 셋 이상이고 한 갈래가 절반을 넘지 않는지, 객관식 정답 자리가 세 곳 이상인지
 * 를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x303Fill } from "@/lib/examStudy/families/high/common1/x303fill";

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
/** 같은 것을 여러 번 고를 수 있는(차례 없는) 고르기 */
function multi<T>(xs: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (!xs.length) return [];
  const [h, ...t] = xs;
  return [...multi(xs, k - 1).map((c) => [h, ...c]), ...multi(t, k)];
}
const num = (s: string) => Number(s.replace(/\$/g, ""));
const ipow = (k: number) =>
  [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ][k % 4];
const zsum = (t: readonly number[]) =>
  t.map(ipow).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);

/** 유형마다: 정답을 다시 세는 셈과, 글로 된 조건 하나를 뺀 셈들 */
const RECOUNT: Record<
  string,
  (a: number[]) => { answer: number; drops: Record<string, number | undefined> }
> = {
  "i-power-sum-of-chosen": ([form, n]) => {
    const ok = (z: number[]) =>
      form === 0
        ? z[1] === 0
        : form === 1
          ? z[0] === 0 && z[1] !== 0
          : z[0] === 0 && z[1] === 0;
    // 순허수는 네 수를 고른다(검토 116 · 119 · 122 — 세 수이면 «허수부분이 0이 아님»이 저절로 성립했다).
    const k = form === 0 ? 3 : 4;
    const answer = choose(range(1, n), k).filter((t) => ok(zsum(t))).length;
    return {
      answer,
      drops: {
        "서로 다른 수": multi(range(1, n), k).filter((t) => ok(zsum(t))).length,
        ...(form === 1
          ? {
              "허수부분이 0이 아님": choose(range(1, n), k).filter(
                (t) => zsum(t)[0] === 0,
              ).length,
            }
          : {}),
      },
    };
  },
  "square-difference-multiple": ([n, m]) => {
    const pairs = choose(range(1, n), 2);
    return {
      answer: pairs.filter(([b, a]) => (a * a - b * b) % m === 0).length,
      drops: {
        "서로 다른 두 수": multi(range(1, n), 2).filter(
          ([b, a]) => (a * a - b * b) % m === 0,
        ).length,
        "제곱의 차(차만 본다)": pairs.filter(([b, a]) => (a - b) % m === 0)
          .length,
      },
    };
  },
  "two-choosers-make-inequalities": ([form, n]) => {
    const xs = range(0, 4 * (n + 1)).map((k) => k / 4);
    const sols = ([p, q]: number[], [r, s]: number[]) =>
      xs.filter((x) =>
        form === 0
          ? p <= x && x <= q && r <= x && x <= s
          : form === 1
            ? p < x && x < q && r < x && x < s
            : (x - p) * (x - q) <= 0 &&
              (form === 2 ? (x - r) * (x - s) > 0 : (x - r) * (x - s) >= 0),
      ).length;
    const good = (a: number[], b: number[]) => {
      const k = sols(a, b);
      return form <= 1 ? k > 0 : form === 4 ? k === 1 : k === 0;
    };
    const pairs = choose(range(1, n), 2);
    let answer = 0;
    let apart = 0;
    for (const a of pairs)
      for (const b of pairs) {
        if (good(a, b)) {
          answer++;
          if (a.join() !== b.join()) apart++;
        }
      }
    // 갈래 3 · 4 는 같은 두 수를 고른 경우가 답에 들지 않아 그 단서를 발문에 두지 않았다.
    return {
      answer,
      drops: form <= 2 ? { "같은 두 수를 고를 수도 있다": apart } : {},
    };
  },
  "common-root-of-chosen-equations": ([form, n]) => {
    const roots = form === 1 ? multi(range(1, n), 2) : choose(range(1, n), 2);
    const share = (a: number[], b: number[]) => a.some((x) => b.includes(x));
    const pairs = choose(roots, 2);
    const answer = pairs.filter(([a, b]) =>
      form === 2 ? !share(a, b) : share(a, b),
    ).length;
    const other = form === 1 ? choose(range(1, n), 2) : multi(range(1, n), 2);
    const swapped = choose(other, 2).filter(([a, b]) =>
      form === 2 ? !share(a, b) : share(a, b),
    ).length;
    return {
      answer,
      drops: {
        [form === 1 ? "같은 수도 된다(중근)" : "서로 다른 두 수"]: swapped,
      },
    };
  },
  "divisor-pairs-product-divides": ([n]) => {
    const ds = range(1, n).filter((d) => n % d === 0);
    return {
      answer: choose(ds, 2).filter(([a, b]) => n % (a * b) === 0).length,
      drops: {
        "서로 다른 두 수": multi(ds, 2).filter(([a, b]) => n % (a * b) === 0)
          .length,
        "곱도 약수": choose(ds, 2).length,
      },
    };
  },
  "monotone-number-rank": ([form, k, x]) => {
    const ok = (v: number, strict: boolean, down: boolean) => {
      const d = String(v).split("").map(Number);
      return d.every(
        (c, i) =>
          i === 0 ||
          (down
            ? strict
              ? d[i - 1] > c
              : d[i - 1] >= c
            : strict
              ? d[i - 1] < c
              : d[i - 1] <= c),
      );
    };
    const list = (strict: boolean) =>
      range(10 ** (k - 1), 10 ** k - 1).filter((v) =>
        ok(v, strict, form === 1),
      );
    const all = list(true);
    const loose = list(false);
    if (form === 2)
      return {
        answer: all[x - 1],
        drops: { "차례로 커지는(같은 숫자 허용)": loose[x - 1] },
      };
    return {
      answer: all.indexOf(x) + 1,
      drops: { "차례로(같은 숫자 허용)": loose.indexOf(x) + 1 },
    };
  },
  "colour-row-with-chosen-colours": ([form, m, n]) => {
    const ways = (adj: boolean) => {
      let out: number[][] = [[]];
      for (let i = 0; i < m; i++)
        out = out.flatMap((w) => range(1, n).map((c) => [...w, c]));
      return out.filter(
        (w) => !adj || w.every((c, i) => i === 0 || c !== w[i - 1]),
      );
    };
    const used = (w: number[]) => new Set(w).size;
    const pick = (w: number[]) =>
      form === 0 ? used(w) === 3 : form === 1 ? used(w) <= 3 : used(w) >= 3;
    return {
      answer: ways(true).filter(pick).length,
      drops: {
        "이웃한 칸은 다른 색": ways(false).filter(pick).length,
        "색의 가짓수": ways(true).length,
      },
    };
  },
  "score-sum-of-chosen-problems": ([form, a, k, b, m, r, lo, hi]) => {
    const items = [...range(1, k).map(() => a), ...range(1, m).map(() => b)];
    const all = choose(range(0, k + m - 1), r);
    const sum = (t: number[]) => t.reduce((s, i) => s + items[i], 0);
    const ok = (z: number) =>
      form === 0 ? z <= hi : form === 1 ? z >= lo : lo <= z && z <= hi;
    return {
      answer: all.filter((t) => ok(sum(t))).length,
      drops: {
        "배점의 합의 범위": all.length,
        ...(form === 2
          ? { "아래 끝": all.filter((t) => sum(t) <= hi).length }
          : {}),
      },
    };
  },
  "at-least-one-girl-backward": ([g, n]) => {
    const V = choose(range(1, n + g), 3).filter((t) =>
      t.some((x) => x > n),
    ).length;
    // «적어도 한 명»을 빼면 전체 뽑기의 수가 V인 남학생의 수 — 없으면 -1
    const plain =
      range(1, 20).find((x) => choose(range(1, x + g), 3).length === V) ?? -1;
    return { answer: n, drops: { "여학생이 적어도 한 명": plain } };
  },
  "fix-a-wrong-count": ([form, a, b]) => {
    if (form === 0) {
      const all = choose(range(1, a + b), 3);
      return {
        answer: all.filter((t) => t.some((x) => x > a)).length,
        drops: { "여학생이 적어도 한 명": all.length },
      };
    }
    if (form === 1) {
      const all = choose(range(1, a), 3);
      return {
        answer: all.filter((t) => !t.every((x) => x <= b)).length,
        drops: { "한 직선 위의 점": all.length },
      };
    }
    const all = choose(range(1, a + b), 4);
    return {
      answer: all.filter((t) => t.filter((x) => x <= a).length === 2).length,
      drops: { "두 방향의 평행선": all.length },
    };
  },
  "pascal-rule-chain-sum": ([form, r, a, n]) => {
    const c = (p: number, q: number) => choose(range(1, p), q).length;
    if (form === 1)
      return {
        answer: range(0, n).reduce((s, j) => s + c(r + j, j), 0),
        drops: {},
      };
    return { answer: range(a, n).reduce((s, j) => s + c(j, r), 0), drops: {} };
  },
  "boys-girls-from-pair-counts": ([form, s, d]) => {
    const x = (s + d) / 2;
    const people = range(1, s);
    const boy = (p: number) => p <= x;
    // 첫째 꼴 «여학생이 적어도 한 명», 둘째 «남학생 2명과 여학생 1명», 셋째 «남학생이 여학생보다 많이»
    const pick = (t: number[]) =>
      form === 0
        ? !t.every(boy)
        : form === 1
          ? t.filter(boy).length === 2
          : t.filter(boy).length >= 2;
    const all = choose(people, 3);
    return {
      answer: all.filter(pick).length,
      drops: { "묻는 뽑기의 조건": all.length },
    };
  },
};

/**
 * 유형마다 발문의 판단 하나를 거꾸로 읽은 셈(검토 «조건을 거꾸로 읽어도 답이 같음» — 남녀를 맞바꿈, «이하»를 «미만»으로,
 * 순허수의 허수부분을 보지 않음). 이 값이 정답과 같으면 그 판단이 답에 드러나지 않는다.
 */
const FLIP: Record<string, { why: string; count: (a: number[]) => number }> = {
  "i-power-sum-of-chosen": {
    why: "실수 · 순허수 · 0 가운데 실수부분만 봄(실수는 허수부분만)",
    count: ([form, n]) =>
      form === 0
        ? choose(range(1, n), 3).filter((t) => zsum(t)[0] === 0).length
        : choose(range(1, n), 4).filter(
            (t) => zsum(t)[0] === 0 && (form === 1 || zsum(t)[1] !== 0),
          ).length,
  },
  "square-difference-multiple": {
    why: "제곱의 차 대신 합",
    count: ([n, m]) =>
      choose(range(1, n), 2).filter(([b, a]) => (a * a + b * b) % m === 0)
        .length,
  },
  "two-choosers-make-inequalities": {
    // 두 구간의 꼴(갈래 0 · 1)은 한쪽만 등호를 바꾸면 끝이 r<s 인 구간끼리라 겹침이 그대로다 — 두 부등식의 등호를 같이 바꾼다.
    why: "부등식의 등호를 거꾸로(구간의 꼴은 둘 다, 이차부등식의 꼴은 둘째만)",
    count: ([form, n]) => {
      const xs = range(0, 4 * (n + 1)).map((k) => k / 4);
      const sols = ([p, q]: number[], [r, s]: number[]) =>
        xs.filter((x) =>
          form === 0
            ? p < x && x < q && r < x && x < s
            : form === 1
              ? p <= x && x <= q && r <= x && x <= s
              : (x - p) * (x - q) <= 0 &&
                (form === 2 ? (x - r) * (x - s) >= 0 : (x - r) * (x - s) > 0),
        ).length;
      const good = (a: number[], b: number[]) => {
        const k = sols(a, b);
        return form <= 1 ? k > 0 : form === 4 ? k === 1 : k === 0;
      };
      const pairs = choose(range(1, n), 2);
      return pairs.flatMap((a) => pairs.filter((b) => good(a, b))).length;
    },
  },
  "common-root-of-chosen-equations": {
    why: "중근을 넣고 뺌을 거꾸로",
    count: ([form, n]) => {
      const roots = form === 1 ? choose(range(1, n), 2) : multi(range(1, n), 2);
      const share = (a: number[], b: number[]) => a.some((x) => b.includes(x));
      return choose(roots, 2).filter(([a, b]) =>
        form === 2 ? !share(a, b) : share(a, b),
      ).length;
    },
  },
  "divisor-pairs-product-divides": {
    why: "곱 대신 합이 약수",
    count: ([n]) => {
      const ds = range(1, n).filter((d) => n % d === 0);
      return choose(ds, 2).filter(([a, b]) => n % (a + b) === 0).length;
    },
  },
  "monotone-number-rank": {
    why: "큰 수부터 센 차례",
    count: ([form, k, x]) => {
      const d = (v: number) => String(v).split("").map(Number);
      const ok = (v: number) =>
        d(v).every(
          (c, i, w) => i === 0 || (form === 1 ? w[i - 1] > c : w[i - 1] < c),
        );
      const all = range(10 ** (k - 1), 10 ** k - 1).filter(ok);
      return form === 2 ? all[all.length - x] : all.length - all.indexOf(x);
    },
  },
  "colour-row-with-chosen-colours": {
    why: "«꼭 세 가지»를 «세 가지 이하»로, «이상»을 «초과»로",
    count: ([form, m, n]) => {
      let out: number[][] = [[]];
      for (let i = 0; i < m; i++)
        out = out.flatMap((w) => range(1, n).map((c) => [...w, c]));
      const ways = out.filter((w) =>
        w.every((c, i) => i === 0 || c !== w[i - 1]),
      );
      return ways.filter((w) =>
        form === 0 ? new Set(w).size <= 3 : new Set(w).size > 3,
      ).length;
    },
  },
  "score-sum-of-chosen-problems": {
    why: "«이하»를 «미만»으로, «이상»을 «초과»로",
    count: ([form, a, k, b, m, r, lo, hi]) => {
      const items = [...range(1, k).map(() => a), ...range(1, m).map(() => b)];
      const sum = (t: number[]) => t.reduce((s, i) => s + items[i], 0);
      const ok = (z: number) =>
        form === 0 ? z < hi : form === 1 ? z > lo : lo < z && z < hi;
      return choose(range(0, k + m - 1), r).filter((t) => ok(sum(t))).length;
    },
  },
  "at-least-one-girl-backward": {
    why: "남녀를 맞바꿈(남학생이 적어도 한 명)",
    count: ([g, n]) => {
      const V = choose(range(1, n + g), 3).filter((t) =>
        t.some((x) => x > n),
      ).length;
      return (
        range(1, 20).find(
          (x) =>
            choose(range(1, x + g), 3).filter((t) => t.some((y) => y <= x))
              .length === V,
        ) ?? -1
      );
    },
  },
  "fix-a-wrong-count": {
    why: "남녀를 맞바꿈 · 직선 위와 밖을 맞바꿈 · «셋 이상»을 «넷»으로",
    count: ([form, a, b]) => {
      if (form === 0)
        return choose(range(1, a + b), 3).filter((t) => t.some((x) => x <= a))
          .length;
      if (form === 1)
        return choose(range(1, a), 3).filter((t) => !t.every((x) => x > b))
          .length;
      return choose(range(1, a + b), 4).filter(
        (t) => t.some((x) => x <= a) && t.some((x) => x > a),
      ).length;
    },
  },
  "pascal-rule-chain-sum": {
    why: "첫 항을 바꾸거나 빠진 앞 항을 빼는 것을 잊음",
    count: ([form, r, a, n]) => {
      const c = (p: number, q: number) => choose(range(1, p), q).length;
      if (form === 1) return range(1, n).reduce((s, j) => s + c(r + j, j), 0);
      return a > r ? c(n + 1, r + 1) : c(n + 1, r + 1) - 1;
    },
  },
  "boys-girls-from-pair-counts": {
    why: "남녀를 맞바꿈",
    count: ([form, s, d]) => {
      const y = (s - d) / 2;
      const boy = (p: number) => p <= y;
      const pick = (t: number[]) =>
        form === 0
          ? !t.every(boy)
          : form === 1
            ? t.filter(boy).length === 2
            : t.filter(boy).length >= 2;
      return choose(range(1, s), 3).filter(pick).length;
    },
  },
};

/** 세는 식과 수가 같으면 같은 문항이다(검토 165 · 166 · 171 · 172 · 174 · 90 · 91 · 96). 식의 꼴과 수로 된 열쇠 */
const FORMULA: Record<string, (a: number[]) => string | undefined> = {
  // 셋을 뽑을 때 한 무리가 적어도 하나: C(모두, 3) − C(다른 무리, 3)
  "club-at-least-one": ([b, g, k]) =>
    k === 3 ? `least3:${b + g},${b}` : `least${k}:${b + g},${b}`,
  "at-least-one-girl-backward": ([g, n]) => `least3:${n + g},${n}`,
  "fix-a-wrong-count": ([form, a, b]) =>
    form === 0
      ? `least3:${a + b},${a}`
      : form === 1
        ? `least3:${a},${b}`
        : `c2c2:${[a, b].sort((x, y) => x - y)}`,
  "boys-girls-from-pair-counts": ([form, s, d]) =>
    form === 0 ? `least3:${s},${(s + d) / 2}` : undefined,
  // 두 무리에서 둘씩: C(p, 2) × C(q, 2)
  "parallelograms-from-two-line-families": ([p, q]) =>
    `c2c2:${[p, q].sort((x, y) => x - y)}`,
  "quadrilaterals-on-parallel-lines": ([p, q]) =>
    `c2c2:${[p, q].sort((x, y) => x - y)}`,
  "boys-and-girls-representatives": ([b, g, x, y]) =>
    x === 2 && y === 2 ? `c2c2:${[b, g].sort((u, w) => u - w)}` : undefined,
  // 셋을 뽑을 때 두 무리가 모두: p·C(q, 2) + C(p, 2)·q
  "triangles-from-points-on-two-lines": ([p, q]) =>
    `mix3:${[p, q].sort((x, y) => x - y)}`,
  // 셋을 뽑을 때 한 무리가 더 많이: C(t, 3) + C(t, 2)·s
  "more-teachers-than-students": ([t, s, k]) =>
    k === 3 ? `more3:${t},${s}` : undefined,
  // 배점이 낮은 문제의 개수 x 의 모임이 위의 셈과 같아지는 경우만(셋을 고를 때)
  "score-sum-of-chosen-problems": ([form, a, k, b, m, r, lo, hi]) => {
    if (r !== 3) return undefined;
    const z = (x: number) => a * x + b * (r - x);
    const X = range(Math.max(0, r - m), Math.min(k, r))
      .filter((x) =>
        form === 0
          ? z(x) <= hi
          : form === 1
            ? z(x) >= lo
            : lo <= z(x) && z(x) <= hi,
      )
      .join();
    const sorted = [k, m].sort((x, y) => x - y);
    return (
      (
        {
          "1,2": `mix3:${sorted}`,
          "0,1": `more3:${m},${k}`,
          "2,3": `more3:${k},${m}`,
          "1,2,3": `least3:${k + m},${m}`,
          "0,1,2": `least3:${k + m},${k}`,
        } as Record<string, string>
      )[X] ?? undefined
    );
  },
};

describe("HC10303 확장 판 둘째 묶음", () => {
  it("유형은 열둘이고 저마다 정한 수를 고른다(색칠은 «세 가지 이하» 넷을 빼고 둘을 더해 여덟)", () => {
    expect(x303Fill).toHaveLength(12);
    expect(Object.keys(RECOUNT).sort()).toEqual(
      x303Fill.map((s) => s.key).sort(),
    );
    expect(Object.keys(FLIP).sort()).toEqual(x303Fill.map((s) => s.key).sort());
    for (const s of x303Fill) {
      expect(s.more!.count, s.key).toBe(
        s.key === "colour-row-with-chosen-colours" ? 8 : 10,
      );
      expect(sizeOf(famOf(s.key)), s.key).toBe(s.more!.count);
    }
  });

  it("발문의 판단 하나를 거꾸로 읽은 셈의 값은 정답과 다르다", () => {
    const bad: string[] = [];
    for (const s of x303Fill)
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

  it("세는 식과 수가 같은 문항이 공개 · 늘린 판과 새 구조 사이에 없다", () => {
    const pool = [...highItemFamilies(), ...wide].filter(
      (f) => f.high.lesson === "HC10303",
    );
    const seen = new Map<string, string>();
    const bad: string[] = [];
    for (const f of pool) {
      const key = f.high.spec.key.replace(/~\d+$/, "");
      const tagOf = FORMULA[key];
      if (!tagOf) continue;
      for (const args of f.high.spec.args) {
        const tag = tagOf(args as number[]);
        if (!tag) continue;
        const who = `${f.high.spec.key} ${JSON.stringify(args)}`;
        if (seen.has(tag)) bad.push(`${who} = ${seen.get(tag)} (${tag})`);
        else seen.set(tag, who);
      }
    }
    // 열쇠를 다는 유형이 실제로 있어야 시험이 헛돌지 않는다.
    expect(seen.size).toBeGreaterThan(40);
    expect(bad).toEqual([]);
  });

  it("따로 센 정답이 문항의 정답과 같고, 글로 된 조건을 하나씩 빼면 답이 달라진다", () => {
    const bad: string[] = [];
    for (const s of x303Fill) {
      const f = famOf(s.key);
      // 서술형은 지면 차례가 조건의 차례와 달라, 조건마다의 정답은 make 로 받고 지면의 정답 모음과 견준다.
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

  it("열 문항은 갈래가 셋 이상이고, 한 갈래가 절반을 넘지 않으며, 객관식 정답은 세 자리 이상에 있다", () => {
    for (const s of x303Fill) {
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
      const total = f.high.spec.args.length;
      if (total === 10) expect(branches.size, s.key).toBeGreaterThanOrEqual(3);
      expect(Math.max(...branches.values()), s.key).toBeLessThanOrEqual(
        Math.floor(total / 2),
      );
      if (s.format === "객관식")
        expect(marks.size, s.key).toBeGreaterThanOrEqual(3);
    }
  });

  it("선수 개념 칸에 앞 단원의 판단을 적은 통합 유형은 그 차시를 적었다", () => {
    const pre = Object.fromEntries(x303Fill.map((s) => [s.key, s.pre]));
    expect(pre["i-power-sum-of-chosen"]).toEqual(
      expect.arrayContaining(["h1-02-04-c2", "h1-02-01-c4"]),
    );
    expect(pre["square-difference-multiple"]).toContain("h1-01-11-c6");
    expect(pre["two-choosers-make-inequalities"]).toEqual(
      expect.arrayContaining(["h1-02-24-c2", "h1-02-26-c1"]),
    );
    expect(pre["common-root-of-chosen-equations"]).toEqual(
      expect.arrayContaining(["h1-02-10-c1", "h1-02-20-c3"]),
    );
    expect(pre["score-sum-of-chosen-problems"]).toContain("h1-02-23-c4");
    expect(pre["at-least-one-girl-backward"]).toContain("h1-01-02-c1");
    expect(pre["boys-girls-from-pair-counts"]).toContain("h1-02-20-c1");
  });
});
