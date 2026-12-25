/**
 * 중학 보강 4차 r18 — 중3-2 삼각비의 활용 M3-169 ~ 173.
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구해 견준다 — 점에 좌표를 주고
 * 넓이는 신발끈 공식으로, 길이 · 각은 벡터로 잰다. 정육면체는 공간 좌표에서 수선의 발을 구한다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  CROSS_CATALOG,
  CUBE_CATALOG,
  EQUAL_CATALOG,
  GAP2_MID_W,
  OBTUSE_CATALOG,
  SWING_CATALOG,
} from "@/lib/middle/gap2/midW";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r18.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const CATALOGS = {
  "M3-169": SWING_CATALOG,
  "M3-170": EQUAL_CATALOG,
  "M3-171": OBTUSE_CATALOG,
  "M3-172": CROSS_CATALOG,
  "M3-173": CUBE_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midW",
  GAP2_MID_W,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_W.find((x) => x.rpmType === id);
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

// ───────────── 글자 읽기 ─────────────

const strip = (s: string) => s.replace(/^\$|\$$/g, "");
const valOf = (s: string) => latexValue(strip(s));
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const numAt = (re: RegExp, s: string) => latexValue(grab(re, s)[1]!);
/** «\angle XYZ=n^\circ» 의 n */
const angOf = (name: string, c: string) =>
  Number(grab(new RegExp(`\\\\angle ${name}=(\\d+)\\^\\\\circ`), c)[1]);
/** «\overline{XY}=v» 의 v */
const segOf = (name: string, c: string) =>
  numAt(new RegExp(`\\\\overline\\{${name}\\}=([^$]+)\\$`), c);
const D = Math.PI / 180;
const at = (r: number, d: number): V => [
  r * Math.cos(d * D),
  r * Math.sin(d * D),
];

type V = number[];
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]!);
const add = (a: V, b: V) => a.map((x, i) => x + b[i]!);
const scale = (a: V, k: number) => a.map((x) => x * k);
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const len = (a: V) => Math.sqrt(dot(a, a));
const mid = (a: V, b: V) => scale(add(a, b), 0.5);
const angleAt = (p: V, q: V, r: V) => {
  const u = sub(p, q);
  const w = sub(r, q);
  return Math.acos(dot(u, w) / (len(u) * len(w)));
};
const shoelace = (pts: V[]) =>
  Math.abs(
    pts.reduce((s, p, i) => {
      const q = pts[(i + 1) % pts.length]!;
      return s + p[0]! * q[1]! - q[0]! * p[1]!;
    }, 0),
  ) / 2;
/** 두 직선 p1p2 · q1q2 의 교점 */
const meet = (p1: V, p2: V, q1: V, q2: V): V => {
  const d1 = sub(p2, p1);
  const d2 = sub(q2, q1);
  const den = d1[0]! * d2[1]! - d1[1]! * d2[0]!;
  const t = ((q1[0]! - p1[0]!) * d2[1]! - (q1[1]! - p1[1]!) * d2[0]!) / den;
  return add(p1, scale(d1, t));
};

// ───────────── 발문만 읽고 푸는 길 ─────────────

function solveSwing(c: string): number {
  if (c.includes("추를 매달아")) {
    const d = (s: string) =>
      Number(grab(new RegExp(`${s}(\\d+)\\^\\\\circ`), c)[1]);
    if (c.includes("왼쪽 끝에 왔을 때 $")) {
      const L = numAt(/실의 길이는 \$([^$]+)\$/, c);
      // 두 끝을 좌표에 찍어 높이(y)의 차를 잰다
      const P = at(L, -90 - d("왼쪽 끝에 왔을 때 \\$"));
      const Q = at(L, -90 + d("오른쪽 끝에 왔을 때 \\$"));
      return Math.abs(P[1]! - Q[1]!);
    }
    const th = d("가장 클 때 \\$");
    const low = at(1, -90);
    const high = at(1, -90 + th);
    const per = high[1]! - low[1]!; // 실의 길이 1 당 높이의 차
    if (c.includes("실의 길이를 구하시오"))
      return numAt(/높이의 차가 \$([^$]+)\$/, c) / per;
    return numAt(/실의 길이는 \$([^$]+)\$/, c) * per;
  }
  const ab = angOf("AOB", c);
  const bc = angOf("BOC", c);
  const pts = (r: number) => [at(r, 90), at(r, 90 + ab), at(r, 90 + ab + bc)];
  if (c.includes("반지름의 길이를 구하시오")) {
    const S = numAt(/넓이가 \$([^$]+)\$/, c);
    return Math.sqrt(S / shoelace(pts(1)));
  }
  return shoelace(pts(numAt(/반지름의 길이가 \$([^$]+)\$/, c)));
}

function solveEqual(c: string): number {
  if (c.includes("이등분선")) {
    const b = segOf("AB", c);
    const cc = segOf("AC", c);
    const A0 = Number(grab(/\\angle A=(\d+)\^\\circ/, c)[1]);
    const A: V = [0, 0];
    const B = at(b, 0);
    const C = at(cc, A0);
    const Dp = meet(A, at(1, A0 / 2), B, C);
    if (c.includes("선분 $AD$의 길이")) return len(Dp);
    return c.includes("삼각형 $ABD$의 넓이")
      ? shoelace([A, B, Dp])
      : shoelace([A, Dp, C]);
  }
  // 세 선분의 길이를 x, y, z 로 두고 넓이가 같다는 두 식을 좌표 위에서 푼다
  const ab = angOf("AOB", c);
  const bc = angOf("BOC", c);
  const given = grab(/\\overline\{(O[ABC])\}=([^$]+)\$일 때/, c);
  const ask = grab(/\$\\overline\{(O[ABC])\}\$의 길이/, c)[1]!;
  const v = latexValue(given[2]!);
  const area = (r: Record<string, number>) => {
    const A = at(r.OA!, 0);
    const B = at(r.OB!, ab);
    const C = at(r.OC!, ab + bc);
    return [
      shoelace([[0, 0], A, B]),
      shoelace([[0, 0], B, C]),
      shoelace([[0, 0], A, C]),
    ];
  };
  // OA = 1 로 두고 OB, OC 를 넓이 같음으로 정한다(넓이는 길이에 1차)
  const u = area({ OA: 1, OB: 1, OC: 1 });
  const r: Record<string, number> = { OA: 1 };
  r.OB = u[2]! / u[1]!; // OA·OC·s3 = OB·OC·s2 → OB = OA·s3/s2
  r.OC = u[0]! / u[1]!; // OA·OB·s1 = OB·OC·s2 → OC = OA·s1/s2
  const got = area(r);
  expect(Math.abs(got[0]! - got[1]!)).toBeLessThan(1e-9);
  expect(Math.abs(got[1]! - got[2]!)).toBeLessThan(1e-9);
  return (v * r[ask]!) / r[given[1]!]!;
}

function solveObtuse(c: string): number {
  if (c.includes("평행사변형")) {
    const a = segOf("AB", c);
    const b = segOf("AD", c);
    const th = Number(grab(/\\angle A=(\d+)\^\\circ/, c)[1]);
    const A: V = [0, 0];
    const B: V = [a, 0];
    const Dp = at(b, th);
    const C = add(B, Dp);
    const O = mid(A, C);
    if (c.includes("삼각형 $DBM$")) return shoelace([Dp, B, mid(B, C)]);
    if (c.includes("삼각형 $OBM$")) return shoelace([O, B, mid(B, C)]);
    if (c.includes("삼각형 $AMN$")) return shoelace([A, mid(B, C), mid(C, Dp)]);
    return shoelace([A, B, mid(O, Dp)]);
  }
  const a = segOf("AB", c);
  const b = segOf("AD", c);
  const S = numAt(/삼각형 \$ABD\$의 넓이가 \$([^$]+)\$/, c);
  // 둔각이므로 θ = 180° − asin(2S/ab)
  const th = Math.PI - Math.asin((2 * S) / (a * b));
  const B = [a * Math.cos(th), a * Math.sin(th)];
  const Dp: V = [b, 0];
  const M = mid(B, Dp);
  const n = [-(Dp[1]! - B[1]!) / 2, (Dp[0]! - B[0]!) / 2];
  // A(원점)의 반대쪽
  const C = dot(sub([0, 0], M), n) > 0 ? sub(M, n) : add(M, n);
  expect(angleAt(B, C, Dp)).toBeCloseTo(Math.PI / 2, 9);
  const bcd = shoelace([B, C, Dp]);
  return c.includes("사각형 $ABCD$의 넓이를") ? bcd + S : bcd;
}

function solveCross(c: string): number {
  const al = angOf("ACB", c);
  const be = angOf("DBC", c);
  const tri = (bc: number) => {
    const B: V = [0, 0];
    const C: V = [bc, 0];
    const A: V = [0, bc * Math.tan(al * D)];
    const Dp: V = [bc, bc * Math.tan(be * D)];
    const E = meet(A, C, Dp, B);
    return { EBC: shoelace([E, B, C]), ABE: shoelace([A, B, E]) };
  };
  if (c.includes("선분 $BC$의 길이")) {
    // 넓이는 밑변의 제곱에 비례한다 — 밑변 1 의 넓이로 견준다
    const S = numAt(/삼각형 \$EBC\$의 넓이가 \$([^$]+)\$/, c);
    return Math.sqrt(S / tri(1).EBC);
  }
  const g = grab(/\\overline\{(AB|BC|DC)\}=([^$]+)\$이고/, c);
  const v = latexValue(g[2]!);
  const bc =
    g[1] === "BC"
      ? v
      : g[1] === "AB"
        ? v / Math.tan(al * D)
        : v / Math.tan(be * D);
  return c.includes("삼각형 $ABE$의 넓이") ? tri(bc).ABE : tri(bc).EBC;
}

function solveCube(c: string): number {
  const box = c.includes("직육면체");
  const a = box
    ? numAt(/\\overline\{AD\}=([^$]+)\$/, c)
    : numAt(/모서리의 길이가 \$([^$]+)\$/, c);
  const h = box ? numAt(/\\overline\{AE\}=([^$]+)\$/, c) : a;
  const A = [0, 0, 0];
  const B = [a, 0, 0];
  const Dp = [0, a, 0];
  const E = [0, 0, h];
  // 평면 BDE 의 법선 n 과 A 에서 내린 수선의 발 I
  const u = sub(Dp, B);
  const w = sub(E, B);
  const n = [
    u[1]! * w[2]! - u[2]! * w[1]!,
    u[2]! * w[0]! - u[0]! * w[2]!,
    u[0]! * w[1]! - u[1]! * w[0]!,
  ];
  const k = dot(sub(B, A), n) / dot(n, n);
  const I = scale(n, k);
  const x = angleAt(I, A, B);
  if (c.includes("상수 $k$")) {
    const vol = (a * a * h) / 6;
    return vol / Math.cos(x);
  }
  const f = grab(/\$\\(sin|cos|tan) x\$의 값/, c)[1];
  return f === "sin" ? Math.sin(x) : f === "cos" ? Math.cos(x) : Math.tan(x);
}

const SOLVE: Record<Id, (c: string) => number> = {
  "M3-169": solveSwing,
  "M3-170": solveEqual,
  "M3-171": solveObtuse,
  "M3-172": solveCross,
  "M3-173": solveCube,
};

// ───────────── 시험 ─────────────

describe("midW — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 4 ~ 6 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      const perTag = new Map<string, number>();
      for (const b of items(id))
        perTag.set(b.tag, (perTag.get(b.tag) ?? 0) + 1);
      for (const n of perTag.values()) {
        expect(n).toBeGreaterThanOrEqual(4);
        expect(n).toBeLessThanOrEqual(6);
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
      expect(entryOf(id).unitSection).toBe("삼각비의 활용");
    }
  });
  it("적재기가 내는 행 — 보기가 넷이라 한 문항이 객관식 · 단답 두 행 · r18 70행", () => {
    for (const t of plan.targets) {
      const id = IDS.find((i) => t.typeKeys.includes(entryOf(i).key))!;
      const rows = buildTargetRows(t as Target, plan.seedBase);
      expect(rows).toHaveLength(capOf(id) * 2);
      expect(
        rows.filter((r) => hasChoices(r.content)),
        id,
      ).toHaveLength(capOf(id));
    }
    const all = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    expect(all).toHaveLength(70);
  });
});

describe("midW — 검토(2026-12-26)의 규칙", () => {
  it.each(IDS)(
    "%s — 삼각비가 쓰인다 · 이중근호 · «켤레» · 자연수의 괄호 제곱 · 겹분수가 없다",
    (id) => {
      for (const b of items(id)) {
        const c = b.body.content;
        const s = b.body.solution;
        expect(c + s, b.key).toMatch(/\\(sin|cos|tan)/);
        expect(s, b.key).not.toContain("켤레");
        expect(s, b.key).not.toMatch(/\(\d+\)\^\{2\}/);
        expect(s, b.key).not.toMatch(/\\sqrt\{\d+[+-]\d*\\sqrt/);
        expect(s, b.key).not.toMatch(
          /\(\d*\\sqrt\{\d+\}[+-]\d*\\sqrt\{\d+\}\)\^\{2\}/,
        );
        // 분수의 제곱은 괄호가 분수만큼 커지게 \left( \right)(2회 검토)
        expect(s, b.key).not.toMatch(/(^|[^t])\(\\dfrac/);
        // 분수 안의 분수 — 나눗셈으로 적는다
        expect(s, b.key).not.toMatch(/\\dfrac\{\\dfrac/);
        expect(s, b.key).not.toMatch(/\\dfrac\{[^{}]*\}\{\\dfrac/);
        // «A=A» 같은 헛된 등호
        for (const m of s.matchAll(/\$([^$]+)\$/g)) {
          const parts = m[1]!.split("=");
          for (let i = 1; i < parts.length; i += 1)
            expect(parts[i], `${b.key} ${m[1]}`).not.toBe(parts[i - 1]);
        }
        // 각 이름은 역슬래시와 함께
        expect(s, b.key).not.toMatch(/(^|[^\\a-z])angle [A-Z]/);
      }
    },
  );
  it("같은 그림의 이름만 바꾼 문항이 없다 — 꼴 안의 수 조합이 서로 다르다", () => {
    for (const id of IDS) {
      const keys = items(id).map((b) => b.key);
      expect(new Set(keys).size, id).toBe(keys.length);
    }
  });
});

describe("midW — 발문만 읽어 다시 푼다", () => {
  it.each(IDS)("%s — 좌표 · 삼각함수로 따로 구한 값이 정답", (id) => {
    for (const b of items(id)) {
      const want = SOLVE[id](b.body.content);
      const got = valOf(b.body.answer);
      expect(got, b.key).toBeCloseTo(want, 9);
      expect(got, b.key).toBeCloseTo(b.answer, 9);
    }
  });
});

describe("midW — 보기", () => {
  it.each(IDS)(
    "%s — 오답 넷은 모두 이름 붙은 실수 · 서로 다르고 정답과 다르다 · 바로 지워지는 값은 하나까지",
    (id) => {
      for (const b of items(id)) {
        const ds = b.body.distractors ?? [];
        expect(ds, b.key).toHaveLength(4);
        const ask = /\$\\(sin|cos) x\$의 값/.test(b.body.content);
        const vals = ds.map(valOf);
        let silly = 0;
        for (const v of vals) {
          expect(Math.abs(v - b.answer), `${b.key} ${v}`).toBeGreaterThan(1e-9);
          expect(
            b.named.some((m) => Math.abs(m.v - v) < 1e-9),
            `${b.key} ${v} 는 이름 붙은 실수가 아니다`,
          ).toBe(true);
          if (v <= 1e-9 || (ask && v > 1 + 1e-9)) silly += 1;
        }
        expect(silly, b.key).toBeLessThanOrEqual(1);
        for (let i = 0; i < vals.length; i += 1)
          for (let j = i + 1; j < vals.length; j += 1)
            expect(Math.abs(vals[i]! - vals[j]!), b.key).toBeGreaterThan(1e-9);
        const core = b.named.find((m) => m.name === b.core[0]);
        expect(core, b.key).toBeDefined();
        expect(
          vals.some((v) => Math.abs(v - core!.v) < 1e-9),
          b.key,
        ).toBe(true);
        // 핵심 실수는 정답과 값이 달라야 실수다
        expect(Math.abs(core!.v - b.answer), b.key).toBeGreaterThan(1e-9);
      }
    },
  );
  it("음수 보기는 −(…) 꼴로 적는다", () => {
    for (const id of IDS)
      for (const b of items(id))
        for (const d of b.body.distractors ?? [])
          expect(d, b.key).not.toMatch(/\\dfrac\{-/);
  });
});

describe("midW — 그림 · 중3 도구", () => {
  it("그림 — 추는 글로, 나머지는 그림이 있다(정육면체 · 직육면체도 — 2회 검토)", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const textOnly = b.tag === "pend";
        expect(Boolean(b.body.figureSpec), b.key).toBe(!textOnly);
      }
  });
  it("그림은 같은 지면 폭(캔버스 300) · 정답이나 구할 값을 적지 않는다", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const f = b.body.figureSpec as
          | {
              canvas?: { width: number };
              angles?: Record<string, { label?: string }>;
              dimensions?: Record<string, { label: string }>;
            }
          | undefined;
        if (!f) continue;
        expect(f.canvas?.width, b.key).toBe(300);
        const labels = [
          ...Object.values(f.angles ?? {}).map((x) => x.label ?? ""),
          ...Object.values(f.dimensions ?? {}).map((x) => x.label),
        ];
        // 치수 · 각의 값은 발문에 있는 값만
        for (const l of labels) {
          if (!l) continue;
          const bare = l.replace(/\^\\circ|\$/g, "").replace(/°/g, "");
          expect(b.body.content, `${b.key} ${l}`).toContain(bare);
        }
      }
  });
  it("사인법칙 · 코사인법칙 · 헤론 · 둔각의 삼각비 · 15° · 75° 같은 값을 해설에 쓰지 않는다", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const s = b.body.solution;
        expect(s, b.key).not.toMatch(/사인법칙|코사인법칙|덧셈 정리|헤론/);
        expect(s, b.key).not.toMatch(
          /\\(sin|cos|tan) (15|75|22\.5|67\.5|105|120|135|150|108)\^/,
        );
        // 둔각은 sin(180° − x) 로만
        expect(s, b.key).not.toMatch(/\\(cos|tan)\(180/);
      }
  });
  it("해설은 9줄 이하", () => {
    for (const id of IDS)
      for (const b of items(id))
        expect(b.body.solution.split("\n").length, b.key).toBeLessThanOrEqual(
          9,
        );
  });
});
