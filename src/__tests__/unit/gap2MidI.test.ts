/**
 * 중학 보강 4차 2차 — 중3-1 셋째 묶음 M3-135 ~ M3-137.
 *
 * 정답은 **발문의 글자만** 읽어(`latexValue` · `latexHolds`) 따로 구해 견준다.
 * 규칙(fix-mid2a · fix-mid3a): 핵심 실수 ≠ 정답 · 보기는 이름 붙은 실수의 값뿐 · 넷이 안 되면 단답형만 ·
 * 적재기가 내는 행으로 본다(`buildTargetRows`) · 단원의 도구 · 정답 자리가 몰리지 않는다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  FRAC_PART_CATALOG,
  GAP2_MID_I,
  POLY_CATALOG,
  ROOT_LETTER_CATALOG,
} from "@/lib/middle/gap2/midI";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225-r4.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const IDS = ["M3-135", "M3-136", "M3-137"] as const;
const CAP = 12;
describeGapPages(
  "midI",
  GAP2_MID_I,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAP * 0.8)])),
);

const CATALOGS = {
  "M3-135": ROOT_LETTER_CATALOG,
  "M3-136": FRAC_PART_CATALOG,
  "M3-137": POLY_CATALOG,
} as const;

const entryOf = (id: string) => {
  const e = GAP2_MID_I.find((x) => x.rpmType === id);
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
const markOf = (p: GapProblem) => MARKS.indexOf(p.answer.trim());
const num = (s: string) => Number(s);
/** 보기 가운데 값이 v 인 것의 번호들 */
const hits = (p: GapProblem, v: number, env = {}) =>
  choices(p.content).flatMap((c, i) =>
    near(latexValue(c, env), v) ? [i] : [],
  );

describe("midI — 싣는 수와 목록", () => {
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
  it.each(IDS)("%s — 정답 자리가 한 번호에 넷을 넘지 않는다", (id) => {
    const mc = planned(id).filter((p) => hasChoices(p.content));
    for (const m of MARKS)
      expect(
        mc.filter((p) => p.answer.trim() === m).length,
        m,
      ).toBeLessThanOrEqual(4);
  });
});

describe("midI — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 보기는 정답이거나 이름 붙은 실수에서만 나온다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        expect(b.core.length, b.key).toBeGreaterThan(0);
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        const vals = hasChoices(b.body.content)
          ? choices(b.body.content).map((c, i) => [c, i] as const)
          : (b.body.distractors ?? []).map((d) => [d, -1] as const);
        // 생성기 객관식의 보기는 문자를 품을 수 있어 이름 붙은 실수의 값은 `Built.named` 로 본다
        if (!hasChoices(b.body.content))
          for (const [d] of vals)
            expect(
              b.named.some((x) => near(x.v, value(d))),
              `${b.key} 까닭 없는 보기 ${d}`,
            ).toBe(true);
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
    expect(rows).toHaveLength(short + derivedN * 2 + own);
    expect(short + derivedN + own).toBe(IDS.length * CAP);
  });
});

describe("midI — 글 · 단원의 도구", () => {
  it.each(IDS)(
    "%s — 수식 밖 TeX · 근과 계수의 관계 없음 · 인수분해 없음",
    (id) => {
      for (const p of problems(id))
        for (const t of [
          p.content,
          p.answer,
          p.solution,
          ...(p.distractors ?? []),
        ]) {
          expect(strayTex(t), t).toEqual([]);
          expect(t).not.toMatch(
            /판별식|근과 계수|두 근의 합|두 근의 곱|인수분해/,
          );
        }
    },
  );
  it("M3-135 · M3-136 은 «근호를 포함한 식의 계산», M3-137 은 «다항식의 곱셈»", () => {
    expect(entryOf("M3-135").unitSection).toBe("근호를 포함한 식의 계산");
    expect(entryOf("M3-136").unitSection).toBe("근호를 포함한 식의 계산");
    expect(entryOf("M3-137").unitSection).toBe("다항식의 곱셈");
  });
});

// ── M3-135 ──

describe("M3-135 · 문자로 둔 근호와 무리수의 대입", () => {
  it("neg — 곱이 K 인 음수 a, b 를 여럿 넣어 식의 값이 정답과 같다 · 양수로 넣으면 다르다", () => {
    for (const p of problems("M3-135").filter((x) =>
      x.content.includes("$a<0$"),
    )) {
      const K = num(grab(/\$ab=(\d+)\$/, p.content)[1]!);
      const E = grab(/, \$([^$]+)\$의 값을 구하시오/, p.content)[1]!;
      const ans = value(p.answer);
      for (const a of [-1, -2, -3.5]) {
        expect(latexValue(E, { a, b: K / a }), p.content).toBeCloseTo(ans, 9);
        // 같은 곱의 양수 쌍이면 부호가 반대 — 부호를 안 붙인 실수는 답이 아니다
        expect(latexValue(E, { a: -a, b: -K / a })).toBeCloseTo(-ans, 9);
      }
      expect(p.distractors ?? []).toEqual([]);
    }
  });
  it("sym — √m=a, √n=b 를 넣어 식과 값이 같은 보기는 정답 하나", () => {
    for (const p of problems("M3-135").filter((x) =>
      x.content.includes("나타낸 것은"),
    )) {
      const [, m, n] = grab(
        /\$\\sqrt\{(\d+)\}=a\$, \$\\sqrt\{(\d+)\}=b\$/,
        p.content,
      );
      const E = p.content.split("\n")[1]!.replace(/^\$|\$$/g, "");
      const env = { a: Math.sqrt(num(m!)), b: Math.sqrt(num(n!)) };
      expect(hits(p, latexValue(E), env), p.content).toEqual([markOf(p)]);
    }
  });
  it("mul · ratio — 발문의 x(· y)를 읽어 식의 값과 같은 보기는 정답 하나", () => {
    for (const p of problems("M3-135").filter((x) =>
      x.content.includes("의 값은?"),
    )) {
      const head = p.content.split("\n")[0]!;
      if (head.includes("$y=")) {
        const x = latexValue(grab(/\$x=([^$]+)\$,/, head)[1]!);
        const y = latexValue(grab(/\$y=([^$]+)\$일/, head)[1]!);
        expect(hits(p, x / y), p.content).toEqual([markOf(p)]);
      } else {
        const x = latexValue(grab(/\$x=([^$]+)\$일/, head)[1]!);
        const E = grab(/, \$([^$]+)\$의 값은/, head)[1]!;
        expect(hits(p, latexValue(E, { x })), p.content).toEqual([markOf(p)]);
      }
    }
  });
});

// ── M3-136 ──

describe("M3-136 · 유리화한 수의 정수 부분과 소수 부분", () => {
  it("발문의 수를 읽어 a−b 를 구하면 정답 하나 · 두 근호의 정수 부분을 더한 값은 정수 부분이 아니다", () => {
    for (const p of problems("M3-136")) {
      const F = grab(/^\$([^$]+)\$의 정수 부분/, p.content)[1]!;
      const X = latexValue(F);
      const a = Math.floor(X);
      expect(hits(p, a - (X - a)), p.content).toEqual([markOf(p)]);
      const [, q, r] = grab(/\\sqrt\{(\d+)\}-\\sqrt\{(\d+)\}/, F);
      expect(
        Math.floor(Math.sqrt(num(q!))) + Math.floor(Math.sqrt(num(r!))),
      ).not.toBe(a);
      // 보기는 모두 근호를 품는다 — 꼴만으로 고르지 못한다
      for (const c of choices(p.content)) expect(c).toContain("\\sqrt");
    }
  });
});

// ── M3-137 ──

describe("M3-137 · 곱셈 공식으로 구하는 식의 값", () => {
  it("val — 발문의 x 를 읽어 식에 넣은 값이 정답", () => {
    for (const p of problems("M3-137").filter((x) =>
      x.content.includes("구하시오"),
    )) {
      const x = latexValue(grab(/\$x=([^$]+)\$일/, p.content)[1]!);
      const E = grab(/, \$([^$]+)\$의 값을/, p.content)[1]!;
      expect(latexValue(E, { x }), p.content).toBeCloseTo(value(p.answer), 9);
    }
  });
  it("diff — 식의 값과 같은 보기는 정답 하나", () => {
    for (const p of problems("M3-137").filter((x) =>
      x.content.includes("간단히"),
    )) {
      const E = grab(/^\$([^$]+)\$(?:을|를) 간단히/, p.content)[1]!;
      expect(hits(p, latexValue(E)), p.content).toEqual([markOf(p)]);
    }
  });
});
