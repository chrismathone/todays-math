/**
 * 중학 보강 4차 2차 — 중3-1 대수 첫 묶음 M3-122 ~ M3-127.
 *
 * 정답은 **발문의 글자만** 읽어(`latexValue`) 미지수를 넓게 대 보며 따로 구해 견준다 — 만든 코드의 변수는 쓰지 않는다.
 * 총괄 규칙(msg_a1bc99e5f5fa): 꼴마다 6 · 유형마다 12 · «판별식» · 근과 계수의 관계를 쓰지 않는다 ·
 * 답이 하나면 «모든 값의 합»으로 묻지 않는다 · 핵심 실수로도 맞는 문항은 없다.
 */
import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import {
  DISC_CATALOG,
  EXPAND_CATALOG,
  GAP2_MID_G,
  HIDDEN_CATALOG,
  MAKE_EQ_CATALOG,
  ROOT_CATALOG,
  SQUARE_CATALOG,
} from "@/lib/middle/gap2/midG";
import { generateMiddleProblem } from "@/lib/middle/generate";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225-r2.json";
import pass from "../fixtures/gapRound2aPass.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const IDS = [
  "M3-122",
  "M3-123",
  "M3-124",
  "M3-125",
  "M3-126",
  "M3-127",
] as const;
const CAP = 12;
describeGapPages(
  "midG",
  GAP2_MID_G,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAP * 0.8)])),
);

const CATALOGS = {
  "M3-122": EXPAND_CATALOG,
  "M3-123": SQUARE_CATALOG,
  "M3-124": HIDDEN_CATALOG,
  "M3-125": ROOT_CATALOG,
  "M3-126": DISC_CATALOG,
  "M3-127": MAKE_EQ_CATALOG,
} as const;

const entryOf = (id: string) => {
  const e = GAP2_MID_G.find((x) => x.rpmType === id);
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
const bare = (t: string) => t.trim().replace(/^\$|\$$/g, "");
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const value = (t: string) => latexValue(bare(t));
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
/** 보기 줄 «① $…$» */
const choices = (content: string) =>
  content
    .split("\n")
    .filter((l) => MARKS.some((m) => l.startsWith(m)))
    .map((l) => /\$([^$]+)\$/.exec(l)![1]!);
/** 이차식 f 의 계수 [이차, 일차, 상수] — x 에 −1, 0, 1 을 넣어 읽는다. */
function coefs(f: (x: number) => number): [number, number, number] {
  const c = f(0);
  const p = f(1);
  const m = f(-1);
  return [(p + m) / 2 - c, (p - m) / 2, c];
}
/** 실근(중근은 하나) */
function realRoots([A, B, C]: readonly number[]): number[] {
  if (Math.abs(A!) < 1e-12) return Math.abs(B!) < 1e-12 ? [] : [-C! / B!];
  const D = B! * B! - 4 * A! * C!;
  if (D < -1e-9) return [];
  if (Math.abs(D) < 1e-9) return [-B! / (2 * A!)];
  return [(-B! + Math.sqrt(D)) / (2 * A!), (-B! - Math.sqrt(D)) / (2 * A!)];
}
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const answerOf = (p: GapProblem) => value(p.answer);
const distractorValues = (p: GapProblem) =>
  (p.distractors ?? []).map((d) => value(d));
/** 보기의 정답 — 객관식이면 고른 줄의 값 */
const markedChoice = (p: GapProblem) =>
  choices(p.content)[MARKS.indexOf(p.answer.trim())]!;
/** 검토 번호(적재기 차례)마다 출력의 지문 — 발문 · 답 · 보기 · 해설 · 난도 */
const printOf = (p: GapProblem) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        p.content,
        p.answer,
        p.distractors ?? null,
        p.solution,
        p.difficulty,
      ]),
    )
    .digest("hex")
    .slice(0, 24);
const PASS: Record<string, string> = pass;

describe("midG — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 유형 12 · 적재기가 목록을 모두 모은다",
    (id) => {
      const cat = CATALOGS[id].catalog();
      expect(
        Object.values(cat.short).every((n) => n === 0),
        JSON.stringify(cat.short),
      ).toBe(true);
      expect(cat.items).toHaveLength(CAP);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(targetOf(id).variants).toBe(CAP);
      expect(planned(id)).toHaveLength(CAP);
      expect(
        new Set(problems(id).map((p) => p.content)).size,
      ).toBeLessThanOrEqual(CAP);
    },
  );
});

describe("midG — 이름 붙은 실수(fix-mid2a)", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 보기는 이름 붙은 실수에서만 나온다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        for (const d of b.body.distractors ?? []) {
          const v = value(d);
          expect(
            b.named.some((x) => near(x.v, v)),
            `${b.key} 까닭 없는 보기 ${d}`,
          ).toBe(true);
        }
      }
    },
  );
  it("적재기가 내는 행 — 오답이 넷이 안 되는 문항은 객관식 행이 없고, 나머지 객관식 보기는 이름 붙은 실수의 값뿐", () => {
    const rows = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    const mcq = rows.filter((r) => hasChoices(r.content));
    let shortOnly = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        if (hasChoices(b.body.content)) continue; // 생성기가 지은 객관식은 그대로 나간다
        const stem = b.body.content;
        const derived = mcq.filter((r) => r.content.startsWith(`${stem}\n`));
        const ds = b.body.distractors ?? [];
        if (ds.length < 4) {
          shortOnly += 1;
          expect(derived, `${b.key} 객관식이 나간다`).toEqual([]);
          continue;
        }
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
    expect(shortOnly).toBe(4); // 44 · 52 · 53 · 56
    expect(rows).toHaveLength(128);
  });
  it("검토를 통과한 번호는 글자까지 그대로다", () => {
    const got: Record<string, string> = {};
    let no = 0;
    for (const id of IDS)
      for (const p of planned(id)) {
        no += 1;
        if (no in PASS) got[no] = printOf(p);
      }
    expect(got).toEqual(PASS);
  });
});

describe("midG — 글", () => {
  it.each(IDS)("%s — 수식 밖 TeX · «판별식» · 근과 계수의 관계 없음", (id) => {
    for (const p of problems(id))
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ]) {
        expect(strayTex(t), t).toEqual([]);
        expect(t).not.toMatch(/판별식|근과 계수|두 근의 합|두 근의 곱/);
      }
  });
  it.each(IDS)(
    "%s — 정답이 오답과 겹치지 않고, 오답은 정답의 다섯 배(또는 60)를 넘지 않는다",
    (id) => {
      for (const p of problems(id)) {
        if (!p.distractors) continue;
        const a = answerOf(p);
        const ds = distractorValues(p);
        expect(
          ds.some((d) => near(d, a)),
          p.content,
        ).toBe(false);
        for (const d of ds)
          expect(Math.abs(d), p.content).toBeLessThanOrEqual(
            Math.max(60, 5 * Math.abs(a)) + 1e-9,
          );
      }
    },
  );
  it.each(IDS)("%s — «모든 수의 합»은 답이 둘 이상일 때만", (id) => {
    for (const p of planned(id))
      if (p.content.includes("모든 수의 합"))
        expect(p.solution, p.content).toMatch(/또는/);
  });
});

// ── M3-122 ──

describe("M3-122 · 완전제곱식의 전개와 부호 조건", () => {
  const read = (p: GapProblem) => {
    const expr = grab(/식이 \$([^$]+)\$이다/, p.content)[1]!;
    const [P, Q] = coefs((x) => latexValue(expr, { x, c: 0 }));
    const [, who, cmp] = grab(/\$([ab])([<>])0\$일 때/, p.content);
    const sols = [Math.sqrt(P), -Math.sqrt(P)].map((a) => ({
      a,
      b: Q / (2 * a),
    }));
    const ok = sols.filter(({ a, b }) => {
      const v = who === "a" ? a : b;
      return cmp === ">" ? v > 0 : v < 0;
    });
    return { sols, ok };
  };
  it("발문만으로 a+b+c 를 다시 구한다 — 조건을 만족하는 (a, b) 는 하나", () => {
    for (const p of problems("M3-122")) {
      const { ok } = read(p);
      expect(ok, p.content).toHaveLength(1);
      const { a, b } = ok[0]!;
      expect(answerOf(p), p.content).toBeCloseTo(a + b + b * b, 9);
    }
  });
  it("제곱근의 양수를 고르는 버릇으로는 틀린다 — 그 값은 오답에 있다", () => {
    for (const p of planned("M3-122")) {
      const { sols } = read(p);
      const { a, b } = sols[0]!; // a > 0
      const habit = a + b + b * b;
      expect(near(habit, answerOf(p)), p.content).toBe(false);
      expect(
        distractorValues(p).some((d) => near(d, habit)),
        p.content,
      ).toBe(true);
    }
  });
});

// ── M3-123 ──

describe("M3-123 · 완전제곱식이 될 조건", () => {
  const square = (f: (x: number) => number) => {
    const [A, B, C] = coefs(f);
    return A !== 0 && Math.abs(B * B - 4 * A * C) < 1e-9;
  };
  it("최솟값 — 두 식에 a, b 를 넓게 대어 완전제곱식이 되는 값의 합의 최솟값", () => {
    for (const p of problems("M3-123").filter((x) =>
      x.content.includes("최솟값"),
    )) {
      const [, e1, e2] = grab(/두 이차식 \$([^$]+)\$, \$([^$]+)\$/, p.content);
      const as = range(-80, 80).filter((a) =>
        square((x) => latexValue(e1!, { x, a })),
      );
      const bs = range(-20, 400).filter((b) =>
        square((x) => latexValue(e2!, { x, b })),
      );
      expect(as.length, p.content).toBe(2); // ± 둘
      expect(bs.length, p.content).toBe(1);
      expect(answerOf(p), p.content).toBe(Math.min(...as) + bs[0]!);
      // ± 를 잊은 값(양수만)은 오답이다
      expect(distractorValues(p)).toContain(Math.max(...as) + bs[0]!);
    }
  });
  it("조각 — 완전제곱식이 아닌 보기는 하나, 그것이 정답 · 모든 보기의 이차항 · 상수항이 제곱수", () => {
    for (const p of problems("M3-123").filter((x) =>
      x.content.includes("조각"),
    )) {
      const cs = choices(p.content);
      expect(cs).toHaveLength(5);
      const bad = cs
        .map((c, i) => [i, square((x) => latexValue(c, { x }))] as const)
        .filter(([, ok]) => !ok)
        .map(([i]) => i);
      expect(bad, p.content).toHaveLength(1);
      expect(p.answer.trim()).toBe(MARKS[bad[0]!]);
      for (const c of cs) {
        const [A, , C] = coefs((x) => latexValue(c, { x }));
        expect(
          Number.isInteger(Math.sqrt(A)) && Number.isInteger(Math.sqrt(C)),
          c,
        ).toBe(true);
      }
      // 틀린 것을 고르는 꼴 — 보기마다 까닭이 해설에 있다
      for (const m of MARKS) expect(p.solution).toContain(m);
      // 모양은 변의 길이로 정한다 · 일차항 계수가 모두 짝수라 홀짝으로는 못 고른다 · 난도는 기본
      expect(p.content).toContain(
        "한 변의 길이가 $x$인 정사각형, 이웃한 두 변의 길이가 $x$, $1$인 직사각형",
      );
      expect(p.content).not.toContain("넓이가 각각");
      for (const c of cs) {
        const [, B] = coefs((x) => latexValue(c, { x }));
        expect(B % 2, c).toBe(0);
      }
      expect(p.difficulty).toBe("기본");
    }
  });
});

// ── M3-124 ──

describe("M3-124 · 숨은 공통식과 자연수 순서쌍", () => {
  it("발문의 등식에 1..N 을 모두 대어 센 수가 정답", () => {
    for (const p of planned("M3-124")) {
      const N = Number(grab(/\$(\d+)\$ 이하의 자연수/, p.content)[1]);
      const expr = grab(/등식 \$([^$]+)=0\$/, p.content)[1]!;
      let n = 0;
      for (const x of range(1, N))
        for (const y of range(1, N))
          if (near(latexValue(expr, { x, y }), 0)) n += 1;
      expect(answerOf(p), p.content).toBe(n);
    }
  });
  it("공통식이 음수인 경우도 순서쌍이 있다 — 음수 근을 버리면 틀린다", () => {
    for (const p of planned("M3-124")) {
      const [, , neg] = grab(/\$t=(\d+)\$ 또는 \$t=(-\d+)\$/, p.solution);
      expect(Number(neg)).toBeLessThan(0);
      const counts = [
        ...p.solution.matchAll(/(?:의 \$(\d+)\$개이다|\$(\d+)\$ 하나이다)/g),
      ];
      expect(counts).toHaveLength(2);
    }
  });
  it("인수분해의 부호를 뒤집어 센 개수는 정답과 다르다", () => {
    for (const p of planned("M3-124")) {
      const N = Number(grab(/\$(\d+)\$ 이하의 자연수/, p.content)[1]);
      const tt = grab(/\$([^$]+)=t\$로 놓으면/, p.solution)[1]!;
      const [, r1, r2] = grab(/\$t=(\d+)\$ 또는 \$t=(-\d+)\$/, p.solution);
      let n = 0;
      for (const x of range(1, N))
        for (const y of range(1, N)) {
          const t = latexValue(tt, { x, y });
          if (near(t, -Number(r1)) || near(t, -Number(r2))) n += 1;
        }
      expect(n, p.content).not.toBe(answerOf(p));
    }
  });
});

// ── M3-125 ──

describe("M3-125 · 한 근이 주어진 이차방정식", () => {
  const kind = (p: GapProblem) =>
    p.content.includes("나머지 한 근의 곱")
      ? "z"
      : p.content.includes("다른 한 근이 이차방정식")
        ? "o"
        : p.content.includes("^{2}=")
          ? "s"
          : p.content.includes("순서쌍")
            ? "n"
            : "c";
  it("다섯 꼴이 다 있다 — 008 · 097 은 셋, 나머지는 둘", () => {
    const n = (k: string) =>
      planned("M3-125").filter((p) => kind(p) === k).length;
    expect([n("z"), n("c"), n("o"), n("s"), n("n")]).toEqual([3, 3, 2, 2, 2]);
  });
  it("008 — 근을 넣어 나온 k 둘 가운데 하나는 이차항의 계수를 0 으로 만든다 · 남는 k 와 다른 근의 곱", () => {
    for (const p of problems("M3-125").filter((x) => kind(x) === "z")) {
      const [, eq, r] = grab(
        /이차방정식 \$([^$]+)=0\$의 한 근이 \$x=(-?\d+)\$/,
        p.content,
      );
      const at = (k: number) => coefs((x) => latexValue(eq!, { x, k }));
      const fits = range(-30, 30).filter((k) =>
        near(latexValue(eq!, { x: Number(r), k }), 0),
      );
      const zero = fits.filter((k) => at(k)[0] === 0);
      const keep = fits.filter((k) => at(k)[0] !== 0);
      expect(zero, p.content).toHaveLength(1);
      expect(keep, p.content).toHaveLength(1);
      const roots = realRoots(at(keep[0]!));
      const other = roots.find((x) => !near(x, Number(r)))!;
      expect(answerOf(p), p.content).toBeCloseTo(keep[0]! * other, 9);
      // 버려야 할 k 와 주어진 근의 곱은 오답
      expect(distractorValues(p)).toContain(zero[0]! * Number(r));
    }
  });
  it("009 — 첫 식의 a, 다른 근, 둘째 식의 b", () => {
    for (const p of problems("M3-125").filter((x) => kind(x) === "o")) {
      const [, e1, r1, e2] = grab(
        /이차방정식 \$([^$]+)=0\$의 한 근이 \$x=(-?\d+)\$이고, 다른 한 근이 이차방정식 \$([^$]+)=0\$/,
        p.content,
      );
      const as = range(-80, 80).filter((a) =>
        near(latexValue(e1!, { x: Number(r1), a }), 0),
      );
      expect(as).toHaveLength(1);
      const other = realRoots(
        coefs((x) => latexValue(e1!, { x, a: as[0]! })),
      ).find((x) => !near(x, Number(r1)))!;
      const bs = range(-300, 300).filter((b) =>
        near(latexValue(e2!, { x: other, b }), 0),
      );
      expect(bs).toHaveLength(1);
      expect(answerOf(p), p.content).toBe(as[0]! + bs[0]!);
    }
  });
  it("053 — k 는 둘이고 그 곱 · 제곱근을 ±m 으로 잘못 구한 곱은 정답과 다르다", () => {
    for (const p of problems("M3-125").filter((x) => kind(x) === "s")) {
      expect(p.content).toContain("모든 수의 곱");
      const [, inner, m, r] = grab(
        /\$\(([^$]+)\)\^\{2\}=(\d+)\$의 한 근이 \$x=(-?\d+)\$/,
        p.content,
      );
      const ks = range(-100, 100).filter((k) =>
        near(latexValue(`(${inner})^{2}`, { x: Number(r), k }), Number(m)),
      );
      expect(ks, p.content).toHaveLength(2);
      expect(answerOf(p)).toBe(ks[0]! * ks[1]!);
      // (px−k)² = m 에서 px−k = ±m 으로 잘못 구함
      const wrongKs = range(-1000, 1000).filter((k) =>
        near(latexValue(inner!, { x: Number(r), k }) ** 2, Number(m) ** 2),
      );
      expect(wrongKs).toHaveLength(2);
      expect(wrongKs[0]! * wrongKs[1]!).not.toBe(answerOf(p));
      if (p.distractors?.length)
        expect(distractorValues(p)).toEqual(
          expect.arrayContaining([ks[0], ks[1]]),
        );
    }
  });
  it("061 — 자연수 m, n 을 넓게 대어 센 수 · 음수인 짝이 있어야 한다", () => {
    for (const p of problems("M3-125").filter((x) => kind(x) === "n")) {
      const [, eq, r] = grab(
        /이차방정식 \$([^$]+)=0\$의 한 근이 \$x=(-?\d+)\$/,
        p.content,
      );
      let all = 0;
      let below = 0;
      for (const m of range(1, 120))
        for (const n of range(1, 120))
          if (near(latexValue(eq!, { x: Number(r), m, n }), 0)) {
            all += 1;
            if (m < Number(r)) below += 1;
          }
      expect(answerOf(p), p.content).toBe(all);
      expect(below).toBeGreaterThan(0);
      expect(distractorValues(p)).toContain(all - below);
    }
  });
  it("097 — k 를 넓게 대어 두 식이 공통인 근을 갖는 k 의 합 · 값은 둘 이상", () => {
    for (const p of problems("M3-125").filter((x) => kind(x) === "c")) {
      const [, e1, e2] = grab(
        /두 이차방정식 \$([^$]+)=0\$, \$([^$]+)=0\$/,
        p.content,
      );
      const ks = range(-80, 80).filter((k) =>
        realRoots(coefs((x) => latexValue(e1!, { x, k }))).some((x) =>
          near(latexValue(e2!, { x, k }), 0),
        ),
      );
      expect(ks.length, p.content).toBeGreaterThanOrEqual(2);
      expect(answerOf(p), p.content).toBe(ks.reduce((a, b) => a + b, 0));
    }
  });
});

// ── M3-126 ──

describe("M3-126 · 근호 안의 값의 부호", () => {
  it("006 — 앞 식은 해가 없거나 서로 다른 두 근 · 뒤 식은 중근인 k 는 하나", () => {
    for (const p of problems("M3-126").filter((x) =>
      x.content.includes("중근"),
    )) {
      const [, A, cond, B] = grab(
        /이차방정식 \$([^$]+)=0\$은 (해가 없고|서로 다른 두 근을 갖고), 이차방정식 \$([^$]+)=0\$은/,
        p.content,
      );
      const disc = (e: string, k: number) => {
        const [a, b, c] = coefs((x) => latexValue(e, { x, k }));
        return b * b - 4 * a * c;
      };
      const first = (k: number) =>
        cond === "해가 없고" ? disc(A!, k) < 0 : disc(A!, k) > 0;
      const doubles = range(-80, 80).filter((k) => near(disc(B!, k), 0));
      expect(doubles, p.content).toHaveLength(2);
      const ks = doubles.filter(first);
      // 두 값이 모두 살아남지 않는다
      expect(ks, p.content).toHaveLength(1);
      expect(answerOf(p)).toBe(ks[0]);
      if (p.distractors?.length) expect(distractorValues(p)).toContain(-ks[0]!);
    }
  });
  it("006 — 여섯 가운데 셋은 양수, 셋은 음수 — 한쪽 부호만 고르면 셋만 맞는다", () => {
    const nd = planned("M3-126").filter((x) => x.content.includes("중근"));
    expect(nd).toHaveLength(6);
    expect(nd.filter((p) => answerOf(p) > 0)).toHaveLength(3);
  });
  it("050 — 여섯 가운데 넷은 등호가 답을 가른다", () => {
    const rel = planned("M3-126").filter((x) => x.content.includes("정수 $b$"));
    expect(rel).toHaveLength(6);
    const splits = rel.filter((p) => {
      const c = grab(/\$c=([^$]+)\$일 때/, p.content)[1]!;
      const D = (b: number) => b * b - 4 * latexValue(c, { b });
      const n = (f: (d: number) => boolean) =>
        range(-300, 300).filter((b) => f(D(b))).length;
      return n((d) => d < 0) !== n((d) => d <= 0);
    });
    expect(splits).toHaveLength(4);
  });
  it("050 — 관계식을 넣은 근호 안의 값으로 정수 b 를 센다", () => {
    for (const p of problems("M3-126").filter((x) =>
      x.content.includes("정수 $b$"),
    )) {
      const rel = grab(/\$c=([^$]+)\$일 때/, p.content)[1]!;
      const strict = p.content.includes("해를 갖지 않도록");
      const n = range(-300, 300).filter((b) => {
        const D = b * b - 4 * latexValue(rel, { b });
        return strict ? D < 0 : D <= 0;
      }).length;
      expect(answerOf(p), p.content).toBe(n);
    }
  });
});

// ── M3-127 ──

describe("M3-127 · 근으로 세우는 이차방정식", () => {
  it("039 — 주어진 근의 근호 부분의 부호를 바꾼 수가 정답이고 그것은 보기에 하나뿐", () => {
    for (const p of problems("M3-127").filter((x) =>
      x.content.includes("다른 한 근은"),
    )) {
      const given = grab(/한 근이 \$([^$]+)\$일 때/, p.content)[1]!;
      const root = Number(grab(/\\sqrt\{(\d+)\}/, given)[1]);
      const asS = given.replace(/\\sqrt\{\d+\}/g, "s");
      const alpha = latexValue(asS, { s: Math.sqrt(root) });
      const beta = latexValue(asS, { s: -Math.sqrt(root) });
      expect(near(alpha, beta)).toBe(false);
      const vals = choices(p.content).map((c) => latexValue(c));
      expect(vals.filter((v) => near(v, beta))).toHaveLength(1);
      expect(latexValue(markedChoice(p))).toBeCloseTo(beta, 9);
      // 유리화만 하고 그대로 둔 주어진 근도 보기에 있다(다른 근과 헷갈리는 실수)
      expect(vals.some((v) => near(v, alpha))).toBe(true);
      // 분모를 버리고 분자만 보아도 맞으면 안 된다
      const numer = grab(
        /\\dfrac\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\{/,
        given,
      )[1]!;
      expect(
        near(
          latexValue(numer.replace(/\\sqrt\{\d+\}/g, "s"), {
            s: -Math.sqrt(root),
          }),
          beta,
        ) ||
          near(
            latexValue(numer.replace(/\\sqrt\{\d+\}/g, "s"), {
              s: Math.sqrt(root),
            }),
            beta,
          ),
        given,
      ).toBe(false);
      // 유리수 부분이 같은 까닭이 해설에 있다
      expect(p.solution).toContain("유리수이므로");
    }
  });
  it("090 — 절편으로 a, b 를 구하고 두 근으로 세운 식의 p+q", () => {
    for (const p of problems("M3-127").filter((x) =>
      x.content.includes("절편"),
    )) {
      const [, x0, b] = grab(
        /\$x\$절편이 \$(-?\d+)\$, \$y\$절편이 \$(-?\d+)\$/,
        p.content,
      );
      const L = Number(grab(/계수가 \$(\d+)\$인/, p.content)[1]);
      const a = -Number(b) / Number(x0);
      const f = (x: number) => L * (x - a) * (x - Number(b));
      const [, pp, qq] = coefs(f);
      expect(answerOf(p), p.content).toBeCloseTo(pp + qq, 9);
      // x² 의 계수를 빠뜨린 값은 오답
      expect(distractorValues(p)).toContain((pp + qq) / L);
      // 두 절편을 바꿔 쓴 값 · 근의 부호를 바꿔 인수를 쓴 값은 정답과 다르다
      const sa = -Number(x0) / Number(b);
      const [, sp, sq] = coefs((x) => L * (x - sa) * (x - Number(x0)));
      expect(near(sp + sq, answerOf(p)), p.content).toBe(false);
      const [, np, nq] = coefs((x) => L * (x + a) * (x + Number(b)));
      expect(near(np + nq, answerOf(p)), p.content).toBe(false);
      expect(a).not.toBe(1);
    }
  });
});
