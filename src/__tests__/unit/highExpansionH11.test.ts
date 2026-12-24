// @vitest-environment node
/**
 * HC10211 이차방정식과 이차함수의 관계 — 확장 판(`common1/quadratics/x11.ts` · `x11extra.ts`)만 지킨다.
 * 공용 시험(`highExpansion.test.ts`)이 모든 차시에 거는 검산 · 변조 · 겹침 · 상한 · 표기 · 오답 설명의 검산(`audit`)
 * 위에, 이 차시의 칸 표 · 조사 · 기계 표기 · 정답 번호 · 경우가 둘로 갈리는 유형의 두 경우를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x11 } from "@/lib/examStudy/families/high/common1/quadratics/x11";
import { fitJosa } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10211";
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
  "기본 객관식": 18,
  "기본 단답형": 16,
  "기본 서술형": 12,
  "응용 객관식": 20,
  "응용 단답형": 28,
  "응용 서술형": 18,
  "심화하 객관식": 23,
  "심화하 단답형": 24,
  "심화하 서술형": 17,
  "심화중 객관식": 20,
  "심화중 단답형": 15,
  "심화중 서술형": 20,
  "심화상 객관식": 20,
  "심화상 단답형": 20,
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

describe("HC10211 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...xs]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  // 검토(2026-12-24 총괄 6)로 심화중 · 심화상의 새 구조(정수 k의 끝값 · 접점의 제곱의 합)를 판단이 하나뿐이라 응용으로
  // 옮겼다. 이 차시는 더 늘리지 않으므로(원장님) 심화중 · 심화상 칸에 새 구조를 두라는 요구는 걷는다.
  it("새 구조가 넷 이상의 칸에 있다", () => {
    const cells = new Set(
      fresh
        .filter(({ items }) => items.length)
        .map(({ f }) => `${f.difficulties[0]} ${f.formats[0]}`),
    );
    expect(cells.size).toBeGreaterThanOrEqual(4);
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

  it("기계 표기(1x, 1k, +-, + -, 물음표, 거듭제곱 꼴의 식)가 없다", () => {
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const t = textOf(f, d, v);
        // «-1\pm»의 1은 계수가 아니므로 뺀다.
        const hit =
          /(?<![\d._])1(?:[a-z]|\\(?!\\?(?:pm|times|le|ge|ne|cdot|right|div|dfrac)))(?![a-z])|\+-|\+ -|-\s*-\d|x\^1(?!\d)|\(\d+\)\+\(/.exec(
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

  it("객관식 새 구조는 오답 설명을 모두 계산으로 확인한다(audit가 있다)", () => {
    for (const s of x11.extra)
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

  it("접하게 하는 k가 둘인 유형: 두 k가 서로 다르고 각각 x축에 접하며 답이 두 접점의 제곱의 합이다", () => {
    for (const d of fam("touch-points-of-parametric-family").items) {
      const m = /x\^2-2kx([+-]\d*)k([+-]\d+)/.exec(d.content)!;
      const p = m[1].length === 1 ? Number(`${m[1]}1`) : Number(m[1]);
      const q = Number(m[2]);
      const r = Math.sqrt(p * p + 4 * q);
      const ks = [(p + r) / 2, (p - r) / 2];
      expect(Math.abs(ks[0] - ks[1])).toBeGreaterThan(1e-6);
      // 각 k에서 x²-2kx+pk+q의 판별식을 4로 나눈 값이 0이다.
      for (const k of ks)
        expect(Math.abs(k * k - (p * k + q))).toBeLessThan(1e-9);
      expect(
        Math.abs(ks[0] ** 2 + ks[1] ** 2 - Number(d.answer.replace(/\$/g, ""))),
      ).toBeLessThan(1e-6);
    }
  });

  it("k²이 없어지는 유형: 정수 k를 하나씩 넣어 본 끝값이 정답과 같다", () => {
    for (const d of fam("integer-k-when-square-cancels").items) {
      const m = /-2\(k([+-]\d+)\)x\+k\^2([+-]\d+)/.exec(d.content)!;
      const [p, q] = [Number(m[1]), Number(m[2])];
      const ks = Array.from({ length: 601 }, (_, i) => i - 300).filter(
        (k) => (k + p) ** 2 - (k * k + q) < 0,
      );
      const want = d.content.includes("최댓값")
        ? Math.max(...ks)
        : Math.min(...ks);
      expect(d.solution).toContain(`값은 $${want}$이다`);
    }
  });
});
