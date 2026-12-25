/**
 * 중학 보강 `midF`(2026-12-25 · 1차 검토 fix-mid1a 반영) — 발문 · 보기 · 그림의 글자와 좌표만 읽어 따로 푼다.
 * 생성기의 값(`facts`)은 쓰지 않는다.
 *
 * 지키는 것
 *  ⑴ 정답 — 발문만 읽어 다시 푼 값과 같다(꼴마다 따로 푸는 검산기).
 *  ⑵ «같은 문항» 0 — 발문에서 읽은 «답을 정하는 값»을 정규화한 열쇠가 싣는 변형끼리 겹치지 않는다.
 *  ⑶ 핵심 실수로는 정답이 안 나온다 — 꼴마다 그 실수로 다시 풀어 정답과 다른지 본다.
 *  ⑷ 싣는 수 = 목록의 수(검토가 정한 상한) · 쉬운 꼴과 난도의 상한.
 *  ⑸ 그림 — 좌표가 발문과 맞고, 답을 적지 않는다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  ARC_CATALOG,
  CHAIN_CATALOG,
  FINITE_CATALOG,
  GAP2_MID_F,
  PARA_CATALOG,
  SINE_CATALOG,
} from "@/lib/middle/gap2/midF";
import { generateMiddleProblem } from "@/lib/middle/generate";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225.json";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const IDS = ["M2-111", "M3-111", "M3-112", "M3-113", "M3-114"] as const;
/** 검토가 정한 상한(fix-mid1a) */
const CAP = {
  "M2-111": 12,
  "M3-111": 10,
  "M3-112": 12,
  "M3-113": 12,
  "M3-114": 12,
};
// 씨앗 60개가 목록 거의 전부를 고른다(상한의 0.8 이상)
describeGapPages(
  "midF",
  GAP2_MID_F,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAP[id] * 0.8)])),
);

const CATALOGS = {
  "M2-111": FINITE_CATALOG,
  "M3-111": ARC_CATALOG,
  "M3-112": CHAIN_CATALOG,
  "M3-113": SINE_CATALOG,
  "M3-114": PARA_CATALOG,
} as const;

const entryOf = (id: string) => {
  const e = GAP2_MID_F.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 37 + 1);
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
/** 실을 변형 — 적재기와 같은 길(내용이 다른 것을 차례로 모은다). */
const planned = (id: string) =>
  collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  );
const problems = (id: string): GapProblem[] => [
  ...SEEDS.map((s) => makeGap(entryOf(id), s)),
  ...planned(id),
];
const MARKS = ["①", "②", "③", "④", "⑤"];
const options = (p: GapProblem) =>
  MARKS.map((m) => {
    const line = p.content.split("\n").find((l) => l.startsWith(m));
    if (!line) throw new Error(`보기가 없다: ${m}`);
    return line.slice(1).trim();
  });
const bare = (t: string) =>
  t
    .replace(/\$/g, "")
    .replace(/\\,\\mathrm\{cm\}/g, "")
    .replace(/\^\\circ/g, "");
const near = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(1e-7);
const nearFig = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(2e-3);
const answerValue = (p: GapProblem) => {
  const at = MARKS.indexOf(p.answer.trim());
  return latexValue(bare(at >= 0 ? options(p)[at]! : p.answer));
};
const distractorsDiffer = (p: GapProblem) => {
  const v = answerValue(p);
  for (const d of p.distractors ?? [])
    expect(Math.abs(latexValue(bare(d)) - v), p.content).toBeGreaterThan(1e-7);
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const reduce = (xs: number[]) => {
  const g = xs.reduce((a, b) => gcd(a, b), 0);
  return xs.map((x) => x / g);
};
const uniqueKeys = (keys: string[]) =>
  expect(new Set(keys).size, keys.join("\n")).toBe(keys.length);

type XY = readonly [number, number];
const pt = (spec: Record<string, unknown>, name: string): XY => {
  const p = (spec.points as Record<string, unknown>)[name];
  if (Array.isArray(p)) return [p[0] as number, p[1] as number];
  const o = p as { x: number; y: number } | undefined;
  if (!o) throw new Error(`그림에 점이 없다: ${name}`);
  return [o.x, o.y];
};
const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angleAt = (v: XY, a: XY, b: XY) => {
  const [ux, uy] = [a[0] - v[0], a[1] - v[1]];
  const [wx, wy] = [b[0] - v[0], b[1] - v[1]];
  return (
    (Math.acos(
      (ux * wx + uy * wy) / (Math.hypot(ux, uy) * Math.hypot(wx, wy)),
    ) *
      180) /
    Math.PI
  );
};
const lineGap = (p: XY, a: XY, b: XY) =>
  Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) /
  dist(a, b);

// ── 공통: 수 · 꼴 · 난도 ──

describe("midF — 수식 밖에 TeX 명령이 남지 않는다", () => {
  it.each(IDS)("%s — 발문 · 답 · 해설 · 보기", (id) => {
    for (const p of problems(id))
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ])
        expect(strayTex(t), t).toEqual([]);
  });
});

describe("midF — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 목록이 상한만큼 차고, 적재기가 목록을 모두 모은다",
    (id) => {
      const cat = CATALOGS[id].catalog();
      expect(
        Object.values(cat.short).every((n) => n === 0),
        JSON.stringify(cat.short),
      ).toBe(true);
      expect(cat.items).toHaveLength(CAP[id]);
      expect(targetOf(id).variants).toBe(CAP[id]);
      expect(planned(id)).toHaveLength(CAP[id]);
      // 생성기는 목록에서만 고른다 — 씨앗을 많이 돌려도 서로 다른 문항은 목록의 수를 넘지 않는다.
      expect(
        new Set(problems(id).map((p) => p.content)).size,
      ).toBeLessThanOrEqual(CAP[id]);
    },
  );
  it("난도의 상한 — 객관식 · 쉬운 꼴은 정한 수까지", () => {
    const count = (id: string, d: string) =>
      planned(id).filter((p) => p.difficulty === d).length;
    expect(count("M2-111", "응용")).toBeLessThanOrEqual(4);
    expect(count("M3-113", "응용")).toBeLessThanOrEqual(6);
    expect(count("M3-114", "응용")).toBeLessThanOrEqual(3);
    expect(planned("M3-111").every((p) => p.difficulty === "심화중")).toBe(
      true,
    );
    const two = planned("M3-112").filter((p) =>
      p.content.includes("공유하는 두 삼각형"),
    );
    expect(two.length).toBeLessThanOrEqual(3);
    expect(two.every((p) => p.difficulty === "심화하")).toBe(true);
  });
});

// ── M2-111 ──

const EQ = /일차방정식 \$(\d*)x\+(\d+)=(\d*)x\+(\d*)k\+(\d+)\$/;
function finiteRead(content: string) {
  const m = EQ.exec(content);
  if (!m) throw new Error(content);
  const num = (s: string) => (s === "" ? 1 : Number(s));
  const [a, b, c, qk, d] = [
    num(m[1]!),
    Number(m[2]),
    num(m[3]!),
    num(m[4]!),
    Number(m[5]),
  ];
  const two = content.includes("두 자리의 자연수");
  const ks = two
    ? Array.from({ length: 90 }, (_, i) => i + 10)
    : Array.from({ length: 9 }, (_, i) => i + 1);
  const D = a - c;
  const numer = (k: number) => qk * k + d - b;
  /** 기약분수의 분모 */
  const den = (k: number) => D / gcd(numer(k), D);
  const only25 = (x: number) => {
    let y = x;
    while (y % 2 === 0) y /= 2;
    while (y % 5 === 0) y /= 5;
    return y;
  };
  const kind = (k: number) =>
    den(k) === 1 ? "정수" : only25(den(k)) === 1 ? "유한" : "순환";
  return { ks, kind, den, numer, D, odd: only25(D) };
}
/**
 * 유한소수가 되는 k 의 모임 `fin` 으로 답을 낸다 — 실수(k 를 분자로 봄 등)도 같은 함수에 다른 모임을 넣어 잰다.
 * «있도록» 꼴은 fin 의 합 · 그때의 해 가운데 가장 큰 것, «없도록» 꼴은 나머지의 합 · 개수.
 */
function finiteAnswer(p: GapProblem, fin: number[]): number {
  const r = finiteRead(p.content);
  if (p.content.includes("있도록")) {
    if (p.content.includes("가장 큰 것"))
      return Math.max(...fin.map((k) => r.numer(k) / r.D));
    return fin.reduce((x, y) => x + y, 0);
  }
  const cyc = r.ks.filter((k) => !fin.includes(k));
  return p.content.includes("의 합")
    ? cyc.reduce((x, y) => x + y, 0)
    : cyc.length;
}

describe("M2-111 · 유한소수로 나타낼 수 없는 해", () => {
  it("발문의 방정식을 풀어 k 마다 가른다", () => {
    for (const p of problems("M2-111")) {
      const { ks, kind } = finiteRead(p.content);
      expect(
        ks.filter((k) => kind(k) === "정수"),
        p.content,
      ).toEqual([]);
      const cyc = ks.filter((k) => kind(k) === "순환");
      if (p.content.includes("될 수 없는 것")) {
        const vals = options(p).map((o) => latexValue(bare(o)));
        const hits = vals.flatMap((v, i) =>
          kind(v) !== "순환" ? [MARKS[i]] : [],
        );
        expect(hits, p.content).toEqual([p.answer]);
        continue;
      }
      // «기약분수로 나타내면 분모가 …» 꼴은 1차 검토(fix-mid1b)에서 «있도록» 두 꼴로 바꿨다.
      expect(p.content).not.toContain("기약분수로");
      const fin = ks.filter((k) => kind(k) === "유한");
      near(answerValue(p), finiteAnswer(p, fin), p.content);
      expect(cyc.length + fin.length).toBe(ks.length);
      distractorsDiffer(p);
      expect(p.content).not.toContain("값의 개수");
      // 1차 검토(fix-mid1b): 발문은 «나타낼 수 없도록 하는» · «나타낼 수 있도록 하는»으로 묻는다.
      expect(p.content).toMatch(/나타낼 수 (없|있)도록 하는/);
    }
  });
  it("핵심 실수로는 정답이 안 나온다 — 분자 대신 k 를 봄 · 3² 을 3 으로 봄", () => {
    for (const p of planned("M2-111")) {
      if (p.content.includes("될 수 없는 것")) continue;
      const { ks, numer, odd } = finiteRead(p.content);
      const ans = answerValue(p);
      const far = (v: number) => Math.abs(v - ans) > 1e-9;
      // 유한소수가 되는 k 를 «k 가 odd 의 배수»로 본 실수
      const kMistake = ks.filter((k) => k % odd === 0);
      if (kMistake.length > 0)
        expect(
          far(finiteAnswer(p, kMistake)),
          `k 를 본 실수 ${p.content}`,
        ).toBe(true);
      if (odd % 9 === 0) {
        // 분모의 3² 을 3 으로 보아 분자가 odd/3 의 배수면 된다고 본 실수
        const three = ks.filter((k) => numer(k) % (odd / 3) === 0);
        expect(far(finiteAnswer(p, three)), `3 으로 본 실수 ${p.content}`).toBe(
          true,
        );
        // 그 실수의 값이 보기에 있다(막는 흠 1 — 3 의 배수면 된다고 본 답)
        if (!p.content.includes("두 자리") && !p.content.includes("개수"))
          expect(
            (p.distractors ?? []).map((d) => latexValue(bare(d))),
            p.content,
          ).toContainEqual(finiteAnswer(p, three));
      }
    }
  });
  it("분자(qk+s)와 그 분자가 되어야 할 배수가 같은 문항은 꼴이 달라도 하나뿐이다(fix-mid1c)", () => {
    uniqueKeys(
      planned("M2-111").map((p) => {
        const { numer, odd } = finiteRead(p.content);
        return `${numer(1) - numer(0)}k+${numer(0)}|${odd}`;
      }),
    );
  });
  it("가장 큰 해를 묻는 꼴 — 순환소수인 보기를 지우고 가장 큰 것을 골라도 정답이 아니다(이항 부호를 틀린 값)", () => {
    let seen = 0;
    for (const p of planned("M2-111")) {
      if (!p.content.includes("가장 큰 것")) continue;
      seen += 1;
      const { numer, D } = finiteRead(p.content);
      const ans = answerValue(p);
      /** 분자 n / 분모 D 가 유한소수인가 */
      const finiteOf = (n: number) => {
        let y = D / gcd(n, D);
        while (y % 2 === 0) y /= 2;
        while (y % 5 === 0) y /= 5;
        return y === 1;
      };
      // 보기는 모두 분모가 D 의 약수인 분수다
      const finite = (p.distractors ?? [])
        .map((d) => latexValue(bare(d)))
        .filter((v) => finiteOf(Math.round(v * D)));
      expect(
        finite.some((v) => v > ans + 1e-9),
        p.content,
      ).toBe(true);
      // 그 값은 이항에서 부호를 틀린 분자 qk+(d+b) 로 같은 풀이를 한 답이다
      const [qk, s] = [numer(1) - numer(0), numer(0)];
      const m = /(\d+)x\+(\d+)=/.exec(p.content)!;
      const sWrong = s + 2 * Number(m[2]);
      const ok = Array.from({ length: 9 }, (_, i) => i + 1).filter((k) =>
        finiteOf(qk * k + sWrong),
      );
      expect(ok.length).toBeGreaterThan(0);
      const wrong = (qk * ok.at(-1)! + sWrong) / D;
      expect(
        (p.distractors ?? []).map((d) => latexValue(bare(d))),
        p.content,
      ).toContainEqual(wrong);
    }
    expect(seen).toBe(2);
  });
  it("공약수를 묶어 낸 해설 — «…이므로 …가 …의 배수»", () => {
    let seen = 0;
    for (const p of planned("M2-111")) {
      const m = /\$(\d+)k\+(\d+)=(\d+)\((\d*)k\+(\d+)\)\$/.exec(p.solution);
      if (!m) continue;
      seen += 1;
      const [q1, s1, g, q2, s2] = [m[1], m[2], m[3], m[4] || "1", m[5]].map(
        Number,
      );
      expect(g! * q2!).toBe(q1);
      expect(g! * s2!).toBe(s1);
    }
    expect(seen, "공약수를 묶는 해설이 하나도 없다").toBeGreaterThan(0);
  });
  it("같은 문항 0 — 열쇠: (물음의 꼴, 분모에 3² 이 있나, 유한소수가 되는 k 의 모임)", () => {
    const keys = planned("M2-111").map((p) => {
      const { ks, kind, odd } = finiteRead(p.content);
      const fin = ks.filter((k) => kind(k) === "유한");
      const form = p.content.includes("될 수 없는 것")
        ? "mc"
        : p.content.includes("두 자리")
          ? "two"
          : p.content.includes("가장 큰 것")
            ? "fmax"
            : p.content.includes("있도록")
              ? "fsum"
              : p.content.includes("의 합")
                ? "sum"
                : "count";
      // 두 자리 꼴은 «몇으로 나눈 나머지가 몇»이 같으면 같은 문항이다.
      const step = fin[1]! - fin[0]!;
      const set = form === "two" ? `${step}|${fin[0]! % step}` : fin.join(",");
      // 분모에 3² 이 있으면 «3 의 배수로는 부족하다»를 따지는 다른 문항이다.
      return `${form}${odd % 9 === 0 ? "9" : ""}|${set}`;
    });
    uniqueKeys(keys);
  });
});

// ── M3-111 ──

describe("M3-111 · 내심과 외접원이 자르는 호", () => {
  it("발문의 수와 그림의 좌표로 따로 잰다", () => {
    for (const p of problems("M3-111")) {
      const spec = p.figureSpec as Record<string, unknown>;
      const [A, B, C, P, Q, I, O] = ["A", "B", "C", "P", "Q", "I", "O"].map(
        (n) => pt(spec, n),
      ) as XY[];
      const radius = (spec.circles as { c: { radius: number } }).c.radius;
      for (const v of [A, B, C, P, Q])
        nearFig(dist(v!, O!), radius, "원 위의 점");
      nearFig(angleAt(B!, A!, I!), angleAt(B!, I!, C!), "∠B 의 이등분");
      nearFig(angleAt(C!, A!, I!), angleAt(C!, I!, B!), "∠C 의 이등분");
      expect(lineGap(Q!, B!, I!)).toBeLessThan(2e-3);
      expect(lineGap(P!, C!, I!)).toBeLessThan(2e-3);
      const central = (u: XY, w: XY) => angleAt(O!, u, w);
      const realA = angleAt(A!, B!, C!);
      const sumC = central(P!, A!) + central(C!, Q!);
      nearFig(sumC, 180 - realA, "두 호의 중심각의 합");
      // 중심이 BQ · CP 에 붙어 있지 않다(지름으로 읽히지 않게)
      expect(lineGap(O!, B!, Q!) / radius).toBeGreaterThan(0.12);
      expect(lineGap(O!, C!, P!) / radius).toBeGreaterThan(0.12);
      const R = /반지름의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$/.exec(p.content);
      const Agiven = /\\angle A=(\d+)\^\\circ\$이다/.exec(p.content);
      const BIC = /\\angle BIC=(\d+)\^\\circ\$이다/.exec(p.content);
      const angles = spec.angles as
        Record<string, { label: string }> | undefined;
      let A0: number;
      if (Agiven) {
        A0 = Number(Agiven[1]);
        expect(angles?.aA?.label).toBe(`${A0}°`);
      } else if (BIC) {
        A0 = 2 * (Number(BIC[1]) - 90);
        expect(angles?.aI?.label).toBe(`${BIC[1]}°`);
        nearFig(angleAt(I!, B!, C!), Number(BIC[1]), "그림의 ∠BIC");
      } else {
        // 거꾸로 — 그림에 각의 크기를 적지 않는다
        expect(angles).toBeUndefined();
        const total = /길이의 합이 \$(.+?)\\pi\\,\\mathrm\{cm\}\$일 때/.exec(
          p.content,
        )!;
        const L = latexValue(total[1]! || "1");
        A0 = 180 - (L * 180) / Number(R![1]);
        near(answerValue(p), A0, p.content);
        expect(
          (p.distractors ?? []).filter((d) => latexValue(bare(d)) > 90).length,
        ).toBeLessThanOrEqual(1);
      }
      nearFig(realA, A0, "그림의 ∠A");
      expect(A0, "90° 면 «중심각의 합 = ∠A» 실수가 맞는다").not.toBe(90);
      const piValue = (t: string) =>
        latexValue(bare(t).replace("\\pi", "") || "1");
      if (p.content.includes("몇 배"))
        near(answerValue(p), (180 - A0) / 360, p.content);
      else if (R && !p.content.includes("크기를 구하시오")) {
        const want = (Number(R[1]) * (180 - A0)) / 180;
        near(piValue(p.answer), want, p.content);
        if (p.content.includes("호 $PAQ$"))
          nearFig(
            central(P!, A!) + central(A!, Q!),
            180 - A0,
            "호 PAQ 의 중심각",
          );
        // 보기: 반원 이상은 하나까지
        const high = (p.distractors ?? []).filter(
          (d) => piValue(d) >= Number(R[1]) - 1e-9,
        );
        expect(high.length).toBeLessThanOrEqual(1);
        for (const d of p.distractors ?? [])
          expect(Math.abs(piValue(d) - want)).toBeGreaterThan(1e-7);
      }
      expect(p.solution.split("\n")[0]).toContain("이등분선");
      expect(p.solution.match(/따라서/g)?.length ?? 0).toBeLessThanOrEqual(1);
    }
  });
  it("같은 문항 0 — ∠A 는 한 번씩(묻는 꼴이 달라도)", () => {
    const As = planned("M3-111").map((p) => {
      const a = /\\angle A=(\d+)\^\\circ\$이다/.exec(p.content);
      const bic = /\\angle BIC=(\d+)\^\\circ/.exec(p.content);
      if (a) return a[1]!;
      if (bic) return String(2 * (Number(bic[1]) - 90));
      return bare(p.answer);
    });
    uniqueKeys(As);
    // 꼴이 다섯 다 실린다(호의 길이 · 몇 배 · 거꾸로 · ∠BIC · 호 PAQ)
    const list = planned("M3-111").map((p) => p.content);
    for (const mark of ["몇 배", "크기를 구하시오", "\\angle BIC", "호 $PAQ$"])
      expect(list.filter((c) => c.includes(mark)).length, mark).toBeGreaterThan(
        0,
      );
    // 서술형(gap4)이 쓰는 각은 쓰지 않는다
    for (const a of As) expect(["48", "56", "100", "108"]).not.toContain(a);
  });
});

// ── M3-112 ──

const SIDE = /\\overline\{([A-F]{2})\}=(\d+)\\,\\mathrm\{cm\}/g;
const COUNT = { 두: 2, 세: 3, 네: 4 } as const;
function chainRead(p: GapProblem) {
  const n =
    COUNT[
      /공유하는 (두|세|네) 삼각형/.exec(p.content)![1] as keyof typeof COUNT
    ];
  const verts = ["A", "B", "C", "D", "E", "F"].slice(0, n + 2);
  const names = [
    "AB",
    ...verts.slice(1, -1).map((v, i) => `${v}${verts[i + 2]}`),
  ];
  const last = `A${verts.at(-1)}`;
  // 합으로 주는 꼴(AB+CD · BC+DE)은 한 변의 길이가 아니다 — 끝변 AF 만 한 변이다
  const given = p.content.includes("+\\overline{CD}=")
    ? new Map([["AF", Number(/\\overline\{AF\}=(\d+)/.exec(p.content)![1])]])
    : new Map([...p.content.matchAll(SIDE)].map((m) => [m[1]!, Number(m[2])]));
  return { n, names, last, given, verts };
}
const alt = (xs: number[]) =>
  xs.reduce((s, v, i) => s + (i % 2 === 0 ? v : -v), 0);

describe("M3-112 · 이어진 삼각형들의 내접원", () => {
  it("변의 길이를 읽어 접선의 길이로 따로 푼다 · 그림의 원이 접한다 · 육각형은 볼록하다", () => {
    for (const p of problems("M3-112")) {
      const { n, names, last, given, verts } = chainRead(p);
      const v = answerValue(p);
      let sides: number[] = [];
      let lastLen: number;
      const tangent = /접선의 길이가 \$(\d+)\\,\\mathrm\{cm\}/.exec(p.content);
      if (tangent) {
        // 셋 — a 를 주면 a−b₄ 가 번갈아 더하고 뺀 값이라 b₄ 가 정해진다
        expect(n).toBe(3);
        sides = names.map((x) => given.get(x)!);
        lastLen = 2 * Number(tangent[1]) - alt(sides);
        near(v, lastLen, p.content);
      } else if (p.content.includes("+\\overline{CD}=")) {
        // 두 합과 끝변을 주고 EF 를 묻는다 — AF = (AB+CD) − (BC+DE) + EF
        const U = Number(/\\overline\{CD\}=(\d+)/.exec(p.content)![1]);
        const T = Number(/\\overline\{DE\}=(\d+)/.exec(p.content)![1]);
        const F = Number(/\\overline\{AF\}=(\d+)/.exec(p.content)![1]);
        lastLen = F;
        near(v, F - U + T, p.content);
        // 주어진 두 합의 차를 그대로 쓴 값은 답이 아니다
        expect(Math.abs(U - T - v), p.content).toBeGreaterThan(1e-7);
      } else if (p.content.includes("둘레")) {
        sides = names.map((x) => given.get(x)!);
        lastLen = alt(sides);
        near(v, sides.reduce((x, y) => x + y, 0) + lastLen, p.content);
      } else {
        const asked = /\$\\overline\{([A-F]{2})\}\$의 길이를 구하시오/.exec(
          p.content,
        )![1]!;
        if (asked === last) {
          sides = names.map((x) => given.get(x)!);
          lastLen = alt(sides);
          near(v, lastLen, p.content);
        } else {
          const i = names.indexOf(asked);
          const rest = names.map((x, j) => (j === i ? 0 : given.get(x)!));
          const sign = i % 2 === 0 ? 1 : -1;
          near(v, (given.get(last)! - alt(rest)) * sign, p.content);
          sides = names.map((x, j) => (j === i ? v : given.get(x)!));
          lastLen = given.get(last)!;
        }
      }
      distractorsDiffer(p);
      // 1차 검토(fix-mid1b): 답의 절반보다 짧은 보기는 그림과 뚜렷이 달라 풀지 않고 지워진다
      for (const d of p.distractors ?? [])
        expect(latexValue(bare(d)), p.content).toBeGreaterThanOrEqual(v / 2);
      // 두 삼각형이면 «이웃한 두 삼각형» 대신 «서로 외접한다»
      if (n === 2)
        expect(p.content).toContain(
          "두 삼각형 $ABC$, $ACD$의 내접원이 서로 외접한다",
        );
      // 우연히 같은 값이 없다 — 끝변이 다른 변과 같거나 이웃한 두 변이 같으면 «같은 변»으로 읽힌다
      if (sides.length) {
        expect(sides, p.content).not.toContain(lastLen);
        sides.forEach((s, i) => {
          if (i > 0) expect(s, p.content).not.toBe(sides[i - 1]);
        });
      }
      // 그림
      const spec = p.figureSpec as Record<string, unknown>;
      const A = pt(spec, "A");
      const known = [...names, last].filter((x) => given.has(x));
      if (known.length) {
        const scale =
          dist(pt(spec, known[0]![0]!), pt(spec, known[0]![1]!)) /
          given.get(known[0]!)!;
        for (const x of known)
          nearFig(
            dist(pt(spec, x[0]!), pt(spec, x[1]!)) / scale,
            given.get(x)!,
            `변 ${x}`,
          );
      }
      const circles = Object.values(
        spec.circles as Record<string, { center: string; radius: number }>,
      );
      expect(circles).toHaveLength(n);
      const outer = verts.slice(1);
      circles.forEach((c, i) => {
        const J = pt(spec, c.center);
        const [U, W] = [pt(spec, outer[i]!), pt(spec, outer[i + 1]!)];
        for (const [x, y] of [
          [A, U],
          [U, W],
          [W, A],
        ] as const)
          expect(Math.abs(lineGap(J, x, y) - c.radius)).toBeLessThan(1e-3);
        if (i > 0) {
          const prev = circles[i - 1]!;
          expect(
            Math.abs(dist(J, pt(spec, prev.center)) - c.radius - prev.radius),
          ).toBeLessThan(1e-3);
        }
      });
      // 볼록 — A 의 각 155° 이하, 바깥 꼭짓점의 안쪽 각 165° 미만
      const Ps = outer.map((x) => pt(spec, x));
      expect(angleAt(A, Ps[0]!, Ps.at(-1)!)).toBeLessThan(155.5);
      for (let i = 1; i < Ps.length - 1; i += 1)
        expect(
          angleAt(Ps[i]!, A, Ps[i - 1]!) + angleAt(Ps[i]!, A, Ps[i + 1]!),
        ).toBeLessThan(165);
      // 해설: 접점이 공통인 변 위에서 만나는 까닭
      expect(p.solution).toContain("두 원의 접점은 그 변 위에 있다");
      expect(p.content).not.toContain("\\cdots");
    }
  });
  it("같은 문항 0 — 둘레의 변을 공약수로 나누고 뒤집기까지 견준다(꼴마다)", () => {
    const keys = planned("M3-112").map((p) => {
      const { names, last, given } = chainRead(p);
      if (p.content.includes("+\\overline{CD}="))
        return `sum|${[...p.content.matchAll(/=(\d+)\\,\\mathrm/g)].map((m) => m[1]).join(",")}`;
      const all = [...names, last].map((x) => given.get(x) ?? answerValue(p));
      const a = reduce(all).join(",");
      const b = reduce([...all].reverse()).join(",");
      const form = p.content.includes("둘레")
        ? "per"
        : /접선의 길이가/.test(p.content)
          ? "three"
          : "side";
      return `${form}|${a < b ? a : b}`;
    });
    uniqueKeys(keys);
  });
});

// ── M3-113 ──

const FORM_VALUE: Record<string, (s: Record<string, number>) => number> = {
  "\\tan A+\\cos B": (s) => s.tA! + s.cB!,
  "\\sin A\\times\\tan B": (s) => s.sA! * s.tB!,
  "\\cos A\\div\\tan A": (s) => s.cA! / s.tA!,
  "\\sin A-\\cos A": (s) => s.sA! - s.cA!,
  "\\tan A-\\tan B": (s) => s.tA! - s.tB!,
};
const trig = (bc: number, ac: number, ab = Math.hypot(bc, ac)) => ({
  sA: bc / ab,
  cA: ac / ab,
  tA: bc / ac,
  sB: ac / ab,
  cB: bc / ab,
  tB: ac / bc,
  ab,
});
describe("M3-113 · 두 예각의 사인의 비", () => {
  it("직각삼각형을 세워 따로 잰다 · 그 꼴에서 일어나는 실수로는 답이 안 나온다", () => {
    for (const p of problems("M3-113")) {
      const r = /\\sin A:\\sin B=(\d+):(\d+)/.exec(p.content)!;
      const [m, n] = [Number(r[1]), Number(r[2])];
      const s = trig(m, n);
      const v = answerValue(p);
      const expr = /\$([^$]+)\$의 값을 구하시오/.exec(p.content);
      if (expr) {
        const f = FORM_VALUE[expr[1]!];
        expect(f, expr[1]).toBeDefined();
        near(v, f!(s), p.content);
        const hyp = f!(trig(m, n, m + n)); // 빗변을 m+n 으로 본 실수
        const swap = f!(trig(n, m)); // 비를 거꾸로 놓은 실수
        if (expr[1] !== "\\tan A-\\tan B")
          expect(Math.abs(hyp - v), `빗변 실수 ${p.content}`).toBeGreaterThan(
            1e-7,
          );
        // 비를 거꾸로 놓은 답과 정답이 다르다 — 모든 꼴(fix-mid1b: sin A+cos A 는 같아서 걷었다)
        expect(Math.abs(swap - v), `비를 거꾸로 ${p.content}`).toBeGreaterThan(
          1e-7,
        );
        // 마지막 줄은 대입한 식
        expect(p.solution.split("\n").at(-1)).toMatch(/^따라서 \$.+=.+=.+\$$/);
      } else if (p.content.includes("둘레")) {
        const per = Number(/둘레의 길이가 \$(\d+)/.exec(p.content)![1]);
        near(v, (m * per) / (m + n + s.ab), p.content);
        expect(Math.abs((n * per) / (m + n + s.ab) - v)).toBeGreaterThan(1e-7);
      } else if (p.content.includes("넓이")) {
        const area = Number(/넓이가 \$(\d+)/.exec(p.content)![1]);
        near(v, n * Math.sqrt((2 * area) / (m * n)), p.content);
        expect(m).not.toBe(n);
      } else {
        // 빗변에 내린 수선의 발 H 로 나뉜 조각 AH · BH(fix-mid1b — CH 는 비를 거꾸로 놓아도 같다)
        const hyp = Number(/\\overline\{AB\}=(\d+)/.exec(p.content)![1]);
        const k = hyp / s.ab;
        const [BC, AC] = [m * k, n * k];
        const asked = /\\overline\{([AB])H\}\$의 길이/.exec(p.content)![1];
        const AH = (AC * AC) / hyp;
        const BH = (BC * BC) / hyp;
        near(AH + BH, hyp, "AH + BH = AB");
        near(v, asked === "A" ? AH : BH, p.content);
        // 비를 거꾸로 놓으면 다른 조각이 나온다 — 그 값은 정답과 다르다
        const swapped = asked === "A" ? (BC * BC) / hyp : (AC * AC) / hyp;
        expect(Math.abs(swapped - v), p.content).toBeGreaterThan(1e-7);
      }
      distractorsDiffer(p);
      expect(p.solution).not.toMatch(/\(k\)\^\{2\}/);
    }
  });
  it("같은 문항 0 — 같은 비는 두 꼴까지, 같은 꼴은 한 번", () => {
    const list = planned("M3-113");
    const ratio = (p: GapProblem) => {
      const r = /\\sin A:\\sin B=(\d+):(\d+)/.exec(p.content)!;
      return reduce([Number(r[1]), Number(r[2])].sort((a, b) => a - b)).join(
        ":",
      );
    };
    const form = (p: GapProblem) =>
      /\$([^$]+)\$의 값을 구하시오/.exec(p.content)?.[1] ??
      (p.content.includes("둘레")
        ? "per"
        : p.content.includes("넓이")
          ? "area"
          : "alt");
    uniqueKeys(list.map((p) => `${form(p)}|${ratio(p)}`));
    const byRatio = new Map<string, number>();
    for (const p of list)
      byRatio.set(ratio(p), (byRatio.get(ratio(p)) ?? 0) + 1);
    for (const [, c] of byRatio) expect(c).toBeLessThanOrEqual(2);
  });
});

// ── M3-114 ──

const PARA =
  /\\overline\{AB\}=(\d*)(\\sqrt\{2\})?\\,\\mathrm\{cm\}\$, (?:\$\\overline\{AD\}=(\d+)\\,\\mathrm\{cm\}\$, )?\$\\angle A=(\d+)\^\\circ\$이다\. \$\\angle ADB=x\$라 할 때,? \$\\(sin|cos|tan) x/;
describe("M3-114 · 평행사변형의 대각선과 삼각비", () => {
  it("좌표로 평행사변형을 세워 각을 잰다 · 그림의 글자가 발문과 같다", () => {
    for (const p of problems("M3-114")) {
      const r = PARA.exec(p.content);
      if (!r) throw new Error(p.content);
      const ab = Number(r[1] || 1) * (r[2] ? Math.SQRT2 : 1);
      const deg = Number(r[4]);
      const rad = (deg * Math.PI) / 180;
      const fn = (f: string, t: number) =>
        f === "sin" ? Math.sin(t) : f === "cos" ? Math.cos(t) : Math.tan(t);
      /** ∠ADB — 좌표로 세워 잰다 */
      const xAt = (ad: number) => {
        const B: XY = [ab * Math.cos(rad), ab * Math.sin(rad)];
        return (angleAt([ad, 0], [0, 0], B) * Math.PI) / 180;
      };
      let ad: number;
      if (r[3]) {
        ad = Number(r[3]);
        const t = xAt(ad);
        expect(t, "예각만").toBeLessThan(Math.PI / 2);
        near(answerValue(p), fn(r[5]!, t), p.content);
        if (r[5] !== "tan")
          for (const d of p.distractors ?? [])
            expect(latexValue(bare(d))).toBeLessThanOrEqual(1);
        // 핵심 실수 — 수선의 발을 반대쪽에 둔 값(더하고 빼기)
        const wrongL = ad + ab * Math.cos(rad);
        if (wrongL > 0)
          expect(
            Math.abs(
              fn(r[5]!, Math.atan2(ab * Math.sin(rad), wrongL)) -
                answerValue(p),
            ),
          ).toBeGreaterThan(1e-7);
      } else {
        // 삼각비가 주어지고 변을 구한다
        const tanx = latexValue(/\\tan x=([^$]+)\$이다/.exec(p.content)![1]!);
        ad = answerValue(p);
        near(Math.tan(xAt(ad)), tanx, p.content);
      }
      distractorsDiffer(p);
      const spec = p.figureSpec as Record<string, unknown>;
      const dims = spec.dimensions as Record<string, { label: string }>;
      expect(dims.dAB!.label).toBe(`${r[1] || ""}${r[2] ? "√2" : ""} cm`);
      if (r[3]) expect(dims.dAD!.label).toBe(`${ad} cm`);
      else expect(dims.dAD, "답을 그림에 적지 않는다").toBeUndefined();
      const angles = spec.angles as Record<
        string,
        { label: string; vertex: string }
      >;
      expect(angles.aA!.label).toBe(`${deg}°`);
      expect(angles.aX!.label).toBe("x");
      expect(angles.aX!.vertex).toBe("D");
      const F = (x: string) => pt(spec, x);
      nearFig(dist(F("A"), F("B")) / dist(F("A"), F("D")), ab / ad, "변의 비");
      nearFig(angleAt(F("A"), F("B"), F("D")), deg, "그림의 ∠A");
      // 해설 — H 의 자리와 그 까닭
      expect(p.solution).toMatch(
        deg > 90 ? /둔각이므로 \$H\$는 변 \$DA\$의 연장선 위/ : /예각/,
      );
    }
  });
  it("같은 문항 0 — 삼각형 ABD 의 모양(두 변의 비와 끼인각)이 같으면 준 것과 물은 것이 달라도 하나", () => {
    const list = planned("M3-114");
    const keys = list.map((p) => {
      const r = PARA.exec(p.content)!;
      const two = [Number(r[1] || 1), Number(r[3] ?? answerValue(p))];
      // AB 가 √2 꼴이면 두 변을 바꾸면 다른 삼각형이다
      const sides = r[2] ? reduce(two) : reduce(two.sort((a, b) => a - b));
      // 1차 검토(fix-mid1b — 52 · 53): 꼴(삼각비를 묻나 · 변을 묻나)은 열쇠에 넣지 않는다
      return `${r[2] ? "√" : ""}${sides.join(",")}|${r[4]}`;
    });
    uniqueKeys(keys);
    const forms = list.map((p) => (PARA.exec(p.content)![3] ? "tri" : "side"));
    expect(forms.filter((f) => f === "side").length).toBeGreaterThan(0);
    expect(forms.filter((f) => f === "tri").length).toBeGreaterThan(0);
  });
  it("사인과 코사인을 바꾼(탄젠트는 거꾸로 놓은) 값이 정답과 같은 수는 싣지 않는다 — x=45° 거름", () => {
    for (const p of problems("M3-114")) {
      const r = PARA.exec(p.content)!;
      if (!r[3]) continue;
      const v = answerValue(p);
      const swapped =
        r[5] === "tan" ? 1 / v : Math.sqrt(Math.max(0, 1 - v * v));
      expect(Math.abs(swapped - v), p.content).toBeGreaterThan(1e-7);
    }
  });
});
