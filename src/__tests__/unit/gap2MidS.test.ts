/**
 * 중학 보강 4차 r14 — 중2-1 M2-112 · 113 · 115 · 117 · 120 · 121.
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구한다 — 연립방정식을 풀지 않고 격자를 다 뒤져
 * 조건에 맞는 수를 찾고, 다항식은 여러 점에서 값으로 견준다. 조건 하나를 바꾸면 가드가 막는지도 본다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  ABC_CATALOG,
  EXP2_CATALOG,
  elimLine,
  FARE_CATALOG,
  GAP2_MID_S,
  GAP_CATALOG,
  LATE_CATALOG,
  MID_S_TEST,
  POLY_CATALOG,
} from "@/lib/middle/gap2/midS";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r14.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M2-112": FARE_CATALOG,
  "M2-113": EXP2_CATALOG,
  "M2-115": GAP_CATALOG,
  "M2-117": ABC_CATALOG,
  "M2-120": POLY_CATALOG,
  "M2-121": LATE_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midS",
  GAP2_MID_S,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_S.find((x) => x.rpmType === id);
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

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const num = (re: RegExp, s: string) => Number(grab(re, s)[1]);
const range = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
type Item = {
  key: string;
  tag: string;
  answer: number;
  core: string[];
  named: { name: string; v: number }[];
  body: {
    content: string;
    answer: string;
    solution: string;
    distractors?: string[];
  };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];

// ───────────── 발문만 읽고 푼다 ─────────────

/** 정답의 수 — 다항식이면 null */
const answerNum = (t: string) => {
  const s = t.replace(/^\$|\$$/g, "");
  return /[xy]/.test(s) ? null : latexValue(s);
};

function solveFare(c: string): number {
  if (c.startsWith("세 정류장")) {
    const p = num(/A에서 B까지 \$(\d+)\$원/, c);
    const q = num(/B에서 C까지 \$(\d+)\$원/, c);
    const r = num(/A에서 C까지 \$(\d+)\$원/, c);
    const N = num(/A에서 \$(\d+)\$명을 태우고/, c);
    const z = num(/\$(\d+)\$명을 더 태운/, c);
    const R = num(/요금이 모두 \$(\d+)\$원/, c);
    const xs = range(0, N).filter((x) => p * x + r * (N - x) + q * z === R);
    expect(xs).toHaveLength(1);
    const x = xs[0]!;
    return c.includes("B에서 내린 사람은 몇 명") ? x : N - x + z;
  }
  const a = num(/이긴 사람은 \$(\d+)\$칸/, c);
  const b = num(/진 사람은 \$(\d+)\$칸/, c);
  const n = num(/가위바위보를 \$(\d+)\$번/, c);
  const d = num(/\$(\d+)\$번 비겼/, c);
  const PA = num(/A는 처음 위치보다 \$(\d+)\$칸 위/, c);
  const ws = range(0, n - d).filter((w) => a * w - b * (n - d - w) === PA);
  expect(ws).toHaveLength(1);
  const w = ws[0]!;
  return c.includes("A가 이긴 횟수를 구하시오") ? w : a * (n - d - w) - b * w;
}

const ORD = [
  "첫째",
  "둘째",
  "셋째",
  "넷째",
  "다섯째",
  "여섯째",
  "일곱째",
  "여덟째",
];
function solveExp(c: string): number {
  if (c.startsWith("다음과 같이")) {
    const both = /첫째 수와 둘째 수는 모두 \$\d+\^\{(\d+)\}\$/.exec(c);
    const p = both ? Number(both[1]) : num(/첫째 수는 \$\d+\^\{(\d+)\}\$/, c);
    const q = both ? p : num(/둘째 수는 \$\d+\^\{(\d+)\}\$/, c);
    const k = ORD.indexOf(grab(/(\S+) 수를 \$\d+\^\{m\}\$/, c)[1]!) + 1;
    expect(k).toBeGreaterThanOrEqual(5);
    // 값 그대로 곱해 가며 밑으로 몇 번 나뉘는지 센다(지수를 더하지 않는다) — 밑이 커지면 BigInt
    const base = BigInt(num(/첫째 수(?:는|와 둘째 수는 모두) \$(\d+)\^/, c));
    const seq = [BigInt(0), base ** BigInt(p), base ** BigInt(q)];
    for (let i = 3; i <= k; i++) seq.push(seq[i - 2]! * seq[i - 1]!);
    let v = seq[k]!;
    let m = 0;
    while (v % base === BigInt(0)) {
      v /= base;
      m += 1;
    }
    expect(v).toBe(BigInt(1));
    return m;
  }
  const [, b1, B, n] = grab(
    /\$(\d+)\^\{x\}\\times (\d+)\^\{y\}=\d+\^\{(\d+)\}\$/,
    c,
  ).map(Number) as number[];
  let count = 0;
  for (let x = 1; x <= n!; x++)
    for (let y = 1; y <= n!; y++)
      if (near(x * Math.log(b1!) + y * Math.log(B!), n! * Math.log(b1!), 1e-9))
        count += 1;
  return count;
}

function solveGap(c: string): number {
  const g = num(/\$(\d+)\$분씩/, c);
  const re =
    /(?:노래|달리기) \$(\d+)\$(?:곡|번)과 (?:이야기|걷기) \$(\d+)\$(?:꼭지|번)(?:로 공연하면|을 하면) (?:처음부터 끝까지 )?\$(\d+)\$분/g;
  const cases = [...c.matchAll(re)].map(
    (m) => m.slice(1).map(Number) as [number, number, number],
  );
  expect(cases).toHaveLength(2);
  const hits: [number, number][] = [];
  for (const x of range(1, 60))
    for (const y of range(1, 60))
      if (cases.every(([m, n, T]) => m * x + n * y + g * (m + n - 1) === T))
        hits.push([x, y]);
  expect(hits).toHaveLength(1);
  const [x, y] = hits[0]!;
  return /(?:노래 한 곡|달리기 한 번)[은는] 몇 분/.test(c) ? x : y;
}

function solveAbc(c: string): number {
  if (c.startsWith("연립방정식")) {
    const [A, B, C] = grab(/연립방정식 \$([^$]+)\$의 해/, c)[1]!.split("=");
    const sols = range(-20, 20).flatMap((x) =>
      range(-20, 20)
        .filter((y) => {
          const v = (t: string) => latexValue(t, { x, y });
          return near(v(A!), v(C!)) && near(v(B!), v(C!));
        })
        .map((y) => [x, y] as const),
    );
    expect(sols).toHaveLength(1);
    const [x, y] = sols[0]!;
    const [lhs, f] = grab(/일차방정식 \$([^$]+)\$/, c)[1]!.split("=");
    const at = (k: number) =>
      latexValue(lhs!.replace("kx", "k x"), { k, x, y });
    const ks = range(-20, 20).filter((k) => near(at(k), Number(f)));
    expect(ks).toHaveLength(1);
    return ks[0]!;
  }
  const [L, M, R] = grab(/연립방정식 \$([^$]+)\$의 해/, c)[1]!.split("=");
  const x = num(/해가 \$x=(-?\d+)\$/, c);
  const y = num(/\$y=(-?\d+)\$일 때/, c);
  const ab = range(-10, 10).flatMap((a) =>
    range(-10, 10)
      .filter((b) => {
        const v = (t: string) =>
          latexValue(t.replace(/([ab])([xy])/g, "$1 $2"), { a, b, x, y });
        return near(v(L!), v(R!)) && near(v(M!), v(R!));
      })
      .map((b) => [a, b] as const),
  );
  expect(ab).toHaveLength(1);
  const [a, b] = ab[0]!;
  return c.includes("$a+b$의 값") ? a + b : a * b;
}

const POINTS = [
  [2, 5],
  [3, -1],
  [1.5, 2],
  [-2, 0.5],
] as const;
const vAt = (t: string, x: number, y: number) => latexValue(t, { x, y });
/** 발문 속 «(P)\div M» · «(P)\times M\div N» 을 항마다 끊어 셈한다 — 나눗셈은 단항식 전체로 */
function chainAt(t: string, x: number, y: number): number {
  const m = grab(
    /^\(([^)]+)\)((?:\\(?:div|times) (?:\([^)]+\)|[^\\]+?)\s*)+)$/,
    t.trim(),
  );
  let v = vAt(m[1]!, x, y);
  for (const op of m[2]!.matchAll(/\\(div|times) (\([^)]+\)|[^\\]+)/g)) {
    const w = vAt(op[2]!.trim(), x, y);
    v = op[1] === "div" ? v / w : v * w;
  }
  return v;
}
/** 다항식 문항 — 참값을 점마다 돌려준다 */
function polyTruth(c: string): (x: number, y: number) => number {
  if (c.startsWith("어떤 다항식")) {
    const M = grab(/\$A\$(?:를|에) \$([^$]+)\$/, c)[1]!;
    const P = grab(/(?:나누었더니|곱하였더니) \$([^$]+)\$/, c)[1]!;
    return c.includes("나누었더니")
      ? (x, y) => vAt(P, x, y) * vAt(M, x, y)
      : (x, y) => vAt(P, x, y) / vAt(M, x, y);
  }
  const tA = grab(/\$A=([^$]+)\$, \$B/, c)[1]!;
  const tB = grab(/\$B=([^$]+)\$일 때/, c)[1]!;
  const [, al, be] = grab(/\$(\d*)A-(\d*)B\$/, c);
  const alpha = al ? Number(al) : 1;
  const beta = be ? Number(be) : 1;
  return (x, y) => alpha * chainAt(tA, x, y) - beta * chainAt(tB, x, y);
}

function solveLate(c: string): number {
  if (c.includes("시속")) {
    const v1 = num(/A는 집에서 시속 \$(\d+)\$/, c);
    const v2 = num(/같은 길을 시속 \$(\d+)\$/, c);
    const t = num(/\$(\d+)\$분 늦게/, c);
    const ds = range(1, 200).filter((D) => near((D / v1 - D / v2) * 60, t));
    expect(ds).toHaveLength(1);
    return ds[0]!;
  }
  const v1 = num(/A는 학교에서 분속 \$(\d+)\$/, c);
  const v2 = num(/같은 길을 분속 \$(\d+)\$/, c);
  const t = num(/\$(\d+)\$분 늦게/, c);
  const s = num(/도중에 \$(\d+)\$분 동안 쉬었/, c);
  const ds = range(1, 5000).filter((D) => near(D / v1 - D / v2, t + s));
  expect(ds).toHaveLength(1);
  return ds[0]!;
}

const SOLVE: Record<Exclude<Id, "M2-120">, (c: string) => number> = {
  "M2-112": solveFare,
  "M2-113": solveExp,
  "M2-115": solveGap,
  "M2-117": solveAbc,
  "M2-121": solveLate,
};

describe("midS — 싣는 수와 목록", () => {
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
      "M2-112": "연립방정식의 활용(가격, 개수, 증감, 도형)",
      "M2-113": "지수법칙",
      "M2-115": "연립방정식의 활용(일, 속력)",
      "M2-117": "여러 가지 연립방정식의 풀이",
      "M2-120": "다항식의 곱셈과 나눗셈",
      "M2-121": "일차함수의 활용(속력, 도형, 기타)",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중2");
    }
  });
  it("적재기가 내는 행 — 실수가 셋 이하라 단답 한 문항 한 행", () => {
    const keys = new Set(IDS.map((id) => entryOf(id).key));
    const rows = plan.targets
      .filter((t) => t.typeKeys.some((k) => keys.has(k)))
      .flatMap((t) => buildTargetRows(t as Target, plan.seedBase));
    expect(rows).toHaveLength(IDS.reduce((s, id) => s + capOf(id), 0));
    for (const r of rows) expect(hasChoices(r.content)).toBe(false);
  });
});

describe("midS — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수가 있고 정답과 다르다 · 셋 이하 · 서로 다른 값",
    (id) => {
      for (const b of items(id)) {
        expect(b.named.length).toBeGreaterThanOrEqual(2);
        expect(b.named.length).toBeLessThanOrEqual(3);
        const hit = b.named.find((x) => x.name === b.core[0]);
        expect(hit, b.key).toBeDefined();
        for (const x of b.named)
          expect(near(x.v, b.answer), `${b.key} ${x.name}`).toBe(false);
        expect(new Set(b.named.map((x) => x.v.toFixed(6))).size, b.key).toBe(
          b.named.length,
        );
      }
    },
  );
});

describe("midS — 발문만 읽어 다시 푼다", () => {
  it.each(IDS.filter((id): id is Exclude<Id, "M2-120"> => id !== "M2-120"))(
    "%s — 정답",
    (id) => {
      for (const b of items(id)) {
        const got = SOLVE[id](b.body.content);
        expect(got, b.key).toBe(answerNum(b.body.answer));
        expect(got, b.key).toBe(b.answer);
      }
    },
  );
  it("M2-120 — 정답 식이 발문의 식과 네 점에서 같다 · 해설의 끝 식도", () => {
    for (const b of items("M2-120")) {
      const truth = polyTruth(b.body.content);
      const ans = b.body.answer.replace(/^\$|\$$/g, "");
      for (const [x, y] of POINTS)
        expect(vAt(ans, x, y), `${b.key} ${x},${y}`).toBeCloseTo(
          truth(x, y),
          9,
        );
      expect(b.body.solution.trim().endsWith(`${ans}$이다.`), b.key).toBe(true);
      expect(vAt(ans, 2, 5), b.key).toBeCloseTo(b.answer, 9);
    }
  });
  it("M2-120 — 해설의 «A=… » 사슬은 앞의 문자를 떼고 네 점에서 모두 같은 값이다", () => {
    let seen = 0;
    for (const b of items("M2-120"))
      for (const m of b.body.solution.matchAll(/\$([^$]+)\$/g)) {
        const parts = m[1]!.split("=").filter((p) => !/[AB]/.test(p));
        if (parts.length < 2) continue;
        seen += 1;
        for (const [x, y] of POINTS) {
          const vs = parts.map((p) =>
            /\\(?:div|times)/.test(p) && p.trim().startsWith("(")
              ? chainAt(p, x, y)
              : vAt(p, x, y),
          );
          for (const v of vs.slice(1))
            expect(v, `${b.key} ${m[1]}`).toBeCloseTo(vs[0]!, 9);
        }
      }
    expect(seen).toBeGreaterThanOrEqual(9);
  });
  it("M2-112 — 비긴 판을 빼먹으면 답이 달라진다(핵심 실수가 실제로 갈린다)", () => {
    for (const b of items("M2-112").filter((x) => x.tag === "stair")) {
      const c = b.body.content;
      const a = num(/이긴 사람은 \$(\d+)\$칸/, c);
      const bb = num(/진 사람은 \$(\d+)\$칸/, c);
      const n = num(/가위바위보를 \$(\d+)\$번/, c);
      const PA = num(/A는 처음 위치보다 \$(\d+)\$칸 위/, c);
      // 비김을 빼먹으면 정수 해가 없거나 다른 값이다
      const ws = range(0, n).filter((w) => a * w - bb * (n - w) === PA);
      const right = solveFare(c);
      if (c.includes("A가 이긴 횟수"))
        expect(ws.includes(right), b.key).toBe(false);
    }
  });
});

describe("midS — 해설의 등식을 값으로", () => {
  it.each(IDS)("%s — 수만 있는 등식 사슬은 모두 참", (id) => {
    for (const b of items(id))
      for (const m of b.body.solution.matchAll(/\$([^$]+)\$/g)) {
        const t = m[1]!;
        if (/[a-zA-Z]/.test(t.replace(/\\(?:times|div|dfrac|left|right)/g, "")))
          continue;
        const parts = t.split("=");
        if (parts.length < 2) continue;
        const vs = parts.map((p) => latexValue(p));
        for (const v of vs.slice(1))
          expect(v, `${b.key} ${t}`).toBeCloseTo(vs[0]!, 9);
      }
  });
});

describe("midS — 글 · 단원의 도구", () => {
  it.each(IDS)(
    "%s — 수식 밖 TeX · 중2-1 밖의 도구 · 겹친 조사 · 수 뒤 조사",
    (id) => {
      for (const p of problems(id))
        for (const t of [p.content, p.answer, p.solution]) {
          expect(strayTex(t), t).toEqual([]);
          expect(t).not.toMatch(
            /이차|\\sqrt|제곱근|인수분해|G\.C\.D|L\.C\.M|\\leq?\b|\\geq?\b|\$\$|NaN|undefined|Infinity|e-\d|!/,
          );
          expect(t).not.toMatch(/\$(?:는는|은은|이이|가가|를를|을을)/);
          expect(t, t).not.toMatch(/[013678]\$(?:를|는|와|가) /);
          expect(t, t).not.toMatch(/[2459]\$(?:을|은|과|이) /);
          expect(t, t).not.toMatch(/[124579]\$으로|8\$으로/);
          expect(t, t).not.toMatch(/[036]\$로 /);
          expect(t, t).not.toMatch(/[^\d.]1[kxy]\b|[-+=(]1[a-z]/);
          expect(t).not.toMatch(/따라서[^\n]*따라서/);
        }
    },
  );
});

describe("midS — 가드", () => {
  const T = MID_S_TEST;
  it("M2-112 — A→C 요금이 두 구간의 합 이상이면 · A 가 처음보다 아래면 막는다", () => {
    expect(() =>
      T.fareFrom({
        form: "bus",
        p: 800,
        q: 600,
        r: 1400,
        N: 30,
        z: 8,
        x: 18,
        ask: "B",
      }),
    ).toThrow("두 구간의 합보다 싸다");
    expect(() =>
      T.fareFrom({ form: "stair", a: 3, b: 2, n: 30, d: 6, w: 9, ask: "B" }),
    ).toThrow("처음보다 위");
  });
  it("M2-113 — 지수가 1 이거나 순서쌍이 하나뿐이면 막는다", () => {
    expect(() =>
      T.expFrom({ form: "chain", base: 2, p: 1, q: 3, k: 6 }),
    ).toThrow("2 이상");
    expect(() => T.expFrom({ form: "pair", base: 2, j: 3, n: 6 })).toThrow(
      "둘 이상",
    );
  });
  it("M2-115 — 두 경우가 같은 비율이면(해가 하나로 안 정해지면) 막는다", () => {
    expect(() =>
      T.gapFrom({
        form: "show",
        x: 4,
        y: 6,
        g: 2,
        c1: [2, 3],
        c2: [4, 6],
        ask: "x",
      }),
    ).toThrow("하나로 정해지지");
  });
  it("M2-117 — 상수항이 없거나 · 미정계수 줄의 상수가 맞지 않으면 막는다", () => {
    expect(() =>
      T.abcFrom({
        form: "plug",
        x0: 3,
        y0: 1,
        A: [2, 1],
        B: [3, -2],
        e: -2,
        k: 3,
      }),
    ).toThrow("상수항");
    expect(() =>
      T.abcFrom({
        form: "coef",
        x0: 3,
        y0: -2,
        a: 1,
        b: 4,
        c: -15,
        ask: "sum",
      }),
    ).toThrow("-19");
  });
  it("M2-120 — 나누어떨어지지 않거나 · 답의 항이 하나뿐이면 막는다", () => {
    expect(() =>
      T.polyFrom({
        form: "unknown",
        op: "mul",
        M: [3, 1, 1],
        P: [
          [6, 2, 1],
          [-9, 1, 2],
          [3, 1, 0],
        ],
      }),
    ).toThrow("나누어떨어지지");
    expect(() =>
      T.polyFrom({
        form: "comb",
        P1: [
          [6, 2, 0],
          [-4, 1, 1],
        ],
        M1: [2, 1, 0],
        P2: [
          [3, 1, 0],
          [-1, 0, 1],
        ],
        M2: [4, 0, 1],
        M3: [2, 0, 1],
        alpha: 2,
        beta: 1,
      }),
    ).toThrow("둘 이상");
  });
  it("M2-121 — 거리가 자연수가 아니거나 · 늦은 쪽이 느리면 막는다", () => {
    expect(() => T.lateFrom({ form: "late", v1: 4, v2: 12, t: 35 })).toThrow(
      "자연수",
    );
    expect(() =>
      T.lateFrom({ form: "rest", v1: 60, v2: 50, t: 5, s: 3 }),
    ).toThrow("더 빠르다");
  });
  it("M2-112 — 비긴 판이 없으면 핵심 실수가 갈리지 않아 막는다", () => {
    expect(() =>
      T.fareFrom({ form: "stair", a: 3, b: 1, n: 20, d: 0, w: 9, ask: "w" }),
    ).toThrow("자연수");
  });
  // ── MID14a 검토로 더한 것 ──
  it("M2-117 — 정답이 두 번 넘게 되풀이되지 않는다", () => {
    const count = new Map<number, number>();
    for (const b of items("M2-117"))
      count.set(b.answer, (count.get(b.answer) ?? 0) + 1);
    for (const [v, n] of count) expect(n, `정답 ${v}`).toBeLessThanOrEqual(2);
  });
  it("M2-121 — 자전거와 걷기의 빠르기의 비가 한 값에 셋 넘게 몰리지 않는다", () => {
    const count = new Map<string, number>();
    for (const b of items("M2-121")) {
      const c = b.body.content;
      const walk = num(/[시분]속 \$(\d+)\$ k?m로 걸어서/, c);
      const bike = num(/[시분]속 \$(\d+)\$ k?m로 자전거/, c);
      const k = (bike / walk).toFixed(6);
      count.set(k, (count.get(k) ?? 0) + 1);
    }
    for (const [k, n] of count) expect(n, `비 ${k}`).toBeLessThanOrEqual(3);
  });
  it("난도 — 지수의 덧셈 되풀이 · 미지 다항식 한 번의 역연산은 «기본»(계산)", () => {
    for (const b of items("M2-113"))
      expect((b.body as { difficulty?: string }).difficulty, b.key).toBe(
        b.key.startsWith("exp|chain") ? "기본" : "응용",
      );
    for (const b of items("M2-120"))
      expect((b.body as { difficulty?: string }).difficulty, b.key).toBe(
        b.key.startsWith("poly|unknown") ? "기본" : "응용",
      );
  });
  it("elimLine — 적은 두 값이 두 식을 다 만족시키고, 해가 하나가 아니면 막는다", () => {
    const systems: [
      readonly [number, number, number],
      readonly [number, number, number],
    ][] = [
      [
        [6, 2, 46],
        [4, 5, 60],
      ],
      [
        [4, -1, 60],
        [3, -2, 40],
      ],
      [
        [2, 3, 38],
        [4, 2, 52],
      ],
      [
        [-1, 3, 7],
        [2, 1, 7],
      ],
    ];
    for (const [e1, e2] of systems) {
      const line = elimLine(e1, e2);
      const x = num(/\$x=(-?\d+)\$/, line);
      const y = num(/\$y=(-?\d+)\$/, line);
      for (const e of [e1, e2]) expect(e[0] * x + e[1] * y, line).toBe(e[2]);
    }
    expect(() => elimLine([1, 2, 3], [2, 4, 7])).toThrow("하나가 아니다");
  });
});
