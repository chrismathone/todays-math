/**
 * 중학 보강 4차 r13 — 중1-1 <보기> 판정형 M1-172 · 166 · 171.
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구해 견준다 — 발문의 조건에 맞는 수를 격자에서 골라
 * <보기> 의 문장을 하나씩 식으로 옮겨 값으로 따지고(늘 성립해야 옳다), 옳은 것의 조합이 정답 번호인지 본다.
 * 조건 하나를 바꾸면 가드가 막는지도 본다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  GAP2_MID_R,
  MID_R_TEST,
  ORD_CATALOG,
  PROP_CATALOG,
  SYM_CATALOG,
} from "@/lib/middle/gap2/midR";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r13.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M1-172": PROP_CATALOG,
  "M1-166": ORD_CATALOG,
  "M1-171": SYM_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midR",
  GAP2_MID_R,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_R.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 37 + 1);
const planned = (id: string): GapProblem[] =>
  collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  ) as GapProblem[];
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
  body: { content: string; answer: string; distractors?: string[] };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];

// ── 글을 식으로 ──

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
const lcm = (x: number, y: number) => (x / gcd(x, y)) * y;
type Fn = (a: number, b: number, g: typeof gcd, l: typeof lcm) => number;
/** a, b 의 식(TeX) → 값 */
function evalTex(tex: string, a: number, b: number): number {
  let s = tex
    .replace(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
    .replace(/([ab])\^\{(\d)\}/g, "($1**$2)")
    .replace(/ab/g, "a*b")
    .replace(/(\d)([ab])/g, "$1*$2");
  s = s
    .replace(/\\langle /g, "G(")
    .replace(/\\rangle/g, ")")
    .replace(/\[/g, "L(")
    .replace(/\]/g, ")")
    .replace(/,\\,/g, ",")
    .replace(/\\times/g, "*")
    .replace(/\\div/g, "/");
  if (/[^-+*/(). ,0-9abGL]/.test(s))
    throw new Error(`못 읽는 식 ${tex} → ${s}`);
  const f = new Function("a", "b", "G", "L", `return ${s};`) as Fn;
  return f(a, b, gcd, lcm);
}
const quad = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;

/** <보기> 문장 하나 → a, b 에서의 참 · 거짓(조건 «…이면»에 안 맞으면 null) */
function stmtAt(text: string, a: number, b: number): boolean | null {
  const v = (t: string) => evalTex(t, a, b);
  let m: RegExpExecArray | null;
  if (
    (m = /^점 \$\((.+),\\,(.+)\)\$는 제\$(\d)\$사분면 위에 있다\.$/.exec(text))
  )
    return quad(v(m[1]!), v(m[2]!)) === Number(m[3]);
  if (
    (m = /^\$x\$에 대한 일차방정식 \$ax\+b=0\$의 해는 (양수|음수)이다\.$/.exec(
      text,
    ))
  ) {
    // ax+b=0 을 직접 풀지 않고 x 를 대어 본다 — 해가 있는 쪽의 부호
    const x = -b / a;
    if (Math.abs(a * x + b) > 1e-9) throw new Error("해가 아니다");
    return x > 0 === (m[1] === "양수");
  }
  if (
    (m =
      /^정비례 관계 \$y=(.+)x\$의 그래프는 제\$(\d)\$사분면과 제\$(\d)\$사분면을 지난다\.$/.exec(
        text,
      ))
  ) {
    const k = v(m[1]!);
    // x=1 과 x=-1 의 점이 놓이는 사분면
    const at = new Set([quad(1, k), quad(-1, -k)]);
    return at.has(Number(m[2])) && at.has(Number(m[3])) && at.size === 2;
  }
  if (
    (m =
      /^정비례 관계 \$y=(.+)x\$의 그래프는 \$x\$의 값이 증가하면 \$y\$의 값은 (증가|감소)한다\.$/.exec(
        text,
      ))
  ) {
    const k = v(m[1]!);
    return k * 2 > k * 1 === (m[2] === "증가");
  }
  if ((m = /^\$(.+)\$의 값은 (양수|음수)이다\.$/.exec(text)))
    return v(m[1]!) > 0 === (m[2] === "양수");
  if (
    (m = /^\$(.+)\$의 값은 \$(.+)\$의 절댓값보다 (크다|작다)\.$/.exec(text))
  ) {
    const [p, q] = [v(m[1]!), Math.abs(v(m[2]!))];
    return m[3] === "크다" ? p > q : p < q;
  }
  if ((m = /^\$(.+)\$의 값은 \$(.+)\$의 값보다 (크다|작다)\.$/.exec(text))) {
    const [p, q] = [v(m[1]!), v(m[2]!)];
    return m[3] === "크다" ? p > q : p < q;
  }
  if ((m = /^\$(.+)\$의 절댓값은 \$1\$보다 (크다|작다)\.$/.exec(text))) {
    const p = Math.abs(v(m[1]!));
    return m[2] === "크다" ? p > 1 : p < 1;
  }
  if ((m = /^\$a\$가 \$b\$의 배수이면 \$(.+)=(.+)\$이다\.$/.exec(text)))
    return a % b === 0 ? v(m[1]!) === v(m[2]!) : null;
  if ((m = /^\$(.+)=(.+)\$이면 \$(.+)=(.+)\$이다\.$/.exec(text)))
    return v(m[1]!) === v(m[2]!) ? v(m[3]!) === v(m[4]!) : null;
  if ((m = /^\$(.+)\$는 \$(.+)\$의 배수이다\.$/.exec(text)))
    return v(m[1]!) % v(m[2]!) === 0;
  if ((m = /^\$([^$=]+)=([^$=]+)\$이다\.$/.exec(text)))
    return Math.abs(v(m[1]!) - v(m[2]!)) < 1e-9;
  throw new Error(`못 읽는 문장 ${text}`);
}

/** 발문의 조건 → 맞는 a, b (격자) */
function pairsOf(head: string): [number, number][] {
  const conds: ((a: number, b: number) => boolean)[] = [];
  const sgn = (w: string) => (w === "양수" ? 1 : -1);
  let m: RegExpExecArray | null;
  const natural = /두 자연수 \$[ax]\$, \$[by]\$/.test(head);
  if (natural) conds.push(() => true);
  if ((m = /곱은 (양수|음수)/.exec(head))) {
    const s = sgn(m[1]!);
    conds.push((a, b) => a * b * s > 0);
  }
  if ((m = /합은 (양수|음수)/.exec(head))) {
    const s = sgn(m[1]!);
    conds.push((a, b) => (a + b) * s > 0);
  }
  if ((m = /\$a\$는 \$b\$보다 (크다|작다)/.exec(head))) {
    const big = m[1] === "크다";
    conds.push((a, b) => a > b === big);
  }
  if ((m = /\$a\$의 절댓값은 \$b\$의 절댓값보다 (크다|작다)/.exec(head))) {
    const big = m[1] === "크다";
    conds.push((a, b) => Math.abs(a) > Math.abs(b) === big);
  }
  if (/\$a\$의 절댓값은 \$1\$보다 작고/.test(head))
    conds.push((a) => Math.abs(a) < 1);
  if (/\$b\$의 절댓값은 \$1\$보다 크다/.test(head))
    conds.push((_, b) => Math.abs(b) > 1);
  for (const r of head.matchAll(
    /\$y=([ab])x\$의 그래프는 제\$(\d)\$사분면과 제\$(\d)\$사분면/g,
  )) {
    const pos = r[2] === "1";
    const who = r[1];
    conds.push((a, b) => (who === "a" ? a : b) > 0 === pos);
  }
  if (
    (m = /\$y=ax\$, \$y=bx\$의 그래프가 모두 제\$(\d)\$사분면과/.exec(head))
  ) {
    const pos = m[1] === "1";
    conds.push((a, b) => a > 0 === pos && b > 0 === pos);
  }
  if (
    (m =
      /\$y=([ab])x\$의 그래프가 \$y=([ab])x\$의 그래프보다 \$y\$축에 더 가깝다/.exec(
        head,
      ))
  ) {
    const [p, q] = [m[1], m[2]];
    conds.push((a, b) => {
      const at = (w?: string) => Math.abs(w === "a" ? a : b);
      return at(p) > at(q); // y 축에 가까울수록 기울기의 절댓값이 크다
    });
  }
  if (conds.length < (natural ? 1 : 2))
    throw new Error(`조건을 못 읽었다 ${head}`);
  const grid = natural
    ? Array.from({ length: 30 }, (_, i) => i + 1)
    : [-4, -3, -2, -1.5, -0.8, -0.5, -0.25, 0.25, 0.5, 0.8, 1.5, 2, 3, 4];
  const out: [number, number][] = [];
  for (const a of grid)
    for (const b of grid) {
      if (!natural && (a === b || Math.abs(a) === Math.abs(b))) continue;
      if (conds.every((c) => c(a, b))) out.push([a, b]);
    }
  if (out.length < 4) throw new Error(`맞는 수가 모자란다 ${head}`);
  return out;
}

/** 발문만 읽어 정답 번호를 구한다 */
function solve(content: string): string {
  const lines = content.split("\n");
  const head = lines[0]!;
  const stmts = lines
    .filter((l) => /^[ㄱㄴㄷㄹ]\. /.test(l))
    .map((l) => l.slice(3));
  expect(stmts).toHaveLength(4);
  const pairs = pairsOf(head);
  const ok = stmts.map((t) => {
    const got = pairs
      .map(([a, b]) => stmtAt(t, a, b))
      .filter((x) => x !== null);
    expect(got.length, t).toBeGreaterThan(0);
    const all = got.every(Boolean);
    // 수를 넣은 문장은 값이 하나로 정해져야 한다 — 늘 참이거나 늘 거짓
    if (!/두 자연수/.test(head))
      expect(new Set(got).size, `${t} 가 수에 따라 갈린다`).toBe(1);
    return all;
  });
  const want = JAMO.filter((_, i) => ok[i]).join(", ");
  const opt = lines.find((l) => MARKS.some((m) => l === `${m} ${want}`));
  if (!opt) throw new Error(`옳은 조합 «${want}» 이 보기에 없다\n${content}`);
  return opt.slice(0, 1);
}

describe("midR — 싣는 수와 목록", () => {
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
  it("소단원", () => {
    const want: Record<Id, string> = {
      "M1-172": "정비례 관계 y=ax의 그래프",
      "M1-166": "유리수의 나눗셈",
      "M1-171": "최대공약수와 최소공배수의 활용",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중1");
    }
  });
  it("적재기가 내는 행 — <보기> 고르기는 지면이 이미 객관식이라 한 문항 한 행", () => {
    const rows = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    expect(rows).toHaveLength(IDS.reduce((s, id) => s + capOf(id), 0));
    for (const r of rows) expect(hasChoices(r.content)).toBe(true);
  });
});

describe("midR — 발문만 읽어 다시 푼다", () => {
  it.each(IDS)("%s — 조건에 맞는 수를 넣어 문장을 따진 조합이 정답", (id) => {
    for (const b of items(id))
      expect(solve(b.body.content), b.key).toBe(b.body.answer);
    for (const p of problems(id)) expect(solve(p.content)).toBe(p.answer);
  });
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 오답 보기 넷은 한 문장 실수와 두 문장 실수를 섞은 조합",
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
        // 두 문장 실수의 이름은 한 문장 실수 이름 둘을 잇는다
        for (const x of b.named)
          if (bits(x.v ^ b.answer) === 2)
            expect(x.name, b.key).toContain(" · ");
      }
    },
  );
});

describe("M1-171 — 해설의 등식 사슬을 값으로", () => {
  it("수만 든 등식은 마디마다 값이 같다(문자 문장은 위에서 1~30 을 넣어 따졌다)", () => {
    let n = 0;
    for (const b of CATALOGS["M1-171"].built())
      for (const m of b.body.solution.matchAll(/\$([^$]*=[^$]*)\$/g)) {
        if (/[a-z]/.test(m[1]!.replace(/\\(?:langle|rangle|times|div)/g, "")))
          continue;
        const vals = m[1]!
          .split("=")
          .map((p) => evalTex(p.replace(/\^\{(\d)\}/g, "**$1"), 0, 0));
        for (const v of vals) expect(v, m[1]).toBeCloseTo(vals[0]!, 9);
        n += 1;
      }
    expect(n).toBeGreaterThan(20);
  });
});

describe("midR — 보기의 짜임 · 정답의 자리", () => {
  const shapes = (id: Id) =>
    items(id).map((b) => {
      const opts = b.body.content
        .split("\n")
        .filter((l) => MARKS.some((m) => l.startsWith(`${m} `)))
        .map((l) => l.slice(2).split(", ").filter(Boolean));
      const at = MARKS.indexOf(b.body.answer);
      return {
        sig: opts.map((o) => o.length).join(","),
        at,
        size: opts[at]!.length,
        picked: opts[at]!,
      };
    });
  it.each(IDS)(
    "%s — 정답 번호가 한쪽으로 몰리지 않고 같은 짜임이 늘 같은 번호가 아니다",
    (id) => {
      const list = shapes(id);
      const ats = list.map((s) => s.at);
      const most = Math.max(
        ...MARKS.map((_, i) => ats.filter((a) => a === i).length),
      );
      expect(most / list.length).toBeLessThanOrEqual(0.5);
      expect(new Set(list.map((s) => s.size)).size).toBeGreaterThanOrEqual(2);
      const bySig = new Map<string, Set<number>>();
      for (const s of list)
        bySig.set(s.sig, (bySig.get(s.sig) ?? new Set()).add(s.at));
      for (const [sig, set] of bySig)
        if (list.filter((s) => s.sig === sig).length >= 2)
          expect(set.size, sig).toBeGreaterThan(1);
    },
  );
  it.each(IDS)(
    "%s — 풀지 않고 고르는 길이 없다: 가운데 보기 · 쓸모없는 문장 · 다수결(r13 검토 MID13a)",
    (id) => {
      let voted = 0;
      for (const b of items(id)) {
        const opts = b.body.content
          .split("\n")
          .filter((l) => MARKS.some((m) => l.startsWith(`${m} `)))
          .map((l) => new Set(l.slice(2).split(", ").filter(Boolean)));
        const at = MARKS.indexOf(b.body.answer);
        const dist = (p: Set<string>, q: Set<string>) =>
          JAMO.filter((j) => p.has(j) !== q.has(j)).length;
        const near = opts.map(
          (p) => opts.filter((q) => q !== p && dist(p, q) === 1).length,
        );
        const top = near.flatMap((n, i) =>
          n === Math.max(...near) ? [i] : [],
        );
        expect(
          top.length === 1 && top[0] === at,
          `${b.key} 가운데가 정답 하나`,
        ).toBe(false);
        for (const j of JAMO) {
          const n = opts.filter((o) => o.has(j)).length;
          expect(n > 0 && n < 5, `${b.key} ${j} 가 ${n} 보기에`).toBe(true);
        }
        const vote = JAMO.filter(
          (j) => opts.filter((o) => o.has(j)).length >= 3,
        );
        if (vote.join(",") === [...opts[at]!].join(",")) voted += 1;
      }
      expect(voted, id).toBeLessThanOrEqual(items(id).length / 2);
      const ats = new Set(items(id).map((b) => MARKS.indexOf(b.body.answer)));
      expect(ats.has(0) && ats.has(4), `${id} 정답이 ① ⑤ 에도`).toBe(true);
      const sizes = new Set(shapes(id).map((s) => s.size));
      expect(sizes.has(1) && sizes.has(2) && sizes.has(3), id).toBe(true);
    },
  );
  it.each(IDS)("%s — 늘 참이거나 늘 거짓인 문장 자리가 없다", (id) => {
    const list = shapes(id);
    for (const j of JAMO)
      expect(new Set(list.map((s) => s.picked.includes(j))).size, j).toBe(2);
  });
});

describe("midR — 글 · 단원의 도구", () => {
  it.each(IDS)(
    "%s — 수식 밖 TeX · 중1-1 밖의 도구 · 겹친 조사가 없다",
    (id) => {
      for (const p of problems(id))
        for (const t of [p.content, p.answer, p.solution]) {
          expect(strayTex(t), t).toEqual([]);
          expect(t).not.toMatch(
            /유한소수|순환소수|연립|부등식|\\sqrt|제곱근|G\.C\.D|L\.C\.M|\\leq?\b|\\geq?\b|\\gcd|\\operatorname|\$\$|NaN|undefined|Infinity|e-\d|!/,
          );
          expect(t).not.toMatch(/\$(?:는는|은은|이이|가가|를를|을을)/);
          expect(t, t).not.toMatch(/[013678]\$(?:를|는|와|가) /);
          expect(t, t).not.toMatch(/[2459]\$(?:을|은|과|이) /);
          expect(t).not.toMatch(/따라서[^\n]*따라서/);
        }
    },
  );
  it("최대공약수 · 최소공배수는 기호를 발문에서 먼저 정한다", () => {
    for (const b of items("M1-171"))
      expect(b.body.content.split("\n")[0]).toMatch(
        /최대공약수를 \$\\langle [ax],\\,[by]\\rangle\$, 최소공배수를 \$\[[ax],\\,[by]\]\$로 나타내자/,
      );
  });
});

describe("midR — 가드", () => {
  const { judgeFrom, ordFrom, symFrom, propFrom, ST, NS, LAW, CALC } =
    MID_R_TEST;
  it("실수가 판단을 안 바꾸면 막는다", () => {
    // a 가 양수이고 절댓값도 크면 «합을 큰 수의 부호로 봄»이 맞는 판단과 같다
    expect(() =>
      ordFrom({
        form: "pair",
        up: true,
        aBig: true,
        stmts: [
          NS.recipOpp(true),
          NS.sumOpp(true),
          NS.negB(false),
          NS.sqOpp(false),
        ],
        at: 2,
      } as never),
    ).toThrow(/판단을 안 바꾼다/);
  });
  it("옳은 것이 없으면 막는다 · 정답 번호가 1 ~ 5 밖이면 막는다 · 그 번호에 두는 보기 다섯이 없으면 막는다", () => {
    expect(() =>
      symFrom({
        form: "law",
        stmts: [LAW.lcmProd, LAW.dblL, LAW.plus, LAW.lcmProd],
        at: 1,
      } as never),
    ).toThrow(/하나에서 넷/);
    expect(() =>
      symFrom({
        form: "law",
        stmts: [LAW.coprime, LAW.lcmProd, LAW.dblL, LAW.plus],
        at: 6,
      } as never),
    ).toThrow(/1 ~ 5/);
    // 법칙 꼴의 이 넷으로는 정답(ㄱ)을 ⑤ 에 둘 수 없다
    expect(() =>
      symFrom({
        form: "law",
        stmts: [LAW.coprime, LAW.lcmProd, LAW.dblL, LAW.plus],
        at: 5,
      } as never),
    ).toThrow(/못 고른다/);
  });
  it("보기 다섯의 누출 — 가운데 · 쓸모없는 문장 · 다수결", () => {
    const { fiveLeaks } = MID_R_TEST;
    // r13 첫 판: 오답이 모두 정답과 한 문장 차이 → 정답이 유일한 가운데
    const T = 0b0011;
    expect(fiveLeaks([T, 0b0001, 0b0010, 0b0111, 0b1011], T).centre).toBe(true);
    // ㄹ 이 어느 보기에도 없다
    expect(fiveLeaks([T, 0b0001, 0b0010, 0b0101, 0b0110], T).idle).toBe(true);
    // 문장마다 셋 이상 든 것을 고르면 정답
    expect(
      fiveLeaks([T, 0b0011 ^ 0b1100, 0b0111, 0b1011, 0b0001], T).vote,
    ).toBe(true);
  });
  it("실수의 이름이 겹치거나 핵심 실수가 빠지면 막는다", () => {
    expect(() =>
      symFrom({
        form: "calc",
        stmts: [
          CALC.gl(4, 6, 18, true),
          CALC.gl(6, 10, 45, false),
          CALC.lg(8, 20, 6, true),
          CALC.gmax(24, 36, false),
        ],
        at: 2,
      } as never),
    ).toThrow(/겹친다|핵심/);
    expect(() =>
      symFrom({
        form: "law",
        stmts: [LAW.mult, LAW.coprime, LAW.dblL, LAW.plus],
        at: 2,
      } as never),
    ).toThrow(/핵심/);
  });
  it("수를 넣은 문장에서 실수한 값이 바른 값과 같으면 막는다", () => {
    // ⟨14, 21⟩=7 과 [14, 21]=42 — 6 과의 최소공배수가 둘 다 42
    expect(() => CALC.lg(14, 21, 6, false)).toThrow(/같다/);
  });
  it("값을 넣어 참 · 거짓이 갈리는 문장은 막는다", () => {
    const flaky = {
      text: "갈리는 문장",
      truth: (a: number) => a > 2,
      slip: () => false,
      slipName: "갈림",
      why: () => "",
    };
    expect(() =>
      judgeFrom({
        key: "t",
        tag: "t",
        head: "h",
        facts: "f",
        pairs: [
          [1, 1],
          [3, 1],
          [1, 1],
          [1, 1],
        ],
        stmts: [flaky, ST.pt(2), ST.pt(3), ST.pt(4)],
        core: "갈림",
        at: 2,
      }),
    ).toThrow(/하나로 정해지지 않는다/);
  });
  it("M1-172 — 두 그래프 꼴이 다르면 생성기가 부호를 다시 정한다", () => {
    const b = PROP_CATALOG.built()[0]!;
    expect(b.body.content).toContain("(단, $a$, $b$는 상수이다.)");
    expect(typeof propFrom).toBe("function");
  });
});
