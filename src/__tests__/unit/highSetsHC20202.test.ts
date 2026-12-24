/**
 * 공통수학2 HC20202 «원소의 개수에 따른 집합의 분류»의 차시 시험.
 *
 * 1. 뒤 차시의 말(부분집합 · ⊂ · 합집합 · 교집합 · 전체집합 · 여집합 · 차집합 · 서로소 · 합성함수)을 쓰지 않는다.
 * 2. count-traps: 문장의 집합을 이 시험이 따로(중괄호의 깊이로) 세어 옳고 그름이 정답과 맞는다 · 오답 설명대로
 *    판단을 뒤집으면 그 보기가 된다.
 * 3. finite-infinite-empty: «유한집합인 것»에는 공집합이 늘 든다 · 오답 설명에 적힌 집합만 뒤집으면 그 보기가 된다.
 * 4. count-arithmetic-range: 범위의 끝을 하나만 바꾸어도 개수가 달라진다 · «몫» 오류는 다른 답이다.
 * 5. count-from-condition: x² < N 의 정수는 음의 정수와 0 을 함께 센다.
 */
import { describe, expect, it } from "vitest";

import { lesson } from "@/lib/examStudy/families/high/common2/HC20202";
import { endsB4 } from "@/lib/examStudy/families/high/common2/HC20202/count-arithmetic-range";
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
    const all = usable(s);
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
});
