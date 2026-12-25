/**
 * 중학 보강 4차 3차 — 중1-2 그림 유형 여섯 M1-125 · 130 · 133 · 141 · 145 · 147.
 *
 * 정답은 **발문의 글자와 그림의 값만** 읽어 따로 구해 견준다 — 직선 위 길이를 하나씩 대어 보고, 각을 하나씩 대어 보고,
 * 그림 좌표에서 각을 재고, 도수를 학생 한 명씩 펼쳐 줄 세우고, 표의 줄기 · 잎을 다시 수로 읽는다.
 * 조건 하나를 바꾸면 답이 바뀌는지도 본다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  ANG_CATALOG,
  ARC_CATALOG,
  FP_CATALOG,
  GAP2_MID_O,
  POLY_CATALOG,
  SEG_CATALOG,
  STEM_CATALOG,
} from "@/lib/middle/gap2/midO";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r9.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M1-125": FP_CATALOG,
  "M1-130": ARC_CATALOG,
  "M1-133": POLY_CATALOG,
  "M1-141": ANG_CATALOG,
  "M1-145": SEG_CATALOG,
  "M1-147": STEM_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midO",
  GAP2_MID_O,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_O.find((x) => x.rpmType === id);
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
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;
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
const num = (re: RegExp, s: string) => Number(grab(re, s)[1]);

type Fig = Record<string, unknown>;
type Item = {
  key: string;
  tag: string;
  answer: number;
  body: { content: string; figureSpec?: unknown };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];
const fig = (b: Item) => b.body.figureSpec as Fig;
const pts = (f: Fig) => f.points as Record<string, [number, number]>;

describe("midO — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 꼴 둘 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cat = CATALOGS[id].catalog();
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      expect(cat.items).toHaveLength(cap);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(perTag.size).toBeGreaterThanOrEqual(2);
      expect(targetOf(id).variants).toBe(cap);
      expect(planned(id)).toHaveLength(cap);
      const listed = new Set(items(id).map((b) => b.body.content));
      for (const p of problems(id))
        expect(listed.has(p.content), p.content).toBe(true);
    },
  );
});

describe("midO — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 보기는 이름 붙은 실수의 값뿐 · 음수가 없다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        for (const d of b.body.distractors ?? []) {
          expect(
            b.named.some((x) => near(x.v, value(d))),
            `${b.key} ${d}`,
          ).toBe(true);
          expect(value(d), b.key).toBeGreaterThanOrEqual(0);
        }
      }
    },
  );
  it("적재기가 내는 행 — 오답이 넷이 안 되면 객관식이 없고, 파생 객관식의 보기는 이름 붙은 실수의 값뿐", () => {
    const keys = new Set(IDS.map((id) => entryOf(id).key));
    const rows = plan.targets
      .filter((t) => t.typeKeys.some((k) => keys.has(k)))
      .flatMap((t) => buildTargetRows(t as Target, plan.seedBase));
    const mcq = rows.filter((r) => hasChoices(r.content));
    let short = 0;
    let derivedN = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        const derived = mcq.filter((r) =>
          r.content.startsWith(`${b.body.content}\n`),
        );
        if ((b.body.distractors ?? []).length < 4) {
          short += 1;
          expect(derived, b.key).toEqual([]);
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
            `${b.key} ${v}`,
          ).toBe(true);
      }
    expect(rows).toHaveLength(short + derivedN * 2);
  });
});

describe("midO — 글 · 단원의 도구", () => {
  it.each(IDS)("%s — 수식 밖 TeX · 중1 밖의 도구 · 겹친 조사가 없다", (id) => {
    for (const p of problems(id))
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ]) {
        expect(strayTex(t), t).toEqual([]);
        expect(t).not.toMatch(
          /닮음|닮은|피타고라스|\\sqrt|제곱근|연립|부등식|\$\$|NaN|undefined|Infinity|e-\d|\d\.\d{4,}|!/,
        );
        expect(t).not.toMatch(
          /는는|은은|이이|가가|를를|을을|시간를|기록를|점수을|횟수을|횟수이 /,
        );
      }
  });
  it("단원 자리", () => {
    const want: Record<Id, string> = {
      "M1-125": "도수분포다각형",
      "M1-130": "원과 부채꼴",
      "M1-133": "다각형의 내각과 외각",
      "M1-141": "각",
      "M1-145": "점, 선, 면",
      "M1-147": "줄기와 잎 그림",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중1");
    }
  });
});

// ── M1-145 ── 직선 위 길이를 하나씩 대어 본다

function solveSeg(c: string, bump = 0): number {
  const cmv = (name: string) =>
    num(
      new RegExp(`\\\\overline\\{${name}\\}=(\\d+)\\\\,\\\\mathrm\\{cm\\}`),
      c,
    );
  if (c.includes("네 점")) {
    const kWord = grab(/길이의 (두|세|네) 배/, c)[1]!;
    const k = { 두: 2, 세: 3, 네: 4 }[kWord]! + bump;
    const AD = cmv("AD");
    const ask = grab(/\$\\overline\{(\w+)\}\$의 길이는 몇/, c)[1]!;
    for (let bc = 0.5; bc <= AD; bc += 0.5) {
      // A=0, B=k·bc, C=B+bc, D=C+bc (C 는 BD 의 중점)
      const P = { A: 0, B: k * bc, C: k * bc + bc, D: k * bc + 2 * bc };
      if (!near(P.D, AD)) continue;
      const [s, e] = [ask[0]!, ask[1]!] as ("A" | "B" | "C" | "D")[];
      return Math.abs(P[e] - P[s]);
    }
    return NaN;
  }
  if (c.includes("\\overline{AC}=")) {
    const AC = cmv("AC") + bump;
    const AB = cmv("AB");
    const B = AB;
    const C = AC;
    return (B + C) / 2 - B / 2;
  }
  const [p, q] = grab(/\\overline\{AB\}:\\overline\{BC\}=(\d+):(\d+)/, c)
    .slice(1)
    .map(Number);
  const MN = cmv("MN") + bump;
  for (let ab = 0.5; ab <= 400; ab += 0.5) {
    const bc = (ab * q!) / p!;
    const M = ab / 2;
    const N = ab + bc / 2;
    if (near(N - M, MN)) return ab;
  }
  return NaN;
}
describe("M1-145 · 한 직선 위의 점", () => {
  it("길이를 하나씩 대어 구한 값이 정답 · 그림의 점 차례가 발문과 같다", () => {
    for (const b of items("M1-145")) {
      expect(near(solveSeg(b.body.content), b.answer), b.body.content).toBe(
        true,
      );
      const P = pts(fig(b));
      const order = Object.keys(P)
        .filter((k) => k.length === 1)
        .sort((x, y) => P[x]![0] - P[y]![0]);
      expect(order.join(""), b.key).toBe(
        b.body.content.includes("네 점") ? "ABCD" : "AMBNC",
      );
    }
  });
  it("주어진 길이나 배수를 바꾸면 답이 바뀐다", () => {
    for (const b of items("M1-145"))
      expect(near(solveSeg(b.body.content, 2), b.answer), b.key).toBe(false);
  });
});

// ── M1-141 ── 각을 하나씩 대어 본다

function solveAng(c: string, bump = 0): number {
  if (c.includes("씩 커진다")) {
    const d = num(/이 차례로 \$(\d+)\^\{\\circ\}\$씩/, c) + bump;
    const n = (
      grab(/(\$\\angle [A-Z]O[A-Z]\$(?:, )?)+의 크기는/, c)[0]!.match(
        /\\angle/g,
      ) ?? []
    ).length;
    for (let x = 1; x < 180; x += 1) {
      const angs = Array.from({ length: n }, (_, i) => x + i * d);
      if (angs.reduce((s, v) => s + v, 0) !== 180) continue;
      return c.includes("의 값을 구하시오") ? x : angs[n - 1]!;
    }
    return NaN;
  }
  const [p, q] = grab(/\\angle AOB:\\angle BOC=(\d+):(\d+)/, c)
    .slice(1)
    .map(Number);
  const [r, s] = grab(/\\angle BOC:\\angle COD=(\d+):(\d+)/, c)
    .slice(1)
    .map(Number);
  for (let a = 1; a < 180; a += 1)
    for (let b = 1; a + b < 180; b += 1) {
      const cc = 180 - a - b;
      if (a * q! !== b * p! || b * s! !== cc * (r! + bump)) continue;
      return c.includes("\\angle AOC$의 크기") ? a + b : b + cc;
    }
  return NaN;
}
/** 그림에서 O 를 꼭짓점으로 잰 각(도) */
function angleAt(
  P: Record<string, [number, number]>,
  v: string,
  a: string,
  b: string,
): number {
  const [ox, oy] = P[v]!;
  const t = (k: string) => Math.atan2(-(P[k]![1] - oy), P[k]![0] - ox);
  let d = ((t(a) - t(b)) * 180) / Math.PI;
  d = Math.abs(d) % 360;
  return d > 180 ? 360 - d : d;
}
describe("M1-141 · 평각 위의 각", () => {
  it("각을 하나씩 대어 구한 값이 정답 · 그림에서 잰 각의 합이 평각이고 답과 맞는다", () => {
    for (const b of items("M1-141")) {
      expect(solveAng(b.body.content), b.body.content).toBe(b.answer);
      const P = pts(fig(b));
      const rays = Object.keys(P)
        .filter((k) => k !== "O")
        .sort();
      let total = 0;
      for (let i = 0; i + 1 < rays.length; i += 1)
        total += angleAt(P, "O", rays[i]!, rays[i + 1]!);
      expect(Math.abs(total - 180), b.key).toBeLessThan(0.05);
      if (b.tag === "ratio") {
        const want = b.body.content.includes("\\angle AOC$의 크기")
          ? angleAt(P, "O", "A", "C")
          : angleAt(P, "O", "B", "D");
        // 그림 좌표는 0.01 로 반올림했다 — 0.05° 안
        expect(Math.abs(want - b.answer), b.key).toBeLessThan(0.05);
      }
    }
  });
  it("늘어나는 양이나 비 하나를 바꾸면 답이 바뀐다", () => {
    for (const b of items("M1-141"))
      expect(solveAng(b.body.content, 1), b.key).not.toBe(b.answer);
  });
});

// ── M1-147 ── 표를 다시 수로 읽는다

function solveStem(b: Item, dk = 0): number {
  const c = b.body.content;
  const rows = (fig(b).rows as string[][]).flatMap(([st, lv]) =>
    lv!.split(" ").map((leaf) => Number(leaf) * 10 + Number(st)),
  );
  expect(rows).toHaveLength(20);
  // 발문이 든 보기 하나로 «줄기가 일의 자리»를 다시 확인
  const [st, lf, v] = grab(/줄기 \$(\d)\$, 잎 \$(\d)\$[은는] \$(\d+)\$/, c)
    .slice(1)
    .map(Number);
  expect(lf! * 10 + st!).toBe(v);
  const d = [...rows].sort((x, y) => y - x);
  if (c.includes("\\%$ 안에")) {
    const k = (20 * num(/쪽에서 \$(\d+)\\%\$/, c)) / 100 + dk;
    return d[0]! - d[k - 1]!;
  }
  const k = num(/쪽에서 \$(\d+)\$번째/, c) + dk;
  return d[k - 1]!;
}
describe("M1-147 · 뒤바뀐 줄기와 잎 그림", () => {
  it("표를 일의 자리 · 십의 자리로 다시 읽어 구한 값이 정답", () => {
    for (const b of items("M1-147"))
      expect(solveStem(b), b.body.content).toBe(b.answer);
  });
  it("묻는 비율 · 차례를 하나 옮기면 답이 바뀐다", () => {
    for (const b of items("M1-147"))
      expect(solveStem(b, 1), b.key).not.toBe(b.answer);
  });
  it("표는 여덟 줄을 넘지 않는다", () => {
    for (const b of items("M1-147"))
      expect((fig(b).rows as unknown[]).length, b.key).toBeLessThanOrEqual(8);
  });
});

// ── M1-133 ── 그림의 꼭짓점을 세고 각을 잰다

describe("M1-133 · 별 모양 다각형", () => {
  it("diff — 실선 꼭짓점 수로 다각형의 내각의 합을 따로 세어 차가 정답", () => {
    for (const b of items("M1-133").filter((x) => x.tag === "diff")) {
      const segs = Object.values(fig(b).segments as Record<string, unknown>);
      const solid = segs.filter((s) => Array.isArray(s)) as string[][];
      const dashed = segs.filter((s) => !Array.isArray(s));
      const V = new Set(solid.flat()).size;
      expect(solid.length, b.key).toBe(V); // 닫힌 다각형
      const hull = dashed.length;
      expect(180 * (V - 2) - 180 * (hull - 2), b.key).toBe(b.answer);
    }
  });
  it("tip — 그림 좌표에서 잰 뾰족한 꼭짓점의 각이 정답과 같고, 안쪽 꼭짓점의 각이 발문의 값이다", () => {
    for (const b of items("M1-133").filter((x) => x.tag === "tip")) {
      const P = pts(fig(b));
      const r = num(/내각의 크기는 모두 \$(\d+)\^/, b.body.content);
      const n = Object.keys(P).filter((k) => k.startsWith("T")).length;
      expect(
        Math.abs(angleAt(P, "T0", `I${n - 1}`, "I0") - b.answer),
        b.key,
      ).toBeLessThan(0.05);
      expect(
        Math.abs(360 - angleAt(P, "I0", "T0", "T1") - r),
        b.key,
      ).toBeLessThan(0.05);
    }
  });
});

// ── M1-130 ── 그림 좌표로 중심각을 재고, 일차식은 x 를 대어 본다

describe("M1-130 · 원과 부채꼴", () => {
  it("ext — 그림에서 PC=OC 이고, 잰 중심각의 비로 구한 호의 길이가 정답 · 다른 각이면 답이 바뀐다", () => {
    for (const b of items("M1-130").filter((x) => x.tag === "ext")) {
      const P = pts(fig(b));
      const dist = (a: string, c: string) =>
        Math.hypot(P[a]![0] - P[c]![0], P[a]![1] - P[c]![1]);
      expect(dist("P", "C"), b.key).toBeCloseTo(dist("O", "C"), 1);
      const x = num(/\\angle APC=(\d+)\^/, b.body.content);
      expect(angleAt(P, "P", "B", "D"), b.key).toBeCloseTo(x, 1);
      const aoc = angleAt(P, "O", "A", "C");
      const bod = angleAt(P, "O", "B", "D");
      const len = num(/길이가 \$(\d+)\\,\\mathrm\{cm\}\$이면/, b.body.content);
      const fromAC = b.body.content.includes("호 $AC$의 길이가");
      const got = fromAC ? (len * bod) / aoc : (len * aoc) / bod;
      expect(got, b.key).toBeCloseTo(b.answer, 1);
      // 변이: PC 가 OC 와 다르면(∠P 를 그대로 두고 D 만 옮기면) 비가 3 이 아니다
      expect(near((len * (bod + 5)) / aoc, b.answer, 0.01), b.key).toBe(false);
    }
  });
  it("lin — x 를 하나씩 대어 두 중심각의 비가 호의 비와 같아지는 값이 정답 · 호 하나를 바꾸면 답이 바뀐다", () => {
    const solve = (c: string, bump = 0) => {
      const [a, b0] = grab(/\\angle AOB=\((\d*)x(?:\+(\d+))?\)/, c)
        .slice(1)
        .map((v, i) =>
          v === undefined || v === "" ? (i === 0 ? 1 : 0) : Number(v),
        );
      const [cc, d] = grab(/\\angle COD=\((\d*)x(?:\+(\d+))?\)/, c)
        .slice(1)
        .map((v, i) =>
          v === undefined || v === "" ? (i === 0 ? 1 : 0) : Number(v),
        );
      const lab = num(/호 \$AB\$의 길이는 \$(\d+)\\,/, c) + bump;
      const lcd = num(/호 \$CD\$의 길이는 \$(\d+)\\,/, c);
      for (let x = 1; x < 180; x += 1)
        if ((a! * x + b0!) * lcd === (cc! * x + d!) * lab) return x;
      return NaN;
    };
    for (const b of items("M1-130").filter((x) => x.tag === "lin")) {
      expect(solve(b.body.content), b.body.content).toBe(b.answer);
      expect(solve(b.body.content, 1), b.key).not.toBe(b.answer);
    }
  });
});

// ── M1-125 ── 도수를 학생 한 명씩 펼친다

function solveFp(b: Item, dp = 0): number {
  const f = fig(b);
  const cls = f.classes as number[];
  const A = f.values as number[];
  const B = (f.series2 as { values: number[] }).values;
  const c = b.body.content;
  const p = num(/쪽에서 \$(\d+)\\%\$/, c) + dp;
  const upper = c.includes("이상에 속하는");
  // 학생마다 계급 번호를 늘어놓는다
  const spread = (fs: number[]) =>
    fs.flatMap((n, i) => Array.from({ length: n }, () => i));
  const a = spread(A).sort((x, y) => (upper ? y - x : x - y));
  const k = Math.ceil((a.length * p) / 100);
  const ci = a[k - 1]!;
  const b2 = spread(B);
  const cnt = b2.filter((i) => (upper ? i >= ci : i <= ci)).length;
  expect(cls).toHaveLength(A.length + 1);
  return (cnt / b2.length) * 100;
}
describe("M1-125 · 두 반의 도수분포다각형", () => {
  it("학생을 한 명씩 펼쳐 줄 세워 구한 비율이 정답 · 발문의 학생 수가 그림과 같다", () => {
    for (const b of items("M1-125")) {
      expect(Math.abs(solveFp(b) - b.answer), b.body.content).toBeLessThan(
        1e-9,
      );
      const f = fig(b);
      const sum = (xs: number[]) => xs.reduce((s, v) => s + v, 0);
      expect(num(/A반 학생 \$(\d+)\$명/, b.body.content)).toBe(
        sum(f.values as number[]),
      );
      expect(num(/B반 학생 \$(\d+)\$명/, b.body.content)).toBe(
        sum((f.series2 as { values: number[] }).values),
      );
    }
  });
  it("p% 는 정수 명이고 계급의 끝에서 잘리지 않는다 — k 번째와 k+1 번째가 같은 계급(fix-mid8a 재검)", () => {
    for (const b of items("M1-125")) {
      const f = fig(b);
      const A = f.values as number[];
      const p = num(/쪽에서 \$(\d+)\\%\$/, b.body.content);
      const upper = b.body.content.includes("이상에 속하는");
      const a = A.flatMap((n, i) => Array.from({ length: n }, () => i)).sort(
        (x, y) => (upper ? y - x : x - y),
      );
      const k = (a.length * p) / 100;
      expect(Number.isInteger(k), b.key).toBe(true);
      expect(a[k - 1], b.key).toBe(a[k]);
    }
  });
  it("비율을 바꾸면 답이 바뀐다(계급 경계를 넘는 바꿈이 하나는 있다)", () => {
    for (const b of items("M1-125")) {
      const p = num(/쪽에서 \$(\d+)\\%\$/, b.body.content);
      const moved = [-5, 5, 10, 20, 30, 40]
        .filter((dp) => p + dp > 0 && p + dp < 100)
        .some((dp) => solveFp(b, dp) !== b.answer);
      expect(moved, b.key).toBe(true);
    }
  });
});
