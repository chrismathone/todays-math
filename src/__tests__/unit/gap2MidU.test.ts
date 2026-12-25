/**
 * 중학 보강 4차 r15 — 중2-1 함수 · 연립방정식의 그래프 M2-118 · 124 · 126 · 128.
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구해 견준다.
 * - M2-124: 조건에 맞는 a, b 를 격자에서 고르고, 직선 위의 점을 여러 x 에서 찍어 사분면 · 방향 · x 절편을 본다.
 * - M2-126: 행렬식이 0 이 아니면 한 쌍, 0 이면 첫째 식 위의 두 점이 둘째 식도 만족하는지로 «무수히 · 없음»을 가른다.
 * - M2-128: 정수 a 마다 꼭짓점이 직선의 양쪽(또는 위)에 걸치는지로 만나는지를 본다.
 * - M2-118: 둘레 두 식을 만족하는 자연수 x, y 를 뒤진다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  AXIS_CATALOG,
  GAP2_MID_U,
  MID_U_TEST,
  QUAD_CATALOG,
  SRANGE_CATALOG,
  SYS_CATALOG,
  TILE_CATALOG,
} from "@/lib/middle/gap2/midU";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r15.json";
import plan16 from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r16.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M2-118": TILE_CATALOG,
  "M2-124": QUAD_CATALOG,
  "M2-126": SYS_CATALOG,
  "M2-128": SRANGE_CATALOG,
  "M2-131": AXIS_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const PICK: Id[] = ["M2-124", "M2-126", "M2-131"];
const SHORT: Id[] = ["M2-118", "M2-128"];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midU",
  GAP2_MID_U,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_U.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = [...plan.targets, ...plan16.targets].find((x) =>
    x.typeKeys.includes(entryOf(id).key),
  );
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
const JAMO = ["ㄱ", "ㄴ", "ㄷ", "ㄹ"];
type Item = {
  key: string;
  tag: string;
  answer: number;
  named: { name: string; v: number }[];
  core: string[];
  body: { content: string; answer: string; solution: string };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};

/** <보기> 문장의 참 · 거짓 넷으로 보기 다섯 가운데 정답 번호를 찾는다 */
function markOf(content: string, ok: boolean[]): string {
  const want = JAMO.filter((_, i) => ok[i]).join(", ");
  const opt = content
    .split("\n")
    .find((l) => MARKS.some((m) => l === `${m} ${want}`));
  if (!opt) throw new Error(`옳은 조합 «${want}» 이 보기에 없다\n${content}`);
  return opt.slice(0, 1);
}
const stmtsOf = (content: string) => {
  const s = content
    .split("\n")
    .filter((l) => /^[ㄱㄴㄷㄹ]\. /.test(l))
    .map((l) => l.slice(3));
  expect(s).toHaveLength(4);
  return s;
};

// ───────────── M2-124 ─────────────

const GRID = [-4, -3, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 3, 4];
/** a, b 로 쓴 한 항(앞 부호 포함)의 값 — ab · -ab · a · -b … */
function termVal(t: string, a: number, b: number): number {
  const m = grab(/^([+-]?)((?:ab|a|b))$/, t);
  const v = m[2] === "ab" ? a * b : m[2] === "a" ? a : b;
  return m[1] === "-" ? -v : v;
}
/** y=〈기울기〉x〈y절편〉 → [기울기, y절편] */
function lineOf(tex: string, a: number, b: number): [number, number] {
  const m = grab(/^y=([+-]?(?:ab|a|b))x([+-](?:ab|a|b))$/, tex);
  return [termVal(m[1]!, a, b), termVal(m[2]!, a, b)];
}
/** 직선 위의 점을 찍어 그 사분면에 들어가는지 */
function hits(m: number, c: number, q: number): boolean {
  const sx = q === 1 || q === 4 ? 1 : -1;
  const sy = q === 1 || q === 2 ? 1 : -1;
  for (let e = -6; e <= 6; e += 0.25) {
    const x = sx * 10 ** e;
    const y = m * x + c;
    if (y * sy > 0) return true;
  }
  return false;
}
function quadOk(text: string, a: number, b: number): boolean {
  const L = grab(/일차함수 \$([^$]+)\$의 그래프는 (.+)$/, text);
  const [m, c] = lineOf(L[1]!, a, b);
  const rest = L[2]!;
  let r = /^제\$(\d)\$사분면을 (지난다|지나지 않는다)\.$/.exec(rest);
  if (r) return hits(m, c, Number(r[1])) === (r[2] === "지난다");
  r = /^오른쪽 (위|아래)로 향하는 직선이다\.$/.exec(rest);
  if (r) return r[1] === "위" ? m > 0 : m < 0;
  r = /^\$x\$축과 \$x\$좌표가 (양수|음수)인 점에서 만난다\.$/.exec(rest);
  if (r) {
    // 직선이 x 축과 만나는 점 — 이분법(y 의 부호가 바뀌는 곳)
    let lo = -1e6;
    let hi = 1e6;
    const f = (x: number) => m * x + c;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (Math.sign(f(mid)) === Math.sign(f(lo))) lo = mid;
      else hi = mid;
    }
    return r[1] === "양수" ? lo > 0 : lo < 0;
  }
  throw new Error(`못 읽은 문장: ${text}`);
}
function quadPairs(head: string): [number, number][] {
  const conds: ((a: number, b: number) => boolean)[] = [];
  const q = /\$y=ax\+b\$의 그래프가 제\$([\d, ]+)\$사분면을 지날 때/.exec(head);
  if (q) {
    const want = q[1]!.split(",").map((s) => Number(s.trim()));
    conds.push((a, b) =>
      [1, 2, 3, 4].every((k) => hits(a, b, k) === want.includes(k)),
    );
  } else {
    const parts = [...head.matchAll(/\$([^$]+)\$/g)]
      .map((m) => m[1]!)
      .filter((t) => /[<>]/.test(t));
    expect(parts.length, head).toBe(2);
    for (const t of parts) {
      const m = grab(/^(ab|a\+b|a)([<>])(0|b)$/, t);
      const lhs = (a: number, b: number) =>
        m[1] === "ab" ? a * b : m[1] === "a+b" ? a + b : a;
      const rhs = (_a: number, b: number) => (m[3] === "b" ? b : 0);
      conds.push((a, b) =>
        m[2] === "<" ? lhs(a, b) < rhs(a, b) : lhs(a, b) > rhs(a, b),
      );
    }
  }
  const out: [number, number][] = [];
  for (const a of GRID)
    for (const b of GRID) if (conds.every((c) => c(a, b))) out.push([a, b]);
  expect(out.length, head).toBeGreaterThan(4);
  return out;
}
function solveQuad(content: string): string {
  const head = content.split("\n")[0]!;
  const pairs = quadPairs(head);
  const ok = stmtsOf(content).map((t) => {
    const got = new Set(pairs.map(([a, b]) => quadOk(t, a, b)));
    expect(got.size, `${t} 가 수에 따라 갈린다`).toBe(1);
    return [...got][0]!;
  });
  return markOf(content, ok);
}

// ───────────── M2-131 ─────────────

type V4 = Record<"a" | "b" | "c" | "d", number>;
const val4 = (t: string, v: V4) => {
  const neg = t.startsWith("-");
  let p = 1;
  for (const ch of neg ? t.slice(1) : t) p *= v[ch as keyof V4];
  return neg ? -p : p;
};
/** 격자의 a, b, c, d 가운데 두 그래프가 정말 그 축 위에서 만나는 것만 — 생성기처럼 b 를 a 로 세우지 않는다 */
function axisPicks(head: string): V4[] {
  const onX = /\$x\$축 위의 한 점/.test(head);
  const pos = /좌표는 양수/.test(head);
  const sa = /\$a>0\$/.test(head) ? 1 : -1;
  const sc = /\$c>0\$/.test(head) ? 1 : -1;
  const G = [-6, -4, -3, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 3, 4, 6];
  const out: V4[] = [];
  for (const a of G)
    for (const c of G)
      for (const b of G)
        for (const d of G) {
          if (Math.sign(a) !== sa || Math.sign(c) !== sc || a === c) continue;
          if (onX) {
            const x1 = -b / a;
            if (Math.abs(x1 - -d / c) > 1e-9 || x1 > 0 !== pos) continue;
          } else if (b !== d || b > 0 !== pos) continue;
          out.push({ a, b, c, d });
        }
  expect(out.length, head).toBeGreaterThan(10);
  return out;
}
function axisOk(t: string, v: V4): boolean {
  let m = /^\$(-?[abcd]+)([<>])0\$이다\.$/.exec(t);
  if (m) return m[2] === "<" ? val4(m[1]!, v) < 0 : val4(m[1]!, v) > 0;
  if (t === "$ad=bc$이다.") return Math.abs(v.a * v.d - v.b * v.c) < 1e-9;
  m =
    /^일차함수 \$y=([ac])x\+([bd])\$의 그래프의 \$x\$절편은 (양수|음수)이다\.$/.exec(
      t,
    );
  if (m) {
    // 이분법으로 x 축과 만나는 점을 찾는다
    const f = (x: number) => val4(m![1]!, v) * x + val4(m![2]!, v);
    let lo = -1e6;
    let hi = 1e6;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (Math.sign(f(mid)) === Math.sign(f(lo))) lo = mid;
      else hi = mid;
    }
    return m[3] === "양수" ? lo > 0 : lo < 0;
  }
  m =
    /^일차함수 \$y=(-?[abcd]+)x([+-][abcd]+)\$의 그래프는 제\$(\d)\$사분면을 (지난다|지나지 않는다)\.$/.exec(
      t,
    );
  if (m) {
    const C = m[2]!.startsWith("+") ? m[2]!.slice(1) : m[2]!;
    return (
      hits(val4(m[1]!, v), val4(C, v), Number(m[3])) === (m[4] === "지난다")
    );
  }
  throw new Error(`못 읽은 문장: ${t}`);
}
function solveAxis(content: string): string {
  const picks = axisPicks(content.split("\n")[0]!);
  const ok = stmtsOf(content).map((t) => {
    const got = new Set(picks.map((v) => axisOk(t, v)));
    expect(got.size, `${t} 가 수에 따라 갈린다`).toBe(1);
    return [...got][0]!;
  });
  return markOf(content, ok);
}

// ───────────── M2-126 ─────────────

type Eq = [number, number, number];
/** px+qy=r 을 읽는다 */
function eqOf(t: string): Eq {
  const m = grab(/^(-?\d*)x([+-]\d*)y=(-?\d+)$/, t);
  const c = (s: string) =>
    s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);
  return [c(m[1]!), c(m[2]!), Number(m[3])];
}
const kindWord = {
  "해가 한 쌍뿐이다": "one",
  "해가 없다": "none",
  "해가 무수히 많다": "inf",
} as const;
type K = (typeof kindWord)[keyof typeof kindWord];
/** 행렬식으로 한 쌍을 가르고, 아니면 첫째 식 위의 두 점을 둘째 식에 넣어 본다 */
function kindBy([p1, q1, r1]: Eq, [p2, q2, r2]: Eq): K {
  if (p1 * q2 - q1 * p2 !== 0) return "one";
  const on1 = [0, 1].map((x) => [x, (r1 - p1 * x) / q1] as const);
  const n = on1.filter(([x, y]) => Math.abs(p2 * x + q2 * y - r2) < 1e-9);
  return n.length === 2 ? "inf" : "none";
}
function solveSys(content: string): string {
  const head = content.split("\n")[0]!;
  const tpl =
    /\\begin\{cases\}ax([+-]\d*)y=(-?\d+)\\\\(-?\d*)x([+-]\d*)y=b\\end\{cases\}/.exec(
      head,
    );
  const ok = stmtsOf(content).map((t) => {
    let e1: Eq;
    let e2: Eq;
    let claim: string;
    if (tpl) {
      const m = grab(/^\$a=(-?\d+)\$, \$b=(-?\d+)\$이면 (.+)\.$/, t);
      e1 = eqOf(`${m[1]}x${tpl[1]}y=${tpl[2]}`);
      e2 = eqOf(`${tpl[3]}x${tpl[4]}y=${m[2]}`);
      claim = m[3]!;
    } else {
      const m = grab(
        /^연립방정식 \$\\begin\{cases\}(.+)\\\\(.+)\\end\{cases\}\$는 (.+)\.$/,
        t,
      );
      e1 = eqOf(m[1]!);
      e2 = eqOf(m[2]!);
      claim = m[3]!;
    }
    expect(Object.keys(kindWord), claim).toContain(claim);
    return kindBy(e1, e2) === kindWord[claim as keyof typeof kindWord];
  });
  return markOf(content, ok);
}

// ───────────── M2-128 ─────────────

function cornersOf(content: string): (readonly [number, number])[] {
  const pts = [
    ...content.matchAll(/\\mathrm\{([A-D])\}\((\d+),\\,(\d+)\)/g),
  ].map((m) => [Number(m[2]), Number(m[3])] as const);
  const corners: (readonly [number, number])[] = /직사각형/.test(content)
    ? (() => {
        expect(pts).toHaveLength(2);
        const [[x1, y1], [x2, y2]] = pts as [
          readonly [number, number],
          readonly [number, number],
        ];
        return [
          [x1, y1],
          [x2, y1],
          [x2, y2],
          [x1, y2],
        ];
      })()
    : (expect(pts).toHaveLength(3), pts);
  return corners;
}
function solveRange(content: string): number {
  const corners = cornersOf(content);
  let n = 0;
  for (let a = -50; a <= 50; a++) {
    // 볼록한 도형과 직선은 꼭짓점이 직선의 양쪽에 있거나 직선 위에 있을 때 만난다
    const s = corners.map(([x, y]) => y - a * x);
    if (Math.min(...s) <= 0 && Math.max(...s) >= 0) n += 1;
  }
  return n;
}

// ───────────── M2-118 ─────────────

function solveTile(content: string): number {
  const n = grab(/직사각형 (두|세) 장/, content)[1] === "두" ? 2 : 3;
  const P1 = Number(
    grab(
      /가로로 나란히 이어 붙인 도형의 둘레의 길이는 \$(\d+)\$ cm/,
      content,
    )[1],
  );
  const P2 = Number(
    grab(
      /세로로 나란히 이어 붙인 도형의 둘레의 길이는 \$(\d+)\$ cm/,
      content,
    )[1],
  );
  const found: [number, number][] = [];
  for (let x = 1; x <= 100; x++)
    for (let y = 1; y <= 100; y++)
      if (2 * (n * x + y) === P1 && 2 * (x + n * y) === P2) found.push([x, y]);
  expect(found, content).toHaveLength(1);
  const [x, y] = found[0]!;
  return askValue(content, x, y);
}
/** 묻는 값 — pq 또는 up+vq */
function askValue(content: string, p: number, q: number): number {
  if (/\$pq\$의 값/.test(content)) return p * q;
  const m = grab(/\$(\d*)p([+-]\d*)q\$의 값/, content);
  const c = (s: string) =>
    s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);
  return c(m[1]!) * p + c(m[2]!) * q;
}

// ───────────── 시험 ─────────────

describe("midU — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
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
  it("소단원 · 학년", () => {
    const want: Record<Id, string> = {
      "M2-118": "일차함수의 그래프와 연립방정식의 해",
      "M2-124": "일차함수의 그래프의 성질",
      "M2-126": "해가 특수한 연립방정식",
      "M2-128": "일차함수의 그래프와 기울기",
      "M2-131": "일차함수의 그래프의 성질",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중2");
    }
  });
  it("적재기가 내는 행 — <보기> 는 객관식, 단답은 실수가 셋 이하라 한 문항 한 행 · r15 24행 · r16 6행", () => {
    for (const [p, n] of [
      [plan, 24],
      [plan16, 6],
    ] as const) {
      for (const t of p.targets) {
        const id = IDS.find((i) => t.typeKeys.includes(entryOf(i).key))!;
        const rows = buildTargetRows(t as Target, p.seedBase);
        expect(rows).toHaveLength(capOf(id));
        for (const r of rows)
          expect(hasChoices(r.content), id).toBe(PICK.includes(id));
      }
      const all = p.targets.flatMap((t) =>
        buildTargetRows(t as Target, p.seedBase),
      );
      expect(all).toHaveLength(n);
    }
  });
});

describe("midU — 발문만 읽어 다시 푼다", () => {
  it("M2-124 — 조건에 맞는 a, b 를 넣어 직선 위의 점으로 따진 조합이 정답", () => {
    for (const b of items("M2-124"))
      expect(solveQuad(b.body.content), b.key).toBe(b.body.answer);
    for (const p of problems("M2-124"))
      expect(solveQuad(p.content)).toBe(p.answer);
  });
  it("M2-131 — 그 축 위에서 정말 만나는 a, b, c, d 를 격자에서 골라 따진 조합이 정답", () => {
    for (const b of items("M2-131"))
      expect(solveAxis(b.body.content), b.key).toBe(b.body.answer);
    for (const p of problems("M2-131"))
      expect(solveAxis(p.content)).toBe(p.answer);
  });
  it("M2-131 — 늘 참인 «ad=bc» 는 x축 꼴의 둘에만", () => {
    const n = items("M2-131").filter((b) =>
      b.body.content.includes("$ad=bc$"),
    ).length;
    expect(n).toBeLessThanOrEqual(2);
  });
  it("M2-126 — 행렬식 · 첫째 식 위의 두 점으로 가른 조합이 정답", () => {
    for (const b of items("M2-126"))
      expect(solveSys(b.body.content), b.key).toBe(b.body.answer);
    for (const p of problems("M2-126"))
      expect(solveSys(p.content)).toBe(p.answer);
  });
  it("M2-128 — 정수 a 마다 꼭짓점이 직선의 양쪽에 걸치는지 센 수가 정답", () => {
    for (const b of items("M2-128")) {
      expect(solveRange(b.body.content), b.key).toBe(b.answer);
      expect(latexValue(b.body.answer.replace(/^\$|\$$/g, ""))).toBe(b.answer);
    }
  });
  it("M2-118 — 둘레 두 식을 만족하는 자연수 x, y 로 구한 값이 정답", () => {
    for (const b of items("M2-118")) {
      expect(solveTile(b.body.content), b.key).toBe(b.answer);
      expect(latexValue(b.body.answer.replace(/^\$|\$$/g, ""))).toBe(b.answer);
    }
  });
});

describe("midU — 이름 붙은 실수", () => {
  it.each(SHORT)(
    "%s — 핵심 실수가 있고 정답과 다르다 · 셋 이하 · 서로 다른 값",
    (id) => {
      for (const b of items(id)) {
        expect(b.named.length).toBeGreaterThanOrEqual(2);
        expect(b.named.length).toBeLessThanOrEqual(3);
        expect(
          b.named.find((x) => x.name === b.core[0]),
          b.key,
        ).toBeDefined();
        for (const x of b.named)
          expect(x.v, `${b.key} ${x.name}`).not.toBe(b.answer);
        expect(new Set(b.named.map((x) => x.v)).size, b.key).toBe(
          b.named.length,
        );
      }
    },
  );
  it.each(PICK)(
    "%s — 오답 보기 넷은 한 문장 실수와 두 문장 실수를 섞은 조합",
    (id) => {
      const bits = (m: number) =>
        [0, 1, 2, 3].filter((i) => (m >> i) & 1).length;
      for (const b of items(id)) {
        expect(b.core).toHaveLength(1);
        expect(b.named.some((x) => x.name === b.core[0])).toBe(true);
        expect(b.named).toHaveLength(4);
        const masks = new Set(b.named.map((x) => x.v));
        expect(masks.size, b.key).toBe(4);
        expect(masks.has(b.answer), b.key).toBe(false);
        expect(masks.has(0), b.key).toBe(false);
        const d = [...masks].map((v) => bits(v ^ b.answer));
        for (const x of d) expect([1, 2], b.key).toContain(x);
        expect(d.filter((x) => x === 1).length, b.key).toBeGreaterThan(0);
        expect(d.filter((x) => x === 2).length, b.key).toBeGreaterThan(0);
      }
    },
  );
  it("M2-118 · M2-128 — 정답이 한 값에 둘 넘게 몰리지 않는다", () => {
    for (const id of SHORT) {
      const cnt = new Map<number, number>();
      for (const b of items(id))
        cnt.set(b.answer, (cnt.get(b.answer) ?? 0) + 1);
      expect(Math.max(...cnt.values()), id).toBeLessThanOrEqual(2);
    }
  });
});

describe("midU — 보기의 짜임 · 정답의 자리", () => {
  const optsOf = (b: Item) =>
    b.body.content
      .split("\n")
      .filter((l) => MARKS.some((m) => l.startsWith(`${m} `)))
      .map((l) => new Set(l.slice(2).split(", ").filter(Boolean)));
  it.each(PICK)(
    "%s — 정답 번호가 몰리지 않고 ① ⑤ 에도 · 가운데 보기가 정답 하나가 아니다 · 쓸모없는 문장이 없다",
    (id) => {
      const list = items(id);
      const ats = list.map((b) => MARKS.indexOf(b.body.answer));
      const most = Math.max(
        ...MARKS.map((_, i) => ats.filter((a) => a === i).length),
      );
      expect(most / list.length).toBeLessThanOrEqual(0.5);
      expect(new Set(ats).has(0) && new Set(ats).has(4), id).toBe(true);
      const sizes = new Set(
        list.map((b) => optsOf(b)[MARKS.indexOf(b.body.answer)]!.size),
      );
      expect(sizes.size, id).toBeGreaterThanOrEqual(2);
      for (const b of list) {
        const opts = optsOf(b);
        const at = MARKS.indexOf(b.body.answer);
        const dist = (p: Set<string>, q: Set<string>) =>
          JAMO.filter((j) => p.has(j) !== q.has(j)).length;
        const near = opts.map(
          (p) => opts.filter((q) => q !== p && dist(p, q) === 1).length,
        );
        const top = near.flatMap((n, i) =>
          n === Math.max(...near) ? [i] : [],
        );
        expect(top.length === 1 && top[0] === at, `${b.key} 가운데`).toBe(
          false,
        );
        for (const j of JAMO) {
          const n = opts.filter((o) => o.has(j)).length;
          expect(n > 0 && n < 5, `${b.key} ${j} 가 ${n} 보기에`).toBe(true);
        }
      }
    },
  );
  it.each(PICK)(
    "%s — 다수결 조합이 정답인 문항이 있되 절반을 넘지 않는다(r14 검토)",
    (id) => {
      let voted = 0;
      for (const b of items(id)) {
        const opts = optsOf(b);
        const at = MARKS.indexOf(b.body.answer);
        const vote = JAMO.filter(
          (j) => opts.filter((o) => o.has(j)).length >= 3,
        );
        if (vote.join(",") === [...opts[at]!].join(",")) voted += 1;
      }
      expect(voted, id).toBeGreaterThan(0);
      expect(voted, id).toBeLessThanOrEqual(items(id).length / 2);
    },
  );
  it.each(PICK)("%s — 늘 참이거나 늘 거짓인 문장 자리가 없다", (id) => {
    for (let j = 0; j < 4; j++) {
      const seen = new Set(
        items(id).map((b) =>
          optsOf(b)[MARKS.indexOf(b.body.answer)]!.has(JAMO[j]!),
        ),
      );
      expect(seen.size, JAMO[j]).toBe(2);
    }
  });
  it("M2-126 — 문장의 결론이 셋(한 쌍 · 없음 · 무수히) 모두 나온다", () => {
    const seen = new Set<string>();
    for (const b of items("M2-126"))
      for (const t of stmtsOf(b.body.content))
        seen.add(grab(/(해가 [^.]+)\.$/, t)[1]!);
    expect(seen.size).toBe(3);
  });
});

describe("midU — 글 · 단원의 도구", () => {
  it.each(IDS)(
    "%s — 수식 밖 TeX · 중2-1 밖의 도구 · 겹친 조사 · 수 뒤 조사",
    (id) => {
      for (const p of problems(id))
        for (const t of [p.content, p.answer, p.solution]) {
          expect(strayTex(t), t).toEqual([]);
          expect(t).not.toMatch(
            /이차|\\sqrt|제곱근|인수분해|행렬|\$\$|NaN|undefined|Infinity|e-\d|!/,
          );
          // 계수의 비를 그대로 적는 M2-126 은 뺀다
          if (id !== "M2-126") expect(t, t).not.toMatch(/\\dfrac\{-/);
          expect(t).not.toMatch(/\$(?:는는|은은|이이|가가|를를|을을)/);
          expect(t, t).not.toMatch(/[013678]\$(?:를|는|와|가) /);
          expect(t, t).not.toMatch(/[2459]\$(?:을|은|과|이) /);
          expect(t, t).not.toMatch(/\{[A-D]\}\$(?:을|은|과|이) /);
          expect(t).not.toMatch(/따라서[^\n]*따라서/);
        }
    },
  );
  it("M2-118 — 해설은 연립방정식을 푸는 단계를 한 줄로 적는다", () => {
    for (const b of items("M2-118"))
      expect(b.body.solution, b.key).toMatch(/곱한 식에서 둘째 식을 빼면/);
  });
  it("M2-128 — 해설의 기울기 범위의 두 끝은 꼭짓점의 y/x 의 가장 작은 값 · 가장 큰 값이다", () => {
    for (const b of items("M2-128")) {
      const m = grab(/\$([^$]+)\\le a\\le ([^$]+)\$/, b.body.solution);
      const s = cornersOf(b.body.content).map(([x, y]) => y / x);
      expect(latexValue(m[1]!), b.key).toBeCloseTo(Math.min(...s), 9);
      expect(latexValue(m[2]!), b.key).toBeCloseTo(Math.max(...s), 9);
    }
  });
});

describe("midU — r15 검토의 지름길", () => {
  it("M2-126 — 세 결론마다 참인 문장과 거짓인 문장이 유형 안에 다 있고, 한 문항의 네 연립방정식이 한 경우로 몰리지 않는다", () => {
    const seen = new Map<string, Set<boolean>>();
    let infTrue = 0;
    let infSaidNone = 0;
    for (const b of items("M2-126")) {
      const kinds = new Set<string>();
      let hasInf = false;
      for (const t of stmtsOf(b.body.content)) {
        const claim = grab(/(해가 [^.]+)\.$/, t)[1]!;
        // 그 문장 하나만 담은 보기를 풀어 참 · 거짓을 얻는다
        const one = solveOne(b.body.content, t);
        kinds.add(one.real);
        if (one.real === "inf" && one.ok) hasInf = true;
        if (one.real === "inf" && claim === "해가 없다") infSaidNone += 1;
        seen.set(claim, (seen.get(claim) ?? new Set()).add(one.ok));
      }
      expect(kinds.size, b.key).toBeGreaterThan(1);
      if (hasInf) infTrue += 1;
    }
    for (const [claim, s] of seen) expect(s.size, claim).toBe(2);
    expect(seen.size).toBe(3);
    expect(infTrue).toBeGreaterThanOrEqual(3);
    expect(infSaidNone).toBeGreaterThanOrEqual(1);
  });
  it("M2-128 — 가장 작은 기울기를 안 구해도 맞는 문항 · 두 끝의 차가 답인 문항은 둘까지, 두 끝을 다 구해야 하는 것이 넷 이상", () => {
    let fromOne = 0;
    let diff = 0;
    let both = 0;
    let frac = 0;
    for (const b of items("M2-128")) {
      const s = cornersOf(b.body.content).map(([x, y]) => y / x);
      const lo = Math.min(...s);
      const hi = Math.max(...s);
      if (b.answer === Math.floor(hi)) fromOne += 1;
      if (Math.abs(b.answer - (hi - lo)) < 1e-9) diff += 1;
      if (lo > 1) both += 1;
      if (lo > 1 && !(Number.isInteger(lo) && Number.isInteger(hi))) frac += 1;
    }
    expect(fromOne).toBeLessThanOrEqual(2);
    expect(diff).toBeLessThanOrEqual(2);
    expect(both).toBeGreaterThanOrEqual(4);
    expect(frac).toBeGreaterThanOrEqual(2);
  });
  it("M2-118 — pq 는 하나까지, 나머지는 두 식을 바꾸면 답이 달라지고 그 실수가 핵심이다", () => {
    let pq = 0;
    let pMinusQ = 0;
    for (const b of items("M2-118")) {
      if (/\$pq\$의 값/.test(b.body.content)) {
        pq += 1;
        continue;
      }
      if (/\$p-q\$의 값/.test(b.body.content)) pMinusQ += 1;
      const [p, q] = [
        Number(grab(/p=(\d+)/, b.body.solution)[1]),
        Number(grab(/q=(\d+)/, b.body.solution)[1]),
      ];
      expect(askValue(b.body.content, q, p), b.key).not.toBe(b.answer);
      expect(b.core[0]).toBe("가로로 붙인 것과 세로로 붙인 것을 바꿔 봄");
    }
    expect(pq).toBeLessThanOrEqual(1);
    expect(pMinusQ).toBeLessThanOrEqual(1);
  });
});

/** M2-126 의 문장 하나 — 그 연립방정식의 실제 경우와 문장의 참 · 거짓 */
function solveOne(content: string, t: string): { real: K; ok: boolean } {
  const head = content.split("\n")[0]!;
  const tpl =
    /\\begin\{cases\}ax([+-]\d*)y=(-?\d+)\\\\(-?\d*)x([+-]\d*)y=b\\end\{cases\}/.exec(
      head,
    );
  let e1: Eq;
  let e2: Eq;
  let claim: string;
  if (tpl) {
    const m = grab(/^\$a=(-?\d+)\$, \$b=(-?\d+)\$이면 (.+)\.$/, t);
    e1 = eqOf(`${m[1]}x${tpl[1]}y=${tpl[2]}`);
    e2 = eqOf(`${tpl[3]}x${tpl[4]}y=${m[2]}`);
    claim = m[3]!;
  } else {
    const m = grab(
      /^연립방정식 \$\\begin\{cases\}(.+)\\\\(.+)\\end\{cases\}\$는 (.+)\.$/,
      t,
    );
    e1 = eqOf(m[1]!);
    e2 = eqOf(m[2]!);
    claim = m[3]!;
  }
  const real = kindBy(e1, e2);
  return { real, ok: real === kindWord[claim as keyof typeof kindWord] };
}

describe("midU — 가드", () => {
  const U = MID_U_TEST;
  it("M2-126 — 네 연립방정식이 모두 같은 경우면 막는다 · M2-118 — 두 식을 바꿔도 답이 같으면 막는다", () => {
    expect(() =>
      U.sysFrom({
        form: "plain",
        stmts: [
          {
            sys: [
              [1, 2, 3],
              [2, 4, 5],
            ],
            claim: "none",
            slip: "konst",
          },
          {
            sys: [
              [1, 1, 3],
              [2, 2, 5],
            ],
            claim: "inf",
            slip: "flip",
          },
          {
            sys: [
              [3, 1, 3],
              [6, 2, 5],
            ],
            claim: "one",
            slip: "sign",
          },
          {
            sys: [
              [1, 3, 3],
              [2, 6, 5],
            ],
            claim: "none",
            slip: "xonly",
          },
        ],
        core: "konst",
        at: 1,
      }),
    ).toThrow("같은 경우");
    expect(() => U.tileFrom({ form: "two", x: 7, y: 3, ask: [1, 1] })).toThrow(
      "바꿔도",
    );
  });
  it("M2-128 — 꼭짓점이 제1사분면 밖이거나 · 범위의 두 끝이 다 정수가 아니면 막는다", () => {
    expect(() =>
      U.slopeRangeFrom({ form: "tri", A: [-1, 4], B: [4, 2], C: [5, 9] }),
    ).toThrow("제1사분면");
    expect(() =>
      U.slopeRangeFrom({ form: "tri", A: [2, 3], B: [4, 3], C: [3, 7] }),
    ).toThrow("정수");
  });
  it("M2-118 — 가로가 세로보다 짧으면 막는다", () => {
    expect(() => U.tileFrom({ form: "two", x: 3, y: 7, ask: "pq" })).toThrow(
      "가로",
    );
  });
  it("M2-126 — 꼴에 맞지 않는 줄 · 0 인 계수는 막는다", () => {
    expect(() =>
      U.sysFrom({
        form: "param",
        tpl: [4, 6, 3, 6],
        stmts: [{ claim: "one", slip: "flip" }],
        core: "flip",
        at: 1,
      }),
    ).toThrow("param");
    expect(() =>
      U.sysFrom({
        form: "plain",
        stmts: [
          {
            sys: [
              [0, 1, 2],
              [1, 1, 1],
            ],
            claim: "one",
            slip: "flip",
          },
        ],
        core: "flip",
        at: 1,
      }),
    ).toThrow("0");
  });
  it("M2-124 — 실수가 판단을 안 바꾸면 막는다(judgeFrom)", () => {
    // y=bx+a 에는 «−가 붙은 식» 실수가 없다
    expect(() =>
      U.quadFrom({
        form: "cond",
        sign: "pn",
        stmts: [
          ["ba", { q: 2, pass: true, slip: "neg" }],
          ["NbNa", { q: 3, pass: false, slip: "swap" }],
          ["NaAb", { q: 3, pass: false, slip: "prod" }],
          ["aNab", { dir: true }],
        ],
        core: "swap",
        at: 1,
      }),
    ).toThrow();
  });
  it("M2-126 — 생성기의 판정과 시험의 판정이 모든 줄에서 같다", () => {
    for (const s of [
      [
        [1, 2, 3],
        [2, 4, 6],
      ],
      [
        [1, 2, 3],
        [2, 4, 5],
      ],
      [
        [1, 2, 3],
        [2, 3, 5],
      ],
      [
        [-1, 3, 2],
        [-2, 6, 4],
      ],
    ] as const)
      expect(U.kindOf(s)).toBe(kindBy([...s[0]], [...s[1]]));
  });
});
