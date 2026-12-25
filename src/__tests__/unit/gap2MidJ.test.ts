/**
 * 중학 보강 4차 2차 — 중3-1 넷째 묶음 M3-143 ~ M3-146.
 *
 * 정답은 **발문의 글자만** 읽어 따로 구해 견준다(약수는 나눗셈으로, 사분면은 점을 대어, 꼭짓점은 정수를 대어,
 * 주사위는 36 가지를 모두 대어, 증가와 감소는 함숫값을 견주어).
 * 규칙(fix-mid2a · fix-mid3a · fix-mid3b): 핵심 실수 ≠ 정답 · 보기는 이름 붙은 실수의 값뿐 · 넷이 안 되면 단답형만 ·
 * 보기는 값이 될 수 있는 범위 안의 실수만 · 적재기가 내는 행으로 본다(`buildTargetRows`) · 단원의 도구 ·
 * 정답 자리가 몰리지 않는다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  AXIS_CATALOG,
  DICE_CATALOG,
  FACTOR_CATALOG,
  GAP2_MID_J,
  GRAPH_CATALOG,
} from "@/lib/middle/gap2/midJ";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225-r5.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const IDS = ["M3-143", "M3-144", "M3-145", "M3-146"] as const;
const CAP = 12;
describeGapPages(
  "midJ",
  GAP2_MID_J,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAP * 0.8)])),
);

const CATALOGS = {
  "M3-143": FACTOR_CATALOG,
  "M3-144": GRAPH_CATALOG,
  "M3-145": DICE_CATALOG,
  "M3-146": AXIS_CATALOG,
} as const;

const entryOf = (id: string) => {
  const e = GAP2_MID_J.find((x) => x.rpmType === id);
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
const markOf = (p: GapProblem) => MARKS.indexOf(p.answer.trim());
const num = (s: string) => Number(s);
/** «3x» · «-x» · «x» 의 계수 */
const coef = (s: string) =>
  s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);

describe("midJ — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 꼴 둘 이상 · 유형 12 · 적재기가 모두 모은다",
    (id) => {
      const cat = CATALOGS[id].catalog();
      expect(cat.items).toHaveLength(CAP);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(perTag.size).toBeGreaterThanOrEqual(2);
      expect(targetOf(id).variants).toBe(CAP);
      expect(planned(id)).toHaveLength(CAP);
      expect(
        new Set(problems(id).map((p) => p.content)).size,
      ).toBeLessThanOrEqual(CAP);
    },
  );
  // 단답형에서 만든 객관식까지 적재기의 행으로 센다 — 객관식 열둘에 한 번호가 다섯까지(fix-mid3b)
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

describe("midJ — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 단답형의 오답은 이름 붙은 실수에서만 나온다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        expect(b.core.length, b.key).toBeGreaterThan(0);
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        for (const d of b.body.distractors ?? [])
          expect(
            b.named.some((x) => near(x.v, value(d))),
            `${b.key} 까닭 없는 보기 ${d}`,
          ).toBe(true);
      }
    },
  );
  it("적재기가 내는 행 — 오답이 넷이 안 되는 문항은 객관식 행이 없고, 파생 객관식의 보기는 이름 붙은 실수의 값뿐", () => {
    const rows = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    const mcq = rows.filter((r) => hasChoices(r.content));
    let short = 0;
    let own = 0;
    let derivedN = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        if (hasChoices(b.body.content)) {
          own += 1;
          continue;
        }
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
    expect(rows).toHaveLength(short + derivedN * 2 + own);
    expect(short + derivedN + own).toBe(IDS.length * CAP);
  });
});

describe("midJ — 글 · 단원의 도구", () => {
  it.each(IDS)("%s — 수식 밖 TeX · 중3 밖의 도구가 없다", (id) => {
    for (const p of problems(id))
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ]) {
        expect(strayTex(t), t).toEqual([]);
        expect(t).not.toMatch(
          /판별식|근과 계수|두 근의 합|두 근의 곱|미분|근의 공식/,
        );
        // 인수분해의 응용은 이차방정식 · 이차함수 앞 단원이다
        if (id === "M3-143") expect(t).not.toMatch(/방정식|이차함수|그래프/);
        // «이차함수와 그래프»는 일반형을 완전제곱식으로 고치기 앞 단원 — x 의 일차항이 든 이차식이 없다
        if (id === "M3-145") expect(t, t).not.toMatch(/x\^\{2\}[+-]\d*x/);
      }
  });
  it("단원 자리", () => {
    expect(entryOf("M3-143").unitSection).toBe("인수분해의 응용");
    expect(entryOf("M3-144").unitSection).toBe("이차함수 y=ax^2+bx+c의 그래프");
    expect(entryOf("M3-145").unitSection).toBe("이차함수와 그래프");
    expect(entryOf("M3-146").unitSection).toBe("이차함수 y=ax^2+bx+c의 그래프");
  });
  it("틀린 것을 고르는 꼴은 해설에 보기마다 까닭이 있다", () => {
    for (const p of problems("M3-143").filter((x) =>
      x.content.includes("아닌 것은"),
    ))
      for (const m of MARKS) expect(p.solution, p.content).toContain(m);
  });
});

// ── M3-143 ──

describe("M3-143 · 거듭제곱의 차와 약수", () => {
  it("div — 발문의 수를 나눠 보아 약수가 아닌 보기는 정답 하나", () => {
    for (const p of problems("M3-143").filter((x) =>
      x.content.includes("약수가 아닌"),
    )) {
      const [, a, e] = grab(/\$(\d+)\^\{(\d+)\}-1\$/, p.content);
      const N = num(a!) ** num(e!) - 1;
      const bad = choices(p.content).flatMap((c, i) =>
        N % num(c) === 0 ? [] : [i],
      );
      expect(bad, p.content).toEqual([markOf(p)]);
    }
  });
  it("pair — 범위 안의 자연수를 모두 나눠 보아 약수는 둘이고 그 합이 정답", () => {
    for (const p of problems("M3-143").filter((x) =>
      x.content.includes("나누어떨어진다"),
    )) {
      const [, a, e, L, H] = grab(
        /\$(\d+)\^\{(\d+)\}-1\$은 \$(\d+)\$(?:와|과) \$(\d+)\$ 사이/,
        p.content,
      );
      const N = num(a!) ** num(e!) - 1;
      const ds: number[] = [];
      for (let d = num(L!) + 1; d < num(H!); d += 1)
        if (N % d === 0) ds.push(d);
      expect(ds, p.content).toHaveLength(2);
      expect(value(p.answer)).toBe(ds[0]! + ds[1]!);
    }
  });
});

// ── M3-144 ──

const inQuad = (Q: number, x: number, y: number) =>
  (Q === 1 && x > 0 && y > 0) ||
  (Q === 2 && x < 0 && y > 0) ||
  (Q === 3 && x < 0 && y < 0) ||
  (Q === 4 && x > 0 && y < 0);

describe("M3-144 · 사분면 · 꼭짓점이 놓인 직선", () => {
  const quads = () =>
    planned("M3-144")
      .filter((x) => x.content.includes("지나지 않도록"))
      .map((p) => {
        const [, aS, b] = grab(/\$y=(-?\d*)x\^\{2\}([+-]\d+)x\+k\$/, p.content);
        return {
          p,
          A: coef(aS!),
          B: num(b!),
          Q: num(grab(/제(\d)사분면/, p.content)[1]!),
          k: value(p.answer),
        };
      });
  it("quad — 점을 촘촘히 대어 k 가 답이면 그 사분면을 안 지나고, 한 칸 넘으면 지난다", () => {
    for (const { p, A, B, Q, k } of quads()) {
      const passes = (kk: number) => {
        for (let x = -30; x <= 30; x += 0.01)
          if (inQuad(Q, x, A * x * x + B * x + kk)) return true;
        return false;
      };
      expect(passes(k), p.content).toBe(false);
      // 최솟값(아래로 볼록)이면 k−1, 최댓값이면 k+1 에서 지난다
      expect(passes(k - Math.sign(A)), p.content).toBe(true);
    }
  });
  it("quad — 여섯 가운데 둘 이상은 y절편으로 정해져 꼭짓점만 본 답이 틀리고, 나머지는 y절편만 본 0 이 틀린다(fix-mid4a 라)", () => {
    const list = quads();
    const byIntercept = list.filter(
      ({ A, B, k }) => !near(k, (B * B) / (4 * A)),
    );
    expect(byIntercept.length).toBeGreaterThanOrEqual(2);
    for (const { p, A, B, k } of list)
      if (near(k, (B * B) / (4 * A))) expect(k, p.content).not.toBe(0);
  });
  it("quad — 원점 · x축 · y축 대칭으로 옮기면 같은 문항이 없고, x 의 계수가 답과 크기가 같지 않다", () => {
    const list = quads();
    const canon = ({ A, B, Q }: { A: number; B: number; Q: number }) => {
      const sx = Q === 1 || Q === 4 ? 1 : -1;
      const sy = Q === 1 || Q === 2 ? 1 : -1;
      const q = (x: number, y: number) =>
        x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
      return [
        [A, B, q(sx, sy)],
        [A, -B, q(-sx, sy)],
        [-A, -B, q(sx, -sy)],
        [-A, B, q(-sx, -sy)],
      ]
        .map((v) => v.join(","))
        .sort()[0];
    };
    expect(new Set(list.map(canon)).size).toBe(list.length);
    for (const { p, B, k } of list)
      if (k !== 0) expect(Math.abs(B), p.content).not.toBe(Math.abs(k));
  });
  it("vertex — 정수 p 를 넓게 대어 세 조건을 만족시키는 꼭짓점은 하나이고 좌표의 합이 정답", () => {
    for (const p of problems("M3-144").filter((x) =>
      x.content.includes("(가)"),
    )) {
      const a = coef(grab(/\(가\) \$y=(-?\d*)x\^\{2\}\$/, p.content)[1]!);
      const [, mS, nS] = grab(/직선 \$y=(-?\d*)x([+-]\d+)?\$ 위/, p.content);
      const m = coef(mS!);
      const n = nS ? num(nS) : 0;
      const Q = num(grab(/제(\d)사분면 위에 있다/, p.content)[1]!);
      const c0 = num(grab(/점 \$\(0, (-?\d+)\)\$/, p.content)[1]!);
      const sols: number[] = [];
      for (let x = -40; x <= 40; x += 1) {
        const y = m * x + n;
        if (a * x * x + y === c0 && inQuad(Q, x, y)) sols.push(x + y);
      }
      expect(sols, p.content).toHaveLength(1);
      expect(value(p.answer)).toBe(sols[0]);
    }
  });
  it("vertex — 꼭짓점도 답도 문항마다 다르고, 해설은 고른 점을 좌표로 적는다(fix-mid4a 마 · 자)", () => {
    const list = planned("M3-144").filter((x) => x.content.includes("(가)"));
    const ans = list.map((p) => value(p.answer));
    expect(new Set(ans).size).toBe(list.length);
    const vs = list.map(
      (p) => grab(/따라서 꼭짓점은 \$\((-?\d+), (-?\d+)\)\$/, p.solution)[0],
    );
    expect(new Set(vs).size).toBe(list.length);
    for (const p of list) expect(p.solution).not.toMatch(/앞의 것|뒤의 것/);
  });
});

// ── 한 유형 안에서 답을 알려 주지 않는다(fix-mid4a 가 · 다) ──

describe("M3-143 — 보기의 차례 · 문항끼리", () => {
  it("div — 보기는 작은 수부터 놓인다(정답만 차례를 깨지 않는다)", () => {
    for (const p of planned("M3-143").filter((x) =>
      x.content.includes("약수가 아닌"),
    )) {
      const vs = choices(p.content).map(num);
      for (let i = 1; i < vs.length; i += 1)
        expect(vs[i]!, p.content).toBeGreaterThan(vs[i - 1]!);
    }
  });
  it("문항마다 거듭제곱의 차가 다르고, 한 문항의 보기가 다른 문항의 두 약수를 함께 담지 않는다", () => {
    const list = planned("M3-143");
    const Ns = list.map((p) => {
      const [, a, e] = grab(/\$(\d+)\^\{(\d+)\}-1\$/, p.content);
      return num(a!) ** num(e!) - 1;
    });
    expect(new Set(Ns).size).toBe(list.length);
    const pairs = list
      .filter((x) => x.content.includes("나누어떨어진다"))
      .map((p) => {
        const [, a, e, L, H] = grab(
          /\$(\d+)\^\{(\d+)\}-1\$은 \$(\d+)\$(?:와|과) \$(\d+)\$ 사이/,
          p.content,
        );
        const N = num(a!) ** num(e!) - 1;
        const ds: number[] = [];
        for (let d = num(L!) + 1; d < num(H!); d += 1)
          if (N % d === 0) ds.push(d);
        return { p, ds, e: num(e!) };
      });
    for (const q of list) {
      const opts = hasChoices(q.content) ? choices(q.content).map(num) : [];
      for (const { p, ds } of pairs)
        if (p !== q)
          expect(
            ds.every((d) => opts.includes(d)),
            `${q.content}\n→ ${p.content}`,
          ).toBe(false);
    }
    // 지수가 4 이면 «반»을 4−2 · √4 로 잘못 봐도 2 가 나와 맞는다 — 그런 줄은 하나까지
    expect(pairs.filter((x) => x.e === 4).length).toBeLessThanOrEqual(1);
  });
});

// ── 보기의 범위(msg_3fe74b80ef4b) ──

describe("midJ — 보기는 값이 될 수 있는 범위 안의 실수만", () => {
  it("pair — L 과 H 사이 두 수의 합은 2L 과 2H 사이", () => {
    for (const p of problems("M3-143").filter((x) =>
      x.content.includes("나누어떨어진다"),
    )) {
      const [, L, H] = grab(/\$(\d+)\$(?:와|과) \$(\d+)\$ 사이/, p.content);
      for (const d of p.distractors ?? []) {
        expect(value(d), p.content).toBeGreaterThan(2 * num(L!));
        expect(value(d), p.content).toBeLessThan(2 * num(H!));
      }
    }
  });
  it("vertex — 직선 위이고 그 사분면 위인 점의 두 좌표의 합이 될 수 있는 값", () => {
    for (const p of problems("M3-144").filter((x) =>
      x.content.includes("(가)"),
    )) {
      const [, mS, nS] = grab(/직선 \$y=(-?\d*)x([+-]\d+)?\$ 위/, p.content);
      const m = coef(mS!);
      const n = nS ? num(nS) : 0;
      const Q = num(grab(/제(\d)사분면 위에 있다/, p.content)[1]!);
      for (const d of p.distractors ?? []) {
        const v = value(d);
        // (1+m)p+n=v 인 p 에서 (p, mp+n) 이 그 사분면 위
        const pp = m === -1 ? null : (v - n) / (1 + m);
        expect(
          pp !== null && inQuad(Q, pp, m * pp + n),
          `${p.content}\n${d}`,
        ).toBe(true);
      }
    }
  });
  it("roots — a+b+c 는 x=1 에서의 값이라 a>0 이면 꼭짓점의 y좌표 이상, a<0 이면 이하", () => {
    for (const p of problems("M3-146").filter((x) =>
      x.content.includes("두 점 사이의 거리"),
    )) {
      const a = coef(grab(/\(가\) \$y=(-?\d*)x\^\{2\}\$/, p.content)[1]!);
      const D = num(grab(/거리는 \$(\d+)\$/, p.content)[1]!);
      const q = -a * (D / 2) ** 2;
      for (const d of p.distractors ?? [])
        if (a > 0) expect(value(d), p.content).toBeGreaterThanOrEqual(q);
        else expect(value(d), p.content).toBeLessThanOrEqual(q);
    }
  });
  it("확률의 보기는 0 이상 1 이하", () => {
    for (const p of problems("M3-145"))
      for (const c of choices(p.content)) {
        expect(latexValue(c)).toBeGreaterThanOrEqual(0);
        expect(latexValue(c)).toBeLessThanOrEqual(1);
      }
  });
  it("확률의 보기에 1 · 0 이 없다 — 경우 하나만 대어 보면 지워진다(fix-mid4a 사)", () => {
    for (const p of problems("M3-145"))
      for (const c of choices(p.content)) {
        expect(latexValue(c), p.content).toBeLessThan(1);
        expect(latexValue(c), p.content).toBeGreaterThan(0);
      }
  });
});

describe("midJ — 해설의 빠진 단계(fix-mid4a 아)", () => {
  it("allq — 늘 지나는 세 사분면을 적는다", () => {
    for (const p of planned("M3-145").filter((x) =>
      x.content.includes("모두 지날"),
    ))
      expect(p.solution, p.content).toMatch(/사분면은 늘 지난다/);
  });
  it("quad — 꼭짓점으로 정해지는 문항은 등호가 들어가는 까닭을 적는다", () => {
    const list = planned("M3-144").filter((q) =>
      q.content.includes("지나지 않도록"),
    );
    for (const p of list)
      if (/k\\(ge|le) -?\d/.test(p.solution))
        expect(p.solution, p.content).toMatch(/닿기만/);
    expect(list.filter((p) => p.solution.includes("닿기만")).length).toBe(4);
  });
  it("coef — 축의 식 앞에 완전제곱식이 있다", () => {
    for (const p of planned("M3-146").filter((q) => q.content.includes("+kx")))
      expect(p.solution, p.content).toMatch(/\\left\(x[+-]\\dfrac\{k\}/);
  });
});

// ── M3-145 ──

/** 발문의 y=±cx² 와 평행이동을 읽어 (m, n) 마다 옮긴 함수 */
const movedOf = (content: string) => {
  const [, base] = grab(/이차함수 \$y=([^$]+)\$의 그래프를/, content);
  // x² 에 x=1 을 넣은 값이 x² 의 계수
  const signC = latexValue(base!, { x: 1 });
  const dy =
    grab(/\$y\$축의 방향으로 \$(-?)n\$만큼/, content)[1] === "-" ? -1 : 1;
  return (m: number, n: number) => (x: number) => signC * (x - m) ** 2 + dy * n;
};
const PAIRS = Array.from({ length: 36 }, (_, i) => [
  Math.floor(i / 6) + 1,
  (i % 6) + 1,
]);

describe("M3-145 · 주사위의 눈으로 정하는 평행이동과 확률", () => {
  it("allq — 36 가지를 모두 대어 네 사분면을 다 지나는 경우를 센 확률이 정답 하나", () => {
    for (const p of problems("M3-145").filter((x) =>
      x.content.includes("모두 지날"),
    )) {
      const f = movedOf(p.content);
      const K = PAIRS.filter(([m, n]) => {
        const g = f(m!, n!);
        const seen = new Set<number>();
        for (let x = -40; x <= 40; x += 0.01) {
          const y = g(x);
          if (Math.abs(x) < 1e-9 || Math.abs(y) < 1e-9) continue;
          seen.add(x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3);
        }
        return seen.size === 4;
      }).length;
      const hit = choices(p.content).flatMap((c, i) =>
        near(latexValue(c), K / 36) ? [i] : [],
      );
      expect(hit, p.content).toEqual([markOf(p)]);
      // 꼭짓점만 보고 늘 지난다고 보면 1 — 답이 아니다
      expect(K).toBeLessThan(36);
    }
  });
  it("point — 36 가지를 모두 대어 그 점을 지나는 경우를 센 확률이 정답 · (x+m)² 으로 쓰면 다르다", () => {
    for (const p of problems("M3-145").filter((x) =>
      x.content.includes("점 $("),
    )) {
      const f = movedOf(p.content);
      const [, s, t] = grab(/점 \$\((-?\d+), (-?\d+)\)\$/, p.content);
      const K = PAIRS.filter(([m, n]) =>
        near(f(m!, n!)(num(s!)), num(t!)),
      ).length;
      expect(value(p.answer), p.content).toBeCloseTo(K / 36, 9);
      const plus = PAIRS.filter(([m, n]) =>
        near(f(-m!, n!)(num(s!)), num(t!)),
      ).length;
      expect(plus).not.toBe(K);
      expect(p.distractors ?? []).toEqual([]);
    }
  });
});

// ── M3-146 ──

const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** 발문의 «y=…» 다항식(문자 k 는 env) */
const polyOf =
  (tex: string, env: Record<string, number> = {}) =>
  (x: number) =>
    latexValue(tex, { ...env, x });
/** 증가 · 감소가 x=s 에서 바뀌는지 — s 양쪽의 기울기 부호 */
const turnsAt = (f: (x: number) => number, s: number, up: boolean) => {
  // 정수 k 는 축을 1/(2|a|) 씩 옮긴다 — 경계 바로 곁에서 잰다
  const l = f(s - 0.01) - f(s - 0.02);
  const r = f(s + 0.02) - f(s + 0.01);
  return up ? l < 0 && r > 0 : l > 0 && r < 0;
};

describe("M3-146 · 증가와 감소 · 축 · x축과 만나는 점", () => {
  it("shift — m 을 넓게 대어 옮긴 그래프의 증가 · 감소가 그 경계에서 바뀌는 m 은 하나", () => {
    for (const p of problems("M3-146").filter((x) =>
      x.content.includes("평행이동하였더니"),
    )) {
      const [, E] = grab(/이차함수 \$y=([^$]+)\$의 그래프를/, p.content);
      const s = num(grab(/\$x<(-?\d+)\$일 때/, p.content)[1]!);
      const up = p.content.includes("$y$의 값은 감소하고");
      const f = polyOf(E!);
      const ms = range(-20, 20).filter((m) => turnsAt((x) => f(x - m), s, up));
      expect(ms, p.content).toEqual([value(p.answer)]);
    }
  });
  it("coef — k 를 넓게 대어 증가 · 감소가 경계에서 바뀌는 k 는 하나 · 그 꼭짓점의 두 좌표의 합이 정답", () => {
    for (const p of problems("M3-146").filter((x) =>
      x.content.includes("+kx"),
    )) {
      const [, E] = grab(/이차함수 \$y=([^$]+)\$의 그래프에서/, p.content);
      const s = num(grab(/\$x<(-?\d+)\$일 때/, p.content)[1]!);
      const up = p.content.includes("$y$의 값은 감소하고");
      const ks = range(-40, 40).filter((k) =>
        turnsAt(polyOf(E!, { k }), s, up),
      );
      expect(ks, p.content).toHaveLength(1);
      const f = polyOf(E!, { k: ks[0]! });
      expect(value(p.answer), p.content).toBeCloseTo(s + f(s), 9);
    }
  });
  it("roots — x=1 이 축이거나 근이 아니다(조건 (가) 없이 맞지 않게 — fix-mid4a 바)", () => {
    for (const p of problems("M3-146").filter((x) =>
      x.content.includes("두 점 사이의 거리"),
    )) {
      const h = num(grab(/축은 직선 \$x=(-?\d+)\$/, p.content)[1]!);
      const D = num(grab(/거리는 \$(\d+)\$/, p.content)[1]!);
      expect([h, h - D / 2, h + D / 2], p.content).not.toContain(1);
    }
  });
  it("roots — 정수 b, c 를 넓게 대어 세 조건을 만족시키는 식은 하나 · a+b+c 가 정답", () => {
    for (const p of problems("M3-146").filter((x) =>
      x.content.includes("두 점 사이의 거리"),
    )) {
      const a = coef(grab(/\(가\) \$y=(-?\d*)x\^\{2\}\$/, p.content)[1]!);
      const h = num(grab(/축은 직선 \$x=(-?\d+)\$/, p.content)[1]!);
      const D = num(grab(/거리는 \$(\d+)\$/, p.content)[1]!);
      const sols: number[] = [];
      for (let b = -60; b <= 60; b += 1)
        for (let c = -100; c <= 100; c += 1) {
          if (!near(-b / (2 * a), h)) continue;
          const disc = b * b - 4 * a * c;
          if (disc <= 0) continue;
          if (near(Math.sqrt(disc) / Math.abs(a), D)) sols.push(a + b + c);
        }
      expect(sols, p.content).toEqual([value(p.answer)]);
    }
  });
  it("both — 정수 m, n 을 넓게 대어 두 점을 지나는 평행이동은 하나 · m+n 이 정답", () => {
    for (const p of problems("M3-146").filter((x) =>
      x.content.includes("두 점 $(0,"),
    )) {
      const [, base] = grab(/이차함수 \$y=([^$]+)\$의 그래프를/, p.content);
      const a = coef(base!.replace("x^{2}", ""));
      const [, x1, y1, x2, y2] = grab(
        /두 점 \$\((-?\d+), (-?\d+)\)\$, \$\((-?\d+), (-?\d+)\)\$/,
        p.content,
      );
      const sols: number[] = [];
      for (let m = -30; m <= 30; m += 1)
        for (let n = -60; n <= 60; n += 1)
          if (
            a * (num(x1!) - m) ** 2 + n === num(y1!) &&
            a * (num(x2!) - m) ** 2 + n === num(y2!)
          )
            sols.push(m + n);
      expect(sols, p.content).toEqual([value(p.answer)]);
    }
  });
});
