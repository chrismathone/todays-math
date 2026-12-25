/**
 * 공통수학2 HC20202 «원소의 개수에 따른 집합의 분류»의 차시 시험.
 *
 * 1. 뒤 차시의 말(부분집합 · ⊂ · 합집합 · 교집합 · 전체집합 · 여집합 · 차집합 · 서로소 · 합성함수)을 쓰지 않는다.
 * 2. count-traps: 문장의 집합을 이 시험이 따로(중괄호의 깊이로) 세어 옳고 그름이 정답과 맞는다 · 오답 설명대로
 *    판단을 뒤집으면 그 보기가 된다.
 * 3. finite-infinite-empty: «유한집합인 것»에는 공집합이 늘 든다 · 오답 설명에 적힌 집합만 뒤집으면 그 보기가 된다.
 * 4. count-arithmetic-range: 범위의 끝을 하나만 바꾸어도 개수가 달라진다 · «몫» 오류는 다른 답이다.
 * 5. count-from-condition: x² < N 의 정수는 음의 정수와 0 을 함께 센다.
 * 6. finite-by-coefficient: 정답과 오답 넷을 계수의 부호로 따로 센다(자연수를 대어 보는 제품의 셈과 다른 길).
 * 7. count-difference-explain: 흔한 오류를 끝까지 이으면 적힌 답이 되고 정답과 다르다.
 * 8. venn-count · count-operation-set: 정답의 셈과 오답이 서로 다름.
 * 9. bounded-but-infinite: 원소의 종류로 따로 가른 판단 · count-two-remainders · count-ordered-pairs: 하나씩 센 개수와
 *    오류대로 센 값 · sum-of-counts-by-discriminant: 근을 직접 구해 센 개수.
 * 10. count-to-range · divisor-count-equals · two-index-powers · abs-sum-classify: 하나씩 대어 센 값이 답이고 흔한 오류는 다른 답.
 * 11. indeterminate-pairs-count · finite-by-leading-coefficient · inequality-set-count · system-integer-count: 꼭짓점의 값이나
 *     하나씩 대어 본 다른 길로 센 개수가 답 · 흔한 오류와 보기가 서로 다름.
 * 12. count-of-two-quadratics · abs-equation-counts · ordered-pairs-recover · letter-dedup-two: 근의 공식이나 하나씩 대어
 *     센 값이 답 · 묶음의 판단을 뺀 값(drop)과 흔한 오류는 다른 답.
 * 13. equal-counts-two-quadratics: a 마다 두 방정식의 근을 집합으로 모아 센 개수가 같은 a 의 수가 답 · 흔한 오류 셋은 서로
 *     다르고 정답과 다르다.
 * 14. lattice-diamond-count: 정수 순서쌍을 하나씩 대어 센 개수 · power-remainder-set: 거듭제곱을 직접 구해 나눈 나머지를
 *     모은 개수가 답이고, 되풀이 밖에 남는 나머지가 있는 문항이 든다.
 */
import { describe, expect, it } from "vitest";

import { lesson } from "@/lib/examStudy/families/high/common2/HC20202";
import { endsB4 } from "@/lib/examStudy/families/high/common2/HC20202/count-arithmetic-range";
import { countTrapsAll } from "@/lib/examStudy/families/high/common2/HC20202/count-traps";
import { partsH5 } from "@/lib/examStudy/families/high/common2/HC20202/count-to-range";
import { partsH6 } from "@/lib/examStudy/families/high/common2/HC20202/divisor-count-equals";
import {
  L,
  pickText,
} from "@/lib/examStudy/families/high/common2/HC20202/pick";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const spec = (key: string) => lesson.specs.find((x) => x.key === key)!;
function usable(s: HighSpec): unknown[][] {
  const more = s.more!;
  return [...more.each()]
    .map((a) => [...(a as unknown[])])
    .filter(
      (a) =>
        !more.test?.(...(a as never[])) && !more.audit?.(...(a as never[])),
    );
}
function texts(s: HighSpec, args: unknown[]): string[] {
  let item: ReturnType<HighSpec["make"]>;
  try {
    item = s.make(...args);
  } catch {
    return [];
  }
  const prompts = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
  return [
    prompts[item.form ?? 0],
    ...item.slots.map(String),
    ...item.steps.flatMap((l) =>
      typeof l === "string" ? [l] : l.slice(0, 4).map(String),
    ),
    ...(item.wrong ?? []).flatMap(([v, why]) => [String(v), why]),
    item.answer,
  ];
}
/** 중괄호의 깊이로 맨 바깥 집합의 원소를 센다(이 시험의 셈 — 제품의 집합 자료구조를 쓰지 않는다) */
function countTop(tex: string): number {
  const t = tex.replace(/\s/g, "");
  if (t === "\\varnothing") return 0;
  expect(t.startsWith("\\{") && t.endsWith("\\}")).toBe(true);
  const body = t.slice(2, -2);
  if (!body) return 0;
  let depth = 0;
  let parts = 1;
  for (let i = 0; i < body.length; i += 1) {
    if (body.startsWith("\\{", i)) {
      depth += 1;
      i += 1;
    } else if (body.startsWith("\\}", i)) {
      depth -= 1;
      i += 1;
    } else if (body[i] === "," && depth === 0) parts += 1;
  }
  return parts;
}
/** 오답 설명에 «ㄱ을 옳 · ㄱ이 · ㄱ을 · ㄱ에»로 적힌 문장의 판단을 뒤집은 묶음 */
const flipped = (
  want: readonly number[],
  why: string,
  pattern: (l: string) => RegExp,
) =>
  pickText(
    [0, 1, 2].filter((i) => want.includes(i) !== pattern(L[i]!).test(why)),
  );

describe("HC20202", () => {
  it("뒤 차시의 말을 쓰지 않는다: 부분집합 · ⊂ · 합집합 · 교집합 · 전체집합 · 여집합 · 차집합 · 서로소 · 합성함수", () => {
    const LATER =
      /부분집합|합집합|교집합|전체집합|여집합|차집합|서로소|합성함수|f\(f\(|\\subset|\\cup|\\cap|\\not\\subset/;
    const bad = new Set<string>();
    for (const s of lesson.specs)
      for (const a of usable(s))
        for (const t of [s.title, s.plan, s.why, ...texts(s, a)])
          if (LATER.test(t)) bad.add(`${s.key}: ${t.match(LATER)![0]}`);
    expect([...bad]).toEqual([]);
  });

  it("count-traps: 집합을 따로 세어 옳고 그름이 정답과 맞고, 오답 설명대로 뒤집으면 그 보기다", () => {
    const s = spec("count-traps");
    // 문항은 고른 열을 적어 두었다(재검토 HC20202a) — 고른 원래 목록 전부를 본다
    const all = usable({
      ...s,
      more: { ...s.more!, each: () => countTrapsAll() },
    } as HighSpec);
    expect(all.length).toBeGreaterThan(100);
    for (const a of all) {
      const item = s.make(...a);
      const ok = item.slots.map((st) => {
        const hit = /^n\((.*)\)=(\d+)$/.exec(String(st));
        expect(hit, String(st)).not.toBeNull();
        return countTop(hit![1]!) === Number(hit![2]);
      });
      const want = [0, 1, 2].filter((i) => ok[i]);
      expect(item.answer, JSON.stringify(a)).toBe(pickText(want));
      expect(item.wrong).toHaveLength(4);
      for (const [w, why] of item.wrong!)
        expect(
          flipped(want, why, (l) => new RegExp(`${l}을 옳`)),
          why,
        ).toBe(w);
    }
  });

  it("finite-infinite-empty: 유한집합인 것에는 공집합이 들고, 오답 설명에 적힌 집합만 뒤집으면 그 보기다", () => {
    const s = spec("finite-infinite-empty");
    const all = usable(s);
    expect(all.length).toBeGreaterThan(50);
    for (const a of all) {
      const item = s.make(...a);
      const lines = item.steps.filter(
        (x): x is string => typeof x === "string",
      );
      const verdict = [0, 1, 2].map((i) =>
        lines.find((x) => x.startsWith(`${L[i]}. `))!,
      );
      const ask = a[0] as number;
      const want = [0, 1, 2].filter((i) => {
        const v = verdict[i]!;
        if (ask === 0) return /공집합이다\.$/.test(v);
        if (ask === 1) return /무한집합이다\.$/.test(v);
        return !/무한집합이다\.$/.test(v);
      });
      expect(item.answer, JSON.stringify(a)).toBe(pickText(want));
      if (ask === 2)
        for (const i of [0, 1, 2])
          if (/공집합이고/.test(verdict[i]!)) expect(want).toContain(i);
      for (const [w, why] of item.wrong!)
        expect(
          flipped(want, why, (l) => new RegExp(`${l}(을|이|에)`)),
          why,
        ).toBe(w);
    }
  });

  it("count-arithmetic-range: 끝을 하나만 바꾸어도 개수가 달라지고, «몫» 오류는 다른 답이다", () => {
    const s = spec("count-arithmetic-range");
    const all = usable(s) as [number, number, number, number][];
    expect(all.length).toBeGreaterThanOrEqual(10);
    for (const [form, d, r, count] of all) {
      const { a, b } = endsB4(form, d, r, count);
      const lo = form === 0 ? a : d + r;
      const n = (x: number, y: number) => {
        let c = 0;
        for (let t = x; t <= y; t += 1)
          if ((((t - r) % d) + d) % d === 0) c += 1;
        return c;
      };
      expect(n(lo, b)).toBe(count);
      expect(n(lo, b + 1)).not.toBe(count);
      if (form === 0) expect(n(a + 1, b)).not.toBe(count);
      expect(form === 0 ? Math.floor((b - a) / d) : Math.floor(b / d)).not.toBe(
        count,
      );
      expect(s.make(form, d, r, count).answer).toBe(`$${count}$`);
    }
  });

  it("count-from-condition: x² < N 의 정수는 음의 정수와 0 을 함께 센다", () => {
    const s = spec("count-from-condition");
    for (const a of usable(s) as [number, number, number, number][]) {
      if (a[0] !== 1) continue;
      const n = a[1];
      let r = 0;
      while ((r + 1) * (r + 1) < n) r += 1;
      expect(s.make(...a).answer).toBe(`$${2 * r + 1}$`);
    }
  });

  it("finite-by-coefficient: 정답과 오답 넷을 계수의 부호로 따로 세어 맞대고, 오답은 서로 다르고 정답과 다르다", () => {
    const s = spec("finite-by-coefficient");
    const all = usable(s) as [number, number, number, number][];
    expect(all.length).toBeGreaterThanOrEqual(10);
    for (const [dir, p, q, N] of all) {
      const as = Array.from({ length: dir === 0 ? N : p + 1 }, (_, i) => i + 1);
      // 이 시험의 셈: a>p · a=p · a<p 마다 «유한인가 · 공집합인가»를 부호로 정한다
      const finite = (a: number, e: { zero?: boolean; neg?: boolean }) => {
        if (a === p) {
          const allX = dir === 0 ? q >= 0 : q <= 0; // 0·x 와 q 의 대소가 참이면 자연수 전체
          return e.zero ? allX : !allX;
        }
        if (a > p) return dir === 0;
        // a<p: 바르게 풀면 ≤ 는 x ≥ (음수 또는 양수) → 무한, ≥ 는 x ≤ … → 유한
        if (e.neg) return dir === 0; // 부호를 안 바꾼 학생은 ≤ 를 x ≤ … 로 읽어 유한, ≥ 를 x ≥ … 로 읽어 무한
        return dir === 1;
      };
      const nonempty = (a: number) => {
        if (a === p) return false;
        if (dir === 0) return a > p && q > 0 && a - p <= q;
        return a < p && q < 0 && p - a <= -q;
      };
      const count = (e: { zero?: boolean; neg?: boolean }) =>
        as.filter((a) => finite(a, e)).length;
      const right = count({});
      const want = [
        count({ zero: true }),
        count({ neg: true }),
        as.filter((a) => finite(a, {}) && nonempty(a)).length,
        count({ zero: true, neg: true }),
      ];
      const item = s.make(dir, p, q, N);
      expect(item.answer, JSON.stringify([dir, p, q, N])).toBe(`$${right}$`);
      expect(item.wrong!.map(([v]) => v)).toEqual(want.map((v) => `$${v}$`));
      expect(new Set([...want, right]).size).toBe(5);
    }
  });

  it("count-difference-explain: 채점 기준의 흔한 오류는 끝까지 이어 가면 적힌 답이 되고 정답과 다르다", () => {
    const s = spec("count-difference-explain");
    for (const a of usable(s) as [number, number, number, number][]) {
      const [form, N, m, k] = a;
      let nD = 0;
      for (let d = 1; d <= N; d += 1) if (N % d === 0) nD += 1;
      const sign = form === 0 ? 1 : -1;
      const right = sign * (nD - k);
      const item = s.make(...a);
      expect(item.answer).toBe(`$${right}$`);
      const errs = item.steps
        .filter((l): l is [string, string, string, string] => Array.isArray(l))
        .map((l) => l[3]);
      const said = errs
        .slice(0, 2)
        .map((t) => Number(/답 \$(-?\d+)\$/.exec(t)![1]));
      // −0 은 0 으로(지면에는 0 으로 찍힌다)
      expect(said).toEqual([
        sign * (nD - 1 - k) + 0,
        sign * (nD - (k - 1)) + 0,
      ]);
      for (const v of said) expect(v).not.toBe(right);
      expect(errs[2]).toContain(`=${-right}$`);
      expect(m * k).toBeLessThanOrEqual(100);
    }
  });

  it("venn-count: 정답은 원마다 센 개수로 낸 값이고, 오답 넷은 서로 다르고 정답과 다르다", () => {
    const s = spec("venn-count");
    for (const a of usable(s) as [number, number, number, number][]) {
      const [p, q, r, ask] = a;
      let item: ReturnType<HighSpec["make"]>;
      try {
        item = s.make(...a);
      } catch {
        continue; // 그림에 칸이 모자란 조건은 문항이 되지 않는다
      }
      const right = ask === 0 ? p + 2 * q + r : p - r;
      expect(item.answer).toBe(`$${right}$`);
      const vs = item.wrong!.map(([v]) => v);
      expect(new Set([...vs, item.answer]).size).toBe(5);
    }
  });

  it("count-operation-set: 같은 값은 한 원소로 세어 짝의 수보다 작다", () => {
    const s = spec("count-operation-set");
    for (const a of usable(s)) {
      const item = s.make(...a);
      const [A, B] = item.slots.map((t) => String(t).split(", ").map(Number));
      const f = [
        (x: number, y: number) => x + y,
        (x: number, y: number) => x * y,
        (x: number, y: number) => x - y,
      ][a[0] as number]!;
      const vals = A!.flatMap((x) => B!.map((y) => f(x, y)));
      expect(item.answer).toBe(`$${new Set(vals).size}$`);
      expect(new Set(vals).size).toBeLessThanOrEqual(vals.length - 2);
    }
  });

  it("bounded-but-infinite: 원소의 종류로 따로 가른 판단이 정답과 맞고, 범위가 막힌 무한집합이 늘 하나 이상 든다", () => {
    const s = spec("bounded-but-infinite");
    for (const a of usable(s)) {
      const item = s.make(...a);
      // 이 시험의 판단: 유리수 · 실수 · «n 은 자연수»(끝이 없는 n)이면 무한
      const inf = item.slots.map((t) =>
        /유리수|실수|n\\text\{은 자연수\}/.test(String(t)),
      );
      expect(inf.some(Boolean)).toBe(true);
      const ask = a[0] as number;
      const want = [0, 1, 2].filter((k) => (ask === 0 ? !inf[k] : inf[k]));
      expect(item.answer).toBe(pickText(want));
      for (const [w] of item.wrong!) expect(w).not.toBe(item.answer);
    }
  });

  it("count-two-remainders: 하나씩 센 개수가 답이고, «a·b 의 배수» · «x=r 을 빠뜨림» 가운데 하나는 다른 답이다", () => {
    const s = spec("count-two-remainders");
    for (const a of usable(s) as [number, number, number, number][]) {
      const [x, y, r, N] = a;
      let n = 0;
      for (let v = 1; v <= N; v += 1) if (v % x === r && v % y === r) n += 1;
      expect(s.make(...a).answer).toBe(`$${n}$`);
      let ab = 0;
      for (let v = 1; v <= N; v += 1) if (v % (x * y) === r) ab += 1;
      expect(ab !== n || (r > 0 && n - 1 !== n)).toBe(true);
      expect(y % x).not.toBe(0);
    }
  });

  it("count-ordered-pairs: 순서쌍을 하나씩 센 개수가 답이고, 채점 기준의 오류 셋의 답이 그 오류대로 센 값이다", () => {
    const s = spec("count-ordered-pairs");
    for (const a of usable(s) as [number, number, number][]) {
      const [p, q, k] = a;
      const count = (x0: number, y0: number) => {
        let n = 0;
        for (let x = x0; x <= k; x += 1)
          for (let y = y0; y <= k; y += 1) if (p * x + q * y <= k) n += 1;
        return n;
      };
      const right = count(1, 1);
      const item = s.make(...a);
      expect(item.answer).toBe(`$${right}$`);
      // 기준마다 흔한 오류의 답을 모두 모은다(기준 1 은 끝 값의 실수 둘 — 재검토 HC20202a)
      const errs = item.steps
        .filter((l): l is [string, string, string, string] => Array.isArray(l))
        .flatMap((l) =>
          [...l[3].matchAll(/답 \$(-?\d+)\$/g)].map((m) => Number(m[1])),
        );
      let Y = 0;
      while (p + q * (Y + 1) <= k) Y += 1;
      let last = 0;
      for (let x = 1; p * x + q * Y <= k; x += 1) last += 1;
      // y=0 을 넣음 · 가장 큰 y 를 빠뜨림 · x 를 0 부터(y 는 1 부터) · y 의 값의 개수만 답함
      expect(errs).toEqual([count(1, 0), right - last, right + Y, Y]);
      for (const v of errs) expect(v).not.toBe(right);
    }
  });

  it("sum-of-counts-by-discriminant: 근을 직접 구해 센 실근의 개수의 합이 답이고, «실수»를 빼면 답이 달라진다", () => {
    const s = spec("sum-of-counts-by-discriminant");
    for (const a of usable(s)) {
      const item = s.make(...a);
      let total = 0;
      let complex = 0;
      for (const t of item.slots) {
        // x² + bx + c 의 꼴로 되돌린다: 이항해 둔 «x^2+c=bx» 는 우변을 넘긴다
        const std = /^x\^2([+-]\d+)x([+-]\d+)=0$/.exec(String(t));
        const moved = /^x\^2([+-]\d+)=(-?\d+)x$/.exec(String(t));
        expect(std ?? moved, String(t)).not.toBeNull();
        const b = std ? Number(std[1]) : -Number(moved![2]);
        const c = std ? Number(std[2]) : Number(moved![1]);
        const D = b * b - 4 * c;
        const roots =
          D < 0
            ? []
            : [...new Set([(-b + Math.sqrt(D)) / 2, (-b - Math.sqrt(D)) / 2])];
        for (const x of roots)
          expect(Math.abs(x * x + b * x + c)).toBeLessThan(1e-6);
        total += roots.length;
        complex += D === 0 ? 1 : 2;
      }
      expect(item.answer).toBe(`$${total}$`);
      expect(complex).not.toBe(total);
    }
  });

  it("count-letter-dedup: 근의 공식으로 구한 후보를 되넣어 센 합이 답이고, 되넣지 않은 합은 다르다", () => {
    const s = spec("count-letter-dedup");
    for (const a of usable(s) as [number, number, number, number][]) {
      const [P, Q, u, v] = a;
      const sols = (b: number, c: number) => {
        const D = b * b - 4 * c;
        return D < 0 ? [] : [(-b - Math.sqrt(D)) / 2, (-b + Math.sqrt(D)) / 2];
      };
      const cands = [
        ...sols(u, -P),
        ...sols(u, -Q),
        P - v,
        Q - v,
        ...sols(u - 1, -v),
      ];
      const uniq = [...new Set(cands.map((x) => Math.round(x * 1e9) / 1e9))];
      const n = (x: number) =>
        new Set([P, Q, x * x + u * x, x + v].map((y) => Math.round(y * 1e9)))
          .size;
      const kept = uniq.filter((x) => n(x) === 3);
      const sum = kept.reduce((t, x) => t + x, 0);
      expect(s.make(...a).answer).toBe(`$${Math.round(sum)}$`);
      expect(Math.round(uniq.reduce((t, x) => t + x, 0))).not.toBe(
        Math.round(sum),
      );
    }
  });

  it("empty-linear-param: x 에 수를 대어 본 해의 꼴로 가른 참 거짓이 정답과 맞는다", () => {
    const s = spec("empty-linear-param");
    for (const a of usable(s)) {
      const item = s.make(...a);
      const read = (t: string) => {
        const co = [0, 0, 0];
        for (const m of t.matchAll(/([+-]?)(\d*)(a\^2|a)?/g)) {
          if (!m[0]) continue;
          const k = m[3] === "a^2" ? 0 : m[3] === "a" ? 1 : 2;
          co[k]! += (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1);
        }
        return (x: number) => co[0]! * x * x + co[1]! * x + co[2]!;
      };
      const C = read(String(item.slots[0]));
      const R = read(String(item.slots[1]));
      // 해의 개수: 여러 x 를 대어 맞는 것의 수(0 · 1 · 전부)
      const kind = (v: number) => {
        const xs = [-3, -2, -1, 0, 0.5, 1, 2, 3, 7];
        const hit = xs.filter((x) => C(v) * x === R(v)).length;
        if (hit === xs.length) return "inf";
        if (hit === 0) return C(v) === 0 ? "empty" : "one";
        return "one";
      };
      const vs = item.slots.slice(2).map(Number);
      const tr = [
        kind(vs[0]!) === "inf",
        kind(vs[1]!) === "empty",
        kind(vs[2]!) === "one",
      ];
      expect(item.answer).toBe(pickText([0, 1, 2].filter((k) => tr[k])));
    }
  });

  it("abs-quadratic-count: 정수마다 직접 잰 개수가 답이고, 흔한 오류 셋의 답은 정답과 다르다", () => {
    const s = spec("abs-quadratic-count");
    for (const a of usable(s)) {
      const item = s.make(...a);
      // x 의 계수는 음수일 수도 있다(재검토 HC20202a — 평행이동해 근에 음수가 든 문항)
      const m = /^x\^2([+-]\d*)x([+-]\d+)?$/.exec(String(item.slots[0]))!;
      const b = m[1] === "+" ? 1 : m[1] === "-" ? -1 : Number(m[1]);
      const [p, c, k] = [-b, m[2] ? Number(m[2]) : 0, Number(item.slots[1])];
      let n = 0;
      for (let x = -50; x <= 50; x += 1) {
        const v = Math.abs(x * x - p * x + c);
        if (a[0] === 0 ? v < k : v <= k) n += 1;
      }
      expect(item.answer).toBe(`$${n}$`);
      const errs = item.steps
        .filter((l): l is [string, string, string, string] => Array.isArray(l))
        .flatMap((l) =>
          [...l[3].matchAll(/답 \$(-?\d+)\$/g)].map((x) => Number(x[1])),
        );
      expect(errs.length).toBe(4);
      for (const e of errs) expect(e).not.toBe(n);
    }
  });

  it("sumset-count-letter: 자연수 a 를 하나씩 대어 n(B)=5 인 것의 합이 답이고, 정답의 자리가 고르게 돈다", () => {
    const s = spec("sumset-count-letter");
    const ranks = new Set<number>();
    for (const a of usable(s) as [number, number][]) {
      const [p, q] = a;
      let sum = 0;
      for (let x = 1; x <= 100; x += 1) {
        if (x === p || x === q) continue;
        const B = new Set<number>();
        for (const y of [p, q, x]) for (const z of [p, q, x]) B.add(y + z);
        if (B.size === 5) sum += x;
      }
      const item = s.make(...a);
      expect(item.answer).toBe(`$${sum}$`);
      const vs = item.wrong!.map(([v]) => Number(String(v).replace(/\$/g, "")));
      expect(new Set([...vs, sum]).size).toBe(5);
      ranks.add(vs.filter((v) => v < sum).length);
    }
    expect(ranks.size).toBeGreaterThanOrEqual(3);
  });

  it("count-to-range: k 를 하나씩 늘려 센 n(A) 로 찾은 최댓값이 답이고, 흔한 오류 셋은 다른 답이다", () => {
    const s = spec("count-to-range");
    for (const a of usable(s) as [number, number, number, number][]) {
      const [p, b, r, m] = a;
      let best = -1;
      let n = 0;
      for (let k = 1; k <= 400; k += 1) {
        if (k % p === 0 || k % b === r) n += 1;
        if (n === m) best = k;
      }
      const item = s.make(...a);
      expect(item.answer).toBe(`$${best}$`);
      for (const e of Object.values(partsH5(...a).errors))
        expect(e).not.toBe(best);
    }
  });

  it("divisor-count-equals: 약수를 직접 센 수의 개수가 답이고, 흔한 오류 셋은 다른 답이다", () => {
    const s = spec("divisor-count-equals");
    for (const a of usable(s) as [number, number][]) {
      const [d, N] = a;
      let n = 0;
      for (let k = 1; k <= N; k += 1) {
        let c = 0;
        for (let x = 1; x <= k; x += 1) if (k % x === 0) c += 1;
        if (c === d) n += 1;
      }
      const item = s.make(...a);
      expect(item.answer).toBe(`$${n}$`);
      for (const e of Object.values(partsH6(...a).errors))
        expect(e).not.toBe(n);
    }
  });

  it("two-index-powers: 복소수를 직접 곱해 센 서로 다른 값의 개수가 답이고, 짝의 수보다 적다", () => {
    const s = spec("two-index-powers");
    const pw = (k: number): [number, number] =>
      [
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
      ][(k - 1) % 4] as [number, number];
    const mul = (
      x: [number, number],
      y: [number, number],
    ): [number, number] => [
      x[0] * y[0] - x[1] * y[1],
      x[0] * y[1] + x[1] * y[0],
    ];
    const add = (
      x: [number, number],
      y: [number, number],
    ): [number, number] => [x[0] + y[0], x[1] + y[1]];
    const f: ((
      u: [number, number],
      v: [number, number],
    ) => [number, number])[] = [
      (u, v) => add(u, v),
      (u, v) => add(u, [-v[0], -v[1]]),
      (u, v) => add(u, [2 * v[0], 2 * v[1]]),
      (u, v) => add(mul(u, u), v),
      (u, v) => mul(add(u, v), add(u, v)),
      (u, v) => add(mul(u, v), u),
      (u, v) => add(mul(u, u), mul(v, v)),
    ];
    for (const a of usable(s) as [number, number][]) {
      const [fi, range] = a;
      const top = range === 0 ? 20 : range;
      const seen = new Set<string>();
      for (let m = 1; m <= top; m += 1)
        for (let n = 1; n <= top; n += 1)
          seen.add(String(f[fi]!(pw(m), pw(n))));
      const item = s.make(...a);
      expect(item.answer).toBe(`$${seen.size}$`);
      const K = range === 0 ? 4 : range;
      expect(seen.size).toBeLessThan(K * K);
    }
  });

  it("abs-sum-classify: k 마다 해를 따로 구해 센 합이 답이고, 흔한 오류 셋은 서로 다르고 정답과도 다르다", () => {
    const s = spec("abs-sum-classify");
    for (const a of usable(s) as [number, number, number, number][]) {
      // 묻는 것: 0 n(A_k) 의 합 · 1 유한집합인 k 의 개수(재검토 HC20202a — 공집합도 유한집합)
      const [p, d, N, ask] = a;
      const q = p + d;
      let sum = 0;
      for (let k = 1; k <= N; k += 1) {
        // 반정수 간격으로 대어 본다 — 구간 전체가 해이면 무한집합
        let hits = 0;
        for (let x = 2 * (p - N); x <= 2 * (q + N); x += 1)
          if (Math.abs(x / 2 - p) + Math.abs(x / 2 - q) === k) hits += 1;
        if (hits <= 2) sum += ask === 1 ? 1 : hits;
      }
      const item = s.make(...a);
      expect(item.answer).toBe(`$${sum}$`);
      const errs = item.steps
        .filter((l): l is [string, string, string, string] => Array.isArray(l))
        .map((l) => Number(/답 \$(-?\d+)\$/.exec(l[3])![1]));
      expect(new Set([...errs, sum]).size).toBe(4);
    }
  });

  it("indeterminate-pairs-count: 완전제곱식의 꼭짓점 값으로 센 순서쌍이 답이고, 경계를 넣은 개수(drop)는 다르다", () => {
    const s = spec("indeterminate-pairs-count");
    const forms = [
      [1, 1],
      [2, 1],
      [1, 2],
      [2, 3],
    ];
    for (const a of usable(s) as [number, number, number, number][]) {
      const [fi, ask, N, M] = a;
      const [c, e] = forms[fi]!;
      let n = 0;
      for (let x = 1; x <= N; x += 1)
        for (let y = 1; y <= M; y += 1) {
          // 꼭짓점의 y 값 e·y − (c·x)²/4 의 부호 — 양수면 실근 없음, 음수면 두 실근 (4 배 하여 정수로)
          const low = 4 * e * y - c * c * x * x;
          if (ask === 0 ? low > 0 : low < 0) n += 1;
        }
      expect(s.make(...a).answer).toBe(`$${n}$`);
      expect(s.more!.drop!(...a)).not.toBe(`$${n}$`);
    }
  });

  it("finite-by-leading-coefficient: x 를 촘촘히 대어 정한 유한집합의 개수가 답이고, 보기 다섯은 서로 다르며 정답의 자리가 돈다", () => {
    const s = spec("finite-by-leading-coefficient");
    const ranks = new Set<number>();
    for (const a of usable(s) as [number, number, number][]) {
      // 묻는 것: 0 유한집합 · 1 무한집합(재검토 HC20202a — k = 0 이 무한집합에 든다)
      const [m, N, ask] = a;
      let n = 0;
      for (let k = -N; k <= N; k += 1) {
        let hits = 0;
        for (let j = -2000; j <= 2000; j += 1) {
          const x = j / 10;
          if (k * x * x - 2 * m * x + k <= 0) hits += 1;
        }
        if (hits <= 1 === (ask === 0)) n += 1;
      }
      const item = s.make(...a);
      expect(item.answer).toBe(`$${n}$`);
      const vs = item.wrong!.map(([v]) => Number(String(v).replace(/\$/g, "")));
      expect(new Set([...vs, n]).size).toBe(5);
      ranks.add(vs.filter((v) => v < n).length);
    }
    expect(ranks.size).toBeGreaterThanOrEqual(3);
  });

  it("inequality-set-count: 꼭짓점의 값이 음수인 k 를 센 개수가 답이고, 흔한 오류 셋은 서로 다르고 정답과도 다르다", () => {
    const s = spec("inequality-set-count");
    for (const a of usable(s) as [number, number, number][]) {
      const [r1, r2, N] = a;
      const [sk, t] = [r1 + r2, -r1 * r2];
      let n = 0;
      // x² − 2kx + sk + t 의 꼭짓점의 값 sk + t − k² 이 음수이면 두 근 사이가 해(무한집합)
      for (let k = -N; k <= N; k += 1) if (sk * k + t - k * k < 0) n += 1;
      const item = s.make(...a);
      expect(item.answer).toBe(`$${n}$`);
      const errs = item.steps
        .filter((l): l is [string, string, string, string] => Array.isArray(l))
        .map((l) => Number(/답 \$(-?\d+)\$/.exec(l[3])![1]));
      expect(new Set([...errs, n]).size).toBe(4);
    }
  });

  it("system-integer-count: 정수 a, x 를 하나씩 대어 센 개수가 답이고, a 의 범위를 넓히면 답이 달라진다", () => {
    const s = spec("system-integer-count");
    const count = (al: number, be: number, m: number, c: number, N: number) => {
      let n = 0;
      for (let a = -N; a <= N; a += 1) {
        let k = 0;
        for (let x = al; x <= be; x += 1) if ((x - m) * (x - a) < 0) k += 1;
        if (k === c) n += 1;
      }
      return n;
    };
    for (const a of usable(s) as [number, number, number, number, number][]) {
      const n = count(...a);
      expect(s.make(...a).answer).toBe(`$${n}$`);
      const [al, be, m, c, N] = a;
      expect(count(al, be, m, c, N + 1)).not.toBe(n);
    }
  });

  it("count-of-two-quadratics: 두 식의 근을 근의 공식으로 구해 센 n(A) 로 고른 a 의 합이 답이고, 흔한 오류 셋은 서로 다른 답이다", () => {
    const s = spec("count-of-two-quadratics");
    for (const a of usable(s) as [number, number][]) {
      const [c, k] = a;
      let sum = 0;
      for (let x = -150; x <= 150; x += 1) {
        const rs: number[] = [];
        for (const [p, q] of [
          [x, c],
          [c, x],
        ]) {
          const D = p * p - 4 * q;
          if (D >= 0) rs.push((-p + Math.sqrt(D)) / 2, (-p - Math.sqrt(D)) / 2);
        }
        const n = rs.filter(
          (r, i) => rs.findIndex((y) => Math.abs(y - r) < 1e-9) === i,
        ).length;
        if (n === k) sum += x;
      }
      const item = s.make(...a);
      expect(item.answer).toBe(`$${sum}$`);
      const errs = item.steps
        .filter((l): l is [string, string, string, string] => Array.isArray(l))
        .map((l) => Number(/답 \$(-?\d+)\$/.exec(l[3])![1]));
      expect(new Set([...errs, sum]).size).toBe(4);
    }
  });

  it("abs-equation-counts: 근의 공식으로 f(x)=±k 를 풀어 센 합이 답이고, 보기 다섯은 서로 다르다", () => {
    const s = spec("abs-equation-counts");
    for (const a of usable(s) as [number, number, number, number][]) {
      const [r1, w, K, start] = a;
      const r2 = r1 + w;
      let sum = 0;
      for (let k = start; k <= K; k += 1) {
        const xs: number[] = [];
        for (const v of [k, -k]) {
          const D = (r1 + r2) ** 2 - 4 * (r1 * r2 - v);
          if (D >= 0)
            xs.push((r1 + r2 + Math.sqrt(D)) / 2, (r1 + r2 - Math.sqrt(D)) / 2);
        }
        sum += xs.filter(
          (x, i) => xs.findIndex((y) => Math.abs(y - x) < 1e-9) === i,
        ).length;
      }
      const item = s.make(...a);
      expect(item.answer).toBe(`$${sum}$`);
      const vs = item.wrong!.map(([v]) => Number(String(v).replace(/\$/g, "")));
      expect(new Set([...vs, sum]).size).toBe(5);
    }
  });

  it("ordered-pairs-recover: k 를 늘리며 순서쌍을 직접 센 최댓값이 답이고, 같은 합을 한 번만 센 값(drop)은 다르다", () => {
    const s = spec("ordered-pairs-recover");
    for (const a of usable(s) as [number, number, number][]) {
      const [p, q, m] = a;
      let best = -1;
      for (let k = 1; k <= 200; k += 1) {
        let n = 0;
        for (let x = 1; x <= k; x += 1)
          for (let y = 1; y <= k; y += 1) if (p * x + q * y <= k) n += 1;
        if (n === m) best = k;
      }
      expect(s.make(...a).answer).toBe(`$${best}$`);
      expect(s.more!.drop!(...a)).not.toBe(`$${best}$`);
    }
  });

  it("letter-dedup-two: a 를 하나씩 대어 n(A)=2 인 것의 합이 답이고, 셋이 같아지는 값을 넣은 합(drop)은 다르다", () => {
    const s = spec("letter-dedup-two");
    const places = new Map<string, number>();
    for (const a of usable(s) as [number, number, number, number][]) {
      const item = s.make(...a);
      const [x, y, z] = item.slots.map(String);
      // 첫 원소는 a + u 또는 2a + u(재검토 HC20202a — 보기 1 이 늘 들던 것을 없앰)
      const one = /^(\d*)a([+-]\d+)?$/.exec(x!)!;
      const c = one[1] ? Number(one[1]) : 1;
      const u = Number(one[2] ?? 0);
      const v = Number(/^a\^2([+-]\d+)?$/.exec(y!)![1] ?? 0);
      const w = z === "-a" ? -1 : Number(z!.replace("a", ""));
      let sum = 0;
      for (let t = -60; t <= 60; t += 1)
        if (new Set([c * t + u, t * t + v, w * t]).size === 2) sum += t;
      const below = item.wrong!.filter(
        ([val]) => Number(String(val).replace(/\$/g, "")) < sum,
      ).length;
      places.set(String(below), (places.get(String(below)) ?? 0) + 1);
      expect(item.answer).toBe(`$${sum}$`);
      expect(s.more!.drop!(...a)).not.toBe(`$${sum}$`);
    }
    // 정답 자리 다섯이 모두 쓰인다
    expect(places.size).toBe(5);
  });

  it("equal-counts-two-quadratics: a 마다 두 방정식의 실근을 따로 세어 개수가 같은 a 의 수가 답이고, 흔한 오류 셋은 다른 답이다", () => {
    const s = spec("equal-counts-two-quadratics");
    for (const a of usable(s) as [number, number, number][]) {
      const item = s.make(...a);
      const [fa, fb, n] = item.slots.map(String);
      const [, sa, ca] = /^x\^2-2ax\+(\d+)a-(\d+)$/.exec(fa!)!.map(Number);
      const b = Number(/^x\^2-(\d+)x\+a$/.exec(fb!)![1]);
      const N = Number(n);
      // 근을 집합으로 모아 센다(판별식의 부호를 보지 않는다)
      const roots = (B: number, C: number) => {
        const D = B * B - 4 * C;
        if (D < 0) return 0;
        return new Set([(-B + Math.sqrt(D)) / 2, (-B - Math.sqrt(D)) / 2]).size;
      };
      let count = 0;
      for (let t = -N; t <= N; t += 1)
        if (roots(-2 * t, sa! * t - ca!) === roots(-b, t)) count += 1;
      expect(item.answer).toBe(`$${count}$`);
      const errors = item.steps
        .filter((x) => Array.isArray(x))
        .map((row) => /답 \$(-?\d+)\$/.exec(String(row[3]))![1]);
      expect(new Set(errors).size).toBe(3);
      expect(errors).not.toContain(String(count));
      expect(s.more!.drop!(...a)).not.toBe(`$${count}$`);
    }
  });

  it("lattice-diamond-count: 정수 순서쌍을 하나씩 대어 센 개수가 답이다", () => {
    const s = spec("lattice-diamond-count");
    const forms = new Set<number>();
    for (const a of usable(s) as [number, number][]) {
      const [form, k] = a;
      forms.add(form);
      let n = 0;
      for (let x = -10; x <= 10; x += 1)
        for (let y = -10; y <= 10; y += 1) {
          const inside =
            form === 2
              ? Math.abs(x) + 2 * Math.abs(y) <= k
              : Math.abs(x) + Math.abs(y) <= k && (form === 0 || x * y !== 0);
          if (inside) n += 1;
        }
      expect(s.make(...a).answer).toBe(`$${n}$`);
    }
    expect(forms.size).toBe(3);
  });

  it("power-remainder-set: 거듭제곱을 직접 구해 나눈 나머지를 모은 개수가 답이고, 되풀이 밖의 나머지가 남는 문항이 있다", () => {
    const s = spec("power-remainder-set");
    let withTail = 0;
    for (const a of usable(s) as [number, number][]) {
      const [base, m] = a;
      const seen: number[] = [];
      for (let k = 1; k <= 50; k += 1)
        seen.push(Number(BigInt(base) ** BigInt(k) % BigInt(m)));
      const set = new Set(seen);
      expect(s.make(...a).answer).toBe(`$${set.size}$`);
      // 처음 나머지가 다시 나오지 않으면 되풀이 밖에 남는 나머지가 있다
      if (!seen.slice(1).includes(seen[0]!)) withTail += 1;
    }
    expect(withTail).toBeGreaterThan(0);
  });
});
