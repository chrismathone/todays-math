import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  ARC_CATALOG,
  TAN_CATALOG,
  CHAIN_CATALOG,
  DIAG_CATALOG,
  FOOT_CATALOG,
  GAP2_MID_Z,
} from "@/lib/middle/gap2/midZ";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r21.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const CATALOGS = {
  "M3-159": DIAG_CATALOG,
  "M3-158": CHAIN_CATALOG,
  "M3-157": TAN_CATALOG,
  "M3-156": ARC_CATALOG,
  "M3-155": FOOT_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midZ",
  GAP2_MID_Z,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_Z.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 30 }, (_, i) => i * 37 + 1);
const planned = (id: string): GapProblem[] =>
  collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  ) as GapProblem[];

type Item = {
  key: string;
  tag: string;
  answer: number;
  named: { name: string; v: number }[];
  core: string[];
  body: {
    content: string;
    answer: string;
    solution: string;
    distractors?: string[];
    figureSpec?: Record<string, unknown>;
  };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];
const hasPi = (b: Item) => b.body.answer.includes("\\pi");
const strip = (s: string) => s.replace(/^\$|\$$/g, "");
const valOf = (s: string) => latexValue(strip(s).replace(/\^\\circ/g, ""));
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const numAt = (re: RegExp, s: string) => latexValue(grab(re, s)[1]!);
const segOf = (name: string, c: string) =>
  numAt(new RegExp(`\\\\overline\\{${name}\\}=([^$]+)\\$`), c);
type V = number[];
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]!);
const len = (a: V) => Math.hypot(...a);

function solveFoot(c: string) {
  if (c.includes("서로 다른 두 지름")) {
    const h = segOf("CH", c),
      d = h + segOf("HD", c);
    const y = Math.sqrt((d / 2) ** 2 - (h - d / 2) ** 2);
    return Math.hypot(d - h, y);
  }
  const d = c.includes("한 반원")
    ? segOf("AB", c)
    : numAt(/지름 \$AB\$의 길이가 \$(\d+)\$/, c);
  const point = (v: number, k: number) => [
    (v * v) / d,
    k * v * Math.sqrt(1 - (v * v) / (d * d)),
  ];
  const C = point(segOf("AC", c), 1);
  const altitude = (D: V) => {
    const [x, y] = sub(C, D);
    return Math.abs(x! * D[1]! - y! * (D[0]! - d)) / len(sub(C, D));
  };
  if (c.includes("선분 $AD$"))
    return (
      (bisectAngle((e) => altitude(point((e * d) / 180, -1)) - segOf("BH", c)) *
        d) /
      180
    );
  if (c.includes("한 반원")) return len(sub(C, point(segOf("AD", c), 1)));
  return altitude(point(segOf("AD", c), -1));
}
function solveArc(c: string) {
  const degs = [...c.matchAll(/=(\d+)\^/g)].map((m) => Number(m[1]));
  const u = degs[0]!,
    v = degs[1]!;
  if (c.includes("반원")) {
    const ratio = c.match(/길이의 비가 \$(\d+):(\d+)/);
    let ab: number, bc: number;
    if (c.includes("몇 배")) {
      ab = v;
      bc = 180 - 2 * u;
      return bc / (180 - ab - bc);
    }
    if (c.includes("반지름")) {
      const r = numAt(/길이가 \$(\d+)\$/, c),
        l = numAt(/길이가 \$(\d+)\\pi/, c);
      ab = u;
      bc = 180 - u - (180 * l) / r;
    } else {
      const k = Number(ratio![1]),
        m = Number(ratio![2]);
      if (c.includes("각 AOB") || c.includes("AOB$의 크기"))
        return 180 - ((180 - 2 * u) * (k + m)) / k;
      ab = u;
      bc = ((180 - u) * k) / (k + m);
    }
    // 두 현을 실제로 연장해서 만나는 점을 잡는다.
    const A = ray(180),
      D = ray(0),
      B = ray(180 - ab),
      C = ray(180 - ab - bc);
    const P = intersect(A, B, D, C);
    return turn(A, P, D);
  }
  if (c.includes("선분") || c.includes("두 현 $AC$")) {
    const w = c.includes("AEB") ? 180 - u : u;
    const y = c.includes("BAC=") ? v : bisectAngle((beta) => w - 2 * beta - v);
    if (c.includes("BAC=")) return w - 2 * y;
    if (c.includes("반지름"))
      return (
        (2 * numAt(/길이가 \$(\d+)\$/, c) * (360 - 2 * (w - y)) * Math.PI) / 360
      );
    if (c.includes("CAD=")) return y + numAt(/CAD=(\d+)/, c);
    return y;
  }
  const order = c
    .split("순서")[0]!
    .match(/\$[A-F]\$/g)!
    .map(strip);
  const angle = c.includes("7:5") ? (u * 7) / 12 : u;
  const other = c.includes("7:5")
    ? (u * 5) / 12
    : order.indexOf("F") < order.indexOf("C")
      ? 180 - v
      : v;
  const A = ray(0),
    C = ray(2 * (angle + other));
  if (c.includes("AEC$의 크기")) {
    const E = ray(
      order.indexOf("E") < order.indexOf("C")
        ? 2 * angle + other
        : angle + other + 180,
    );
    return turn(A, E, C);
  }
  return c.includes("BOC$의")
    ? turn(ray(2 * angle), [0, 0], C)
    : turn(A, [0, 0], C);
}
function intersect(a: V, b: V, c: V, d: V) {
  const x = sub(b, a),
    y = sub(d, c),
    w = sub(c, a);
  const cross = (g: V, h: V) => g[0]! * h[1]! - g[1]! * h[0]!;
  const k = cross(w, y) / cross(x, y);
  return a.map((v, i) => v + x[i]! * k);
}
function bisectAngle(f: (v: number) => number) {
  let l = 0,
    h = 180;
  for (let i = 0; i < 55; i++) {
    const m = (l + h) / 2;
    if (f(m) > 0) l = m;
    else h = m;
  }
  return (l + h) / 2;
}

const scale = (x: V, k: number) => x.map((v) => v * k);
const ray = (d: number) => [
  Math.cos((d * Math.PI) / 180),
  Math.sin((d * Math.PI) / 180),
];
function turn(a: V, b: V, c: V) {
  const x = sub(a, b),
    y = sub(c, b);
  return (
    (Math.acos((x[0]! * y[0]! + x[1]! * y[1]!) / (len(x) * len(y))) * 180) /
    Math.PI
  );
}
const degreeAt = (c: string) => numAt(/=(\d+)\^/, c);

function solveTan(c: string) {
  const u = degreeAt(c);
  if (c.includes("평행")) {
    const at = (w: number) => {
      const B = ray(90),
        A = ray(90 + 2 * w),
        C = scale(A, -1),
        D = [-A[0]!, A[1]!],
        P = intersect(A, C, B, D);
      return turn(A, P, B);
    };
    if (c.includes("APB=")) {
      let l = 31,
        h = 89;
      for (let i = 0; i < 52; i++) {
        const m = (l + h) / 2;
        if (at(m) < u) l = m;
        else h = m;
      }
      return l;
    }
    const v = at(Math.min(u, 180 - u));
    return c.includes("BPC$의") ? 180 - v : v;
  }
  const inner = (w: number) => {
    const P = ray(w),
      k = 1 / (1 + P[1]!);
    const I = scale(P, k),
      T = [I[0]!, 0];
    return { P, I, T };
  };
  if (c.includes("PTA="))
    return bisectAngle((w) => {
      const { P, T } = inner(w);
      return w > 90 ? -1 : turn(P, T, [-1, 0]) - u;
    });
  if (c.includes("POB=")) {
    const { P, T, I } = inner(u);
    return turn(T, P, I);
  }
  const { P, T, I } = inner(2 * u);
  if (c.includes("반지름의 길이"))
    return (numAt(/길이가 \$(\d+)/, c) * T[0]!) / len(sub(T, I));
  return turn(P, T, [1, 0]);
}
function solveChain(c: string) {
  const r = grab(/(?:CYD|CPD)=(\d+):(\d+)/, c);
  const answers: number[] = [];
  for (let a = 1; a < 180; a++) {
    const b = (a * Number(r[2])) / Number(r[1]);
    if (b >= 180) continue;
    if (c.includes("APB:")) {
      if (a - b === numAt(/보다 \$(\d+)\^/, c)) answers.push(2 * (180 - a - b));
    } else if (c.includes("EZF=")) {
      if (a + b === 360 - degreeAt(c)) answers.push(180 - b);
    } else if (b - a === numAt(/보다 \$(\d+)\^/, c)) answers.push(360 - a - b);
  }
  expect(answers).toHaveLength(1);
  return answers[0]!;
}
function solveDiag(c: string) {
  expect(c).toContain("\\overline{AB}=\\overline{BC}");
  const theta = (numAt(/ADC=(\d+)\^/, c) * Math.PI) / 180;
  const s = numAt(/넓이가 \$([^$]+)\$/, c);
  if (c.includes("CD}=2:1")) {
    const leg1 = Math.hypot(2 - Math.cos(theta), Math.sin(theta));
    const height = (leg1 * Math.tan(theta / 2)) / 2;
    const scale = Math.sqrt(s / (Math.sin(theta) + (height * leg1) / 2));
    return 3 * scale;
  }
  const p = numAt(/CD\}=(\d+)/, c);
  // 같은 두 변의 길이를 넓이에서 역산해 B를 원점으로 잡고 A와 C 사이의 거리를 잰다.
  const angle = Math.PI - theta;
  const r = Math.sqrt((2 * s - p * Math.sin(theta)) / Math.sin(angle));
  const ac = Math.hypot(r - r * Math.cos(angle), r * Math.sin(angle));
  // D에서 나가는 두 반직선 위에 곱 조건을 맞추는 두 길이가 실제 있는지도 확인한다.
  const sum = Math.sqrt(ac * ac + 2 * p * (1 + Math.cos(theta)));
  expect(sum * sum).toBeGreaterThan(4 * p);
  const ad = (sum + Math.sqrt(sum * sum - 4 * p)) / 2,
    cd = p / ad;
  expect(
    Math.hypot(ad - cd * Math.cos(theta), cd * Math.sin(theta)),
  ).toBeCloseTo(ac, 9);
  return c.includes("수선의 길이") ? r * Math.cos(angle / 2) : ac;
}
const SOLVE: Record<Id, (c: string) => number> = {
  "M3-159": solveDiag,
  "M3-158": solveChain,
  "M3-157": solveTan,
  "M3-156": solveArc,
  "M3-155": solveFoot,
};

// ───────────── 시험 ─────────────

describe("midZ — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 짜임마다 3개 이하 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      const perTag = new Map<string, number>();
      for (const b of items(id))
        perTag.set(b.tag, (perTag.get(b.tag) ?? 0) + 1);
      for (const [tag, n] of perTag) {
        expect(n, tag).toBeGreaterThanOrEqual(1);
        expect(n, tag).toBeLessThanOrEqual(3);
      }
      expect(targetOf(id).variants).toBe(cap);
      expect(planned(id)).toHaveLength(cap);
      const listed = new Set(items(id).map((b) => b.body.content));
      for (const s of SEEDS) {
        const p = makeGap(entryOf(id), s);
        expect(listed.has(p.content), p.content).toBe(true);
      }
    },
  );
  it("소단원 · 학년", () => {
    for (const id of IDS) {
      expect(entryOf(id).grade).toBe("중3");
      expect(entryOf(id).unitSection).toBe(
        Number(id.slice(3)) <= 156 ? "원주각" : "원주각의 활용",
      );
    }
  });
  it("적재기가 내는 행 — 보기가 넷이라 한 문항이 객관식 · 단답 두 행", () => {
    let total = 0;
    for (const t of plan.targets) {
      const id = IDS.find((i) => t.typeKeys.includes(entryOf(i).key))!;
      const rows = buildTargetRows(t as Target, plan.seedBase);
      expect(rows).toHaveLength(capOf(id) * 2);
      expect(
        rows.filter((r) => hasChoices(r.content)),
        id,
      ).toHaveLength(capOf(id));
      const positions = rows
        .filter((r) => hasChoices(r.content))
        .map((r) => r.answer);
      for (const mark of new Set(positions))
        expect(
          positions.filter((v) => v === mark).length,
          id,
        ).toBeLessThanOrEqual(positions.length / 2);
      total += rows.length;
    }
    expect(total).toBe(IDS.reduce((s, id) => s + capOf(id) * 2, 0));
  });
});

it("넓이로 대각선을 구할 때 남긴 세 문항에는 정답보다 큰 오답도 있다", () => {
  const kept = items("M3-159").filter((b) => b.tag === "diag");
  expect(kept).toHaveLength(3);
  for (const b of kept) {
    const opts = b.body.distractors!.map(valOf);
    expect(Math.max(...opts), b.key).toBeGreaterThan(b.answer);
    expect(Math.min(...opts), b.key).toBeLessThan(b.answer);
  }
});
describe("midZ — 검토의 규칙", () => {
  it.each(IDS)(
    "%s — 이중근호 · «켤레» · 자연수의 괄호 제곱 · 겹분수 · 단원 범위 · 조사",
    (id) => {
      for (const b of items(id)) {
        const s = b.body.solution;
        const all = b.body.content + s;
        expect(all.split("$").length % 2, b.key).toBe(1);
        expect(s, b.key).not.toContain("켤레");
        expect(s, b.key).not.toMatch(/\(\d+\)\^\{2\}/);
        expect(s, b.key).not.toMatch(/\\sqrt\{\d+[+-]\d*\\sqrt/);
        expect(s, b.key).not.toMatch(/(^|[^t])\(\\dfrac/);
        expect(s, b.key).not.toMatch(/\\dfrac\{\\dfrac/);
        expect(s, b.key).not.toMatch(/\\dfrac\{[^{}]*\}\{\\dfrac/);
        if (id === "M3-155" || id === "M3-156")
          expect(all, b.key).not.toMatch(/내접사각형|접선과 현/);
        expect(all, b.key).not.toMatch(/\$[LMNRlmnr]\$(라|와|는|가|를) /);
        for (const m of s.matchAll(/\$([^$]+)\$/g)) {
          const parts = m[1]!.split("=");
          for (let i = 1; i < parts.length; i += 1)
            expect(parts[i], `${b.key} ${m[1]}`).not.toBe(parts[i - 1]);
        }
        expect(s, b.key).not.toMatch(/(^|[^\\a-z])angle [A-Z]/);
      }
    },
  );
  it("같은 그림의 이름만 바꾼 문항이 없다 — 꼴 안의 수 조합 · 정답이 서로 다르다", () => {
    for (const id of IDS) {
      const keys = items(id).map((b) => b.key);
      expect(new Set(keys).size, id).toBe(keys.length);
    }
  });
});

describe("midZ — 발문만 읽어 다시 푼다", () => {
  it.each(IDS)("%s — 좌표로 따로 구한 값이 정답", (id) => {
    for (const b of items(id)) {
      const want = SOLVE[id](b.body.content);
      const got = valOf(b.body.answer);
      expect(got, b.key).toBeCloseTo(want, 9);
      expect(got, b.key).toBeCloseTo(b.answer * (hasPi(b) ? Math.PI : 1), 9);
    }
  });
});

describe("midZ — 보기", () => {
  it.each(IDS)(
    "%s — 오답 넷은 모두 이름 붙은 실수 · 서로 다르고 정답과 다르다 · 바로 지워지는 값은 하나까지",
    (id) => {
      for (const b of items(id)) {
        const ds = b.body.distractors ?? [];
        expect(ds, b.key).toHaveLength(4);
        const u = hasPi(b) ? Math.PI : 1;
        const vals = ds.map((d) => valOf(d) / u);
        let silly = 0;
        for (const [i, v] of vals.entries()) {
          expect(ds[i]!.includes("\\pi"), `${b.key} ${ds[i]}`).toBe(hasPi(b));
          expect(Math.abs(v - b.answer), `${b.key} ${v}`).toBeGreaterThan(1e-9);
          expect(
            b.named.some((m) => Math.abs(m.v - v) < 1e-6),
            `${b.key} ${v} 는 이름 붙은 실수가 아니다`,
          ).toBe(true);
          if (v <= 1e-9) silly += 1;
        }
        expect(silly, b.key).toBeLessThanOrEqual(1);
        for (let i = 0; i < vals.length; i += 1)
          for (let j = i + 1; j < vals.length; j += 1)
            expect(Math.abs(vals[i]! - vals[j]!), b.key).toBeGreaterThan(1e-9);
        const core = b.named.find((m) => m.name === b.core[0]);
        expect(core, b.key).toBeDefined();
        expect(
          vals.some((v) => Math.abs(v - core!.v) < 1e-6),
          b.key,
        ).toBe(true);
        expect(Math.abs(core!.v - b.answer), b.key).toBeGreaterThan(1e-9);
      }
    },
  );
});

it("M3-155에서 두 직각변보다 길어 지울 수 있는 보기는 하나까지이고 보기 묶음은 다르다", () => {
  const seen = new Set<string>();
  for (const b of items("M3-155")) {
    const c = b.body.content;
    if (!c.includes("선분 $BH$")) continue;
    const d = numAt(/지름 \$AB\$의 길이가 \$(\d+)\$/, c);
    const limit = Math.sqrt(
      d * d - Math.max(segOf("AC", c), segOf("AD", c)) ** 2,
    );
    const opts = b.body.distractors!.map(valOf);
    expect(opts.filter((x) => x >= limit).length, b.key).toBeLessThanOrEqual(1);
    const signature = [b.answer, ...opts].sort((a, b) => a - b).join("|");
    expect(seen.has(signature)).toBe(false);
    seen.add(signature);
  }
});
it("M3-155에서 현 하나를 바꾼 좌표 풀이가 원래 답을 거른다", () => {
  for (const b of items("M3-155")) {
    const c = b.body.content;
    if (!c.includes("선분 $BH$")) continue;
    const other = c.replace(
      /(AC\}=)(\d+)/,
      (_, head, n) => head + (Number(n) + 1),
    );
    expect(solveFoot(other)).not.toBeCloseTo(b.answer, 8);
  }
});

it("수치 한 곳을 바꾼 발문은 원래 답과 달라진다", () => {
  for (const [id, re] of [
    ["M3-156", /=(\d+)\^/],
    ["M3-157", /=(\d+)\^/],
    ["M3-158", /보다 \$(\d+)\^/],
    ["M3-159", /넓이가 \$(\d+)/],
  ] as const) {
    const b = items(id).find((q) => re.test(q.body.content))!;
    const c = b.body.content.replace(re, (all: string, n: string) =>
      all.replace(n, String(Number(n) + (id === "M3-158" ? 2 : 1))),
    );
    expect(SOLVE[id](c)).not.toBeCloseTo(b.answer, 8);
  }
});
it("네 점이 모두 원 위에 있고 지름은 중심을 지나며 현과 수선은 수직이다", () => {
  for (const b of items("M3-155")) {
    const { points, segments } = b.body.figureSpec as {
      points: Record<string, { x: number; y: number }>;
      segments: Record<string, string[]>;
    };
    const p = (n: string) => [points[n]!.x, points[n]!.y];
    const d = len(sub(p("A"), p("B")));
    for (const n of "ABCD")
      expect(len(sub(p(n), p("O"))), b.key).toBeCloseTo(d / 2, 3);
    if (b.body.content.includes("한 반원")) {
      expect(points.H).toBeUndefined();
      expect(Object.values(segments).some((s) => s.join("") === "DC")).toBe(
        true,
      );
      expect(len(sub(p("C"), p("D"))) / d).toBeCloseTo(
        b.answer / segOf("AB", b.body.content),
        4,
      );
    } else expect(turn(p("B"), p("H"), p("C"))).toBeCloseTo(90, 2);
  }
});
it("세 원에서 잰 세 각이 주어진 비와 차를 만족하고 세 선분이 P에서 만난다", () => {
  for (const b of items("M3-158")) {
    const { points } = b.body.figureSpec as {
      points: Record<string, { x: number; y: number; dot: boolean }>;
    };
    const pt = (n: string) => [points[n]!.x, points[n]!.y];
    const angle = (s: string) => turn(pt(s[0]!), pt(s[1]!), pt(s[2]!));
    const c = b.body.content;
    if (c.includes("중심을 $N$")) {
      expect(angle("APB") / angle("CPD")).toBeCloseTo(5 / 3, 4);
      expect(angle("CYD") - angle("AXB")).toBeCloseTo(24, 2);
      expect(angle("ENF")).toBeCloseTo(b.answer, 2);
    } else {
      const r = grab(/CYD=(\d+):(\d+)/, c);
      expect(angle("AXB") / angle("CYD")).toBeCloseTo(
        Number(r[1]) / Number(r[2]),
        4,
      );
      if (c.includes("EZF=")) {
        expect(angle("EZF")).toBeCloseTo(degreeAt(c), 2);
        expect(angle("CPD")).toBeCloseTo(b.answer, 2);
      } else {
        expect(angle("CYD") - angle("AXB")).toBeCloseTo(
          numAt(/보다 \$(\d+)\^/, c),
          2,
        );
        expect(angle("EZF")).toBeCloseTo(b.answer, 2);
      }
    }
    for (const s of ["APD", "BPE", "CPF"]) expect(angle(s)).toBeCloseTo(180, 2);
    for (const [o, names] of [
      ["L", "AXB"],
      ["M", "CYD"],
      ["N", "EZF"],
    ] as const) {
      expect(!!points[o]!.dot).toBe(o === "N" && c.includes("중심을 $N$"));
      const distance = (n: string) => len(sub(pt(n), pt(o)));
      for (const n of names) expect(distance(n)).toBeCloseTo(distance("P"), 3);
    }
  }
});
describe("midZ — 그림", () => {
  it("M3-155~158에 그림 · 캔버스 300 · 치수와 각은 발문에 있는 값만", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const f = b.body.figureSpec as
          | {
              canvas?: { width: number };
              angles?: Record<string, { label?: string }>;
              dimensions?: Record<string, { label: string }>;
            }
          | undefined;
        if (id === "M3-159") {
          expect(f, b.key).toBeUndefined();
          continue;
        }
        expect(f, b.key).toBeDefined();
        expect(f!.canvas?.width, b.key).toBe(300);
        const labels = [
          ...Object.values(f!.angles ?? {}).map((x) => x.label ?? ""),
          ...Object.values(f!.dimensions ?? {}).map((x) => x.label),
        ];
        for (const l of labels) {
          if (!l) continue;
          const bare = l.replace(/\^\\circ|\$/g, "").replace(/°/g, "");
          expect(b.body.content, `${b.key} ${l}`).toContain(bare);
        }
      }
  });
  it("해설은 9줄 이하 · 사인법칙 · 코사인법칙 · 헤론을 쓰지 않는다", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const s = b.body.solution;
        expect(s.split("\n").length, b.key).toBeLessThanOrEqual(9);
        expect(s, b.key).not.toMatch(/사인법칙|코사인법칙|덧셈 정리|헤론/);
      }
  });
});
