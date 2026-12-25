/**
 * 중학 보강 4차 2차 — 중3-1 그림 유형 둘째 묶음 M3-140 · M3-128 · M3-121 · M3-147.
 *
 * 정답은 **발문의 글자와 그림의 좌표**만 읽어 따로 구해 견준다(모눈의 정사각형은 그림의 꼭짓점으로 변의 길이를 재어,
 * 이차방정식은 근의 공식 대신 값을 넣어 맞추고, 최댓값은 촘촘히 훑어서).
 * 그림은 좌표로 잰다 — 길이의 비가 발문의 수와 같고, 정답이 그림에 없다.
 * 규칙(fix-mid2a ~ fix-mid5a): 핵심 실수 ≠ 정답 · 보기는 이름 붙은 실수의 값뿐 · 넷이 안 되면 단답형만 ·
 * 보기는 값이 될 수 있는 범위 안의 실수만 · 적재기가 내는 행으로 본다 · 정답 자리가 몰리지 않는다 · 꼴의 여섯은 비가 다르다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  GAP2_MID_L,
  GRID_FACTOR_CATALOG,
  MAXMIN_FIG_CATALOG,
  PARABOLA_FIG_CATALOG,
  QUAD_EQ_FIG_CATALOG,
} from "@/lib/middle/gap2/midL";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r7.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const IDS = ["M3-140", "M3-128", "M3-121", "M3-147"] as const;
/** 유형마다 싣는 수 — M3-121 은 `quad` 꼴을 D-100 ⑶ 으로 걷어 `two` 여섯만(총괄 msg_28878a36cbeb) */
const CAPS: Record<(typeof IDS)[number], number> = {
  "M3-140": 12,
  "M3-128": 12,
  "M3-121": 6,
  "M3-147": 12,
};
/** 꼴의 수 — 걷은 유형은 하나 */
const SHAPES: Record<(typeof IDS)[number], number> = {
  "M3-140": 2,
  "M3-128": 2,
  "M3-121": 1,
  "M3-147": 2,
};
describeGapPages(
  "midL",
  GAP2_MID_L,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAPS[id] * 0.8)])),
);

const CATALOGS = {
  "M3-140": GRID_FACTOR_CATALOG,
  "M3-128": QUAD_EQ_FIG_CATALOG,
  "M3-121": PARABOLA_FIG_CATALOG,
  "M3-147": MAXMIN_FIG_CATALOG,
} as const;
type B = ReturnType<(typeof CATALOGS)[keyof typeof CATALOGS]["built"]>[number];
const all = (tag: string): B[] =>
  Object.values(CATALOGS)
    .flatMap((c) => c.built())
    .filter((b) => b.tag === tag);

const entryOf = (id: string) => {
  const e = GAP2_MID_L.find((x) => x.rpmType === id);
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
const unitless = (t: string) =>
  t
    .trim()
    .replace(/^\$|\$$/g, "")
    .replace(/\\,\\mathrm\{c?m\}(\^\{\d\})?/g, "");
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
const num = (re: RegExp, s: string) => Number(grab(re, s)[1]);

type XY = readonly [number, number];
const pt = (spec: unknown, n: string): XY => {
  const p = (spec as { points: Record<string, unknown> }).points[n];
  if (!p) throw new Error(`점이 없다: ${n}`);
  if (Array.isArray(p)) return [p[0] as number, p[1] as number];
  const o = p as { x: number; y: number };
  return [o.x, o.y];
};
const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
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
const CELL = 28;

describe("midL — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 꼴의 수 · 유형의 수 · 적재기가 모두 모은다 · 답이 겹치지 않는다",
    (id) => {
      const CAP = CAPS[id];
      const cat = CATALOGS[id].catalog();
      expect(cat.items).toHaveLength(CAP);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(perTag.size).toBe(SHAPES[id]);
      expect(targetOf(id).variants).toBe(CAP);
      expect(planned(id)).toHaveLength(CAP);
      expect(
        new Set(problems(id).map((p) => p.content)).size,
      ).toBeLessThanOrEqual(CAP);
      // 꼴 안에서 답이 겹치지 않는다(꼴이 다르면 묻는 것이 달라 같아도 된다).
      // tilt 는 검토 3-1 의 수 그대로 — 단답형만이고 주는 한 변이 모두 달라 답(1 · 3)이 둘씩 겹친다
      const answers = CATALOGS[id]
        .built()
        .map(
          (b) =>
            `${b.body.answer}|${b.tag}${b.tag === "tilt" ? `|${b.key}` : ""}`,
        );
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
        ).toBeLessThanOrEqual(5);
    },
  );
  it.each(IDS)(
    "%s — 꼴의 여섯 가운데 정답이 보기 다섯 중 같은 크기 자리에 놓인 것은 넷 이하",
    (id) => {
      const byTag = new Map<string, number[]>();
      for (const b of CATALOGS[id].built()) {
        const ds = b.body.distractors ?? [];
        if (ds.length < 4) continue;
        const rank = ds.filter((d) => value(d) < b.answer).length;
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

describe("midL — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 보기는 이름 붙은 실수의 값뿐",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        expect(b.core.length, b.key).toBeGreaterThan(0);
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        expect(near(value(b.body.answer), b.answer), b.key).toBe(true);
        for (const d of b.body.distractors ?? []) {
          const v = value(d);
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
  it("적재기가 내는 행 — 오답이 넷이 안 되는 문항은 객관식 행이 없고, 파생 객관식의 보기는 이름 붙은 실수의 값뿐 · 그림이 모든 행에", () => {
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
        const vals = choices(derived[0]!.content).map((c) => value(c));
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
    expect(short + derivedN).toBe(IDS.reduce((s, id) => s + CAPS[id], 0));
    for (const r of rows)
      expect(
        (r as { figureSpec?: unknown }).figureSpec,
        r.content.slice(0, 40),
      ).toBeTruthy();
  });
});

/** 모눈 그림에서 밑점의 수 · 두 변의 길이를 읽는다 */
const gridSide = (spec: unknown, base: string, v: string) =>
  dist(pt(spec, base), pt(spec, v)) / CELL;

describe("midL — 정답을 따로 구한다", () => {
  it("pair · one — 그림의 꼭짓점으로 변의 길이를 재어 a, b 를 놓고 발문의 식에 넣는다", () => {
    for (const b of [...all("pair"), ...all("one")]) {
      const spec = b.body.figureSpec;
      const c = b.body.content;
      const expr = grab(/\$([^$]+)\$의 값을 구하시오/, c)[1]!;
      let a: number;
      let bb: number;
      if (b.tag === "pair") {
        const [A, E] = [
          num(/대응하는 수는 각각 \$(-?\d+)\$/, c),
          num(/\$, \$(-?\d+)\$이고/, c),
        ];
        a = A - gridSide(spec, "A", "B");
        bb = E + gridSide(spec, "E", "H");
        // 수직선 위의 점 E 가 발문의 수만큼 A 에서 떨어져 있다
        expect((pt(spec, "E")[0] - pt(spec, "A")[0]) / CELL, b.key).toBeCloseTo(
          E - A,
          6,
        );
      } else {
        const A = num(/대응하는 수는 \$(-?\d+)\$/, c);
        a = A - gridSide(spec, "A", "B");
        bb = A + gridSide(spec, "A", "D");
      }
      // 그림의 P, Q 도 그 자리에 있다
      expect((pt(spec, "P")[0] - pt(spec, "A")[0]) / CELL, b.key).toBeCloseTo(
        a - num(/A}\((-?\d+)\)/, figureTexts(spec).join(" ")),
        6,
      );
      expect(near(latexValue(expr, { a, b: bb }), b.answer), b.key).toBe(true);
    }
  });
  it("tilt — 0 < x < s/2 에서 x² + (s−x)² = S 를 x 를 1/1000 씩 올려 가며 맞춘다 · 그 구간의 근은 하나 · 그림의 AE : AB · 단답형만", () => {
    for (const b of all("tilt")) {
      const c = b.body.content;
      const s = num(/한 변의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$인/, c);
      const S = num(/넓이가 \$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$였다/, c);
      expect(c).toMatch(/\\overline\{AE\}<\\overline\{EB\}/);
      // x² + (s−x)² 는 (0, s/2) 에서 줄어든다 — 처음으로 S 아래로 내려가는 x
      let x = 0;
      while (x * x + (s - x) ** 2 > S) x += 0.001;
      expect(Math.abs(x - b.answer), b.key).toBeLessThan(0.002);
      expect(x).toBeLessThan(s / 2);
      // 다른 근(s − x)은 조건 AE < EB 로 지워진다 — 해설이 두 근을 모두 적는다
      expect(b.body.solution).toContain(`두 근은 $${b.answer}$`);
      expect(b.body.distractors).toEqual([]);
      const spec = b.body.figureSpec;
      expect(
        dist(pt(spec, "A"), pt(spec, "E")) / dist(pt(spec, "A"), pt(spec, "B")),
      ).toBeCloseTo(b.answer / s, 6);
      expect(figureTexts(spec)).toContain(`$${s}\\,\\mathrm{cm}$`);
    }
  });
  it("arb — 세 반원의 넓이로 색칠한 넓이를 다시 재어 CB 를 맞춘다 · 그림의 AC : CB", () => {
    for (const b of all("arb")) {
      const c = b.body.content;
      const d = num(/보다 \$(\d+)\\,\\mathrm\{cm\}\$ 길고/, c);
      const kt = grab(/넓이가 \$([^$]*)\\pi\\,\\mathrm\{cm\}\^\{2\}\$/, c)[1]!;
      const K = kt === "" ? 1 : latexValue(kt, {});
      const half = (D: number) => (Math.PI * D * D) / 8;
      let t = 0;
      while (half(2 * t + d) - half(t + d) - half(t) < K * Math.PI) t += 0.0005;
      const want = /선분 CB의 길이/.test(c) ? t : 2 * t + d;
      expect(Math.abs(want - b.answer), b.key).toBeLessThan(0.002);
      const spec = b.body.figureSpec;
      expect(
        dist(pt(spec, "A"), pt(spec, "C")) / dist(pt(spec, "C"), pt(spec, "B")),
      ).toBeCloseTo((t + d) / t, 2);
    }
  });
  it("two — 직선 y=1 위에서 두 그래프의 x 좌표를 구해 비를 맞춘다 · 그림의 AB : BC", () => {
    for (const b of all("two")) {
      const c = b.body.content;
      const [, m, n] = grab(/=(\d+):(\d+)\$이고/, c).map(Number);
      const [, who, giv] = grab(/\$([ab])=([^$]+)\$일 때/, c);
      const g = latexValue(giv!, {});
      // a 와 b 로 y=1 과 만나는 x 를 구해 AB:BC 가 m:n 이 되는가
      const [a, bb] = who === "a" ? [g, b.answer] : [b.answer, g];
      const xB = 1 / Math.sqrt(a);
      const xC = 1 / Math.sqrt(bb);
      expect(xB / (xC - xB), b.key).toBeCloseTo(m! / n!, 9);
      const spec = b.body.figureSpec;
      expect(
        dist(pt(spec, "A"), pt(spec, "B")) / dist(pt(spec, "B"), pt(spec, "C")),
      ).toBeCloseTo(m! / n!, 6);
    }
  });
  it("quad 꼴은 걷었다(D-100 ⑶ — 좌표평면 위 도형의 넓이)", () => {
    expect(all("quad")).toEqual([]);
  });
  it("proj — 두 점을 지나는 포물선을 세워 촘촘히 훑은 최댓값 · 그림의 치수가 발문의 수", () => {
    for (const b of all("proj")) {
      const c = b.body.content;
      const d = num(/에서 \$(\d+)\\,\\mathrm\{m\}\$ 떨어진/, c);
      const cc = num(/수평 거리가 \$(\d+)\\,\\mathrm\{m\}\$인/, c);
      const h = num(/높이가 \$(\d+)\\,\\mathrm\{m\}\$였다/, c);
      // y = k x (x − d), (cc, h) 를 지난다
      const k = h / (cc * (cc - d));
      let best = 0;
      for (let i = 0; i <= 200000; i += 1) {
        const x = (d * i) / 200000;
        best = Math.max(best, k * x * (x - d));
      }
      expect(best, b.key).toBeCloseTo(b.answer, 6);
      expect(b.answer).toBeGreaterThan(h);
      const t = figureTexts(b.body.figureSpec);
      for (const v of [d, cc, h])
        expect(t, b.key).toContain(`$${v}\\,\\mathrm{m}$`);
      const spec = b.body.figureSpec;
      expect(
        dist(pt(spec, "O"), pt(spec, "F")) / dist(pt(spec, "O"), pt(spec, "D")),
      ).toBeCloseTo(cc / d, 6);
    }
  });
  it("rect — 직사각형의 넓이를 BD 로 촘촘히 훑어 최댓값 · 그 자리를 맞춘다 · 그림의 직사각형은 최대 자리가 아니다", () => {
    for (const b of all("rect")) {
      const c = b.body.content;
      const p = num(/overline\{AB\}=(\d+)\\,/, c);
      const q = num(/overline\{BC\}=(\d+)\\,/, c);
      let best = 0;
      let at = 0;
      for (let i = 0; i <= 100000; i += 1) {
        const x = (q * i) / 100000;
        const s = x * p * (1 - x / q);
        if (s > best) [best, at] = [s, x];
      }
      // 그 자리의 직사각형 — 가로 BD = at, 세로 DE = p(1 − at/q)
      const de = p * (1 - at / q);
      const want = /최댓값을 구하시오/.test(c)
        ? best
        : /둘레의 길이/.test(c)
          ? 2 * (at + de)
          : /대각선 BE/.test(c)
            ? Math.hypot(at, de)
            : at;
      expect(want, b.key).toBeCloseTo(b.answer, 6);
      const spec = b.body.figureSpec;
      expect(
        Math.abs(
          dist(pt(spec, "B"), pt(spec, "D")) /
            dist(pt(spec, "B"), pt(spec, "C")) -
            0.5,
        ),
      ).toBeGreaterThan(0.05);
    }
  });
});

describe("midL — 그림", () => {
  it("정답이 그림의 글자에 없다", () => {
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        const ans = unitless(b.body.answer);
        for (const t of figureTexts(b.body.figureSpec))
          expect(t.includes(`$${ans}`) || t === ans, `${b.key} ${t}`).toBe(
            false,
          );
      }
  });
  it("꼴마다 여섯 그림의 비가 모두 다르다(닮음 · 뒤집은 그림 · 근호 안만 바꾼 것은 같은 문항)", () => {
    const ratioOf = (b: B): string => {
      const s = b.body.figureSpec;
      const r = (x: number) => x.toFixed(5);
      switch (b.tag) {
        case "pair": {
          const u = gridSide(s, "A", "B");
          return [
            u,
            gridSide(s, "A", "D"),
            gridSide(s, "E", "F"),
            gridSide(s, "E", "H"),
            dist(pt(s, "A"), pt(s, "E")) / CELL,
          ]
            .map((x) => r(x / u))
            .join(":");
        }
        case "one": {
          const [ab, ad] = [pt(s, "B"), pt(s, "D")].map((v) => {
            const A = pt(s, "A");
            return Math.abs(Math.atan2(v[1] - A[1], v[0] - A[0]));
          });
          // 뒤집은 그림도 같다 — 두 각을 정렬
          return [ab!, ad!].sort().map(r).join(":");
        }
        case "tilt":
        case "rect":
        case "arb": {
          const [p, q, z] =
            b.tag === "tilt"
              ? ["A", "E", "B"]
              : b.tag === "rect"
                ? ["A", "B", "C"]
                : ["A", "C", "B"];
          const x = dist(pt(s, p!), pt(s, q!));
          const y = dist(pt(s, q!), pt(s, z!));
          return r(Math.max(x, y) / Math.min(x, y));
        }
        case "two":
          return r(dist(pt(s, "A"), pt(s, "B")) / dist(pt(s, "A"), pt(s, "C")));
        case "proj":
          return [dist(pt(s, "O"), pt(s, "F")), dist(pt(s, "F"), pt(s, "P"))]
            .map((x) => r(x / dist(pt(s, "O"), pt(s, "D"))))
            .join(":");
        default:
          throw new Error(b.tag);
      }
    };
    for (const tag of ["pair", "one", "tilt", "arb", "two", "proj", "rect"]) {
      const rs = all(tag).map(ratioOf);
      expect(rs, tag).toHaveLength(6);
      expect(new Set(rs).size, `${tag} [${rs.join(" ")}]`).toBe(6);
    }
  });
  it("수식 라벨은 엔진의 수식 조판으로 쓴다(맨 글자 √ · ² 가 없고, = 이나 ^ 가 든 라벨은 $…$ 안에 있다)", () => {
    for (const id of IDS)
      for (const b of CATALOGS[id].built())
        for (const t of figureTexts(b.body.figureSpec)) {
          expect(t, b.key).not.toMatch(/[√²]/);
          if (/[=^\\]/.test(t)) expect(t, b.key).toMatch(/^\$.*\$$/);
        }
  });
});

/**
 * fix-mid6a — 그림은 비율대로 그리므로, 그림에서 눈으로 보이는 크기 관계로 보기를 지웠을 때 정답 말고 하나 이상 남아야 한다.
 * 정답의 앞뒤 20% 안에 다른 보기가 하나도 없고 보이는 관계로 나머지가 모두 지워지면 단답형만 둔다.
 * «보이는 관계»는 생성기와 따로 — 그림의 좌표에서 잰다.
 */
const SEEN = 0.12;
const seenOf = (b: B): ((v: number) => boolean) => {
  const s = b.body.figureSpec;
  const c = b.body.content;
  switch (b.tag) {
    case "pair":
    case "one":
      // 두 점 P, Q 가 어느 쪽에 있는지 — 값의 부호
      return (v) => Math.sign(v) === Math.sign(b.answer);
    case "arb": {
      const d = num(/보다 \$(\d+)\\,\\mathrm\{cm\}\$ 길고/, c);
      const r = dist(pt(s, "C"), pt(s, "B")) / dist(pt(s, "A"), pt(s, "C"));
      const askCB = /선분 CB의 길이/.test(c);
      return (v) => {
        const cb = askCB ? v : (v - d) / 2;
        return Math.abs(cb / (cb + d) - r) < SEEN;
      };
    }
    case "proj": {
      const h = num(/높이가 \$(\d+)\\,\\mathrm\{m\}\$였다/, c);
      const pts = (s as { points: Record<string, unknown> }).points;
      const top = Math.min(
        ...Object.keys(pts)
          .filter((k) => /^t\d+$/.test(k))
          .map((k) => pt(s, k)[1]),
      );
      const rho = pt(s, "P")[1] / top; // 적힌 높이 ÷ 최고 높이(그림)
      return (v) => Math.abs(h / v - rho) < SEEN;
    }
    case "rect": {
      if (!/최댓값을 구하시오/.test(c)) return () => true;
      const p = num(/overline\{AB\}=(\d+)\\,/, c);
      const q = num(/overline\{BC\}=(\d+)\\,/, c);
      const bd = dist(pt(s, "B"), pt(s, "D")) / dist(pt(s, "B"), pt(s, "C"));
      const bf = dist(pt(s, "B"), pt(s, "F")) / dist(pt(s, "B"), pt(s, "A"));
      // 넓이의 최댓값은 그려 둔 직사각형보다 작지 않다
      return (v) => v >= bd * q * bf * p - 1e-9;
    }
    default:
      return () => true;
  }
};

describe("midL — 그림으로 지워지지 않는 객관식(fix-mid6a)", () => {
  it.each(IDS)(
    "%s — 객관식이면 정답의 앞뒤 20% 안에 다른 보기가 있거나, 보이는 관계로 지워지지 않는 보기가 하나 이상",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        const ds = b.body.distractors ?? [];
        if (!ds.length) continue;
        const others = ds.map((t) => value(t));
        const close = others.some(
          (v) => Math.abs(v - b.answer) < 0.2 * Math.abs(b.answer),
        );
        const seen = seenOf(b);
        expect(close || others.some(seen), b.key).toBe(true);
      }
    },
  );
  it("38 · 40 · 43(proj 2c < d < 3c) 은 단답형만 · 46 은 비 1/6 의 새 수", () => {
    const proj = all("proj");
    for (const b of proj.slice(3))
      expect(b.body.distractors, b.key).toEqual([]);
    expect(proj.map((b) => b.key)).toContain("proj|18|3|5");
    expect(proj.map((b) => b.key)).not.toContain("proj|8|2|9");
  });
});

/** 수식 밖의 글 — `$…$` 를 지운다 */
const prose = (t: string) => t.replace(/\$[^$]*\$/g, " ");
describe("midL — 표기(fix-mid6a 10)", () => {
  it("점 · 도형 이름 뒤에 조사를 띄어 쓰지 않는다(«점 P는» · «ABCD의»)", () => {
    for (const id of IDS)
      for (const b of CATALOGS[id].built())
        for (const t of [b.body.content, b.body.solution])
          expect(prose(t), b.key).not.toMatch(
            /(^|[^A-Za-z])[A-Z]{1,4} (의|는|은|에서|에|를|을|이|가|와|과|로|으로)(?=[\s,.]|$)/m,
          );
  });
  it("수 뒤의 «이라 / 라»는 끝에 읽는 수의 받침대로(«$y=kx(x-10)$이라»)", () => {
    const vowel = (n: number) => [2, 4, 5, 9].includes(Math.abs(n) % 10);
    for (const id of IDS)
      for (const b of CATALOGS[id].built())
        for (const t of [b.body.content, b.body.solution])
          for (const m of t.matchAll(/\$([^$]*)\$(이라|라)/g)) {
            const nums = /(\d+)\)*$/.exec(m[1]!);
            if (!nums) continue;
            expect(m[2], `${b.key} ${m[0]}`).toBe(
              vowel(Number(nums[1])) ? "라" : "이라",
            );
          }
  });
  it("단위가 붙는 + · − 식은 괄호로 감싼다(«$(4+\\sqrt{5})\\,\\mathrm{cm}$»)", () => {
    const topLevelSign = (t: string) => {
      let depth = 0;
      for (let i = 0; i < t.length; i += 1) {
        const ch = t[i]!;
        if (ch === "{" || ch === "(") depth += 1;
        else if (ch === "}" || ch === ")") depth -= 1;
        else if (depth === 0 && i > 0 && (ch === "+" || ch === "-"))
          return true;
      }
      return false;
    };
    for (const id of IDS)
      for (const b of CATALOGS[id].built())
        for (const t of [b.body.answer, ...(b.body.distractors ?? [])]) {
          const m = /^\$(.*)\\,\\mathrm\{c?m\}/.exec(t.trim());
          if (!m) continue;
          expect(topLevelSign(m[1]!), `${b.key} ${t}`).toBe(false);
        }
  });
});
