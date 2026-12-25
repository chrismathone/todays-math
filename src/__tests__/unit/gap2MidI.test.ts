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
import registered from "../../../docs/planning/tracks/reports/gap2-20261222/middle-registered-types.json";
import { TWO_TERM_DEN } from "../helpers/twoTermDen";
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
  it("M3-135 는 «근호를 포함한 식의 계산», M3-136 · M3-137 은 «다항식의 곱셈» — 옛 열쇠가 남지 않는다", () => {
    expect(entryOf("M3-135").unitSection).toBe("근호를 포함한 식의 계산");
    expect(entryOf("M3-136").unitSection).toBe("다항식의 곱셈");
    expect(entryOf("M3-137").unitSection).toBe("다항식의 곱셈");
    const keys = plan.targets.flatMap((t) => t.typeKeys);
    expect(keys).toContain("gap-20261222|다항식의 곱셈|M3-136");
    expect(JSON.stringify(plan)).not.toContain(
      "근호를 포함한 식의 계산|M3-136",
    );
    expect(JSON.stringify(registered)).not.toContain(
      "근호를 포함한 식의 계산|M3-136",
    );
    expect(
      registered.types.find((t) => t.rpmType === "M3-136")?.unitSection,
    ).toBe("다항식의 곱셈");
  });
  // 분모가 두 항인 유리화(√p±√n · √m±c)는 «다항식의 곱셈»에서 배운다(fix-mid3b 1 · `midH.ts` 머리의 표)
  it("«다항식의 곱셈» 앞 단원의 문항에는 분모가 두 항인 분수가 없다", () => {
    for (const id of IDS) {
      if (entryOf(id).unitSection === "다항식의 곱셈") continue;
      for (const p of problems(id))
        for (const t of [p.content, p.solution, ...(p.distractors ?? [])])
          expect(t, `${id}\n${t}`).not.toMatch(TWO_TERM_DEN);
    }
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
  it("mul — 발문의 x 를 읽어 식의 값과 같은 보기는 정답 하나", () => {
    for (const p of problems("M3-135").filter((x) =>
      x.content.includes("의 값은?"),
    )) {
      const head = p.content.split("\n")[0]!;
      const x = latexValue(grab(/\$x=([^$]+)\$일/, head)[1]!);
      const E = grab(/, \$([^$]+)\$의 값은/, head)[1]!;
      expect(hits(p, latexValue(E, { x })), p.content).toEqual([markOf(p)]);
    }
  });
  // x/y > 1 이라 1 이하의 보기는 풀지 않고 지워진다 — 단답형만(fix-mid3b 5)
  it("ratio — 단답형만 · 발문 끝은 «x/y의 값을 구하시오.» · 발문의 x, y 로 구한 값이 정답", () => {
    const rs = problems("M3-135").filter((x) => x.content.includes("$y="));
    expect(rs.length).toBeGreaterThan(0);
    for (const p of rs) {
      expect(p.content).toMatch(/\$\\dfrac\{x\}\{y\}\$의 값을 구하시오\.$/);
      expect(hasChoices(p.content)).toBe(false);
      expect(p.distractors ?? []).toEqual([]);
      const x = latexValue(grab(/\$x=([^$]+)\$,/, p.content)[1]!);
      const y = latexValue(grab(/\$y=([^$]+)\$일/, p.content)[1]!);
      expect(value(p.answer)).toBeCloseTo(x / y, 9);
    }
  });
});

// ── M3-136 ──

describe("M3-136 · 유리화한 수의 정수 부분과 소수 부분", () => {
  const partsOf = (p: GapProblem) => {
    const F = grab(/^\$([^$]+)\$의 정수 부분/, p.content)[1]!;
    const [, k, q, r] = grab(
      /\\dfrac\{(\d+)\}\{\\sqrt\{(\d+)\}-\\sqrt\{(\d+)\}\}/,
      F,
    );
    return { X: latexValue(F), k: num(k!), q: num(q!), r: num(r!) };
  };
  it("발문의 수를 읽어 a−b 를 구하면 정답 · 두 근호의 정수 부분을 따로 구해 더한 값은 정수 부분이 아니다", () => {
    for (const p of problems("M3-136")) {
      const { X, k, q, r } = partsOf(p);
      const a = Math.floor(X);
      const want = a - (X - a);
      if (hasChoices(p.content))
        expect(hits(p, want), p.content).toEqual([markOf(p)]);
      else expect(value(p.answer), p.content).toBeCloseTo(want, 9);
      // 유리화한 수는 f√q + f√r — 두 근호(√(f²q), √(f²r))의 정수 부분을 따로 구해 더하면 a 가 아니다
      const f = k / (q - r);
      expect(
        Math.floor(Math.sqrt(f * f * q)) + Math.floor(Math.sqrt(f * f * r)),
      ).not.toBe(a);
    }
  });
  // a−b 는 0 보다 크고 주어진 수보다 작다 — 그 밖의 보기는 풀지 않고 지워진다(fix-mid3b 4)
  it("a−b 는 양수 · 객관식이면 보기는 모두 양수이고 주어진 수 이상인 보기는 하나까지 · 아니면 단답형만", () => {
    for (const p of problems("M3-136")) {
      const { X } = partsOf(p);
      const want = 2 * Math.floor(X) - X;
      expect(want).toBeGreaterThan(0);
      expect(want).toBeLessThan(X);
      if (!hasChoices(p.content)) {
        expect(p.distractors ?? [], p.content).toEqual([]);
        expect(p.content).toMatch(/\$a-b\$의 값을 구하시오\.$/);
        continue;
      }
      const vs = choices(p.content).map((c) => latexValue(c));
      for (const v of vs) expect(v, p.content).toBeGreaterThan(0);
      expect(vs.filter((v) => v >= X - 1e-9).length).toBeLessThanOrEqual(1);
    }
    for (const b of FRAC_PART_CATALOG.built()) {
      // «a+b» 의 값이 주어진 수 그대로다
      const X = b.named.find((n) => n.name.includes("a+b"))!.v;
      const gone = b.named.filter((n) => n.v <= 1e-9 || n.v >= X - 1e-9);
      expect(hasChoices(b.body.content), b.key).toBe(gone.length < 2);
    }
  });
  it("b−a 보기 대신 «두 제곱근을 모두 올림해 더한 수를 정수 부분으로 본 값» — 정답 · 다른 실수와 값이 다르다", () => {
    for (const b of FRAC_PART_CATALOG.built()) {
      expect(b.named.map((n) => n.name)).not.toContain("a−b 대신 b−a 를 구함");
      const up = b.named.find((n) => n.name.includes("모두 올림"));
      expect(up, b.key).toBeDefined();
      expect(near(up!.v, b.answer)).toBe(false);
      expect(
        b.named.filter((n) => near(n.v, up!.v)),
        b.key,
      ).toHaveLength(1);
    }
  });
  // 분자가 p−n 과 다른 줄 — 분자를 버리고 분모의 부호만 바꿔 √p+√n 의 a−b 를 써도 틀린다(fix-mid3b 3)
  it("분자가 p−n 이 아닌 줄은 유리화를 건너뛴 값이 정답과 다르다 · 그런 줄이 셋 이상", () => {
    let n = 0;
    for (const p of problems("M3-136")) {
      const { k, q, r } = partsOf(p);
      if (k === q - r || k === 1) continue;
      n += 1;
      const Y = Math.sqrt(q) + Math.sqrt(r);
      const skip = 2 * Math.floor(Y) - Y;
      const { X } = partsOf(p);
      expect(near(skip, 2 * Math.floor(X) - X), p.content).toBe(false);
    }
    expect(n).toBeGreaterThanOrEqual(3);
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
  // 분자가 m−c² 과 다른 줄 — 분자를 버리고 분모의 부호만 바꾼 x=√m−c 로는 답이 안 나온다(fix-mid3b 3)
  it("val — 분자가 m−c² 이 아닌 줄은 유리화를 건너뛴 x 로 구한 값이 정답과 다르다 · 그런 줄이 둘 이상", () => {
    let n = 0;
    for (const p of problems("M3-137").filter((x) =>
      x.content.includes("구하시오"),
    )) {
      const [, d, m, s, c] = grab(
        /\$x=\\dfrac\{(\d+)\}\{\\sqrt\{(\d+)\}([+-])(\d+)\}\$/,
        p.content,
      );
      const cc = (s === "+" ? 1 : -1) * num(c!);
      if (num(d!) === num(m!) - cc * cc) continue;
      n += 1;
      const E = grab(/, \$([^$]+)\$의 값을/, p.content)[1]!;
      const skip = latexValue(E, { x: Math.sqrt(num(m!)) - cc });
      expect(near(skip, value(p.answer)), p.content).toBe(false);
    }
    expect(n).toBeGreaterThanOrEqual(2);
  });
  // 양수 하나를 괄호로 싸지 않는다 — 음수만(fix-mid3b 7)
  it("diff — 해설의 빼는 수는 음수일 때만 괄호로 싼다", () => {
    for (const p of problems("M3-137").filter((x) =>
      x.content.includes("간단히"),
    )) {
      const last = p.solution.split("\n").at(-1)!;
      expect(last, last).not.toMatch(/-\(\d+\)/);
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
