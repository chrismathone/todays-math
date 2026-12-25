/**
 * 중학 보강 4차 2차 — 중3-1 둘째 묶음 M3-129 ~ M3-134.
 *
 * 정답은 **발문의 글자만** 읽어(`latexValue` · `latexHolds`) 미지수를 넓게 대 보며 따로 구해 견준다.
 * 규칙(fix-mid2a): 핵심 실수 ≠ 정답 · 보기는 이름 붙은 실수의 값뿐 · 넷이 안 되면 단답형만 ·
 * 적재기가 내는 행으로 본다(`buildTargetRows`).
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  BETWEEN_CATALOG,
  COUNT_CATALOG,
  DIGIT_CATALOG,
  FARE_CATALOG,
  GAP2_MID_H,
  ROOT_PROD_CATALOG,
  ROOT_SIGN_CATALOG,
} from "@/lib/middle/gap2/midH";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225-r3.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexHolds, latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";
import { TWO_TERM_DEN } from "../helpers/twoTermDen";

const IDS = [
  "M3-129",
  "M3-130",
  "M3-131",
  "M3-132",
  "M3-133",
  "M3-134",
] as const;
const CAP = 12;
describeGapPages(
  "midH",
  GAP2_MID_H,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAP * 0.8)])),
);

const CATALOGS = {
  "M3-129": FARE_CATALOG,
  "M3-130": COUNT_CATALOG,
  "M3-131": DIGIT_CATALOG,
  "M3-132": ROOT_PROD_CATALOG,
  "M3-133": ROOT_SIGN_CATALOG,
  "M3-134": BETWEEN_CATALOG,
} as const;

const entryOf = (id: string) => {
  const e = GAP2_MID_H.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 37 + 1);
const plannedMemo = new Map<string, GapProblem[]>();
const planned = (id: string): GapProblem[] => {
  const got = plannedMemo.get(id);
  if (got) return got;
  const list = collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  ) as GapProblem[];
  plannedMemo.set(id, list);
  return list;
};
const problems = (id: string): GapProblem[] => [
  ...SEEDS.map((s) => makeGap(entryOf(id), s)),
  ...planned(id),
];

const MARKS = ["①", "②", "③", "④", "⑤"];
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const value = (t: string) => latexValue(t.trim().replace(/^\$|\$$/g, ""));
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const choices = (content: string) =>
  content
    .split("\n")
    .filter((l) => MARKS.some((m) => l.startsWith(m)))
    .map((l) => /\$([^$]+)\$/.exec(l)![1]!);
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const answerOf = (p: GapProblem) => value(p.answer);
const markOf = (p: GapProblem) => MARKS.indexOf(p.answer.trim());
const num = (s: string) => Number(s);

describe("midH — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 꼴 둘 이상 · 유형 12 · 적재기가 모두 모은다",
    (id) => {
      const cat = CATALOGS[id].catalog();
      expect(cat.items).toHaveLength(CAP);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(perTag.size).toBeGreaterThanOrEqual(2);
      expect(targetOf(id).variants).toBe(CAP);
      expect(planned(id)).toHaveLength(CAP);
      expect(
        new Set(problems(id).map((p) => p.content)).size,
      ).toBeLessThanOrEqual(CAP);
    },
  );
});

describe("midH — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 보기는 이름 붙은 실수에서만 나온다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        expect(b.core.length, b.key).toBeGreaterThan(0);
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        for (const d of b.body.distractors ?? []) {
          const v = value(d);
          expect(
            b.named.some((x) => near(x.v, v)),
            `${b.key} 까닭 없는 보기 ${d}`,
          ).toBe(true);
        }
      }
    },
  );
  it("적재기가 내는 행 — 오답이 넷이 안 되는 문항은 객관식 행이 없고, 파생 객관식의 보기는 이름 붙은 실수의 값뿐", () => {
    const rows = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    const mcq = rows.filter((r) => hasChoices(r.content));
    let short = 0;
    let own = 0;
    let derivedN = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        if (hasChoices(b.body.content)) {
          own += 1;
          continue;
        }
        const derived = mcq.filter((r) =>
          r.content.startsWith(`${b.body.content}\n`),
        );
        const ds = b.body.distractors ?? [];
        if (ds.length < 4) {
          short += 1;
          expect(derived, `${b.key} 객관식이 나간다`).toEqual([]);
          continue;
        }
        derivedN += 1;
        expect(derived, b.key).toHaveLength(1);
        const vals = choices(derived[0]!.content).map((c) => latexValue(c));
        expect(
          vals.filter((v) => near(v, b.answer)),
          b.key,
        ).toHaveLength(1);
        for (const v of vals.filter((x) => !near(x, b.answer)))
          expect(
            b.named.some((x) => near(x.v, v)),
            `${b.key} 까닭 없는 보기 ${v}`,
          ).toBe(true);
      }
    // 단답형 + (단답 · 파생 객관식) + 생성기 객관식
    expect(rows).toHaveLength(short + derivedN * 2 + own);
    expect(short + derivedN + own).toBe(IDS.length * CAP);
  });
});

describe("midH — 정답 자리", () => {
  // 단답형에서 만든 객관식까지 적재기의 행으로 센다 — 객관식 열둘에 한 번호가 다섯까지(fix-mid3b «그대로 둔다»)
  it.each(IDS)(
    "%s — 적재기의 객관식 행에서 정답 자리가 한 번호에 다섯을 넘지 않는다",
    (id) => {
      const mc = buildTargetRows(targetOf(id) as Target, plan.seedBase).filter(
        (r) => hasChoices(r.content),
      );
      for (const m of MARKS)
        expect(
          mc.filter((r) => r.answer.trim() === m).length,
          m,
        ).toBeLessThanOrEqual(Math.max(5, Math.ceil((mc.length * 5) / 12)));
    },
  );
});

describe("midH — 단원의 도구(fix-mid3a 1 · 3)", () => {
  // 분모가 두 항인 유리화는 «다항식의 곱셈»부터(fix-mid3b 1 · `midH.ts` 머리의 표)
  it.each(IDS)(
    "%s — «다항식의 곱셈» 앞 단원이면 분모가 두 항인 분수가 없다",
    (id) => {
      if (entryOf(id).unitSection === "이차방정식의 활용") return;
      for (const p of problems(id))
        for (const t of [p.content, p.solution, ...(p.distractors ?? [])])
          expect(t, t).not.toMatch(TWO_TERM_DEN);
    },
  );
  it("근호의 곱 · 몫을 쓰는 M3-130 · M3-132 는 «근호를 포함한 식의 계산»에 있다", () => {
    for (const id of ["M3-130", "M3-132"]) {
      expect(entryOf(id).unitSection, id).toBe("근호를 포함한 식의 계산");
      expect(targetOf(id).unitSection, id).toBe("근호를 포함한 식의 계산");
    }
  });
  it.each(["M3-133", "M3-134"])(
    "%s — 발문과 해설에 근호끼리의 곱 · 몫, 근호 밖의 수, 이차식의 인수분해가 없다",
    (id) => {
      const ARG = String.raw`\\sqrt\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}`;
      const PAIR = new RegExp(`${ARG}\\\\(times|div)${ARG}`, "g");
      const squareArg = (s: string) => /^\(?-?\d+\)?\^\{2\}$/.test(s);
      for (const p of problems(id))
        for (const t of [p.content, p.solution]) {
          for (const m of t.matchAll(PAIR)) {
            const [, l, op, r] = m;
            const ok =
              op === "times" && (l === r || (squareArg(l!) && squareArg(r!)));
            expect(ok, `${m[0]}\n${t}`).toBe(true);
          }
          expect(t, t).not.toMatch(/\d\\sqrt/);
          expect(t, t).not.toMatch(/a\^\{2\}[+-]\d*a/);
        }
    },
  );
});

describe("midH — 글", () => {
  it.each(IDS)(
    "%s — 수식 밖 TeX · 근과 계수의 관계 없음 · 보기 줄마다 까닭",
    (id) => {
      for (const p of problems(id)) {
        for (const t of [
          p.content,
          p.answer,
          p.solution,
          ...(p.distractors ?? []),
        ]) {
          expect(strayTex(t), t).toEqual([]);
          expect(t).not.toMatch(/판별식|근과 계수|두 근의 합|두 근의 곱/);
        }
        // 틀린 것(밖에 있는 것)을 고르는 꼴은 해설에 보기마다 까닭이 있다
        if (/옳지 않은 것|있지 않은 수/.test(p.content))
          for (const m of MARKS) expect(p.solution, p.content).toContain(m);
      }
    },
  );
  it.each(IDS)(
    "%s — 정답이 오답과 겹치지 않고, 오답은 정답의 다섯 배(또는 60)를 넘지 않는다",
    (id) => {
      for (const p of problems(id)) {
        if (!p.distractors?.length) continue;
        const a = answerOf(p);
        const ds = p.distractors.map(value);
        expect(
          ds.some((d) => near(d, a)),
          p.content,
        ).toBe(false);
        for (const d of ds)
          expect(Math.abs(d)).toBeLessThanOrEqual(
            Math.max(60, 5 * Math.abs(a)) + 1e-9,
          );
      }
    },
  );
});

// ── M3-129 ──

describe("M3-129 · 값을 올리면 손님이 준다", () => {
  it("발문의 수로 올린 횟수를 넓게 대어 총액의 식을 만족시키는 값을 찾는다", () => {
    for (const p of problems("M3-129")) {
      const P = num(grab(/는 \$(\d+)\$원이고/, p.content)[1]!);
      const N = num(grab(/은 \$(\d+)\$명이다/, p.content)[1]!);
      const s = num(grab(/\$(\d+)\$원씩 올릴/, p.content)[1]!);
      const d = num(grab(/\$(\d+)\$명씩 줄어든다/, p.content)[1]!);
      const more = /보다 \$(\d+)\$원 늘어나게/.exec(p.content);
      const R = more ? num(more[1]!) : 0;
      const ys = range(1, 60).filter(
        (y) => N - d * y > 0 && (P + s * y) * (N - d * y) === P * N + R,
      );
      let y: number;
      if (!more) {
        expect(ys, p.content).toHaveLength(1);
        y = ys[0]!;
      } else {
        expect(ys, p.content).toHaveLength(2);
        y = p.content.includes("더 많은 쪽")
          ? Math.min(...ys)
          : Math.max(...ys);
      }
      expect(answerOf(p), p.content).toBe(P + s * y);
      // y=0 이나 다른 근, s 를 안 곱한 값은 정답이 아니다
      expect(answerOf(p)).not.toBe(P);
      expect(answerOf(p)).not.toBe(P + y);
    }
  });
  it("단위와 크기가 맞는 오답이 넷이 안 되어 모두 단답형이다(fix-mid3a 2 · 3)", () => {
    for (const b of FARE_CATALOG.built()) {
      expect(b.body.distractors, b.key).toEqual([]);
      // 이름 붙은 실수 가운데 보기가 될 수 있는 것은 처음 값보다 크고 올린 단위로 맞는 값뿐
      const P = num(grab(/는 \$(\d+)\$원이고/, b.body.content)[1]!);
      const s = num(grab(/\$(\d+)\$원씩 올릴/, b.body.content)[1]!);
      const fit = b.named.filter(
        (w) => w.v > P && (w.v - P) % s === 0 && !near(w.v, b.answer),
      );
      expect(new Set(fit.map((w) => w.v)).size, b.key).toBeLessThan(4);
    }
  });
});

// ── M3-130 ──

describe("M3-130 · 근호로 나타낸 기준 수보다 작은 자연수", () => {
  it("자연수 n 을 넓게 대어 A, B 를 센다 — 등호는 B 쪽에만", () => {
    for (const p of problems("M3-130")) {
      const [, l1, r1] = grab(/\$(\\sqrt\{n\})<([^$]+)\$/, p.content);
      const [, , r2] = grab(/\$(\\sqrt\{n\})\\le([^$]+)\$/, p.content);
      const A = range(1, 3000).filter((n) =>
        latexHolds(`${l1}<${r1}`, { n }),
      ).length;
      const B = range(1, 3000).filter((n) =>
        latexHolds(`\\sqrt{n}\\le ${r2}`, { n }),
      ).length;
      const sum = /\$A\+B\$의 값/.test(p.content);
      expect(sum || /\$A-B\$의 값/.test(p.content), p.content).toBe(true);
      const ans = sum ? A + B : A - B;
      expect(answerOf(p), p.content).toBe(ans);
      // 등호를 B 에서 빠뜨린 값은 정답과 다르다
      const B2 = range(1, 3000).filter((n) =>
        latexHolds(`\\sqrt{n}<${r2}`, { n }),
      ).length;
      expect(sum ? A + B2 : A - B2).not.toBe(ans);
      // 합을 물으면 0 을 자연수로 센 값(양쪽에 하나씩 더함)도 정답과 다르다
      if (sum) expect(A + 1 + (B + 1)).not.toBe(ans);
    }
  });
  it("A+B 를 묻는 줄과 A−B 를 묻는 줄이 반씩이다(fix-mid3a 5)", () => {
    const asks = planned("M3-130").map((p) =>
      /\$A\+B\$의 값/.test(p.content) ? "sum" : "diff",
    );
    expect(asks.filter((a) => a === "sum")).toHaveLength(CAP / 2);
  });
});

// ── M3-131 ──

describe("M3-131 · 정수 부분과 자릿수", () => {
  it("그 자릿수의 자연수를 모두 대어 정수 부분이 k 인 것을 센다 · 자릿수 조건이 범위를 자른다", () => {
    for (const p of problems("M3-131")) {
      const [, expr, k] = grab(
        /\$([^$]+)\$의 정수 부분이 \$(\d+)\$/,
        p.content,
      );
      const word = /(한|두|세|네) 자리 자연수/.exec(p.content)?.[1];
      const intPart = (n: number) =>
        Math.floor(latexValue(expr!, { n }) + 1e-12);
      const count = (from: number, to: number) =>
        range(from, to).filter((n) => intPart(n) === num(k!)).length;
      if (!word) {
        // 자릿수 조건이 없는 줄 — 자연수 전체에서 센다
        expect(p.content).toContain("자연수 $n$의 개수");
        expect(answerOf(p), p.content).toBe(count(1, 5000));
        continue;
      }
      const dg = { 한: 1, 두: 2, 세: 3, 네: 4 }[word as "한"];
      const ans = count(10 ** (dg - 1), 10 ** dg - 1);
      expect(answerOf(p), p.content).toBe(ans);
      expect(count(1, 5000)).not.toBe(ans);
    }
  });
  // 핵심 실수 «등호를 반대로»가 정답과 같으면 그 실수를 못 거른다(fix-mid3b 2)
  it("모든 문항 — 양 끝의 등호를 반대로 넣어 센 개수(k < 식 ≤ k+1)는 정답과 다르다", () => {
    for (const p of problems("M3-131")) {
      const [, expr, k] = grab(
        /\$([^$]+)\$의 정수 부분이 \$(\d+)\$/,
        p.content,
      );
      const word = /(한|두|세|네) 자리 자연수/.exec(p.content)?.[1];
      const dg = word ? { 한: 1, 두: 2, 세: 3, 네: 4 }[word as "한"] : 0;
      const [from, to] = dg ? [10 ** (dg - 1), 10 ** dg - 1] : [1, 5000];
      const K = num(k!);
      const flipped = range(from, to).filter((n) => {
        const v = latexValue(expr!, { n });
        return v > K + 1e-12 && v <= K + 1 + 1e-12;
      }).length;
      expect(flipped, p.content).not.toBe(answerOf(p));
    }
  });
  it("해설은 각 변을 나누는 줄을 보인다(fix-mid3a 6)", () => {
    for (const p of planned("M3-131"))
      expect(p.solution, p.content).toMatch(/각 변을 \$\d+\$(으로|로) 나누면/);
  });
});

// ── M3-132 ──

describe("M3-132 · 제곱근의 곱과 자연수", () => {
  it("mul3 — x 를 넓게 대어 등식이 성립하는 자연수는 하나", () => {
    for (const p of problems("M3-132").filter((x) =>
      x.content.includes("\\sqrt{x}"),
    )) {
      const eq = grab(/\$([^$]+=\d+)\$/, p.content)[1]!;
      const xs = range(1, 3000).filter((x) => latexHolds(eq, { x }));
      expect(xs, p.content).toHaveLength(1);
      expect(answerOf(p)).toBe(xs[0]);
      // 정답이 우변 · 근호 안의 곱 · 그 곱을 제곱 인수 없이 만든 수와 겹치지 않는다(fix-mid3a 7)
      const [, a, b, N] = grab(
        /\\sqrt\{(\d+)\}\\times\\sqrt\{x\}\\times\\sqrt\{(\d+)\}=(\d+)/,
        p.content,
      );
      const ab = num(a!) * num(b!);
      let free = ab;
      for (let f = 2; f * f <= free; f += 1)
        while (free % (f * f) === 0) free /= f * f;
      for (const bad of [num(N!), ab, free])
        expect(answerOf(p), p.content).not.toBe(bad);
    }
  });
  // 두 분모의 비가 같으면 n 을 나눠 같은 문항이 된다 — 한 비가 셋까지(fix-mid3b 6)
  it("div — 두 분모의 비(b/a)가 같은 줄은 셋까지", () => {
    const ratios = planned("M3-132")
      .filter((p) => p.content.includes("모두 자연수"))
      .map((p) => {
        const [, a, b] = grab(
          /\\dfrac\{n\}\{(\d+)\}\}\$, \$\\sqrt\{\\dfrac\{n\}\{(\d+)\}\}/,
          p.content,
        );
        return num(b!) / num(a!);
      });
    expect(ratios.length).toBeGreaterThan(0);
    for (const r of ratios)
      expect(
        ratios.filter((x) => near(x, r)).length,
        `${r}`,
      ).toBeLessThanOrEqual(3);
  });
  it("div — 그 자릿수의 n 을 모두 대어 두 근호가 모두 자연수인 n 을 센다 · 한쪽 조건만 보면 다르다", () => {
    for (const p of problems("M3-132").filter((x) =>
      x.content.includes("모두 자연수"),
    )) {
      const [, a, b] = grab(
        /\\sqrt\{\\dfrac\{n\}\{(\d+)\}\}\$, \$\\sqrt\{\\dfrac\{n\}\{(\d+)\}\}\$의 값/,
        p.content,
      );
      const dg = { 세: 3, 네: 4 }[
        grab(/(세|네) 자리 자연수/, p.content)[1] as "세"
      ];
      const isNat = (v: number) => near(v, Math.round(v));
      const one = (m: number) => (n: number) =>
        n % m === 0 && isNat(Math.sqrt(n / m));
      const ns = range(10 ** (dg - 1), 10 ** dg - 1);
      const both = ns.filter((n) => one(num(a!))(n) && one(num(b!))(n));
      expect(answerOf(p), p.content).toBe(both.length);
      expect(both.length).toBeGreaterThan(0);
      for (const m of [num(a!), num(b!)])
        expect(ns.filter(one(m)).length, p.content).not.toBe(both.length);
    }
  });
});

// ── M3-133 ──

describe("M3-133 · 제곱근의 성질", () => {
  it("abs — 범위 안의 여러 점에서 식과 고른 보기의 값이 같고, 다른 보기는 다르다", () => {
    for (const p of problems("M3-133").filter((x) =>
      x.content.includes("간단히"),
    )) {
      const [, lo, hi] = grab(/\$(-?\d+)<a<(-?\d+)\$/, p.content);
      const expr = p.content.split("\n")[1]!.replace(/^\$|\$$/g, "");
      const pts = [0.13, 0.5, 0.87].map(
        (t) => num(lo!) + t * (num(hi!) - num(lo!)),
      );
      const cs = choices(p.content);
      const ok = cs
        .map(
          (c, i) =>
            [
              i,
              pts.every((a) =>
                near(latexValue(c, { a }), latexValue(expr, { a })),
              ),
            ] as const,
        )
        .filter(([, y]) => y)
        .map(([i]) => i);
      expect(ok, p.content).toEqual([markOf(p)]);
      // 근호 안은 제곱한 꼴 그대로 — 이차식을 인수분해하게 하지 않는다(fix-mid3a 3)
      expect(expr).toMatch(
        /^\\sqrt\{\(a[+-]\d+\)\^\{2\}\}[+-]\\sqrt\{\(a[+-]\d+\)\^\{2\}\}$/,
      );
    }
  });
  it("abs — «빼기가 있는 쪽만 부호를 바꾼다» · «부호를 안 본다» 어림으로 맞는 문항은 각각 절반 이하(fix-mid3a 9)", () => {
    const items = planned("M3-133").filter((x) => x.content.includes("간단히"));
    expect(items.length).toBeGreaterThanOrEqual(4);
    const TERM = /\\sqrt\{\(a([+-])(\d+)\)\^\{2\}\}/g;
    const by = (flip: (sign: string) => boolean) =>
      items.filter((p) => {
        const [, lo, hi] = grab(/\$(-?\d+)<a<(-?\d+)\$/, p.content);
        const expr = p.content.split("\n")[1]!.replace(/^\$|\$$/g, "");
        const guess = expr.replace(TERM, (_, s: string, n: string) =>
          flip(s) ? `(-(a${s}${n}))` : `(a${s}${n})`,
        );
        const pts = [0.2, 0.5, 0.8].map(
          (t) => num(lo!) + t * (num(hi!) - num(lo!)),
        );
        return pts.every((a) =>
          near(latexValue(guess, { a }), latexValue(expr, { a })),
        );
      }).length;
    expect(by((s) => s === "-")).toBeLessThanOrEqual(items.length / 2);
    expect(by(() => false)).toBeLessThanOrEqual(items.length / 2);
  });
  it("stmt — 등식 다섯을 글자로 따져 옳지 않은 것은 하나, 그것이 답", () => {
    for (const p of problems("M3-133").filter((x) =>
      x.content.includes("옳지 않은 것은"),
    )) {
      const bad = choices(p.content)
        .map((c, i) => [i, latexHolds(c)] as const)
        .filter(([, y]) => !y)
        .map(([i]) => i);
      expect(bad, p.content).toEqual([markOf(p)]);
    }
  });
  it("order — x 를 범위 안의 수로 넣어 줄 세운 차례가 답과 맞다 · 0<x<1 과 x>1 이 다 있다", () => {
    const rank = {
      "가장 작은 것": 0,
      "두 번째로 작은 것": 1,
      "두 번째로 큰 것": 3,
      "가장 큰 것": 4,
    } as const;
    const orders = problems("M3-133").filter(
      (x) => x.content.includes("$0<x<1$") || x.content.includes("$x>1$"),
    );
    expect(orders.some((p) => p.content.includes("$x>1$"))).toBe(true);
    expect(orders.some((p) => p.content.includes("$0<x<1$"))).toBe(true);
    for (const p of orders) {
      const word = grab(
        /다음 중 (가장 작은 것|두 번째로 작은 것|두 번째로 큰 것|가장 큰 것)은/,
        p.content,
      )[1] as keyof typeof rank;
      const xs = p.content.includes("$x>1$")
        ? [1.21, 4, 9.6]
        : [0.04, 0.3, 0.81];
      for (const x of xs) {
        const vals = choices(p.content).map((c) => latexValue(c, { x }));
        const sorted = [...vals].sort((u, v) => u - v);
        expect(vals[markOf(p)], p.content).toBeCloseTo(sorted[rank[word]]!, 9);
      }
    }
  });
});

// ── M3-134 ──

describe("M3-134 · 두 수 사이에 있지 않은 수", () => {
  it("정답의 꼴(소수 · 제곱근 · 분수)이 고루 있고 한 자리에 몰리지 않는다(fix-mid3a 12)", () => {
    const ps = planned("M3-134");
    const forms = ps.map((p) => {
      const c = choices(p.content)[markOf(p)]!;
      return c.startsWith("\\sqrt")
        ? "root"
        : c.startsWith("\\dfrac")
          ? "frac"
          : "dec";
    });
    for (const f of ["root", "frac", "dec"]) expect(forms, f).toContain(f);
    for (const m of MARKS)
      expect(
        ps.filter((p) => p.answer.trim() === m).length,
        m,
      ).toBeLessThanOrEqual(4);
  });
  it("보기 다섯의 값을 글자로 재어 범위 밖은 하나 · 소수가 답이면 반올림한 끝으로 보아 모두 안쪽", () => {
    for (const p of problems("M3-134")) {
      const ends = [
        ...p.content.matchAll(/\$([^$]+)\$(?:와|과) \$([^$]+)\$ 사이/g),
      ][0]!;
      const e1 = latexValue(ends[1]!);
      const e2 = latexValue(ends[2]!);
      const lo = Math.min(e1, e2);
      const hi = Math.max(e1, e2);
      const vals = choices(p.content).map((c) => latexValue(c));
      const out = vals.flatMap((v, i) => (v > lo && v < hi ? [] : [i]));
      expect(out, p.content).toEqual([markOf(p)]);
      const r = (v: number) =>
        Number.isInteger(v) ? v : Math.round(v * 10) / 10;
      const wl = Math.min(r(e1), r(e2));
      const wh = Math.max(r(e1), r(e2));
      if (/^\d+\.\d+$/.test(choices(p.content)[markOf(p)]!))
        expect(
          vals.every((v) => v > wl && v < wh),
          p.content,
        ).toBe(true);
      // 소수 보기는 모두 둘째 자리까지 — 정답만 겉모양이 다르지 않다
      const decs = choices(p.content).filter((c) => /^\d+\.\d+$/.test(c));
      expect(decs.length).toBeGreaterThanOrEqual(2);
      for (const c of decs) expect(c).toMatch(/\.\d\d$/);
    }
  });
});
