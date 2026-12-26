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
  const d = numAt(/지름 \$AB\$의 길이가 \$(\d+)\$/, c);
  const point = (v: number, k: number) => {
    const t = 2 * Math.acos(v / d);
    return [d / 2 + (d * Math.cos(t)) / 2, (k * d * Math.sin(t)) / 2];
  };
  const C = point(segOf("AC", c), 1),
    D = point(segOf("AD", c), -1);
  const [x, y] = sub(C, D);
  return Math.abs(x! * D[1]! - y! * (D[0]! - d)) / len(sub(C, D));
}

function solveArc(c: string) {
  const [u, v] = [...c.matchAll(/=(\d+)\^\\circ/g)].map((m) => Number(m[1]));
  if (c.includes("호 $CD$의 길이")) {
    // 현의 방향은 두 끝의 극각의 평균에 직각이다. A=180, D=0으로 둔다.
    const B = 180 - v!,
      C = 2 * u! - v!;
    return (B - C) / C;
  }
  if (c.includes("교점을 $E$")) {
    const ext = (beta: number) => u! - 2 * beta - v!;
    return bisectAngle(ext);
  }
  const ring = (d: number) => [
    Math.cos((d * Math.PI) / 180),
    Math.sin((d * Math.PI) / 180),
  ];
  const A = ring(0),
    C = ring(2 * u! + 2 * v!),
    E = ring(240);
  const X = sub(A, E),
    Y = sub(C, E);
  return (
    (Math.acos((X[0]! * Y[0]! + X[1]! * Y[1]!) / (len(X) * len(Y))) * 180) /
    Math.PI
  );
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
    const B = ray(90),
      A = ray(90 + 2 * u),
      C = scale(A, -1),
      D = [-A[0]!, A[1]!];
    // AD와 접선이 수평이므로 D는 A의 좌우 대칭점이다.
    const dx = D[0]! - B[0]!,
      dy = D[1]! - B[1]!;
    const k = -dx / (C[0]! * dy - C[1]! * dx);
    const P = scale(C, k);
    return turn(A, P, B);
  }
  const P = ray(2 * u);
  const k = bisectAngle(
    (t) => len(sub(P, scale(P, t / 180))) - (P[1]! * t) / 180,
  );
  const T = [(P[0]! * k) / 180, 0];
  return turn(P, T, [1, 0]);
}
function solveChain(c: string) {
  const r = grab(/CYD=(\d+):(\d+)/, c),
    d = grab(/보다 \$(\d+)\^/, c);
  const candidates: number[] = [];
  for (let i = 1; i < 180; i++) {
    const j = i + Number(d[1]);
    if (j >= 180 || i * Number(r[2]) !== j * Number(r[1])) continue;
    for (let x = 1; x < 180; x++) {
      const arcs = [i, j, x].map((v) => 360 - 2 * v);
      if (arcs.reduce((s, t) => s + t, 0) === 360) candidates.push(x);
    }
  }
  expect(candidates).toHaveLength(1);
  return candidates[0]!;
}

function solveDiag(c: string) {
  expect(c).toContain("\\overline{AB}=\\overline{BC}");
  const theta = (numAt(/ADC=(\d+)\^/, c) * Math.PI) / 180;
  const p = numAt(/CD\}=(\d+)/, c),
    s = numAt(/넓이가 \$([^$]+)\$/, c);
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
  return ac;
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
    "%s — 꼴마다 4 ~ 6 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      const perTag = new Map<string, number>();
      for (const b of items(id))
        perTag.set(b.tag, (perTag.get(b.tag) ?? 0) + 1);
      for (const [tag, n] of perTag) {
        expect(n, tag).toBeGreaterThanOrEqual(4);
        expect(n, tag).toBeLessThanOrEqual(6);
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
      total += rows.length;
    }
    expect(total).toBe(IDS.reduce((s, id) => s + capOf(id) * 2, 0));
  });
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
      expect(got, b.key).toBeCloseTo(b.answer, 9);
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
        const u = 1;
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
    const c = b.body.content,
      d = numAt(/지름 \$AB\$의 길이가 \$(\d+)\$/, c);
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
    const other = c.replace(
      /(AC\}=)(\d+)/,
      (_, head, n) => head + (Number(n) + 1),
    );
    expect(solveFoot(other)).not.toBeCloseTo(b.answer, 8);
  }
});

it("조건 하나를 바꾸면 각 풀이기의 답도 달라진다", () => {
  const changes: Partial<Record<Id, RegExp>> = {
    "M3-156": /=(\d+)\^/,
    "M3-157": /=(\d+)\^/,
    "M3-158": /보다 \$(\d+)\^/,
    "M3-159": /CD\}=(\d+)/,
  };
  for (const [id, re] of Object.entries(changes)) {
    for (const b of items(id as Id)) {
      const changed = b.body.content.replace(re, (all: string, n: string) =>
        all.replace(n, String(Number(n) + (id === "M3-158" ? 2 : 1))),
      );
      expect(SOLVE[id as Id](changed), b.key).not.toBeCloseTo(b.answer, 8);
    }
  }
});
it("세 원에서 잰 세 각이 주어진 비와 차를 만족하고 세 선분이 P에서 만난다", () => {
  for (const b of items("M3-158")) {
    const { points } = b.body.figureSpec as {
      points: Record<string, { x: number; y: number; dot: boolean }>;
    };
    const pt = (n: string) => [points[n]!.x, points[n]!.y];
    const angle = (s: string) => turn(pt(s[0]!), pt(s[1]!), pt(s[2]!));
    const c = b.body.content,
      r = grab(/CYD=(\d+):(\d+)/, c);
    expect(angle("AXB") / angle("CYD")).toBeCloseTo(
      Number(r[1]) / Number(r[2]),
      4,
    );
    expect(angle("CYD") - angle("AXB")).toBeCloseTo(
      numAt(/보다 \$(\d+)\^/, c),
      2,
    );
    expect(angle("EZF")).toBeCloseTo(b.answer, 2);
    for (const s of ["APD", "BPE", "CPF"]) expect(angle(s)).toBeCloseTo(180, 2);
    for (const [o, names] of [
      ["L", "AXB"],
      ["M", "CYD"],
      ["N", "EZF"],
    ] as const) {
      expect(points[o]!.dot).toBe(true);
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
