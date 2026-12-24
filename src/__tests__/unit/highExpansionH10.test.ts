// @vitest-environment node
/**
 * HC10210 이차방정식의 식 구하기 — 확장 판(`common1/roots/x10.ts` · `x10extra.ts`)만 지킨다.
 * 공용 시험(`highExpansion.test.ts`)이 모든 차시에 거는 검산 · 변조 · 겹침 · 상한 · 표기 · 오답 설명의 검산(`audit`)
 * 위에, 이 차시의 칸 표 · 조사 · 서술형 채점의 짜임 · 경우가 둘로 갈리는 유형의 두 경우를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x10 } from "@/lib/examStudy/families/high/common1/roots/x10";
import { fitJosa } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10210";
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
  "기본 객관식": 24,
  "기본 단답형": 24,
  "기본 서술형": 24,
  "응용 객관식": 19,
  "응용 단답형": 20,
  "응용 서술형": 15,
  "심화하 객관식": 19,
  "심화하 단답형": 20,
  "심화하 서술형": 20,
  "심화중 객관식": 15,
  "심화중 단답형": 16,
  "심화중 서술형": 19,
  // 2026-12-24 재검토: 네 근의 합과 곱에서 계수를 정하는 새 구조는 공개-136~140 과 판단이 같아 걷었다(-4).
  "심화상 객관식": 11,
  "심화상 단답형": 19,
  // 2026-12-24 검토: 세 실수의 범위는 공개한 문항과 평행이동 · 배수만 달라 늘리지 않는다(-5).
  "심화상 서술형": 15,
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
const fam = (key: string) => xs.find(({ f }) => f.id.endsWith(key))!;

describe("HC10210 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...xs]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  it("새 구조가 아홉 칸에 있고, 심화중 · 심화상에도 있다", () => {
    const cells = new Set(
      fresh
        .filter(({ items }) => items.length)
        .map(({ f }) => `${f.difficulties[0]} ${f.formats[0]}`),
    );
    expect(cells.size).toBeGreaterThanOrEqual(9);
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
    // «$r$이 $2k$»처럼 수식 뒤의 «이»는 바른 조사이므로, 빈 수식 «$$이»만 센다.
    const broken =
      /([가-힣])(를|을)는|방향를|이다이므로|다로 답|이다이다|\$\$이|이다\.이다|하였다했다|[을를]을|[을를]를 /;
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
        if (fitJosa(d.content) !== d.content)
          bad.push(`${f.id} ${v + 1}: 발문의 조사`);
      }
    expect(bad).toEqual([]);
  });

  it("기계 표기(1x, +-, + -, 물음표, 거듭제곱 꼴의 식)가 없다", () => {
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const t = textOf(f, d, v);
        // «-1\pm»의 1은 계수가 아니므로 뺀다.
        const hit =
          /(?<![\d.])1(?:[a-z]|\\(?!\\?(?:pm|times|le|ge|ne|cdot|right|div)))(?![a-z])|\+-|\+ -|-\s*-\d|x\^1(?!\d)|\(\d+\)\+\(/.exec(
            t,
          );
        if (t.split("$").some((s, i) => i % 2 === 1 && s.includes("?")))
          bad.push(`${f.id} ${v + 1}: 수식 안의 물음표`);
        if (hit)
          bad.push(
            `${f.id} ${v + 1}: ${t.slice(Math.max(0, hit.index - 15), hit.index + 15)}`,
          );
      }
    expect(bad).toEqual([]);
  });

  it("서술형 새 구조는 기준마다 다른 풀이 · 부분 점수 · 오류가 있고, 부분 점수가 만점과 다르다", () => {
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

  it("객관식 새 구조와 수 보기를 고친 넓힌 유형은 오답 설명을 모두 계산으로 확인한다(audit가 있다)", () => {
    for (const s of x10.extra)
      if (s.format === "객관식")
        expect(typeof s.more?.audit, s.key).toBe("function");
  });

  it("한 유형의 객관식 정답 번호 하나가 문항의 삼분의 일을 넘지 않는다", () => {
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

  it("경우가 둘로 갈리는 유형은 두 경우의 답이 서로 다르다", () => {
    // 두 근의 비와 차: t와 -t의 두 방정식은 일차항의 계수가 달라야 한다(두 근의 합이 0이 아님).
    for (const d of fam("equation-from-ratio-and-difference").items) {
      const [a, b] = d.answer.split(" 또는 ");
      expect(a).not.toBe(b);
    }
    // 정수 근: k의 값이 둘 이상이고 서로 다르다.
    for (const d of fam("integer-roots-with-parameter").items) {
      const ks = d.answer.match(/k=(-?\d+)/g) ?? [];
      expect(ks.length).toBeGreaterThanOrEqual(2);
      expect(new Set(ks).size).toBe(ks.length);
    }
    // 한 근이 다른 근의 제곱: t를 실제로 구해 두 q가 다르고 합이 답과 같다.
    for (const d of fam("constant-when-one-root-is-square-of-other").items) {
      const S = Number(/x\^2-(\d+)x/.exec(d.content)![1]);
      const ts = [
        (-1 + Math.sqrt(1 + 4 * S)) / 2,
        (-1 - Math.sqrt(1 + 4 * S)) / 2,
      ];
      const qs = ts.map((t) => t ** 3);
      expect(Math.abs(qs[0] - qs[1])).toBeGreaterThan(1e-6);
      for (const t of ts) expect(Math.abs(t + t * t - S)).toBeLessThan(1e-9);
      expect(
        Math.abs(qs[0] + qs[1] - Number(d.answer.replace(/\$/g, ""))),
      ).toBeLessThan(1e-6);
    }
  });

  it("이차항의 계수를 잘못 본 풀이: 갑이 실제로 잘못 보았고 정답이 다시 구한 값과 같다", () => {
    for (const d of fam("product-when-leading-coefficient-misread").items) {
      const [p1, p2, q1, q2] = (
        d.content.match(/두 근 \$(-?\d+)\$, \$(-?\d+)\$/g) ?? []
      ).flatMap((s) => (s.match(/-?\d+/g) ?? []).map(Number));
      const S = q1 + q2;
      const T = (S * p1 * p2) / (p1 + p2);
      expect(p1 * p2).not.toBe(T);
      expect(d.solution).toContain(`=${S + T}$`);
    }
  });
});
