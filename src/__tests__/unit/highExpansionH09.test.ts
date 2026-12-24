// @vitest-environment node
/**
 * HC10209 이차방정식의 근과 계수의 관계 — 확장 판(`common1/roots/x09.ts` · `x09extra.ts`)만 지킨다.
 * 공용 시험(`highExpansion.test.ts`)이 모든 차시에 거는 검산 · 변조 · 겹침 · 상한 · 표기 · 오답 설명의 검산(`audit`)
 * 위에, 이 차시의 칸 표 · 조사 · 서술형 채점의 짜임 · 조건을 뺀 경우의 답을 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x09 } from "@/lib/examStudy/families/high/common1/roots/x09";
import { sameKeys } from "@/lib/examStudy/families/high/more";
import { fitJosa } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10209";
const sizeOf = (f: { paramDomain: { kind: string; size?: number } }) =>
  f.paramDomain.kind === "finite" ? (f.paramDomain.size ?? 0) : 0;
const drafts = (fs: ReturnType<typeof highItemFamilies>) =>
  fs
    .filter((f) => f.high.lesson === LESSON)
    .map((f) => ({
      f,
      items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
    }));
const v1 = drafts(highItemFamilies());
const xs = drafts(highExpansionFamilies());
const fresh = xs.filter(({ f }) => !f.id.includes("~2"));

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const CELLS = {
  // 2026-12-24 검토 반영: 겹치는 문항을 빼고(채우지 않음) 난도 표시 다섯 유형을 옮겼다.
  "기본 객관식": 21,
  "기본 단답형": 19,
  "기본 서술형": 28,
  "응용 객관식": 23,
  "응용 단답형": 28,
  "응용 서술형": 23,
  "심화하 객관식": 19,
  "심화하 단답형": 25,
  "심화하 서술형": 23,
  "심화중 객관식": 16,
  "심화중 단답형": 20,
  "심화중 서술형": 15,
  "심화상 객관식": 19,
  "심화상 단답형": 16,
  "심화상 서술형": 19,
};

const textOf = (
  f: (typeof xs)[number]["f"],
  d: (typeof xs)[number]["items"][number],
  v: number,
) => {
  const note = [...f.high.notes.values()][v];
  return [
    d.content,
    d.answer,
    d.solution,
    JSON.stringify(d.rubric ?? ""),
    ...(note?.distractors ?? []),
  ].join("\n");
};

describe("HC10209 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...xs]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  // 2026-12-24 검토가 새 구조 다섯의 난도 표시를 옮겨(심화중 → 심화하 · 응용 등) 심화중 객관식 · 서술형, 심화상
  // 단답형에는 새 구조가 없다. 원장님 지시로 새 구조 찾기를 멈춰 채우지 않는다.
  it("새 구조가 칸 열다섯 가운데 열두 칸에 있다(검토 뒤 난도 표시를 옮긴 결과)", () => {
    const cells = new Set(
      fresh
        .filter(({ items }) => items.length)
        .map(({ f }) => `${f.difficulties[0]} ${f.formats[0]}`),
    );
    expect(cells.size).toBeGreaterThanOrEqual(12);
    for (const d of ["심화중", "심화상"])
      expect(
        [...cells].some((c) => c.startsWith(d)),
        d,
      ).toBe(true);
  });

  it("새 구조 한 유형은 다섯 문항을 넘지 않는다(같은 판단의 수만 다른 문항은 다섯까지)", () => {
    for (const { f, items } of fresh)
      expect(items.length, f.id).toBeLessThanOrEqual(5);
  });

  it("조사와 맺음이 깨진 곳이 없다", () => {
    const broken =
      /([가-힣])(를|을)는|방향를|이다이므로|다로 답|이다이다|\$이 \$|이다\.이다|하였다했다|[을를]을|[을를]를 /;
    // «길이가» · «넓이가»는 낱말 끝의 «이»이므로 «[가-힣]이가 »에서 뺀다.
    const doubled = /[가-힣](?<![길넓높깊])이가 /;
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const t = textOf(f, d, v);
        const hit = broken.exec(t) ?? doubled.exec(t);
        if (hit)
          bad.push(
            `${f.id} ${v + 1}: ${t.slice(Math.max(0, hit.index - 20), hit.index + 20)}`,
          );
        // 받침과 맞지 않는 조사는 fitJosa가 고친다. 고친 뒤와 글이 같아야 한다.
        if (fitJosa(d.content) !== d.content)
          bad.push(`${f.id} ${v + 1}: 발문의 조사`);
      }
    expect(bad).toEqual([]);
  });

  it("기계 표기(1x, +-, + -, 물음표)가 없다", () => {
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const t = textOf(f, d, v);
        const hit = /(?<![\d.])1[a-z\\](?![a-z])|\+-|\+ -|-\s*-\d/.exec(t);
        // 물음표는 수식 안의 것만 센다(발문 끝 «값은?»은 글이다).
        if (t.split("$").some((s, i) => i % 2 === 1 && s.includes("?")))
          bad.push(`${f.id} ${v + 1}: 수식 안의 물음표`);
        if (hit)
          bad.push(
            `${f.id} ${v + 1}: ${t.slice(Math.max(0, hit.index - 15), hit.index + 15)}`,
          );
      }
    expect(bad).toEqual([]);
  });

  it("서술형 새 구조는 기준마다 다른 풀이 · 부분 점수 · 오류가 있고, 셋이 서로 다르다", () => {
    type Crit = {
      role?: string;
      expected: string;
      alternatives?: string[];
      errors?: string[];
      scoring?: { partial?: { condition: string }[] };
    };
    const bad: string[] = [];
    for (const { f, items } of fresh) {
      if (f.formats[0] !== "서술형") continue;
      for (const [v, d] of items.entries()) {
        // 마지막 «답» 기준은 결론만 채점하므로(부분 점수 없음) 풀이 기준만 본다.
        const cs = (
          ((d.rubric as { criteria?: Crit[] } | undefined)?.criteria ??
            []) as Crit[]
        ).filter((c) => c.role !== "answer");
        if (cs.length < 3) bad.push(`${f.id} ${v + 1}: 기준 ${cs.length}`);
        for (const [i, c] of cs.entries()) {
          if (!c.alternatives?.length)
            bad.push(`${f.id} ${v + 1}: 기준 ${i + 1}에 다른 풀이 없음`);
          if (!c.errors?.length)
            bad.push(`${f.id} ${v + 1}: 기준 ${i + 1}에 오류 없음`);
          const part = (c.scoring?.partial ?? []).map((p) => p.condition);
          if (!part.length)
            bad.push(`${f.id} ${v + 1}: 기준 ${i + 1}에 부분 점수 없음`);
          for (const p of part)
            if (p === c.expected) bad.push(`${f.id} ${v + 1}: 부분 = 만점`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("객관식 새 구조는 오답 설명을 모두 계산으로 확인한다(audit가 있다)", () => {
    for (const s of x09.extra)
      if (s.format === "객관식")
        expect(typeof s.more?.audit, s.key).toBe("function");
  });

  it("한 유형의 객관식 정답 번호 하나가 문항의 삼분의 일을 넘지 않는다(넷이면 둘까지)", () => {
    const bad: string[] = [];
    for (const { f, items } of xs) {
      if (f.formats[0] !== "객관식" || items.length < 3) continue;
      const at = new Map<string, number>();
      for (const d of items) at.set(d.answer, (at.get(d.answer) ?? 0) + 1);
      for (const [m, c] of at)
        if (c > Math.ceil(items.length / 3))
          bad.push(`${f.id} ${m} ${c}/${items.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("버리는 값이 있는 유형은 그 조건(실근 · 자연수)을 빼면 답이 둘이 된다", () => {
    // 고른 조건은 차시를 만들 때 정해지므로 만든 유형에서 읽는다.
    const spec = (key: string) => {
      const found = xs.find(({ f }) => f.id.endsWith(key))!.f.high.spec;
      expect(found.args.length, key).toBeGreaterThan(0);
      return found;
    };
    // 두 실근이 서로의 역수: 곱이 1이 되는 k는 둘이고 실근인 것은 하나
    for (const [p, q, u] of spec("sum-when-real-roots-are-reciprocal")
      .args as unknown as number[][]) {
      const real = [p, q].filter((k) => Math.abs(k + u) > 2);
      expect([p, q].length - real.length).toBe(1);
    }
    for (const [p, q, r, s] of spec("opposite-real-roots")
      .args as unknown as number[][]) {
      const neg = [p, q].filter((k) => s * (k - r) < 0);
      expect(neg.length).toBe(1);
    }
    for (const [p, q, u] of spec("real-roots-with-equal-sum-and-product")
      .args as unknown as number[][]) {
      const real = [p, q].filter((k) => (k + u) * (k + u - 4) > 0);
      expect(real.length).toBe(1);
    }
    // 두 근이 모두 양수이고 차가 d: 차의 조건만으로는 k가 둘이고 양수 조건이 하나를 버린다
    for (const [k1, k2, d] of spec("positive-roots-with-difference")
      .args as unknown as number[][]) {
      const u = (4 - k1 - k2) / 2;
      const w = (u * u - d * d - k1 * k2) / 4;
      for (const k of [k1, k2]) expect((k + u) ** 2 - 4 * (k + w)).toBe(d * d);
      const positive = [k1, k2].filter((k) => k + u > 0 && k + w > 0);
      expect(positive).toEqual([k1]);
    }
    // 연속하는 두 자연수: α는 n과 1-n 둘이고 1-n은 자연수가 아니다
    for (const [n] of spec("consecutive-natural-roots")
      .args as unknown as number[][])
      expect(1 - n).toBeLessThan(1);
    // 직각삼각형: 빗변을 주어진 수로 둔 경우를 버리는 문항과 남기는 문항이 모두 있다
    const kinds = new Set(
      (spec("right-triangle-from-roots").args as unknown as number[][]).map(
        ([r, l]) => r > 3 * l,
      ),
    );
    expect(kinds.size).toBe(2);
  });

  it("«같은 수» 열쇠는 k를 옮기거나 부호를 바꾼 opposite-real-roots 조건을 같은 것으로 본다", () => {
    const s = x09.extra.find((v) => v.key === "opposite-real-roots")!;
    // p=-2, q=3, r=1, σ=1 과 k를 5 옮긴 p=3, q=8, r=6
    expect(sameKeys(s, [-2, 3, 1, 1])).toEqual(sameKeys(s, [3, 8, 6, 1]));
    // k → -k: p=-3, q=2, r=-1, σ=-1
    expect(sameKeys(s, [-2, 3, 1, 1])).toEqual(sameKeys(s, [-3, 2, -1, -1]));
    expect(sameKeys(s, [-2, 3, 1, 1])).not.toEqual(sameKeys(s, [-2, 3, 2, 1]));
  });
});
