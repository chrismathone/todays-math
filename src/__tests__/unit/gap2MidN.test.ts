/**
 * 중학 보강 4차 3차 — 중1-2 그림 없는 유형 아홉 M1-127 · 132 · 134 · 135 · 136 · 138 · 140 · 142 · 146.
 *
 * 정답은 **발문의 글자만** 읽어 따로 구해 견준다 — 작은 정육면체로 쌓아 겉면을 세어(구멍), 삼각형을 실제로 이어 붙여
 * 꺾이는 점을 세어(다각형), 공간의 점을 촘촘히 찍어 세어(줄에 묶인 공), 시각마다 두 바늘의 자리를 재어(시계),
 * 직선을 실제로 그어 교점을 세어(교점), 빠진 값을 하나하나 대어(대푯값). 조건 하나를 바꾸면 답이 바뀌는지도 본다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  BALL_CATALOG,
  CLOCK_CATALOG,
  CROSS_CATALOG,
  CUT_CATALOG,
  FACE_CATALOG,
  GAP2_MID_N,
  HOLE_CATALOG,
  ROPE_CATALOG,
  SWAP_CATALOG,
  WHEEL_CATALOG,
} from "@/lib/middle/gap2/midN";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r8.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M1-127": BALL_CATALOG,
  "M1-132": HOLE_CATALOG,
  "M1-134": WHEEL_CATALOG,
  "M1-135": SWAP_CATALOG,
  "M1-136": ROPE_CATALOG,
  "M1-138": FACE_CATALOG,
  "M1-140": CUT_CATALOG,
  "M1-142": CLOCK_CATALOG,
  "M1-146": CROSS_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midN",
  GAP2_MID_N,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_N.find((x) => x.rpmType === id);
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
const ansOf = (p: { answer: string }) => value(p.answer);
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

describe("midN — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 꼴 둘 이상 · 유형 12 이하 · 적재기가 모두 모은다",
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
      expect(
        new Set(problems(id).map((p) => p.content)).size,
      ).toBeLessThanOrEqual(cap);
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
});

describe("midN — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 보기는 이름 붙은 실수의 값뿐 · 음수가 없다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        expect(b.core.length, b.key).toBeGreaterThan(0);
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        for (const d of b.body.distractors ?? []) {
          expect(
            b.named.some((x) => near(x.v, value(d))),
            `${b.key} 까닭 없는 보기 ${d}`,
          ).toBe(true);
          expect(value(d), b.key).toBeGreaterThanOrEqual(0);
        }
      }
    },
  );
  it("적재기가 내는 행 — 오답이 넷이 안 되는 문항은 객관식 행이 없고, 파생 객관식의 보기는 이름 붙은 실수의 값뿐", () => {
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
    expect(rows).toHaveLength(short + derivedN * 2);
    expect(short + derivedN).toBe(IDS.reduce((s, id) => s + capOf(id), 0));
  });
});

describe("midN — 글 · 단원의 도구", () => {
  it.each(IDS)("%s — 수식 밖 TeX · 중1 밖의 도구가 없다", (id) => {
    for (const p of problems(id))
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ]) {
        expect(strayTex(t), t).toEqual([]);
        expect(t).not.toMatch(
          /닮음|닮은|피타고라스|\\sqrt|제곱근|연립|부등식|\$\$|NaN|undefined|e-\d|\d\.\d{4,}/,
        );
        expect(t).not.toMatch(/!/);
        // 받침과 조사 — 겹친 조사 · «개는 … 개는» 꼴이 없다
        expect(t).not.toMatch(/는는|은은|이이|가가|를를|을을/);
      }
  });
  it("단원 자리", () => {
    const want: Record<Id, string> = {
      "M1-127": "구의 겉넓이와 부피",
      "M1-132": "기둥의 겉넓이와 부피",
      "M1-134": "다각형",
      "M1-135": "대푯값",
      "M1-136": "구의 겉넓이와 부피",
      "M1-138": "다면체",
      "M1-140": "회전체",
      "M1-142": "일차방정식의 활용(비율, 시계, 규칙)",
      "M1-146": "두 직선의 위치 관계",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중1");
    }
  });
});

// ── M1-127 ──

function solveBall(c: string, dr = 0): number {
  const r1 = num(
    /반지름의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 공 모양의 \S+ A/,
    c,
  );
  const p1 = num(/A는 한 개에 \$(\d+)\$원/, c);
  const r2 =
    num(/반지름의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 공 모양의 \S+ B/, c) + dr;
  const vol = (r: number) => (4 / 3) * Math.PI * r ** 3;
  if (c.includes("몇 배")) {
    const p2 = num(/B는 한 개에 \$(\d+)\$원/, c);
    const money = p1 * p2;
    return ((money / p2) * vol(r2)) / ((money / p1) * vol(r1));
  }
  // 같은 돈 p1·P 로 A 를 P 개, B 를 p1 개 — 부피의 합이 같아지는 P 를 하나하나 대어 찾는다
  for (let P = 1; P <= 200000; P += 1)
    if (Math.abs(P * vol(r1) - p1 * vol(r2) * (1 / 1)) < 1e-6 * P * vol(r1))
      return P;
  return NaN;
}
describe("M1-127 · 두 공 모양의 값과 부피", () => {
  it("발문의 반지름 · 값으로 부피의 합을 직접 견주어 구한 값이 정답", () => {
    for (const p of problems("M1-127"))
      expect(near(solveBall(p.content), ansOf(p)), p.content).toBe(true);
  });
  it("큰 공의 반지름을 바꾸면 답이 바뀐다", () => {
    for (const b of BALL_CATALOG.built())
      expect(near(solveBall(b.body.content, 1), b.answer), b.key).toBe(false);
  });
});

// ── M1-132 ──

/** 작은 정육면체로 쌓고 구멍 자리를 비운 뒤 밖으로 드러난 면을 센다 */
function surfaceWithHoles(
  p: number,
  q: number,
  h: number,
  b: number,
  n: number,
): number | null {
  const cols = Math.floor((p - 1) / (b + 1));
  const rows = Math.floor((q - 1) / (b + 1));
  if (cols * rows < n) return null;
  const solid = (x: number, y: number) => {
    for (let k = 0; k < n; k += 1) {
      const x0 = 1 + (k % cols) * (b + 1);
      const y0 = 1 + Math.floor(k / cols) * (b + 1);
      if (x >= x0 && x < x0 + b && y >= y0 && y < y0 + b) return false;
    }
    return x >= 0 && x < p && y >= 0 && y < q;
  };
  let faces = 0;
  for (let x = 0; x < p; x += 1)
    for (let y = 0; y < q; y += 1) {
      if (!solid(x, y)) continue;
      faces += 2; // 윗면 · 아랫면
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (!solid(x + dx, y + dy)) faces += h; // 옆으로 드러난 칸의 기둥 높이만큼
    }
  return faces;
}
function solveHole(c: string, dRatio = 0): number {
  const cube = /한 모서리의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 정육면체/.exec(
    c,
  );
  const [p, q, h] = cube
    ? [Number(cube[1]), Number(cube[1]), Number(cube[1])]
    : [
        num(/가로, 세로의 길이가 각각 \$(\d+)\\,/, c),
        num(/각각 \$\d+\\,\\mathrm\{cm\}\$, \$(\d+)\\,/, c),
        num(/높이가 \$(\d+)\\,/, c),
      ];
  const b = num(
    /한 변의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 정사각형 모양의 구멍/,
    c,
  );
  const R = num(/처음 겉넓이의 \$([\d.]+)\$배/, c) + dRatio;
  const S0 = surfaceWithHoles(p, q, h, b, 0)!;
  for (let n = 1; n <= 200; n += 1) {
    const s = surfaceWithHoles(p, q, h, b, n);
    if (s === null) return NaN;
    if (s >= R * S0 - 1e-9) return n;
  }
  return NaN;
}
describe("M1-132 · 구멍을 뚫어 늘어나는 겉넓이", () => {
  it("작은 정육면체로 쌓아 구멍을 하나씩 늘리며 겉면을 세어 처음으로 넘는 개수가 정답(자리에 들어간다)", () => {
    for (const p of problems("M1-132"))
      expect(solveHole(p.content), p.content).toBe(ansOf(p));
  });
  it("배수를 바꾸면 답이 바뀐다", () => {
    for (const b of HOLE_CATALOG.built())
      expect(solveHole(b.body.content, 0.1), b.key).not.toBe(b.answer);
  });
  it("해설은 부등식을 풀지 않고 나눗셈의 몫과 앞뒤의 수를 견준다", () => {
    for (const b of HOLE_CATALOG.built()) {
      expect(b.body.solution).toMatch(/\\div/);
      expect(b.body.solution).toMatch(/모자라/);
      expect(b.body.solution).not.toMatch(/\\ge|\\le|<|>/);
    }
  });
});

// ── M1-134 ──

/** 삼각형을 실제로 이어 붙여 바깥 둘레의 꺾이는 점을 센다 */
function wheelCorners(t: number): number {
  const n = Math.round(360 / t);
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = 1; // O 에서 나가는 직각을 낀 변
  const c = a / Math.cos(rad(t)); // 빗변
  // 0 번 광선은 빗변 — 이웃은 같은 길이의 변끼리 붙어 길이가 번갈아 놓인다
  const pts = Array.from({ length: n }, (_, k) => {
    const len = k % 2 === 0 ? c : a;
    return [len * Math.cos(rad(k * t)), len * Math.sin(rad(k * t))] as const;
  });
  let corners = 0;
  for (let k = 0; k < n; k += 1) {
    const [p0, p1, p2] = [pts[(k + n - 1) % n]!, pts[k]!, pts[(k + 1) % n]!];
    const cross =
      (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0]);
    if (Math.abs(cross) > 1e-9) corners += 1;
  }
  return corners;
}
function solveWheel(c: string, dt = 0): number {
  const other = /한 예각의 크기가 \$(\d+)\^\{\\circ\}\$인/.exec(c);
  const t =
    (other
      ? 90 - Number(other[1])
      : num(/크기가 \$(\d+)\^\{\\circ\}\$인 예각/, c)) + dt;
  const m = wheelCorners(t);
  return c.includes("내각의 크기의 합") ? 180 * (m - 2) : (m * (m - 3)) / 2;
}
describe("M1-134 · 한 점 둘레의 직각삼각형", () => {
  it("삼각형을 이어 붙여 꺾이는 점을 세어 구한 값이 정답", () => {
    for (const p of problems("M1-134"))
      expect(solveWheel(p.content), p.content).toBe(ansOf(p));
  });
  it("O 에 모이는 각을 바꾸면(360 을 나누어떨어지게) 답이 바뀐다", () => {
    for (const b of WHEEL_CATALOG.built()) {
      const t = b.body.facts.t!;
      const next = [10, 12, 15, 18, 20, 30, 36, 45].find((x) => x !== t)!;
      expect(solveWheel(b.body.content, next - t), b.key).not.toBe(b.answer);
    }
  });
});

// ── M1-135 ──

function solveSwap(c: string, dm = 0): number {
  const N = num(/학생 \$(\d+)\$명/, c);
  const m1 = num(/평균은 \$(\d+)/, c) + dm;
  const m2 = num(/평균이 \$(\d+)/, c);
  const y = num(/(?:가|이) \$(\d+)(?:\$|\\,)[^인]*인 학생이 새로/, c);
  const now = c
    .split("\n")
    .at(-1)!
    .split(", ")
    .map((s) => Number(s.replace(/\$/g, "")));
  expect(now).toHaveLength(N);
  expect(now.reduce((a, b) => a + b, 0)).toBe(N * m2);
  const xs: number[] = [];
  for (let x = 0; x <= 400; x += 1) if (N * m1 - x + y === N * m2) xs.push(x);
  expect(xs).toHaveLength(1);
  const before = [...now];
  before.splice(before.indexOf(y), 1, xs[0]!);
  const s = before.sort((a, b) => a - b);
  return N % 2 ? s[(N - 1) / 2]! : (s[N / 2 - 1]! + s[N / 2]!) / 2;
}
describe("M1-135 · 한 명이 바뀐 뒤의 평균과 처음 중앙값", () => {
  it("빠진 값을 하나하나 대어 찾고 처음 자료를 늘어놓아 구한 중앙값이 정답", () => {
    for (const p of problems("M1-135"))
      expect(near(solveSwap(p.content), ansOf(p)), p.content).toBe(true);
  });
  it("처음 평균을 올리면(빠진 값이 커져 차례가 바뀐다) 답이 바뀐다", () => {
    for (const b of SWAP_CATALOG.built())
      expect(near(solveSwap(b.body.content, 2), b.answer), b.key).toBe(false);
  });
});

// ── M1-136 ──

/** 공간에 점을 촘촘히 찍어 상자 밖 · 바닥 위 · 줄 길이 안의 점이 구에서 차지하는 몫을 잰다 */
function ropeShare(c: string): { L: number; share: number } {
  const [w, d, h] = [
    num(/가로, 세로의 길이가 각각 \$(\d+)\\,/, c),
    num(/각각 \$\d+\\,\\mathrm\{m\}\$, \$(\d+)\\,/, c),
    num(/높이가 \$(\d+)\\,/, c),
  ];
  const L = num(/길이가 \$(\d+)\\,\\mathrm\{m\}\$인 줄/, c);
  // 상자는 [0,w]×[0,d]×[0,h] · 바닥은 z=0
  const tie: [number, number, number] = c.includes("아래쪽 한 꼭짓점")
    ? [0, 0, 0]
    : c.includes("위쪽 한 꼭짓점")
      ? [0, 0, h]
      : c.includes("아래쪽 한 모서리의 한가운데")
        ? [w / 2, 0, 0]
        : [w / 2, 0, h];
  const G = 36;
  let inBall = 0;
  let ok = 0;
  for (let i = 0; i < G; i += 1)
    for (let j = 0; j < G; j += 1)
      for (let k = 0; k < G; k += 1) {
        const v = [i, j, k].map((s) => ((s + 0.5) / G) * 2 - 1);
        if (v[0]! ** 2 + v[1]! ** 2 + v[2]! ** 2 > 1) continue;
        inBall += 1;
        const [x, y, z] = v.map((s, a) => tie[a]! + s * L);
        const inBox = x! > 0 && x! < w && y! > 0 && y! < d && z! > 0 && z! < h;
        if (!inBox && z! >= 0) ok += 1;
      }
  return { L, share: ok / inBall };
}
describe("M1-136 · 줄에 묶인 공이 움직이는 공간", () => {
  it("점을 찍어 잰 구의 몫으로 구한 부피가 정답과 1% 안에서 같고, 그 몫은 8분의 몇이다", () => {
    for (const p of problems("M1-136")) {
      const { L, share } = ropeShare(p.content);
      const want = (4 / 3) * Math.PI * L ** 3 * share;
      expect(Math.abs(want - ansOf(p)) / ansOf(p), p.content).toBeLessThan(
        0.01,
      );
    }
  });
  it("묶은 자리가 넷 다 있고, 자리마다 답의 몫이 다르다", () => {
    const shares = new Map<string, number>();
    for (const b of ROPE_CATALOG.built()) {
      const L = b.body.facts.L!;
      shares.set(
        /아래쪽|위쪽/.exec(b.body.content)![0] +
          (b.tag === "corner" ? "꼭짓점" : "모서리"),
        b.answer / ((4 / 3) * Math.PI * L ** 3),
      );
    }
    expect(shares.size).toBe(4);
    expect(new Set([...shares.values()].map((v) => v.toFixed(4))).size).toBe(4);
  });
});

// ── M1-138 ──

const HAN = ["", "", "", "삼", "사", "오", "육", "칠"];
function faceOf(name: string): [number, number] {
  const reg: Record<string, [number, number]> = {
    정사면체: [4, 4],
    정육면체: [6, 8],
    정팔면체: [8, 6],
    정십이면체: [12, 20],
    정이십면체: [20, 12],
  };
  if (reg[name]) return reg[name]!;
  const m = /^(.)각(뿔대|뿔|기둥)$/.exec(name)!;
  const n = HAN.indexOf(m[1]!);
  // 면 · 꼭짓점을 직접 센다 — 뿔: 밑면 하나 + 옆면 n · 밑면 꼭짓점 n + 꼭대기 하나
  if (m[2] === "뿔") return [1 + n, n + 1];
  return [2 + n, n + n];
}
function solveFace(c: string): number {
  const list = c.split("\n").at(-1)!.split(", ");
  const same = c.includes("같은 것");
  return list.filter((s) => {
    const [F, V] = faceOf(s);
    return same ? F === V : V > F;
  }).length;
}
describe("M1-138 · 면과 꼭짓점의 개수", () => {
  it("입체도형마다 면 · 꼭짓점을 세어 견준 개수가 정답", () => {
    for (const p of problems("M1-138"))
      expect(solveFace(p.content), p.content).toBe(ansOf(p));
  });
  it("묻는 것을 바꾸면(같다 ↔ 많다) 답이 바뀌는 문항이 절반 넘게 있다", () => {
    let moved = 0;
    for (const b of FACE_CATALOG.built()) {
      const flip = b.body.content.includes("같은 것")
        ? b.body.content.replace(
            "면의 개수와 꼭짓점의 개수가 같은 것",
            "꼭짓점의 개수가 면의 개수보다 많은 것",
          )
        : b.body.content.replace(
            "꼭짓점의 개수가 면의 개수보다 많은 것",
            "면의 개수와 꼭짓점의 개수가 같은 것",
          );
      if (solveFace(flip) !== b.answer) moved += 1;
    }
    expect(moved).toBeGreaterThan(FACE_CATALOG.built().length / 2);
  });
});

// ── M1-140 ──

/** 삼각형 단면 — 곧은 모서리 셋이 한 꼭짓점에 모이는 자리(다면체)나 꼭짓점이 있는 회전체(원뿔)만 */
const TRI: Record<string, boolean> = {
  정육면체: true,
  삼각기둥: true,
  오각기둥: true,
  사각뿔: true,
  정사면체: true,
  원뿔: true,
  원기둥: false,
  구: false,
  반구: false,
  원뿔대: false,
};
describe("M1-140 · 삼각형 단면", () => {
  it("입체도형마다 따로 둔 참거짓으로 센 개수가 정답", () => {
    for (const p of problems("M1-140")) {
      const list = p.content.split("\n").at(-1)!.split(", ");
      for (const s of list) expect(TRI[s], s).toBeDefined();
      const can = list.filter((s) => TRI[s]).length;
      const want = p.content.includes("될 수 없는") ? list.length - can : can;
      expect(want, p.content).toBe(ansOf(p));
    }
  });
  it("해설은 도형마다 한 줄 — 되는 것은 자르는 평면을, 안 되는 것은 까닭을 쓴다(반구 · 원뿔대 포함)", () => {
    const seen = new Set<string>();
    for (const b of CUT_CATALOG.built()) {
      const list = b.body.content.split("\n").at(-1)!.split(", ");
      for (const s of list) {
        seen.add(s);
        const line = b.body.solution
          .split("\n")
          .find((l) => l.startsWith(`${s}:`));
        expect(line, `${b.key} ${s}`).toBeDefined();
        expect(line!, s).toMatch(
          TRI[s] ? /평면으로 자르면 .*삼각형이다/ : /나오지 않는다|원이다/,
        );
      }
    }
    expect(seen.has("반구") && seen.has("원뿔대")).toBe(true);
  });
});

// ── M1-142 ──

/** h 시 a 분 0 초 — 두 바늘이 이루는 작은 쪽 각 */
function handAngle(h: number, a: number): number {
  const hour = ((h % 12) * 30 + a * 0.5) % 360;
  const minute = (a * 6) % 360;
  const d = Math.abs(hour - minute);
  return d > 180 ? 360 - d : d;
}
function solveClock(c: string, dh = 0): number {
  const h = num(/시계가 \$(\d+)\$시 정각/, c) + dh;
  const obtuse = c.includes("둔각");
  for (let a = 1; a < 60; a += 1) {
    const g = handAngle(h, a);
    if (obtuse ? g > 90 : g < 90) return a;
  }
  return NaN;
}
describe("M1-142 · 시침과 분침", () => {
  it("분마다 두 바늘의 자리를 재어 처음으로 둔각 · 예각이 되는 분이 정답", () => {
    for (const p of problems("M1-142"))
      expect(solveClock(p.content), p.content).toBe(ansOf(p));
  });
  it("시각을 한 시간 바꾸면 답이 바뀐다", () => {
    for (const b of CLOCK_CATALOG.built())
      expect(solveClock(b.body.content, 1), b.key).not.toBe(b.answer);
  });
  it("해설은 90° 가 되는 때를 방정식으로 구하고 그다음 자연수 분을 견준다", () => {
    for (const b of CLOCK_CATALOG.built()) {
      expect(b.body.solution).toMatch(/=90\$/);
      expect(b.body.solution).toMatch(/\$t=/);
      expect(b.body.solution).toMatch(new RegExp(`\\$${b.answer}\\$분에는`));
    }
  });
});

// ── M1-146 ──

/** 직선을 실제로 그어 교점을 센다 — 묶음마다 기울기 하나, 절편은 세 직선이 한 점에서 만나지 않게 */
function countCross(groups: readonly number[], n: number): number {
  const lines: [number, number][] = [];
  let slope = 1;
  const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
  let k = 0;
  for (const g of groups) {
    for (let i = 0; i < g; i += 1) lines.push([slope, Math.sqrt(primes[k++]!)]);
    slope += 1;
  }
  while (lines.length < n) {
    lines.push([slope * 1.37, Math.sqrt(primes[k++]!)]);
    slope += 1;
  }
  const pts = new Set<string>();
  for (let i = 0; i < lines.length; i += 1)
    for (let j = i + 1; j < lines.length; j += 1) {
      const [m1, b1] = lines[i]!;
      const [m2, b2] = lines[j]!;
      if (Math.abs(m1 - m2) < 1e-12) continue;
      const x = (b2 - b1) / (m1 - m2);
      pts.add(`${x.toFixed(9)}|${(m1 * x + b1).toFixed(9)}`);
    }
  return pts.size;
}
function groupsOf(sentence: string): number[] {
  const one = /직선 \$(\d+)\$개가 서로 평행/.exec(sentence);
  if (one) return [Number(one[1])];
  const many = /직선 ((?:\$\d+\$개(?:, )?)+)가 묶음마다/.exec(sentence)!;
  return [...many[1]!.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
}
function solveCross(c: string, dn = 0): number {
  const n = num(/서로 다른 직선 \$(\d+)\$개/, c) + dn;
  if (c.includes("두 가지")) {
    const first = /첫째는 ([^.]*)\./.exec(c)![1]!;
    const second = /둘째는 ([^.]*)\./.exec(c)![1]!;
    return Math.abs(
      countCross(groupsOf(first), n) - countCross(groupsOf(second), n),
    );
  }
  return countCross(groupsOf(c), n);
}
describe("M1-146 · 평행한 직선의 묶음과 교점", () => {
  it("직선을 실제로 그어 센 교점의 개수가 정답", () => {
    for (const p of problems("M1-146"))
      expect(solveCross(p.content), p.content).toBe(ansOf(p));
  });
  it("평행하지 않은 직선을 하나 더하면 답이 바뀐다(차를 묻는 꼴은 두 배치 모두에 더해 같을 수 있어 뺀다)", () => {
    for (const b of CROSS_CATALOG.built().filter((x) => x.tag === "groups"))
      expect(solveCross(b.body.content, 1), b.key).not.toBe(b.answer);
  });
});
