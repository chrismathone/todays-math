/**
 * 중학 보강 4차 3차 — 중1-2 나머지 아홉 M1-124 · 126 · 128 · 129 · 131 · 137 · 139 · 143 · 144.
 *
 * 정답은 **발문의 글자와 그림의 값만** 읽어 생성기와 다른 길로 구해 견준다 — 상대도수를 문장마다 다시 따지고,
 * 반의 학생 수를 하나씩 대어 보고, 뿔대의 부피 · 옆넓이는 뿔대 공식으로, 직사각형은 실제로 돌려 보고,
 * 정다면체는 오일러의 관계로 검산하고, 공간은 점을 흩뿌려 칸을 세고, 자른 정육면체는 오일러의 관계로 모서리를 센다.
 * 조건 하나를 바꾸면 가드가 막는지(또는 답이 바뀌는지)도 본다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  CONE_CATALOG,
  CUT_CATALOG,
  GAP2_MID_P,
  HID_CATALOG,
  MID_P_TEST,
  POLYH_CATALOG,
  REL_CATALOG,
  REV_CATALOG,
  ROLL_CATALOG,
  SLICE_CATALOG,
  SPACE_CATALOG,
} from "@/lib/middle/gap2/midP";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r10.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M1-124": REL_CATALOG,
  "M1-126": HID_CATALOG,
  "M1-128": CUT_CATALOG,
  "M1-129": CONE_CATALOG,
  "M1-131": REV_CATALOG,
  "M1-137": ROLL_CATALOG,
  "M1-139": POLYH_CATALOG,
  "M1-143": SPACE_CATALOG,
  "M1-144": SLICE_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
/** 답이 π 의 배수인 유형 — 값은 π 의 계수로 견준다 */
const PI_IDS = new Set<Id>(["M1-129", "M1-131", "M1-137"]);
/** 꼴이 하나뿐인 유형 */
const ONE_FORM = new Set<Id>(["M1-129"]);
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midP",
  GAP2_MID_P,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_P.find((x) => x.rpmType === id);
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
const valueOf = (id: Id, t: string) => {
  const v = latexValue(t.trim().replace(/^\$|\$$/g, ""));
  return PI_IDS.has(id) ? v / Math.PI : v;
};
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
const nums = (re: RegExp, s: string) =>
  [...s.matchAll(re)].map((m) => Number(m[1]));

type Fig = Record<string, unknown>;
type Item = {
  key: string;
  tag: string;
  answer: number;
  body: { content: string; answer: string; figureSpec?: unknown };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];
const fig = (b: Item) => b.body.figureSpec as Fig;

describe("midP — 싣는 수와 목록", () => {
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
      expect(perTag.size).toBeGreaterThanOrEqual(ONE_FORM.has(id) ? 1 : 2);
      expect(targetOf(id).variants).toBe(cap);
      expect(planned(id)).toHaveLength(cap);
      const listed = new Set(items(id).map((b) => b.body.content));
      for (const p of problems(id))
        expect(listed.has(p.content), p.content).toBe(true);
    },
  );
});

describe("midP — 이름 붙은 실수", () => {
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
            b.named.some((x) => near(x.v, valueOf(id, d))),
            `${b.key} ${d}`,
          ).toBe(true);
          expect(valueOf(id, d), b.key).toBeGreaterThan(0);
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
    let single = 0;
    let derivedN = 0;
    let own = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        if (hasChoices(b.body.content)) {
          own += 1; // <보기> 고르기 — 지면이 이미 객관식
          continue;
        }
        const derived = mcq.filter((r) =>
          r.content.startsWith(`${b.body.content}\n`),
        );
        if ((b.body.distractors ?? []).length < 4) {
          single += 1;
          expect(derived, b.key).toEqual([]);
          continue;
        }
        derivedN += 1;
        expect(derived, b.key).toHaveLength(1);
        const vals = choices(derived[0]!.content).map((c) =>
          valueOf(id, `$${c}$`),
        );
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
    expect(rows).toHaveLength(own + single + derivedN * 2);
  });
});

describe("midP — 글 · 단원의 도구", () => {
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
          /닮음|닮은|피타고라스|\\sqrt|제곱근|연립|부등식|쌍대|오일러|\$\$|NaN|undefined|Infinity|e-\d|\d\.\d{4,}|!/,
        );
        expect(t).not.toMatch(/는는|은은|이이|가가|를를|을을|점수을|시간를/);
      }
  });
  it("단원 자리", () => {
    const want: Record<Id, string> = {
      "M1-124": "상대도수",
      "M1-126": "도수분포다각형",
      "M1-128": "뿔의 겉넓이와 부피",
      "M1-129": "뿔의 겉넓이와 부피",
      "M1-131": "회전체",
      "M1-137": "부채꼴의 호의 길이와 넓이",
      "M1-139": "정다면체",
      "M1-143": "공간에서 평면의 위치 관계",
      "M1-144": "다면체",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중1");
    }
  });
  it("그림은 M1-124 · 126 에만 있고, 표의 계급은 물결 기호(U+223C)로 적는다", () => {
    for (const id of IDS)
      for (const b of items(id))
        expect(Boolean(b.body.figureSpec), b.key).toBe(
          id === "M1-124" || id === "M1-126",
        );
    for (const b of items("M1-126"))
      for (const row of fig(b).rows as string[][]) {
        expect(row[0]).toMatch(/^\d+\u223c\d+$/);
        expect(row[0]).not.toContain("~");
      }
  });
});

// ── M1-124 ── 그림의 상대도수를 읽어 문장마다 다시 따진다

const JAMO = ["ㄱ", "ㄴ", "ㄷ", "ㄹ"];
function solveRel(b: Item): string {
  const c = b.body.content;
  const f = fig(b);
  const A = (f.values as number[]).map((v) => Math.round(v * 100));
  const B = ((f.series2 as Fig).values as number[]).map((v) =>
    Math.round(v * 100),
  );
  const edges = f.classes as number[];
  const at = (v: number) => edges.indexOf(v);
  const NA = /A반 학생 \$(\d+)\$명/.exec(c);
  const NB = /B반 학생 \$(\d+)\$명/.exec(c);
  const lines = c.split("\n");
  const stmt = (j: string) => lines.find((l) => l.startsWith(`${j}. `))!;
  const sum = (f: number[], i: number) => f.slice(i).reduce((s, v) => s + v, 0);
  const val = (s: string) => nums(/\$(\d+)(?:\\,\\mathrm\{kg\})?\$/g, s);
  const truth: boolean[] = [];
  {
    const s = stmt("ㄱ");
    const [from] = val(s);
    const p = num(/\$(\d+)\\%\$/, s);
    truth.push(sum(A, at(from!)) === p);
  }
  {
    const s = stmt("ㄴ");
    const [lo] = val(s);
    const i = at(lo!);
    truth.push(
      NA && NB ? A[i]! * Number(NA[1]) > B[i]! * Number(NB[1]) : false,
    );
  }
  {
    const s = stmt("ㄷ");
    const [from] = val(s);
    truth.push(sum(B, at(from!)) > sum(A, at(from!)));
  }
  {
    const s = stmt("ㄹ");
    // 상대도수의 합은 반마다 1 — 계급의 폭이 같으면 그래프 아래 넓이는 같다
    if (s.includes("넓이")) truth.push(s.includes("서로 같다"));
    else {
      const [lo, , n] = val(s);
      truth.push((A[at(lo!)]! * Number(NA![1])) / 100 === n);
    }
  }
  const pickSet = JAMO.filter((_, i) => truth[i]).join(", ");
  const line = lines.find((l) => MARKS.some((m) => l === `${m} ${pickSet}`));
  expect(line, `${b.key} ${pickSet}`).toBeDefined();
  return line!.slice(0, 1);
}

describe("M1-124 — 문장마다 다시 따진다", () => {
  it("정답 보기", () => {
    for (const b of items("M1-124"))
      expect(solveRel(b), b.key).toBe(b.body.answer);
  });
  it("변이 — 같은 계급에서 상대도수가 같거나 · 학생 수가 같거나 · 합이 1 이 아니면 막는다", () => {
    const base = {
      tag: "known",
      topic: "수학",
      A: [2, 4, 8, 4, 2],
      B: [1, 3, 6, 6, 4],
      NA: 20,
      NB: 40,
      cumAt: 3,
      cumP: 30,
      cmpAt: 2,
      domAt: 2,
      lastAt: 1,
      lastN: 4,
      opts: ["ㄱ, ㄷ", "ㄴ, ㄹ", "ㄱ, ㄷ, ㄹ", "ㄱ, ㄴ, ㄹ", "ㄴ, ㄷ, ㄹ"],
    } as const;
    expect(() => MID_P_TEST.relFrom(base)).not.toThrow();
    // 보기 다섯에 정답이 없거나 겹치면 막는다(r10 검토 — 보기는 줄마다 정한다)
    expect(() =>
      MID_P_TEST.relFrom({
        ...base,
        opts: ["ㄱ, ㄷ", "ㄴ, ㄹ", "ㄷ, ㄹ", "ㄱ, ㄴ, ㄹ", "ㄴ, ㄷ, ㄹ"],
      }),
    ).toThrow(/보기에 한 번/);
    expect(() =>
      MID_P_TEST.relFrom({
        ...base,
        opts: ["ㄱ, ㄷ", "ㄷ, ㄱ", "ㄱ, ㄷ, ㄹ", "ㄱ, ㄴ, ㄹ", "ㄴ, ㄷ, ㄹ"],
      }),
    ).toThrow(/서로 다른 다섯/);
    expect(() => MID_P_TEST.relFrom({ ...base, B: [1, 4, 6, 5, 4] })).toThrow(
      /상대도수가 같다/,
    );
    expect(() => MID_P_TEST.relFrom({ ...base, NB: 20 })).toThrow(/20 의 배수/);
    expect(() => MID_P_TEST.relFrom({ ...base, A: [2, 4, 8, 4, 3] })).toThrow(
      /합이 1/,
    );
  });
});

// ── M1-126 ── 한 반의 학생 수를 1 부터 대어 본다

function solveHid(b: Item): number {
  const c = b.body.content;
  const rows = fig(b).rows as string[][];
  const lo = rows.map((r) => Number(r[0]!.split("\u223c")[0]));
  const p = num(/전체 학생의 \$(\d+)\\%\$이다/, c);
  const cutV = num(
    /\$(\d+)(?:\\,\\mathrm\{kg\})?\$(?:점|시간)? 이상인 학생은 두 반 전체/,
    c,
  );
  const cut = lo.indexOf(cutV);
  for (let N = 1; N <= 200; N++) {
    const up = rows
      .slice(cut)
      .reduce((s, r) => s + Number(r[1]) + Number(r[2]), 0);
    if (up * 100 !== p * 2 * N) continue;
    const known = (j: number) =>
      rows.reduce((s, r) => s + (r[j]!.startsWith("$") ? 0 : Number(r[j])), 0);
    const a = N - known(1);
    const bb = N - known(2);
    if (c.includes("$a$의 값")) return a;
    if (c.includes("$b$의 값")) return bb;
    const i = rows.findIndex((r) => r[1] === "$a$");
    expect(rows[i]![2]).toBe("$b$");
    return ((a + bb) * 100) / (2 * N);
  }
  throw new Error(`학생 수를 못 찾았다 ${b.key}`);
}

describe("M1-126 — 학생 수를 대어 본다", () => {
  it("정답", () => {
    for (const b of items("M1-126")) expect(solveHid(b), b.key).toBe(b.answer);
  });
  it("변이 — 두 반의 학생 수가 다르면 · 답이 정수 % 가 아니면 막는다", () => {
    const base = {
      form: "one",
      topic: "수학",
      A: [3, 5, 8, 6, 3],
      B: [2, 6, 9, 5, 3],
      ia: 1,
      ib: 2,
      cut: 3,
      ask: "a",
    } as const;
    expect(() => MID_P_TEST.hidFrom(base)).not.toThrow();
    expect(() => MID_P_TEST.hidFrom({ ...base, B: [2, 6, 9, 5, 4] })).toThrow(
      /학생 수가 다르다/,
    );
    expect(() =>
      MID_P_TEST.hidFrom({ ...base, ask: "b", B: [2, 5, 10, 5, 3] }),
    ).not.toThrow();
    expect(() => MID_P_TEST.hidFrom({ ...base, ia: 3 })).toThrow(/모르는 도수/);
    // 구간의 두 반 도수가 같으면 «두 반 전체의 p%» 를 한 반으로 읽어도 맞는다(r10 검토 13)
    expect(() =>
      MID_P_TEST.hidFrom({
        form: "one",
        topic: "몸무게",
        A: [2, 4, 6, 6, 2],
        B: [2, 4, 6, 4, 4],
        ia: 2,
        ib: 1,
        cut: 3,
        ask: "b",
      }),
    ).toThrow(/구간의 두 반 도수가 같다/);
  });
  it("한 반만 보고 푼 값은 정답과 다르다", () => {
    for (const b of items("M1-126")) {
      const rows = fig(b).rows as string[][];
      const c = b.body.content;
      const p = num(/전체 학생의 \$(\d+)\\%\$이다/, c);
      const cutV = num(
        /\$(\d+)(?:\\,\\mathrm\{kg\})?\$(?:점|시간)? 이상인 학생은 두 반 전체/,
        c,
      );
      const cut = rows.findIndex((r) => r[0]!.startsWith(`${cutV}\u223c`));
      const up = (j: number) =>
        rows.slice(cut).reduce((s, r) => s + Number(r[j]), 0);
      expect(up(1), b.key).not.toBe(up(2));
      // 한 반의 구간 도수가 그 반의 p% 라 읽으면 한 반 학생 수가 정답과 다르게 나온다
      const N = ((up(1) + up(2)) * 100) / (2 * p);
      expect((up(1) * 100) / p, b.key).not.toBe(N);
    }
  });
});

// ── M1-128 ── 뿔대는 뿔대 공식으로, 사각형은 좌표로

function solveCut(b: Item): number {
  const c = b.body.content;
  const cms = nums(/\$(\d+)\\,\\mathrm\{cm\}\$/g, c);
  if (c.includes("정육면체")) {
    const [a, bb, , H, , h] = cms as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    expect(H - h).toBe(a); // 뿔대의 높이 = 정육면체의 모서리
    const frus = (a / 3) * (a * a + a * bb + bb * bb);
    return a ** 3 - frus;
  }
  if (c.includes("삼각기둥")) {
    const H = cms[0]!;
    const k = num(/부피의 비가 \$1:(\d+)\$/, c);
    // 삼각뿔 = 기둥 × PD / (3H) = 기둥 / (k+1)
    const PD = (3 * H) / (k + 1);
    return c.includes("\\overline{PD}$의 길이") ? PD : H - PD;
  }
  const [w, d, h] = cms as [number, number, number];
  const quad: [number, number][] = [
    [w / 2, 0],
    [w, d / 2],
    [w / 2, d],
    [0, d / 2],
  ];
  let s = 0;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = quad[i]!;
    const [x2, y2] = quad[(i + 1) % 4]!;
    s += x1 * y2 - x2 * y1;
  }
  return ((Math.abs(s) / 2) * h) / 3;
}

describe("M1-128 — 다른 길로 구한다", () => {
  it("정답", () => {
    for (const b of items("M1-128"))
      expect(solveCut(b), b.key).toBeCloseTo(b.answer, 9);
  });
  it("변이 — 윗면의 변이 자연수가 아니면 · PD 가 기둥 밖이면 막는다", () => {
    expect(() => MID_P_TEST.cutFrom({ form: "cube", a: 6, H: 10 })).toThrow(
      /자연수가 아니다/,
    );
    expect(() =>
      MID_P_TEST.cutFrom({ form: "prism", H: 12, k: 2, ask: "PD" }),
    ).toThrow(/기둥 안/);
    // 높이를 비로 바로 나눈 값이 답이면(r10 검토 27) · 높이 3 이라 1/3 이 지워지면(19) 막는다
    expect(() =>
      MID_P_TEST.cutFrom({ form: "prism", H: 12, k: 3, ask: "AP" }),
    ).toThrow(/으로도 맞는다/);
    expect(() => MID_P_TEST.cutFrom({ form: "mid", w: 8, d: 6, h: 3 })).toThrow(
      /밑넓이에서 멈춤/,
    );
  });
});

// ── M1-129 ── 원뿔대 옆넓이는 π(R + r) × (모선의 차)

function solveCone(b: Item): number {
  const cms = nums(/\$(\d+)\\,\\mathrm\{cm\}\$/g, b.body.content);
  const [R, L1, r1, l1, R2, L2, r2, l2] = cms as number[];
  expect(R2).toBe(R);
  const side = (r: number, L: number, l: number) => (R! + r) * (L - l);
  return side(r1!, L1!, l1!) + side(r2!, L2!, l2!) + r1! * r1! + r2! * r2!;
}

describe("M1-129 — 원뿔대 공식으로", () => {
  it("정답", () => {
    for (const b of items("M1-129")) expect(solveCone(b), b.key).toBe(b.answer);
  });
  it("변이 — 잘라 낸 원뿔이 큰 원뿔과 맞지 않으면 막는다", () => {
    expect(() =>
      MID_P_TEST.coneFrom({ R: 6, up: [3, 10, 4], down: [2, 9, 3] }),
    ).toThrow(/맞지 않는다/);
  });
});

// ── M1-131 ── 면을 하나씩 — 원뿔대 면은 π(R + d) × 빗변

function solveRev(b: Item): number {
  const c = b.body.content;
  const h = num(/\\overline\{AB\}=(\d+)/, c);
  const a = num(/\\overline\{BC\}=(\d+)/, c);
  const s = num(/\\overline\{CA\}=(\d+)/, c);
  const d = c.includes("거리는")
    ? num(/직선 \$l\$까지의 거리는 \$(\d+)/, c)
    : 0;
  const R = d + a;
  return 2 * R * h + (R * R - d * d) + (R + d) * s;
}

describe("M1-131 — 면을 하나씩", () => {
  it("정답", () => {
    for (const b of items("M1-131")) expect(solveRev(b), b.key).toBe(b.answer);
  });
  it("변이 — 직각삼각형이 아니거나 O 까지의 거리가 맞지 않으면 막는다", () => {
    expect(() => MID_P_TEST.revFrom({ d: 0, a: 3, h: 4, s: 6 })).toThrow(
      /직각삼각형/,
    );
    expect(() =>
      MID_P_TEST.revFrom({ d: 3, a: 3, h: 4, s: 5, l: 4, L: 9 }),
    ).toThrow(/O 까지/);
  });
});

// ── M1-137 ── 직사각형은 실제로 돌려 본다

function rollRect(
  w: number,
  h: number,
  v: number,
  n: number,
  back = false,
): number {
  // 꼭짓점 A B C D — 반시계, AB 가 바닥
  let P: [number, number][] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  let path = 0;
  for (let j = 0; j < n; j++) {
    // 바닥(y = 0)에 닿은 꼭짓점 가운데 가장 오른쪽이 중심
    const onFloor = P.map((p, i) => ({ p, i })).filter(
      (x) => Math.abs(x.p[1]) < 1e-9,
    );
    const pivot = onFloor.reduce((m, x) =>
      back ? (x.p[0] < m.p[0] ? x : m) : x.p[0] > m.p[0] ? x : m,
    ).p;
    const r = Math.hypot(P[v]![0] - pivot[0], P[v]![1] - pivot[1]);
    path += (Math.PI / 2) * r;
    // 시계 방향(반대로면 반시계 방향) 90° 회전
    P = P.map(([x, y]) =>
      back
        ? [pivot[0] - (y - pivot[1]), pivot[1] + (x - pivot[0])]
        : [pivot[0] + (y - pivot[1]), pivot[1] - (x - pivot[0])],
    );
  }
  return path / Math.PI;
}

function solveRoll(b: Item): number {
  const c = b.body.content;
  if (c.includes("정삼각형")) {
    const a = num(/한 변의 길이가 \$(\d+)/, c);
    const one = (2 * a * 60) / 360;
    return c.includes("한 바퀴") ? 3 * one : one;
  }
  if (c.includes("직사각형")) {
    const w = num(/가로의 길이가 \$(\d+)/, c);
    const h = num(/세로의 길이가 \$(\d+)/, c);
    const d = num(/대각선의 길이가 \$(\d+)/, c);
    expect(w * w + h * h).toBe(d * d);
    const n = num(/\$(\d+)\$번 굴렸을/, c);
    const v = "ABCD".indexOf(grab(/꼭짓점 \$([ABCD])\$가 움직인/, c)[1]!);
    return rollRect(w, h, v, n);
  }
  const w = num(/레인의 폭은 모두 \$(\d+)/, c);
  const lane = num(/\$(\d+)\$번 레인의 출발선/, c);
  const bends = c.includes("한 번 지나는") ? 1 : 2;
  // 반원의 둘레 π r — 반지름 r 과 r + (lane − 1) w 의 차, 곡선마다
  return bends * (7 + (lane - 1) * w - 7);
}

describe("M1-137 — 돌려 본다", () => {
  it("정답", () => {
    for (const b of items("M1-137"))
      expect(solveRoll(b), b.key).toBeCloseTo(b.answer, 9);
  });
  it("변이 — 대각선이 맞지 않거나 답이 정수 π 가 아니면 막는다", () => {
    expect(() =>
      MID_P_TEST.rollFrom({ form: "rect", w: 4, h: 3, d: 6, v: 0, n: 4 }),
    ).toThrow(/대각선/);
    expect(() =>
      MID_P_TEST.rollFrom({ form: "rect", w: 4, h: 3, d: 5, v: 2, n: 3 }),
    ).toThrow(/정수 π/);
    // 축이 자기 자신인 차례 때문에 한 번 덜 굴려도 · 반대로 굴려도 같은 값이면 막는다(r10 검토 43 · 47)
    expect(() =>
      MID_P_TEST.rollFrom({ form: "rect", w: 4, h: 3, d: 5, v: 0, n: 4 }),
    ).toThrow(/으로도 맞는다/);
    expect(() =>
      MID_P_TEST.rollFrom({ form: "rect", w: 3, h: 4, d: 5, v: 3, n: 3 }),
    ).toThrow(/으로도 맞는다/);
  });
  it("굴린 횟수를 하나 덜 · 더 · 반대로 읽은 값은 정답과 다르다(시험이 따로 굴린다)", () => {
    for (const b of items("M1-137")) {
      const c = b.body.content;
      if (!c.includes("직사각형")) continue;
      const w = num(/가로의 길이가 \$(\d+)/, c);
      const h = num(/세로의 길이가 \$(\d+)/, c);
      const n = num(/\$(\d+)\$번 굴렸을/, c);
      const v = "ABCD".indexOf(grab(/꼭짓점 \$([ABCD])\$가 움직인/, c)[1]!);
      for (const m of [n - 1, n + 1])
        expect(rollRect(w, h, v, m), `${b.key} ${m}`).not.toBeCloseTo(
          b.answer,
          6,
        );
      // 반대로 — 왼쪽 꼭짓점을 중심으로 반시계 방향으로 굴린 값도 정답과 다르다
      expect(rollRect(w, h, v, n, true), b.key).not.toBeCloseTo(b.answer, 6);
    }
  });
});

// ── M1-139 ── 정다면체 표를 따로 두고 오일러의 관계로 검산한다

const REG = [
  { name: "정사면체", face: 3, meet: 3 },
  { name: "정육면체", face: 4, meet: 3 },
  { name: "정팔면체", face: 3, meet: 4 },
  { name: "정십이면체", face: 5, meet: 3 },
  { name: "정이십면체", face: 3, meet: 5 },
];
const countsOf = (face: number, meet: number) => {
  // 면 F 개, 모서리 E = F·face/2, 꼭짓점 V = F·face/meet, V − E + F = 2 로 F 를 찾는다
  for (let F = 4; F <= 20; F++) {
    const E = (F * face) / 2;
    const V = (F * face) / meet;
    if (Number.isInteger(E) && Number.isInteger(V) && V - E + F === 2)
      return { V, E, F };
  }
  throw new Error("없다");
};
const KO_N: Record<string, number> = {
  삼: 3,
  사: 4,
  오: 5,
  육: 6,
  칠: 7,
  팔: 8,
  구: 9,
  십: 10,
};

function solvePolyh(b: Item): number | string {
  const c = b.body.content;
  if (c.includes("<보기>")) {
    const name = grab(/^(정\S+면체)에 대한/, c)[1]!;
    const r = REG.find((x) => x.name === name)!;
    const k = countsOf(r.face, r.meet);
    const dualName = REG.find((x) => {
      const kk = countsOf(x.face, x.meet);
      return kk.V === k.F && kk.F === k.V;
    })!.name;
    const lines = c.split("\n");
    const t = [
      KO_N[grab(/ㄱ\. 면의 모양은 정(.)각형/, c)[1]!] === r.face,
      num(/ㄴ\. 한 꼭짓점에 모인 면의 개수는 \$(\d+)/, c) === r.meet,
      num(/ㄷ\. 모서리의 개수는 \$(\d+)/, c) === k.E,
      grab(/ㄹ\. .*정다면체는 (\S+)이다/, c)[1] === dualName,
    ];
    const set = JAMO.filter((_, i) => t[i]).join(", ");
    return lines
      .find((l) => MARKS.some((m) => l === `${m} ${set}`))!
      .slice(0, 1);
  }
  const ext = num(/외각의 크기[는가] \$(\d+)\^/, c);
  const n = 360 / ext;
  let s: { V: number; E: number; F: number };
  if (c.includes("정다각형이고, 각 꼭짓점에"))
    s = countsOf(n, num(/면의 개수는 \$(\d+)\$이다/, c));
  else if (c.includes("직사각형")) s = { V: 2 * n, E: 3 * n, F: n + 2 };
  else if (c.includes("삼각형이다")) s = { V: n + 1, E: 2 * n, F: n + 1 };
  else s = { V: 2 * n, E: 3 * n, F: n + 2 };
  expect(s.V - s.E + s.F).toBe(2);
  const ask = grab(/\$([vef+-]+)\$의 값/, c)[1]!;
  const val = { v: s.V, e: s.E, f: s.F };
  return [...ask.matchAll(/([+-]?)([vef])/g)].reduce(
    (acc, m) => acc + (m[1] === "-" ? -1 : 1) * val[m[2] as "v"],
    0,
  );
}

describe("M1-139 — 오일러의 관계로 검산", () => {
  it("정답", () => {
    for (const b of items("M1-139")) {
      const got = solvePolyh(b);
      if (typeof got === "string") expect(got, b.key).toBe(b.body.answer);
      else expect(got, b.key).toBe(b.answer);
    }
  });
  it("변이 — 없는 정다면체 · 거짓 문장의 값이 이름 붙은 실수가 아니면 막는다", () => {
    expect(() =>
      MID_P_TEST.pickFrom({ form: "reg", ext: 90, meet: 4, ask: "VE" }),
    ).toThrow(/그런 정다면체가 없다/);
    expect(() =>
      MID_P_TEST.regFrom({
        solid: "정육면체",
        face: 4,
        meet: 4,
        edge: 20,
        dual: "정팔면체",
        opts: ["ㄱ, ㄹ", "ㄴ, ㄷ", "ㄷ, ㄹ", "ㄱ, ㄴ, ㄷ", "ㄱ, ㄷ, ㄹ"],
      }),
    ).toThrow(/두 번 센 값/);
  });
});

// ── M1-143 ── 꼬인 위치는 선분 사이 거리로, 공간은 점을 흩뿌려 칸을 센다

function solveSpace(b: Item): number {
  const c = b.body.content;
  if (c.includes("오각기둥")) {
    // 다른 길: 반지름 3, 높이 5 인 정오각기둥을 이 시험에서 따로 세우고 허용 오차로 가린다
    const edge = grab(/모서리 \$(\w\w)\$와 꼬인/, c)[1]!;
    const face = grab(/면 \$(\w{4})\$와 수직/, c)[1]!;
    const nm = "ABCDEFGHIJ";
    const P: Record<string, number[]> = {};
    for (let i = 0; i < 5; i++) {
      const t = Math.PI / 2 + (2 * Math.PI * i) / 5;
      P[nm[i]!] = [3 * Math.cos(t), 3 * Math.sin(t), 0];
      P[nm[i + 5]!] = [3 * Math.cos(t), 3 * Math.sin(t), 5];
    }
    const E15: string[] = [];
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      E15.push(
        `${nm[i]}${nm[j]}`,
        `${nm[i + 5]}${nm[j + 5]}`,
        `${nm[i]}${nm[i + 5]}`,
      );
    }
    const F7 = ["ABCDE", "FGHIJ"];
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      F7.push(`${nm[i]}${nm[j]}${nm[j + 5]}${nm[i + 5]}`);
    }
    const sub = (a: number[], b2: number[]) => a.map((x, i) => x - b2[i]!);
    const cross = (a: number[], b2: number[]) => [
      a[1]! * b2[2]! - a[2]! * b2[1]!,
      a[2]! * b2[0]! - a[0]! * b2[2]!,
      a[0]! * b2[1]! - a[1]! * b2[0]!,
    ];
    const dot = (a: number[], b2: number[]) =>
      a.reduce((s, x, i) => s + x * b2[i]!, 0);
    const len = (a: number[]) => Math.hypot(...a);
    const dir = (e: string) => sub(P[e[1]!]!, P[e[0]!]!);
    const skew = E15.filter((e) => {
      if (e === edge) return false;
      const cr = cross(dir(edge), dir(e));
      if (len(cr) < 1e-9) return false;
      return Math.abs(dot(sub(P[e[0]!]!, P[edge[0]!]!), cr)) > 1e-9;
    }).length;
    const nrm = (f: string) =>
      cross(sub(P[f[1]!]!, P[f[0]!]!), sub(P[f[2]!]!, P[f[0]!]!));
    const perp = F7.filter(
      (f) => f !== face && Math.abs(dot(nrm(f), nrm(face))) < 1e-9,
    ).length;
    return skew + perp;
  }
  {
    if (c.includes("사각기둥")) {
      const edge = grab(/모서리 \$(\w\w)\$와 꼬인/, c)[1]!;
      const face = grab(/면 \$(\w{4})\$와 수직/, c)[1]!;
      // 다른 길: 좌표를 이 시험에서 다시 세운다(밑면 AD ∥ BC, ∠A = ∠B = 90°)
      const P: Record<string, [number, number, number]> = {
        A: [0, 0, 0],
        B: [5, 0, 0],
        C: [5, 2, 0],
        D: [0, 7, 0],
        E: [0, 0, 3],
        F: [5, 0, 3],
        G: [5, 2, 3],
        H: [0, 7, 3],
      };
      const E12 = [
        "AB",
        "BC",
        "CD",
        "DA",
        "EF",
        "FG",
        "GH",
        "HE",
        "AE",
        "BF",
        "CG",
        "DH",
      ];
      const sub = (a: number[], b2: number[]) => a.map((x, i) => x - b2[i]!);
      const cross = (a: number[], b2: number[]) => [
        a[1]! * b2[2]! - a[2]! * b2[1]!,
        a[2]! * b2[0]! - a[0]! * b2[2]!,
        a[0]! * b2[1]! - a[1]! * b2[0]!,
      ];
      const dot = (a: number[], b2: number[]) =>
        a.reduce((s, x, i) => s + x * b2[i]!, 0);
      const dir = (e: string) => sub(P[e[1]!]!, P[e[0]!]!);
      // 꼬인 위치: 네 끝점이 한 평면 위에 있지 않다
      const skew = E12.filter(
        (e) =>
          e !== edge &&
          dot(sub(P[e[0]!]!, P[edge[0]!]!), cross(dir(edge), dir(e))) !== 0,
      ).length;
      const nrm = (f: string) =>
        cross(sub(P[f[1]!]!, P[f[0]!]!), sub(P[f[2]!]!, P[f[0]!]!));
      const F6 = ["ABCD", "EFGH", "ABFE", "BCGF", "CDHG", "DAEH"];
      const perp = F6.filter(
        (f) => f !== face && dot(nrm(f), nrm(face)) === 0,
      ).length;
      return skew + perp;
    }
  }
  const k = num(/서로 평행한 평면 \$(\d+)\$개/, c);
  const planes: ((p: number[]) => number)[] = [];
  for (let i = 0; i < k; i++) planes.push((p) => p[2]! - i);
  if (c.includes("서로 수직으로 만나는 평면 $2$개"))
    planes.push(
      (p) => p[0]!,
      (p) => p[1]!,
    );
  else if (c.includes("모두 수직이고 서로 평행한 평면 $2$개"))
    planes.push(
      (p) => p[0]!,
      (p) => p[0]! - 1,
    );
  else {
    expect(c).toContain("모두 수직인 평면 $1$개");
    planes.push((p) => p[0]!);
  }
  const cells = new Set<string>();
  for (let x = -3.25; x <= 4; x += 0.5)
    for (let y = -3.25; y <= 4; y += 0.5)
      for (let z = -3.25; z <= k + 3; z += 0.5)
        cells.add(planes.map((f) => (f([x, y, z]) > 0 ? 1 : 0)).join(""));
  return cells.size;
}

describe("M1-143 — 다시 세운 좌표 · 흩뿌린 점", () => {
  it("정답", () => {
    for (const b of items("M1-143"))
      expect(solveSpace(b), b.key).toBe(b.answer);
  });
  it("변이 — 연장하면 만나는 모서리가 없는 모서리는 막는다", () => {
    expect(() =>
      MID_P_TEST.spaceFrom({
        form: "skew",
        w: 4,
        c: 3,
        d: 6,
        h: 5,
        edge: "BF",
        face: "ABCD",
      }),
    ).toThrow(/연장하면 만나는 모서리가 없다/);
  });
});

// ── M1-144 ── 조각마다 꼭짓점과 면을 세어 오일러의 관계로 모서리를 얻는다

function solveSlice(b: Item): number {
  const c = b.body.content;
  const at = grab(/세 점 \$([A-H])\$, \$P\$, \$Q\$/, c)[1]!;
  const C: Record<string, number[]> = {
    A: [0, 0, 0],
    B: [1, 0, 0],
    C: [1, 1, 0],
    D: [0, 1, 0],
    E: [0, 0, 1],
    F: [1, 0, 1],
    G: [1, 1, 1],
    H: [0, 1, 1],
  };
  const pt = (name: string) => {
    const m = grab(
      new RegExp(
        `점 \\$${name}\\$는 모서리 \\$([A-H])([A-H])\\$ 위에 있고 .*?=(\\d+):(\\d+)\\$`,
      ),
      c,
    );
    const [, x, y, p, q] = m;
    const t = Number(p) / (Number(p) + Number(q));
    return C[x!]!.map((v, i) => v + (C[y!]![i]! - v) * t);
  };
  const V0 = C[at]!;
  const sub = (a: number[], b2: number[]) => a.map((x, i) => x - b2[i]!);
  const u = sub(pt("P"), V0);
  const w = sub(pt("Q"), V0);
  const n = [
    u[1]! * w[2]! - u[2]! * w[1]!,
    u[2]! * w[0]! - u[0]! * w[2]!,
    u[0]! * w[1]! - u[1]! * w[0]!,
  ];
  const s = (k: string) => {
    const v = sub(C[k]!, V0).reduce((acc, x, i) => acc + x * n[i]!, 0);
    return Math.abs(v) < 1e-9 ? 0 : Math.sign(v);
  };
  const EDGES = [
    "AB",
    "BC",
    "CD",
    "DA",
    "EF",
    "FG",
    "GH",
    "HE",
    "AE",
    "BF",
    "CG",
    "DH",
  ];
  const FACES = ["ABCD", "EFGH", "ABFE", "BCGF", "CDHG", "DAEH"];
  const cutPts =
    Object.keys(C).filter((k) => s(k) === 0).length +
    EDGES.filter((e) => s(e[0]!) * s(e[1]!) < 0).length;
  let total = 0;
  for (const sg of [1, -1]) {
    const V = Object.keys(C).filter((k) => s(k) === sg).length + cutPts;
    const F = FACES.filter((f) => [...f].some((k) => s(k) === sg)).length + 1;
    total += V + F - 2;
  }
  return total;
}

describe("M1-144 — 오일러의 관계로 모서리", () => {
  it("정답", () => {
    for (const b of items("M1-144"))
      expect(solveSlice(b), b.key).toBe(b.answer);
  });
  it("변이 — 평면이 정육면체를 가르지 않으면 · 분점이 격자점이 아니면 막는다", () => {
    expect(() =>
      MID_P_TEST.sliceFrom({
        at: "A",
        P: { edge: "AB", p: 1, q: 1 },
        Q: { edge: "AD", p: 1, q: 1 },
      }),
    ).toThrow(/가르지 않는다|한 직선/);
    expect(() =>
      MID_P_TEST.sliceFrom({
        at: "E",
        P: { edge: "AB", p: 1, q: 4 },
        Q: { edge: "AD", p: 1, q: 2 },
      }),
    ).toThrow(/격자점/);
  });
});

// ── r10 검토 — 풀지 않고 정답이 남는 자리를 막는다 ──

describe("midP — 보기의 짜임 · 정답의 자리", () => {
  /** <보기> 문항의 보기 다섯을 고른 문장 수로 적은 짜임과 정답 번호 */
  const shapes = (id: Id) =>
    items(id)
      .filter((b) => b.body.content.includes("<보기>"))
      .map((b) => {
        const opts = b.body.content
          .split("\n")
          .filter((l) => MARKS.some((m) => l.startsWith(`${m} `)))
          .map((l) => l.slice(2).split(", ").filter(Boolean));
        const at = MARKS.indexOf(b.body.answer);
        return {
          key: b.key,
          sig: opts.map((o) => o.length).join(","),
          at,
          size: opts[at]!.length,
          picked: opts[at]!,
          stmts: b.body.content
            .split("\n")
            .filter((l) => /^[ㄱㄴㄷㄹ]\. /.test(l)),
        };
      });
  it.each(["M1-124", "M1-139"] as Id[])(
    "%s — 같은 짜임이 늘 같은 번호의 정답이 되지 않는다",
    (id) => {
      const list = shapes(id);
      expect(list.length).toBeGreaterThan(3);
      const bySig = new Map<string, Set<number>>();
      for (const s of list) {
        const set = bySig.get(s.sig) ?? new Set<number>();
        set.add(s.at);
        bySig.set(s.sig, set);
      }
      for (const [sig, ats] of bySig) {
        const n = list.filter((s) => s.sig === sig).length;
        if (n >= 2) expect(ats.size, `${id} ${sig}`).toBeGreaterThan(1);
      }
    },
  );
  it.each(["M1-124", "M1-139"] as Id[])(
    "%s — 정답 조합의 크기와 번호가 한쪽으로 몰리지 않는다",
    (id) => {
      const list = shapes(id);
      const sizes = new Set(list.map((s) => s.size));
      expect(sizes.size, id).toBeGreaterThanOrEqual(2);
      const ats = list.map((s) => s.at);
      const most = Math.max(
        ...MARKS.map((_, i) => ats.filter((a) => a === i).length),
      );
      expect(most / list.length, id).toBeLessThanOrEqual(0.5);
    },
  );
  it.each(["M1-124", "M1-139"] as Id[])(
    "%s — 늘 참이거나 늘 거짓인 문장 자리가 없다",
    (id) => {
      const list = shapes(id);
      for (const j of JAMO) {
        const t = list.map((s) => s.picked.includes(j));
        expect(new Set(t).size, `${id} ${j}`).toBe(2);
      }
    },
  );
  it.each(IDS)(
    "%s — 수 보기에서 정답의 크기 순위가 하나로 굳지 않는다",
    (id) => {
      const ranks: number[] = [];
      for (const b of CATALOGS[id].built()) {
        const ds = b.body.distractors ?? [];
        if (ds.length !== 4) continue;
        const all = [b.body.answer, ...ds].map((t) => valueOf(id, t));
        const ans = all[0]!;
        ranks.push(all.filter((v) => v < ans - 1e-9).length);
      }
      if (ranks.length >= 3)
        expect(new Set(ranks).size, `${id} ${ranks}`).toBeGreaterThan(1);
    },
  );
});
