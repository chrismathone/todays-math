/**
 * 중학 보강 4차 2차 — 중3-1 그림 유형 첫 묶음 M3-138 · M3-139 · M3-141 · M3-142.
 *
 * 정답은 **발문의 글자만** 읽어 따로 구해 견준다(정사각형은 직사각형 합집합의 둘레를 칸으로 재어, 사다리꼴은 꼭짓점의
 * 좌표로 신발끈 공식으로, 반원은 세 반원의 넓이를 더하고 빼어, 입체는 공식으로).
 * 그림은 좌표로 잰다 — 길이가 발문의 수에 비례하고, 치수 글자가 발문의 수와 같고, 정답이 그림에 없다.
 * 규칙(fix-mid2a · fix-mid3a · fix-mid3b · fix-mid4a): 핵심 실수 ≠ 정답 · 보기는 이름 붙은 실수의 값뿐 ·
 * 넷이 안 되면 단답형만 · 보기는 값이 될 수 있는 범위 안의 실수만 · 적재기가 내는 행으로 본다 · 정답 자리가 몰리지 않는다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  FACTOR_FIG_CATALOG,
  GAP2_MID_K,
  SOLID_CATALOG,
  SQUARE_CATALOG,
  TRAP_CATALOG,
} from "@/lib/middle/gap2/midK";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r6.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const IDS = ["M3-138", "M3-139", "M3-141", "M3-142"] as const;
const CAP = 12;
describeGapPages(
  "midK",
  GAP2_MID_K,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAP * 0.8)])),
);

const CATALOGS = {
  "M3-138": SQUARE_CATALOG,
  "M3-139": SOLID_CATALOG,
  "M3-141": TRAP_CATALOG,
  "M3-142": FACTOR_FIG_CATALOG,
} as const;

const entryOf = (id: string) => {
  const e = GAP2_MID_K.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 30 }, (_, i) => i * 37 + 1);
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
const near = (a: number, b: number, tol = 1e-6) =>
  Math.abs(a - b) < tol * Math.max(1, Math.abs(b));
/** 단위를 떼고 값으로 — x 가 있으면 env 로 */
const unitless = (t: string) =>
  t
    .trim()
    .replace(/^\$|\$$/g, "")
    .replace(/\\,\\mathrm\{cm\}(\^\{\d\})?/g, "");
const value = (t: string, env: Record<string, number> = {}) =>
  latexValue(unitless(t), env);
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
const xOf = (facts: Record<string, unknown>): Record<string, number> =>
  typeof facts.x0 === "number" ? { x: facts.x0 } : {};

type XY = readonly [number, number];
const pt = (spec: unknown, n: string): XY => {
  const p = (spec as { points: Record<string, number[]> }).points[n];
  if (!p) throw new Error(`점이 없다: ${n}`);
  return [p[0]!, p[1]!];
};
const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** 그림에 적힌 글자 모두 — 라벨 · 치수 */
const figureTexts = (spec: unknown): string[] => {
  const s = spec as {
    labels?: Record<string, string | { text: string }>;
    dimensions?: Record<string, { label: string }>;
  };
  return [
    ...Object.values(s.labels ?? {}).map((l) =>
      typeof l === "string" ? l : l.text,
    ),
    ...Object.values(s.dimensions ?? {}).map((d) => d.label),
  ];
};
/** 일차식 «2x+6» · «4x» · «6» 을 [계수, 상수] 로 */
const linOf = (s: string): [number, number] => {
  const m = /^(-?\d*)x([+-]\d+)?$/.exec(s);
  if (m)
    return [
      m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]),
      Number(m[2] ?? 0),
    ];
  return [0, Number(s)];
};

/** 축에 나란한 직사각형들의 합집합의 둘레 — 좌표를 잘라 칸마다 이웃이 비었는지 센다 */
function unionPerimeter(rects: readonly [number, number, number, number][]) {
  const xs = [...new Set(rects.flatMap((r) => [r[0], r[2]]))].sort(
    (a, b) => a - b,
  );
  const ys = [...new Set(rects.flatMap((r) => [r[1], r[3]]))].sort(
    (a, b) => a - b,
  );
  const inside = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1)
      return false;
    const cx = (xs[i]! + xs[i + 1]!) / 2;
    const cy = (ys[j]! + ys[j + 1]!) / 2;
    return rects.some((r) => r[0] < cx && cx < r[2] && r[1] < cy && cy < r[3]);
  };
  let per = 0;
  for (let i = 0; i < xs.length - 1; i += 1)
    for (let j = 0; j < ys.length - 1; j += 1) {
      if (!inside(i, j)) continue;
      const w = xs[i + 1]! - xs[i]!;
      const h = ys[j + 1]! - ys[j]!;
      if (!inside(i - 1, j)) per += h;
      if (!inside(i + 1, j)) per += h;
      if (!inside(i, j - 1)) per += w;
      if (!inside(i, j + 1)) per += w;
    }
  return per;
}

describe("midK — 싣는 수와 목록", () => {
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
      // 답이 같은 문항이 없다 — 묻는 것이 다르면(정육면체의 대각선 6 · 직육면체의 대각선 6) 같아도 된다
      const answers = CATALOGS[id]
        .built()
        .map((b) => `${b.body.answer}|${b.key.split("|")[0]}`);
      expect(new Set(answers).size).toBe(CAP);
    },
  );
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
  it.each(IDS)(
    "%s — 꼴의 여섯 가운데 정답이 보기 다섯 중 같은 크기 자리에 놓인 것은 넷 이하(fix-mid5a 고칠 흠 11)",
    (id) => {
      const byTag = new Map<string, number[]>();
      for (const b of CATALOGS[id].built()) {
        const ds = b.body.distractors ?? [];
        if (ds.length < 4) continue;
        const env = xOf(b.body.facts as Record<string, unknown>);
        const rank = ds.filter((d) => value(d, env) < b.answer).length;
        byTag.set(b.tag, [...(byTag.get(b.tag) ?? []), rank]);
      }
      for (const [tag, ranks] of byTag)
        for (let r = 0; r < 5; r += 1)
          expect(
            ranks.filter((x) => x === r).length,
            `${tag} ${r + 1}번째 [${ranks.join(",")}]`,
          ).toBeLessThanOrEqual(4);
    },
  );
});

describe("midK — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 단답형의 오답은 이름 붙은 실수에서만 나온다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        expect(b.core.length, b.key).toBeGreaterThan(0);
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        const env = xOf(b.body.facts as Record<string, unknown>);
        expect(near(value(b.body.answer, env), b.answer), b.key).toBe(true);
        for (const d of b.body.distractors ?? []) {
          const v = value(d, env);
          expect(
            b.named.some((x) => near(x.v, v)),
            `${b.key} 까닭 없는 보기 ${d}`,
          ).toBe(true);
          expect(near(v, b.answer), `${b.key} 정답과 같은 보기 ${d}`).toBe(
            false,
          );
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
    let derivedN = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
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
        const env = xOf(b.body.facts as Record<string, unknown>);
        const vals = choices(derived[0]!.content).map((c) => value(c, env));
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
    expect(rows).toHaveLength(short + derivedN * 2);
    expect(short + derivedN).toBe(IDS.length * CAP);
    // 그림 유형의 그림은 단답 행 · 객관식 행에 모두 실린다
    for (const r of rows.filter(
      (x) => !/정육면체|직육면체|고리 모양/.test(x.content),
    ))
      expect(
        (r as { figureSpec?: unknown }).figureSpec,
        r.content.slice(0, 40),
      ).toBeTruthy();
  });
});

describe("midK — 보기는 값이 될 수 있는 범위 안의 실수만", () => {
  it("다항식의 보기는 계수가 정수다(소수 계수가 없다)", () => {
    for (const id of IDS)
      for (const b of CATALOGS[id].built())
        for (const d of [b.body.answer, ...(b.body.distractors ?? [])])
          expect(d, b.key).not.toMatch(/\d\.\d/);
  });
  it("stair — 둘레는 윗변 · 밑변의 합(2Σ)보다 크고 네 둘레의 합(4Σ)보다 작다", () => {
    for (const b of SQUARE_CATALOG.built().filter((x) => x.tag === "stair")) {
      const f = b.body.facts as Record<string, number>;
      const S = (f.a! + f.b! + f.c!) * Math.sqrt(f.k!);
      for (const d of b.body.distractors ?? []) {
        const v = value(d);
        expect(v, `${b.key} ${d}`).toBeGreaterThan(2 * S);
        expect(v, `${b.key} ${d}`).toBeLessThan(4 * S);
      }
    }
  });
  it("overlap — C 는 B 보다 작지 않다(그림의 C 가 B 와 같거나 크다) · 정답과 보기는 모두 B 의 넓이보다 크다", () => {
    for (const b of SQUARE_CATALOG.built().filter((x) => x.tag === "overlap")) {
      const Aq = Number(
        [
          ...b.body.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$/g),
        ][1]![1],
      );
      for (const d of [b.body.answer, ...(b.body.distractors ?? [])])
        expect(value(d), `${b.key} ${d}`).toBeGreaterThan(Aq);
    }
  });
  it("cube — 대각선의 보기는 한 모서리 이상이고 모서리 셋의 합보다 짧다", () => {
    for (const b of SOLID_CATALOG.built().filter(
      (x) => x.tag === "cube" && "S" in x.body.facts,
    )) {
      const a = Math.sqrt((b.body.facts as { a2: number }).a2);
      for (const d of b.body.distractors ?? []) {
        expect(value(d), `${b.key} ${d}`).toBeGreaterThan(a - 1e-9);
        expect(value(d), `${b.key} ${d}`).toBeLessThan(3 * a);
      }
    }
  });
  it("정사각형 — 꼴마다 여섯 그림의 변의 비가 모두 다르다(닮음 · 근호 안만 바꾼 것은 같은 문항)", () => {
    for (const tag of ["stair", "overlap"]) {
      const ratios = SQUARE_CATALOG.built()
        .filter((x) => x.tag === tag)
        .map((b) => {
          const sides = [
            ...b.body.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$/g),
          ].map((m) => Math.sqrt(Number(m[1])));
          // 겹친 정사각형은 C(정답의 넓이)의 변까지
          if (tag === "overlap") sides.push(Math.sqrt(b.answer));
          return sides.map((s) => (s / sides[0]!).toFixed(6)).join(":");
        });
      expect(new Set(ratios).size, tag).toBe(6);
    }
  });
  it("road — 그림의 x 에서 0 보다 크고 꽃밭 전체의 넓이보다 작다", () => {
    for (const b of TRAP_CATALOG.built().filter((y) => y.tag === "road")) {
      const g = makeRoad(b.body.content);
      const x = (b.body.facts as { x0: number }).x0;
      for (const d of b.body.distractors ?? []) {
        const v = value(d, { x });
        expect(v, `${b.key} ${d}`).toBeGreaterThan(0);
        expect(v, `${b.key} ${d}`).toBeLessThan(g.full(x));
      }
    }
  });
  it("trap — 그림의 x 에서 0 보다 크고 사다리꼴의 넓이를 넘지 않는다", () => {
    for (const b of TRAP_CATALOG.built().filter((y) => y.tag === "trap")) {
      const p = makeTrap(b.body.content);
      const x = (b.body.facts as { x0: number }).x0;
      for (const d of b.body.distractors ?? []) {
        const v = value(d, { x });
        expect(v, `${b.key} ${d}`).toBeGreaterThan(0);
        expect(v, `${b.key} ${d}`).toBeLessThanOrEqual(p.trapArea(x) + 1e-9);
      }
    }
  });
  it("semi — 그림의 x 에서 0 보다 크고 큰 반원(뱀꼴은 아래 반원까지)의 넓이보다 작다", () => {
    for (const b of FACTOR_FIG_CATALOG.built().filter(
      (y) => y.tag === "semi",
    )) {
      const x = (b.body.facts as { x0: number }).x0;
      const s = makeSemi(b.body.content);
      for (const d of b.body.distractors ?? []) {
        const v = value(d, { x });
        expect(v, `${b.key} ${d}`).toBeGreaterThan(0);
        expect(v, `${b.key} ${d}`).toBeLessThan(s.cap(x));
      }
    }
  });
});

describe("midK — 글 · 단원의 도구", () => {
  it.each(IDS)("%s — 수식 밖 TeX · 단원 밖의 도구가 없다", (id) => {
    for (const p of problems(id))
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ]) {
        expect(strayTex(t), t).toEqual([]);
        expect(t).not.toMatch(/방정식|이차함수|근의 공식|판별식/);
        // 근호를 포함한 식의 계산 — 분모가 두 항인 유리화 · 인수분해를 쓰지 않는다
        if (id === "M3-138" || id === "M3-139")
          expect(t).not.toMatch(/인수분해|합차|\\dfrac\{[^}]*\}\{[^}]*\\sqrt/);
        // 다항식의 곱셈 — 인수분해를 쓰지 않는다
        if (id === "M3-141") expect(t).not.toMatch(/인수분해/);
      }
  });
  it("단원 자리", () => {
    expect(entryOf("M3-138").unitSection).toBe("근호를 포함한 식의 계산");
    expect(entryOf("M3-139").unitSection).toBe("근호를 포함한 식의 계산");
    expect(entryOf("M3-141").unitSection).toBe("다항식의 곱셈");
    expect(entryOf("M3-142").unitSection).toBe("인수분해의 응용");
  });
  it("넓이가 p²k 인 정사각형의 한 변을 «√k=√k» 처럼 같은 글로 되풀이하지 않는다", () => {
    for (const p of [...problems("M3-138")])
      expect(p.solution).not.toMatch(/\\sqrt\{(\d+)\}=\\sqrt\{\1\}(?!\d)/);
  });
  it("해설에서 홑항(«(4x)» · «(6)»)을 괄호에 넣지 않는다 · 반원 넓이는 곱셈 기호로(fix-mid5a 고칠 흠 5 · 9)", () => {
    for (const id of ["M3-141", "M3-142"] as const)
      for (const p of problems(id)) {
        expect(p.solution, p.content).not.toMatch(/\((-?\d*x|\d+)\)(?!\^)/);
        if (p.content.includes("반원"))
          expect(p.solution).toMatch(/\\dfrac\{\\pi\}\{2\}\\times /);
      }
  });
  it("인수분해한 꼴의 답에 «(x)» 처럼 홑 문자를 괄호에 넣지 않는다", () => {
    for (const p of problems("M3-142"))
      for (const t of [p.answer, ...(p.distractors ?? [])])
        expect(t).not.toMatch(/\(x\)/);
  });
});

// ── M3-138 ──

describe("M3-138 · 넓이가 주어진 정사각형", () => {
  it("stair — 발문의 넓이로 세운 정사각형 셋의 합집합 둘레를 칸으로 재면 정답", () => {
    for (const p of problems("M3-138").filter((x) =>
      x.content.includes("이어 붙인"),
    )) {
      const areas = [
        ...p.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$/g),
      ].map((m) => Number(m[1]));
      expect(areas).toHaveLength(3);
      let x = 0;
      const rects = areas.map((A) => {
        const s = Math.sqrt(A);
        const r: [number, number, number, number] = [x, 0, x + s, s];
        x += s;
        return r;
      });
      expect(near(value(p.answer), unionPerimeter(rects)), p.content).toBe(
        true,
      );
    }
  });
  it("overlap — 발문의 넓이 · 둘레로 C 의 한 변을 따로 찾으면(합집합 둘레를 재어 이분법) 정답의 넓이", () => {
    for (const p of problems("M3-138").filter((x) =>
      x.content.includes("겹쳐"),
    )) {
      const [Ap, Aq] = [
        ...p.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$/g),
      ].map((m) => Number(m[1]));
      const P = value(grab(/둘레의 길이가 \$([^$]+)\$/, p.content)[1]!);
      const [s1, s2] = [Math.sqrt(Ap!), Math.sqrt(Aq!)];
      const per = (s3: number) => {
        const o2 = s1 / 2;
        const o3 = o2 + s2 / 2;
        return unionPerimeter([
          [0, 0, s1, s1],
          [o2, o2, o2 + s2, o2 + s2],
          [o3, o3, o3 + s3, o3 + s3],
        ]);
      };
      let lo = s2 / 2 + 1e-9;
      let hi = 100;
      for (let i = 0; i < 80; i += 1) {
        const mid = (lo + hi) / 2;
        if (per(mid) < P) lo = mid;
        else hi = mid;
      }
      expect(near(value(p.answer), lo * lo, 1e-6), p.content).toBe(true);
    }
  });
  it("그림 — 정사각형의 변이 √(넓이)에 비례하고, 넓이 글자는 발문의 수 · 정답 · 둘레는 그림에 없다", () => {
    for (const p of problems("M3-138")) {
      const spec = p.figureSpec;
      expect(spec, p.content).toBeTruthy();
      const texts = figureTexts(spec).join(" ");
      expect(texts).not.toContain(p.answer.replace(/^\$|\$$/g, ""));
      expect(texts).not.toMatch(/sqrt|√/);
      if (p.content.includes("이어 붙인")) {
        const areas = [
          ...p.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$/g),
        ].map((m) => Number(m[1]));
        const side = (i: number) =>
          dist(pt(spec, `B${i}`), pt(spec, `B${i + 1}`));
        const high = (i: number) => dist(pt(spec, `B${i}`), pt(spec, `L${i}`));
        for (let i = 0; i < 3; i += 1) {
          expect(texts).toContain(`$${areas[i]}\\,\\mathrm{cm}^{2}$`);
          expect(
            near(side(i) / side(0), Math.sqrt(areas[i]! / areas[0]!), 1e-4),
          ).toBe(true);
          expect(near(high(i), side(i), 1e-4), "정사각형").toBe(true);
        }
      } else {
        const [Ap, Aq] = [
          ...p.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$/g),
        ].map((m) => Number(m[1]));
        const sideOf = (n: string) =>
          dist(pt(spec, `${n}1`), pt(spec, `${n}2`));
        expect(
          near(sideOf("b") / sideOf("a"), Math.sqrt(Aq! / Ap!), 1e-4),
        ).toBe(true);
        // B 의 꼭짓점이 A 의 대각선의 교점, C 의 꼭짓점이 B 의 대각선의 교점
        const mid = (n: string): XY => {
          const [u, w] = [pt(spec, `${n}1`), pt(spec, `${n}3`)];
          return [(u[0] + w[0]) / 2, (u[1] + w[1]) / 2];
        };
        expect(dist(mid("a"), pt(spec, "b1"))).toBeLessThan(1e-4);
        expect(dist(mid("b"), pt(spec, "c1"))).toBeLessThan(1e-4);
        // C 의 넓이(정답)는 그림에서 잴 수 있지만 글로는 없다
        expect(texts).toMatch(/^A B C$/);
      }
    }
  });
});

// ── M3-139 ──

describe("M3-139 · 원기둥의 전개도와 정육면체", () => {
  it("cyl — 옆면의 가로 = 밑면의 둘레로 반지름을 구해 πr²h 가 정답", () => {
    for (const p of problems("M3-139").filter((x) =>
      x.content.includes("전개도"),
    )) {
      const W = value(grab(/가로의 길이가 \$([^$]+)\$/, p.content)[1]!);
      const H = value(grab(/세로의 길이가 \$([^$]+)\$/, p.content)[1]!);
      const r = W / (2 * Math.PI);
      expect(near(value(p.answer), Math.PI * r * r * H), p.content).toBe(true);
    }
  });
  it("cyl 그림 — 원의 둘레가 직사각형의 가로와 같고 · 세로 비율이 맞고 · 치수 글자는 발문의 수 · 정답이 없다", () => {
    for (const p of problems("M3-139").filter((x) =>
      x.content.includes("전개도"),
    )) {
      const spec = p.figureSpec as {
        circles: Record<string, { radius: number }>;
        dimensions: Record<string, { points: string[]; label: string }>;
      };
      const w = dist(pt(spec, "B"), pt(spec, "C"));
      const h = dist(pt(spec, "C"), pt(spec, "D"));
      for (const c of Object.values(spec.circles))
        expect(near(2 * Math.PI * c.radius, w, 1e-4), "원의 둘레 = 가로").toBe(
          true,
        );
      const W = value(grab(/가로의 길이가 \$([^$]+)\$/, p.content)[1]!);
      const H = value(grab(/세로의 길이가 \$([^$]+)\$/, p.content)[1]!);
      expect(near(h / w, H / W, 1e-4)).toBe(true);
      // 치수는 꼭짓점에서 꼭짓점까지
      expect(spec.dimensions.dW!.points).toEqual(["B", "C"]);
      expect(spec.dimensions.dH!.points).toEqual(["C", "D"]);
      // 글자는 엔진의 수식 조판(근호 윗줄)으로 — 다시 값으로 읽으면 발문의 수(fix-mid5a 고칠 흠 3)
      for (const d of [spec.dimensions.dW!, spec.dimensions.dH!])
        expect(d.label).toMatch(/^\$.*\\,\\mathrm\{cm\}\$$/);
      expect(near(value(spec.dimensions.dW!.label), W, 1e-6)).toBe(true);
      expect(near(value(spec.dimensions.dH!.label), H, 1e-6)).toBe(true);
      // 근호 · π 의 차례가 발문과 같다(2√5π)
      const tex = (re: RegExp) => grab(re, p.content)[1]!.replace(/\\,.*$/, "");
      expect(spec.dimensions.dW!.label).toContain(
        tex(/가로의 길이가 \$([^$]+)\$/),
      );
      expect(spec.dimensions.dH!.label).toContain(
        tex(/세로의 길이가 \$([^$]+)\$/),
      );
    }
  });
  it("cube — 발문의 수로 모서리를 세워 세 모서리 방향의 피타고라스 정리로 잰 값이 정답(대각선 · 겉넓이 · 부피 · 직육면체)", () => {
    const kinds = new Set<string>();
    for (const p of problems("M3-139").filter((x) =>
      /정육면체|직육면체/.test(x.content),
    )) {
      expect(p.figureSpec).toBeFalsy();
      const got = value(p.answer);
      if (p.content.includes("직육면체")) {
        kinds.add("cuboid");
        const s = value(grab(/한 변의 길이가 \$([^$]+)\$/, p.content)[1]!);
        const V = value(grab(/부피가 \$([^$]+)\$/, p.content)[1]!);
        const h = V / (s * s);
        expect(near(got, Math.hypot(s, s, h)), p.content).toBe(true);
        continue;
      }
      if (p.content.includes("겉넓이가")) {
        kinds.add("diag");
        const S = Number(grab(/겉넓이가 \$(\d+)/, p.content)[1]);
        const a = Math.sqrt(S / 6);
        expect(near(got, Math.hypot(a, a, a)), p.content).toBe(true);
        continue;
      }
      // 대각선이 주어진다 — 모서리 a 를 이분법으로 찾는다
      const D = value(grab(/대각선의 길이가 \$([^$]+)\$/, p.content)[1]!);
      let [lo, hi] = [0, D];
      for (let i = 0; i < 80; i += 1) {
        const mid = (lo + hi) / 2;
        if (Math.hypot(mid, mid, mid) < D) lo = mid;
        else hi = mid;
      }
      if (p.content.includes("겉넓이를")) {
        kinds.add("area");
        expect(near(got, 6 * lo * lo, 1e-6), p.content).toBe(true);
      } else {
        kinds.add("vol");
        expect(p.content).toContain("부피를");
        expect(near(got, lo ** 3, 1e-6), p.content).toBe(true);
      }
    }
    expect([...kinds].sort()).toEqual(["area", "cuboid", "diag", "vol"]);
  });
  it("cube — 공식 두 번으로 끝나는 대각선 문항은 «기본», 거꾸로 묻는 셋은 «응용»", () => {
    for (const b of SOLID_CATALOG.built().filter((x) => x.tag === "cube"))
      expect(b.body.difficulty, b.key).toBe(
        "S" in b.body.facts ? "기본" : "응용",
      );
  });
});

// ── M3-141 ──

/** 사다리꼴의 발문을 읽어 좌표를 세운다 — A(0,AB) B(0,0) C(BC,0) D(AD,AB) */
function makeTrap(content: string) {
  const seg = (n: string) =>
    linOf(
      grab(
        new RegExp(`\\\\overline\\{\\\\mathrm\\{${n}\\}\\}=([^$]+)\\$`),
        content,
      )[1]!,
    );
  const [AD, BC, AB] = [seg("AD"), seg("BC"), seg("AB")];
  const v = (t: [number, number], x: number) => t[0] * x + t[1];
  const shoelace = (ps: XY[]) =>
    Math.abs(
      ps.reduce(
        (s, p, i) =>
          s +
          p[0] * ps[(i + 1) % ps.length]![1] -
          ps[(i + 1) % ps.length]![0] * p[1],
        0,
      ),
    ) / 2;
  const corners = (x: number) => {
    const A: XY = [0, v(AB, x)];
    const B: XY = [0, 0];
    const C: XY = [v(BC, x), 0];
    const D: XY = [v(AD, x), v(AB, x)];
    const M: XY = [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2];
    return { A, B, C, D, M };
  };
  return {
    AD,
    BC,
    AB,
    abcm: (x: number) => {
      const { A, B, C, M } = corners(x);
      return shoelace([A, B, C, M]);
    },
    trapArea: (x: number) => {
      const { A, B, C, D } = corners(x);
      return shoelace([A, B, C, D]);
    },
  };
}

/** 꽃밭 발문을 읽는다 — 가로 · 세로 · 길의 폭 */
function makeRoad(content: string) {
  const L = linOf(grab(/가로의 길이가 \$([^$]+)\$/, content)[1]!);
  const W = linOf(grab(/세로의 길이가 \$([^$]+)\$/, content)[1]!);
  const k = Number(grab(/폭이 \$(\d+)\$/, content)[1]);
  const v = (t: [number, number], x: number) => t[0] * x + t[1];
  return {
    L,
    W,
    k,
    full: (x: number) => v(L, x) * v(W, x),
    /** 길이 아무 자리에 나도 — 길로 잘린 네 조각의 넓이를 더한다 */
    rest: (x: number, at = 0.3, bt = 0.45) => {
      const [l, w] = [v(L, x), v(W, x)];
      const a = (l - k) * at;
      const b = (w - k) * bt;
      return [
        a * b,
        (l - k - a) * b,
        a * (w - k - b),
        (l - k - a) * (w - k - b),
      ].reduce((s, y) => s + y, 0);
    },
  };
}

describe("M3-141 · 길을 낸 꽃밭", () => {
  it("길로 잘린 네 조각의 넓이를 더한 값이 x 의 여러 값에서 정답과 같다", () => {
    for (const p of problems("M3-141").filter((x) =>
      x.content.includes("꽃밭"),
    )) {
      const g = makeRoad(p.content);
      for (const x of [0.7, 1, 2, 3.4])
        expect(
          near(value(p.answer, { x }), g.rest(x)),
          `${p.content} x=${x}`,
        ).toBe(true);
    }
  });
  it("그림 — 가로 · 세로 · 길의 폭이 비례하고, 치수 글자는 발문의 식, 정답은 그림에 없다", () => {
    for (const p of problems("M3-141").filter((x) =>
      x.content.includes("꽃밭"),
    )) {
      const g = makeRoad(p.content);
      const spec = p.figureSpec as {
        dimensions: Record<string, { points: string[]; label: string }>;
      };
      const x = p.facts.x0!;
      const l = dist(pt(spec, "P"), pt(spec, "Q"));
      const w = dist(pt(spec, "P"), pt(spec, "S"));
      const kv = dist(pt(spec, "V1"), pt(spec, "V2"));
      const kh = dist(pt(spec, "H2"), pt(spec, "H3"));
      expect(
        near(w / l, (g.W[0] * x + g.W[1]) / (g.L[0] * x + g.L[1]), 1e-4),
      ).toBe(true);
      expect(near(kv / l, g.k / (g.L[0] * x + g.L[1]), 1e-4)).toBe(true);
      expect(near(kh, kv, 1e-4)).toBe(true);
      const labels = Object.values(spec.dimensions).map((d) =>
        d.label.replace(/\s/g, ""),
      );
      expect(labels.map(linOf)).toEqual(
        expect.arrayContaining([g.L, g.W, [0, g.k]]),
      );
      expect(labels.join(" ")).not.toMatch(/x\^|x²/);
    }
  });
});

describe("M3-141 · 사다리꼴을 중점으로 나눈 사각형", () => {
  it("발문의 일차식으로 꼭짓점을 세워 신발끈 공식으로 잰 ABCM 의 넓이가 x 의 여러 값에서 정답과 같다", () => {
    for (const p of problems("M3-141").filter((x) =>
      x.content.includes("사다리꼴"),
    )) {
      const t = makeTrap(p.content);
      for (const x of [0.5, 1, 2, 3.7])
        expect(
          near(value(p.answer, { x }), t.abcm(x)),
          `${p.content} x=${x}`,
        ).toBe(true);
    }
  });
  it("그림 — 그림의 x 에서 변의 길이가 비례하고, M 은 CD 의 중점, 치수 글자는 발문의 식, 정답은 그림에 없다", () => {
    for (const p of problems("M3-141").filter((x) =>
      x.content.includes("사다리꼴"),
    )) {
      const t = makeTrap(p.content);
      const spec = p.figureSpec as {
        dimensions: Record<string, { points: string[]; label: string }>;
      };
      const x = p.facts.x0!;
      const v = (u: [number, number]) => u[0] * x + u[1];
      const ad = dist(pt(spec, "A"), pt(spec, "D"));
      const bc = dist(pt(spec, "B"), pt(spec, "C"));
      const ab = dist(pt(spec, "A"), pt(spec, "B"));
      expect(near(bc / ad, v(t.BC) / v(t.AD), 1e-4)).toBe(true);
      expect(near(ab / ad, v(t.AB) / v(t.AD), 1e-4)).toBe(true);
      const [C, D, M] = [pt(spec, "C"), pt(spec, "D"), pt(spec, "M")];
      expect(dist(M, [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2])).toBeLessThan(
        1e-4,
      );
      // 직사각형처럼 보이지 않는다
      expect(Math.abs(ad - bc) / Math.max(ad, bc)).toBeGreaterThanOrEqual(0.2);
      const labels = Object.fromEntries(
        Object.values(spec.dimensions).map((d) => [d.points.join(""), d.label]),
      );
      const plain = (s: string) => s.replace(/\s/g, "");
      expect(linOf(plain(labels.AD!))).toEqual(t.AD);
      expect(linOf(plain(labels.BC!))).toEqual(t.BC);
      expect(linOf(plain(labels.AB!))).toEqual(t.AB);
      expect(figureTexts(spec).join(" ")).not.toMatch(/x\^|x²/);
    }
  });
});

// ── M3-142 ──

/** 반원 발문을 읽는다 — AC · CB 와 아래 반원이 있는지 */
function makeSemi(content: string) {
  const seg = (n: string) =>
    linOf(
      grab(
        new RegExp(`\\\\overline\\{\\\\mathrm\\{${n}\\}\\}=([^$]+)\\$`),
        content,
      )[1]!,
    );
  const [AC, CB] = [seg("AC"), seg("CB")];
  const snake = content.includes("아래쪽");
  const half = (d: number) => (Math.PI * (d / 2) ** 2) / 2;
  const at = (x: number) => {
    const ac = AC[0] * x + AC[1];
    const cb = CB[0] * x + CB[1];
    return { ac, cb, ab: ac + cb };
  };
  return {
    snake,
    area: (x: number) => {
      const { ac, cb, ab } = at(x);
      return snake
        ? half(ab) - half(ac) + half(cb)
        : half(ab) - half(ac) - half(cb);
    },
    cap: (x: number) => {
      const { cb, ab } = at(x);
      return half(ab) + (snake ? half(cb) : 0);
    },
  };
}

describe("M3-142 · 반원 · 속이 빈 원기둥", () => {
  it("semi — 세 반원의 넓이를 더하고 빼어 잰 넓이가 x 의 여러 값에서 정답과 같고, 답은 인수분해한 꼴", () => {
    for (const p of problems("M3-142").filter((x) =>
      x.content.includes("반원"),
    )) {
      const s = makeSemi(p.content);
      for (const x of [0.5, 1, 2, 3.3])
        expect(
          near(value(p.answer, { x }), s.area(x)),
          `${p.content} x=${x}`,
        ).toBe(true);
      // 전개된 다항식이 아니다 — x² 가 없고 괄호가 있거나 홑 x 가 곱해져 있다
      expect(p.answer).not.toMatch(/x\^\{2\}/);
    }
  });
  it("semi 그림 — 반원의 지름이 발문의 비율 · 아래 반원은 뱀꼴에만 · 정답이 그림에 없다", () => {
    for (const p of problems("M3-142").filter((x) =>
      x.content.includes("반원"),
    )) {
      const spec = p.figureSpec as {
        circles: Record<string, { radius: number }>;
        arcs: Record<string, { circle: string; from: string; to: string }>;
      };
      const x = p.facts.x0!;
      const t = makeSemi(p.content);
      void t;
      const [A, B, C] = [pt(spec, "A"), pt(spec, "B"), pt(spec, "C")];
      const ac = grab(/\\overline\{\\mathrm\{AC\}\}=([^$]+)\$/, p.content)[1]!;
      const cb = grab(/\\overline\{\\mathrm\{CB\}\}=([^$]+)\$/, p.content)[1]!;
      const [acL, cbL] = [linOf(ac), linOf(cb)];
      expect(
        near(
          dist(A, C) / dist(C, B),
          (acL[0] * x + acL[1]) / (cbL[0] * x + cbL[1]),
          1e-4,
        ),
      ).toBe(true);
      expect(near(spec.circles.big!.radius * 2, dist(A, B), 1e-4)).toBe(true);
      expect(near(spec.circles.left!.radius * 2, dist(A, C), 1e-4)).toBe(true);
      expect(near(spec.circles.right!.radius * 2, dist(C, B), 1e-4)).toBe(true);
      // 아래로 그린 반원 — C 에서 B 로 반시계(화면 좌표에서 아래)
      const down = Object.values(spec.arcs).some(
        (a) => a.circle === "right" && a.from === "C" && a.to === "B",
      );
      expect(down, p.content).toBe(p.content.includes("아래쪽"));
      expect(figureTexts(spec).join(" ")).toMatch(/^A B C$/);
    }
  });
  const hollowArea = (R: number, r: number, h: number) =>
    2 * (Math.PI * R ** 2 - Math.PI * r ** 2) +
    2 * Math.PI * R * h +
    2 * Math.PI * r * h;
  it("hollow — 두 밑면 · 바깥 옆면 · 안쪽 옆면을 따로 더하면 정답 · 뚫렸다고 발문에 적는다", () => {
    let n = 0;
    for (const p of problems("M3-142").filter((x) =>
      x.content.includes("고리 모양이고,"),
    )) {
      n += 1;
      expect(p.content).toContain("위아래로 뚫려 있다");
      expect(p.content).not.toMatch(/\(단,|속이 빈/);
      const [R, r, h] = [
        ...p.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\$/g),
      ].map((m) => Number(m[1]));
      expect(near(value(p.answer), hollowArea(R!, r!, h!)), p.content).toBe(
        true,
      );
      // 해설은 공통인수 2π(R+r) 로 묶는다
      expect(p.solution).toMatch(/2\\pi\(\d+\+\d+\)\\\{/);
    }
    expect(n).toBeGreaterThan(0);
  });
  it("hollow — 반지름의 합 · 높이 · 겉넓이로 R, r 을 모두 찾아 보면(정수 쌍을 훑어) 차가 정답", () => {
    const seen = new Set<string>();
    for (const p of problems("M3-142").filter((x) =>
      x.content.includes("뚫린 기둥"),
    )) {
      seen.add(p.content);
      const S = Number(grab(/합이 \$(\d+)/, p.content)[1]);
      const h = Number(grab(/높이가 \$(\d+)/, p.content)[1]);
      const A = Number(grab(/겉넓이가 \$(\d+)\\pi/, p.content)[1]);
      const hits: number[] = [];
      for (let r = 0.5; r < S / 2; r += 0.5)
        if (near(hollowArea(S - r, r, h), A * Math.PI)) hits.push(S - 2 * r);
      expect(hits, p.content).toHaveLength(1);
      expect(near(value(p.answer), hits[0]!), p.content).toBe(true);
    }
    expect(seen.size).toBe(3);
  });
});
