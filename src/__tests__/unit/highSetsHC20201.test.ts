/**
 * 공통수학2 HC20201 «집합의 뜻과 표현»의 차시 시험(첫 검토의 막는 흠 · 고칠 흠이 되살아나지 않게).
 *
 * 1. 뒤 차시의 기호 n( ) 가 발문 · 해설 · 채점 기준 · 오답 설명 어디에도 없다(검토 4 — HC20202 의 기호).
 * 2. 합을 묻는 유형에서 «0 을 빠뜨림 · x 와 y 가 같은 짝을 뺌 · 같은 값을 두 번 셈»의 합이 정답과 다르다(검토 5).
 * 3. 연산으로 만든 집합 두 유형(A2 · A6)은 한 열쇠를 쓰고, 맞바꿈 · 평행이동 · 배수 · 부호 · x−y 를 지운다(검토 1).
 */
import { describe, expect, it } from "vitest";

import { lesson } from "@/lib/examStudy/families/high/common2/HC20201";
import {
  opTwin,
  sameDropped,
  made,
  SMALL,
} from "@/lib/examStudy/families/high/common2/HC20201/ops";
import { distinctLetterElements } from "@/lib/examStudy/families/high/common2/HC20201/distinct-letter-elements";
import { twoMembershipLetter } from "@/lib/examStudy/families/high/common2/HC20201/two-membership-letter";
import {
  closureForcedElements,
  forcedH1,
  fr,
  keyF,
  sumF,
  wrongsH1,
  type F,
  type HowH1,
} from "@/lib/examStudy/families/high/common2/HC20201/closure-forced-elements";
import {
  divisors,
  nums,
  sum,
} from "@/lib/examStudy/families/high/common2/sets/core";
import {
  configsT2,
  KINDS_T2,
  kindT2,
  quantityT2,
} from "@/lib/examStudy/families/high/common2/HC20201/product-set-recover";
import { valuesT1 } from "@/lib/examStudy/families/high/common2/HC20201/element-sum-two-quadratics";
import { twinKeys } from "@/lib/examStudy/families/high/more";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

/**
 * 고정표로 묶기 전의 유형 — 심화 셋은 고정표(10 문항 이하)로 묶였다. 조건 전체를 보는 시험은 이쪽을 본다
 * (고정표만 보면 «들어 있는 짝»이 없어 시험이 아무것도 지키지 않는다).
 */
const RAW: Record<string, HighSpec> = {
  "closure-forced-elements": closureForcedElements as HighSpec,
  "two-membership-letter": twoMembershipLetter as HighSpec,
  "distinct-letter-elements": distinctLetterElements as HighSpec,
};
const raw = (key: string) =>
  RAW[key] ?? lesson.specs.find((x) => x.key === key)!;
/** 유형의 `more`가 고를 수 있는 조건(시험 · 감사를 지난 것) */
function usable(s: HighSpec): unknown[][] {
  const more = s.more!;
  return [...more.each()]
    .map((a) => [...(a as unknown[])])
    .filter(
      (a) =>
        !more.test?.(...(a as never[])) && !more.audit?.(...(a as never[])),
    );
}
/** 문항에 찍히는 글 전부(발문 틀 · 해설 · 채점 기준 · 오답과 그 설명) */
function texts(s: HighSpec, args: unknown[]): string[] {
  // 고르는 쪽(`lookAt`)처럼 만들다 던지는 조건(그림의 칸이 모자람 등)은 문항이 되지 않는다 — 건너뛴다.
  let item: ReturnType<HighSpec["make"]>;
  try {
    item = s.make(...args);
  } catch {
    return [];
  }
  const prompts = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
  return [
    prompts[item.form ?? 0],
    ...item.steps.flatMap((l) =>
      typeof l === "string" ? [l] : l.slice(0, 4).map(String),
    ),
    ...(item.wrong ?? []).flatMap(([v, why]) => [String(v), why]),
    item.answer,
  ];
}

describe("HC20201", () => {
  it("뒤 차시의 기호 n( ) 를 쓰지 않는다", () => {
    for (const s of lesson.specs)
      for (const a of usable(s))
        for (const t of texts(s, a))
          expect(
            /\bn\s*\\?\(/.test(t),
            `${s.key} ${JSON.stringify(a)}\n${t}`,
          ).toBe(false);
  });

  it("뒤 차시 · 뒤 단원의 말을 쓰지 않는다: 공집합 · 부분집합 · 전체집합 · 합성함수(심화 검토 막는 흠 1)", () => {
    // 공집합(HC20202) · 부분집합과 기호 ⊂(HC20203) · 합집합 · 교집합 기호(HC20204) · 전체집합(HC20205) ·
    // 합성함수 f(f(x))(공통수학2 뒤 단원)
    const LATER =
      /공집합|varnothing|emptyset|∅|부분집합|전체집합|합성함수|f\(f\(|\\subset|\\cup|\\cap/;
    const bad = new Set<string>();
    for (const s of lesson.specs)
      for (const a of usable(s))
        for (const t of [s.title, s.plan, s.why, ...texts(s, a)])
          if (LATER.test(t)) bad.add(`${s.key}: ${t.match(LATER)![0]}`);
    expect([...bad]).toEqual([]);
  });

  it("product-set-recover: 네 경우와 −√m 의 어느 하나를 빠뜨려도 답이 달라진다 · 가장 큰 원소마다 한 문항(심화 검토 5)", () => {
    const s = raw("product-set-recover");
    const all = usable(s) as [number][];
    expect(all.length).toBeGreaterThan(0);
    expect(new Set(all.map(([m]) => m)).size).toBe(all.length);
    for (const [m] of all) {
      const cs = configsT2(m * m);
      const right = quantityT2(cs);
      // 이 시험이 따로 센다: b−a 의 값(같은 값은 한 번)의 합
      expect(right).toBe(
        [...new Set(cs.map(([a, b]) => b - a))].reduce((u, v) => u + v, 0),
      );
      for (const k of KINDS_T2) {
        const rest = cs.filter(([a, b]) => kindT2(a, b) !== k);
        if (rest.length === cs.length) continue;
        expect(quantityT2(rest), `${m} ${k}`).not.toBe(right);
      }
      const r = Math.round(Math.sqrt(m));
      if (r * r === m)
        expect(quantityT2(cs.filter(([a]) => a !== -r)), `${m} −√m`).not.toBe(
          right,
        );
    }
  });

  it("element-sum-two-quadratics: 오답마다 적힌 실수대로 집합을 처음부터 다시 만들어 센 값이다 · 두 확인 가운데 하나를 빠뜨리면 답이 달라진다(마감 검토 2 · 3)", () => {
    const s = raw("element-sum-two-quadratics");
    const all = usable(s) as [number, number][];
    expect(all.length).toBeGreaterThan(0);
    // a 는 분모 4 이하의 수 — 그 격자에서 «학생이 센 원소의 합»이 S 가 되는 a 를 모은다
    const grid = Array.from({ length: 1601 }, (_, i) => (i - 800) / 4);
    const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;
    const tot = (xs: number[]) => xs.reduce((u, v) => u + v, 0);
    /** 실수 x²+px+a=0 의 근(같은 값은 한 번) */
    const roots = (p: number, a: number) => {
      const d = p * p - 4 * a;
      if (d < -1e-12) return [];
      if (Math.abs(d) < 1e-12) return [-p / 2];
      return [(-p - Math.sqrt(d)) / 2, (-p + Math.sqrt(d)) / 2];
    };
    const isRoot = (p: number, a: number) => near(a * a + p * a + a, 0);
    /** 잘못마다 학생이 센 원소의 합(undefined 는 그런 a 를 버림) */
    const seen: Record<string, (p: number, a: number) => number | undefined> = {
      right: (p, a) =>
        tot([...new Set([...roots(p, a), a].map((v) => Math.round(v * 1e9)))]) /
        1e9,
      doubleTwo: (p, a) =>
        roots(p, a).length === 1 ? a + 2 * roots(p, a)[0]! : seen.right!(p, a),
      emptyBelow: (p, a) =>
        roots(p, a).length === 0 ? undefined : seen.right!(p, a),
      noDisc: (p, a) => a - p,
      commonApart: (p, a) =>
        roots(p, a).length === 2 ? a + tot(roots(p, a)) : seen.right!(p, a),
      noDouble: (p, a) =>
        roots(p, a).length === 1 ? undefined : seen.right!(p, a),
      vietaSign: (p, a) =>
        roots(p, a).length === 2
          ? isRoot(p, a)
            ? p
            : a + p
          : seen.right!(p, a),
      // 판별식의 부호를 거꾸로: 실근이 둘이면 «근이 없다», 근이 없으면 «합이 −p 인 두 근»
      discFlip: (p, a) => {
        const n = roots(p, a).length;
        if (n === 2) return a;
        if (n === 0) return a - p;
        return seen.right!(p, a);
      },
      rootProduct: (p, a) =>
        roots(p, a).length === 2
          ? isRoot(p, a)
            ? a
            : 2 * a
          : seen.right!(p, a),
    };
    const solve = (rule: string, p: number, S: number) =>
      grid.filter((a) => {
        const v = seen[rule]!(p, a);
        return v !== undefined && near(v, S);
      });
    for (const [p, S] of all) {
      const right = solve("right", p, S);
      const total = tot(right);
      const pp = (p * p) / 4;
      // 경우마다 구한 a 를 범위와 견주지 않은 답(경우의 식: D<0 은 a=S, D=0 은 a=p²/4, D>0 은 a=S+p,
      // 공통인 근은 a=0, −p−1 — 공통인 근은 보았다)
      const dbl = near(-p / 2, pp) ? pp : pp - p / 2;
      const loose = new Set<number>([S]);
      if (!(isRoot(p, S + p) && !near(S + p, S))) loose.add(S + p);
      if (near(dbl, S)) loose.add(pp);
      if (near(-p, S)) [0, -p - 1].forEach((a) => loose.add(a));
      const sim: Record<string, number> = {
        loose: tot([...loose]),
        belowRange: tot([...new Set([...right, S])]),
        genRange: tot([...new Set([...right, S + p])]),
        genCommon: tot([...new Set([...right, S + p])]),
        comAdd: tot([...new Set([...right, 0, -p - 1])]),
      };
      // 두 확인(판별식의 범위 · 공통인 근) 가운데 하나를 빠뜨리면 답이 달라진다
      expect(
        [sim.loose, tot(solve("commonApart", p, S))].some(
          (v) => !near(v, total),
        ),
        `${p},${S}`,
      ).toBe(true);
      const { wrongs } = valuesT1(p, S);
      expect(wrongs.length).toBe(4);
      for (const [value, why, tag] of wrongs as unknown as [
        number,
        string,
        string,
      ][]) {
        const again =
          tag in sim
            ? sim[tag]!
            : (() => {
                const got = solve(tag, p, S);
                // 잘못대로 하면 맞는 a 가 없는 것은 오답이 아니다
                expect(got.length, `${p},${S} ${why}`).toBeGreaterThan(0);
                return tot(got);
              })();
        expect(
          near(again, value),
          `${p},${S} ${why}: ${again} ≠ ${value}`,
        ).toBe(true);
        expect(near(value, total), `${p},${S} ${why}`).toBe(false);
      }
    }
  });

  it("«약수»는 «양의 약수» 또는 «정수인 약수»로 쓴다", () => {
    for (const s of lesson.specs)
      for (const a of usable(s))
        for (const t of texts(s, a))
          expect(/(?<!양)의 약수/.test(t), `${s.key}: ${t}`).toBe(false);
  });

  it("연산으로 만든 집합: 0 이 원소가 아니고 같은 짝을 빼도 합이 다르다", () => {
    for (const key of ["operation-set-pick", "operation-set-explain"]) {
      const s = lesson.specs.find((x) => x.key === key)!;
      const all = usable(s) as [number, number, number][];
      expect(all.length).toBeGreaterThan(0);
      for (const [op, i, j] of all) {
        const { values, set } = made(op, i, j);
        const right = sum(nums(set));
        expect(nums(set).includes(0)).toBe(false);
        expect(sum(values)).not.toBe(right);
        if (SMALL[i].some((x) => SMALL[j].includes(x)))
          expect(sameDropped(op, i, j)).not.toBe(right);
      }
    }
  });

  it("연산으로 만든 집합의 같은 문항 열쇠는 맞바꿈 · 평행이동 · 배수 · 부호 · 뺄셈을 지운다", () => {
    const at = (xs: number[]) => SMALL.findIndex((y) => y.join() === xs.join());
    // 맞바꿈
    expect(opTwin(0, at([1, 2, 4]), at([1, 3]))).toBe(
      opTwin(0, at([1, 3]), at([1, 2, 4])),
    );
    // 평행이동 · 배수
    expect(opTwin(0, at([1, 2, 3]), at([1, 3]))).toBe(
      opTwin(0, at([1, 3, 5]), at([2, 4])),
    );
    // x−y 는 B 의 부호를 바꾼 x+y — B 가 대칭이면 같은 꼴
    expect(opTwin(2, at([1, 2, 4]), at([1, 3, 5]))).toBe(
      opTwin(0, at([1, 2, 4]), at([1, 3, 5])),
    );
    // 곱: 부호 · 배수
    expect(opTwin(1, at([1, 2]), at([-1, 1]))).toBe(
      opTwin(1, at([2, 4]), at([-1, 1])),
    );
  });

  it("합을 묻는 단답 · 서술 유형은 0 이 든 집합을 쓰지 않는다(0 이 원소인지가 판단이 아닌 유형은 뺀다)", () => {
    // 이차부등식의 정수해(A3)와 분수의 값이 정수(A7)는 범위가 0 을 지나 0 이 들어가도 된다 — 0 이 원소인지가
    // 판단이 아니고, 두 유형 모두 음수인 원소를 가르는 판단이 답을 가른다(총괄 결정 msg_e82cc158d996 의 2).
    const keys = [
      "roster-sum-from-condition",
      "condition-to-roster-explain",
      "powers-of-i-roster",
      "abs-values-set",
    ];
    for (const key of keys) {
      const s = lesson.specs.find((x) => x.key === key)!;
      for (const a of usable(s)) {
        const item = s.make(...a);
        const roster = item.steps
          .map((l) => (typeof l === "string" ? l : l[0]))
          .join(" ")
          .match(/A=\\\{([^}]*)\\\}/);
        expect(roster, `${key} ${JSON.stringify(a)}`).not.toBeNull();
        expect(
          roster![1]
            .split(",")
            .map((x) => x.trim())
            .includes("0"),
          `${key} ${JSON.stringify(a)}`,
        ).toBe(false);
      }
    }
  });

  it("심화: 한 문항의 풀이가 다른 문항 풀이에 들어 있으면 같은 문항 열쇠(twin)가 겹친다(재검토 — 들어 있음)", () => {
    const shared = (s: HighSpec, x: unknown[], y: unknown[]) => {
      const kx = new Set(twinKeys(s, x));
      return twinKeys(s, y).some((k) => kx.has(k));
    };
    const sub = <T>(xs: readonly T[], ys: readonly T[]) =>
      xs.every((v) => ys.includes(v));
    // 문항마다 «푼 것»: H1 은 반드시 속하는 원소(k−x · k/x 는 같은 k 에서), H2 는 같은 s · c 에서 N 의 양의 약수
    const work: Record<string, (a: number[]) => { at: string; set: string[] }> =
      {
        "closure-forced-elements": ([form, a, b, c, k]) => ({
          at: form === 0 ? "0" : `${form},${k}`,
          set: forcedH1(form, a, b, c, k).map(([p, q]) => `${p}/${q}`),
        }),
        "two-membership-letter": ([n, s, c]) => ({
          at: `${s},${c}`,
          set: divisors(n).map(String),
        }),
      };
    for (const [key, of] of Object.entries(work)) {
      const s = raw(key);
      const all = usable(s) as number[][];
      let nested = 0;
      for (const x of all)
        for (const y of all) {
          if (x === y) continue;
          const [wx, wy] = [of(x), of(y)];
          if (wx.at !== wy.at || !sub(wx.set, wy.set)) continue;
          nested += 1;
          expect(
            shared(s, x, y),
            `${key} ${JSON.stringify(x)} ⊂ ${JSON.stringify(y)}`,
          ).toBe(true);
        }
      // 들어 있는 짝이 실제로 있어야 이 시험이 무엇을 지킨다
      expect(nested, key).toBeGreaterThan(0);
    }
  });

  it("H1: 오답 설명에 적힌 실수대로 처음부터 다시 계산하면 그 보기의 값이고 정답과 다르다(심화 첫 검토 3)", () => {
    const s = raw("closure-forced-elements");
    // 실수의 표(`how`)를 이 시험이 따로 풀어 본다 — 유형의 식을 쓰지 않는다
    const simulate = (x: number[], how: HowH1): F | undefined => {
      const [form, a, b, c, k] = x;
      if (form === 0) {
        const f = (v: F): F | undefined =>
          v[0] === v[1] ? undefined : fr(v[1], v[1] - v[0]);
        const inv = (v: F): F | undefined =>
          v[0] === 0 ? undefined : fr(v[1], v[0]);
        if (how.rule === "1/x") {
          const y = inv(fr(a));
          return y && (keyF(y) === keyF(fr(a)) ? fr(a) : sumF([fr(a), y]));
        }
        const y = f(fr(a));
        const z = y && f(y);
        if (!y || !z) return undefined;
        if (how.rule === "1/(1-x),3swap" || how.rule === "1/(1-x),3sign") {
          const w = how.rule === "1/(1-x),3swap" ? inv(z) : fr(-z[0], z[1]);
          // 잘못된 값이 앞의 원소와 같으면 집합의 원소는 둘이다 — 설명(«셋째 값»)과 어긋나 거른다(심화 확인 2026-12-24)
          if (!w || [keyF(fr(a)), keyF(y)].includes(keyF(w))) return undefined;
          return sumF([fr(a), y, w]);
        }
        if (how.once) return sumF([fr(a), y]);
        const set = [fr(a), y, z].filter(
          (v) => keyF(v) !== keyF(fr(how.drop ?? NaN)),
        );
        return sumF([
          ...set,
          ...(how.again !== undefined ? [fr(how.again)] : []),
        ]);
      }
      const rules: Record<string, (v: number) => number> = {
        f: (v) => (form === 1 ? k - v : k / v),
        "x-k": (v) => v - k,
        "k+x": (v) => v + k,
        kx: (v) => k * v,
      };
      const r = rules[how.rule];
      const given = [a, b, c];
      let vals: number[];
      if (how.once) {
        const images = given.map(r);
        vals = how.dup
          ? [...given, ...images]
          : [...new Set([...given, ...images])];
      } else {
        const set = new Set(given);
        for (let grew = true; grew;) {
          grew = false;
          for (const v of [...set])
            if (v !== how.skip && !set.has(r(v))) {
              set.add(r(v));
              grew = true;
            }
        }
        vals = [...set].filter((v) => v !== how.drop);
      }
      return fr(vals.reduce((t, v) => t + v, 0));
    };
    let n = 0;
    for (const x of usable(s) as number[][]) {
      const right = keyF(
        sumF(forcedH1(...(x as [number, number, number, number, number]))),
      );
      for (const [value, why, how] of wrongsH1(
        ...(x as [number, number, number, number, number]),
      )) {
        const again = simulate(x, how);
        expect(again && keyF(again), `${JSON.stringify(x)} ${why}`).toBe(
          keyF(value),
        );
        expect(keyF(value), `${JSON.stringify(x)} ${why}`).not.toBe(right);
        n += 1;
      }
      // 정수를 원소로 하는 꼴의 보기는 정수다(심화 첫 검토 6)
      if (x[0] !== 0)
        for (const [value] of wrongsH1(
          ...(x as [number, number, number, number, number]),
        ))
          expect(value[1], JSON.stringify(x)).toBe(1);
    }
    expect(n).toBeGreaterThan(0);
  });

  it("H2 · H4: 흔한 빠뜨림마다 답이 정답과 다르다(심화 첫 검토 4 · 5)", () => {
    const h2 = raw("two-membership-letter");
    for (const [n, s, c] of usable(h2) as number[][]) {
      const ds = divisors(n);
      const pm = [...ds, ...ds.map((d) => -d)];
      const right = sum(
        ds.map((d) => d - s).filter((a) => ds.includes(a * a + c)),
      );
      const wrong = {
        양수만: sum(
          ds.map((d) => d - s).filter((a) => a > 0 && ds.includes(a * a + c)),
        ),
        음의약수까지: sum(
          pm.map((d) => d - s).filter((a) => pm.includes(a * a + c)),
        ),
        첫조건만: sum(ds.map((d) => d - s)),
      };
      for (const [name, v] of Object.entries(wrong))
        expect(v, `${n},${s},${c} ${name}`).not.toBe(right);
    }
    const h4 = raw("distinct-letter-elements");
    for (const [p, c, k] of usable(h4) as number[][]) {
      const r = Math.sqrt(k - c);
      const ok = (a: number) => new Set([p, a, a * a + c]).size === 3;
      const right = sum([...new Set([k, r, -r])].filter(ok));
      const wrong = {
        음수근을빠뜨림: sum([...new Set([k, r])].filter(ok)),
        되넣지않음: sum([...new Set([k, r, -r])]),
        첫경우만: sum([k].filter(ok)),
      };
      for (const [name, v] of Object.entries(wrong))
        expect(v, `${p},${c},${k} ${name}`).not.toBe(right);
    }
  });
});
