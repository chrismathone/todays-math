import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g5BridgeAnchors,
  g5BridgeFamilies,
} from "@/lib/examStudy/families/reasoning/g5Bridge";
import { bouquets } from "@/lib/examStudy/families/reasoning/g5Bridge/bouquets";
import { panels } from "@/lib/examStudy/families/reasoning/g5Bridge/panels";
import { tripleProducts } from "@/lib/examStudy/families/reasoning/g5Bridge/tripleProducts";
import { twoNumbers } from "@/lib/examStudy/families/reasoning/g5Bridge/twoNumbers";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

const ints = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const seq = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const show = (rows: number[][]) =>
  rows.map((row) => `$(${row.join(", ")})$`).join(", ");

const rangeText = (value: string) => value.replace(/\$[^$\n]+\$/g, "");
function checkMath(text: string) {
  expect(bareNumbers(text)).toEqual([]);
  expect(josaFaults(text)).toEqual([]);
  expect(rangeText(text)).not.toMatch(/[a-zA-Z$]/);
  expect(text).not.toMatch(
    /undefined|NaN|Infinity|\$\$|\\\\[a-zA-Z]|소인수|방정식|연립|미지수|\\(?:sqrt|p?mod|bmod)|합동식|최댓값|최솟값/,
  );
  for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g)) {
    katex.renderToString(math, {
      strict: "error",
      throwOnError: true,
      trust: false,
    });
  }
}

it("교재 두 자료의 같은 차시에서 실제 개념만 연결한다", () => {
  const concepts = JSON.parse(
    readFileSync("data/concept-blank/e5.json", "utf8"),
  ).concepts as { id: string; section: string }[];
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e5.json", "utf8"),
  ) as { sectionKey: string; conceptIds: string[] }[];
  expect(Object.keys(g5BridgeAnchors).sort()).toEqual(
    g5BridgeFamilies.map((f) => f.id).sort(),
  );
  for (const f of g5BridgeFamilies) {
    const ids = g5BridgeAnchors[f.id];
    expect(f.grade).toBe("초5");
    expect(f.id).toMatch(/^reasoning-g5-bridge-[a-z-]+$/);
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      expect(
        lessons.find((l) => l.sectionKey === concept.section)?.conceptIds,
      ).toContain(id);
    }
  }
  for (const [id, difficulty] of [
    ["e5-1-2-5-c1", "심화상"],
    ["e5-1-2-5-c2", "심화중"],
  ]) {
    expect(
      g5BridgeFamilies.filter(
        (f) =>
          f.difficulty === difficulty && g5BridgeAnchors[f.id].includes(id),
      ).length,
    ).toBeGreaterThanOrEqual(2);
  }
});

for (const author of g5BridgeFamilies) {
  describe(author.id, () => {
    it("변형은 실제 조건이 다르고, 순환시 답과 갈래가 연달아 나오지 않는다", () => {
      const cases = author.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      expect(
        new Set(cases.map((q) => q.content.replace(/[\s$]/g, ""))).size,
      ).toBe(cases.length);
      for (const field of ["answer", "branch"] as const) {
        const values = cases.map((q) => q[field]);
        expect(new Set(values).size).toBeGreaterThanOrEqual(2);
        for (const value of new Set(values)) {
          expect(values.filter((v) => v === value).length).toBeLessThanOrEqual(
            values.length / 2,
          );
        }
      }
      const family = createReasoningFamily(author);
      const cycle = seq(cases.length).map((i) => family.generate(-17, i));
      for (const [i, draft] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        const branch = (text: string) =>
          cases.find((q) => q.content === text)!.branch;
        expect(draft.answer).not.toEqual(next.answer);
        expect(branch(draft.content)).not.toEqual(branch(next.content));
        expect(family.verify(draft).valid).toBe(true);
        const damaged = structuredClone(draft.rubric!);
        damaged.criteria[0].alternatives.length = 0;
        for (const edit of [
          { content: draft.content.replace(/\d+/, "0") },
          { answer: "답 없음" },
          { parameters: next.parameters },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { rubric: damaged },
          { figureSpec: {} },
        ]) {
          expect(family.verify({ ...draft, ...edit }).valid).toBe(false);
        }
      }
    });

    it.each(author.cases)("지면 검산, 조판, 구조 손상 검사 %#", (q) => {
      expect(author.solve(q.content)).toBe(q.answer);
      const { corrected, insight } = proofreadReasoningCase(author, q);
      expect(corrected).toEqual(q);
      expect(q.steps.length).toBeGreaterThanOrEqual(6);
      expect(q.steps.at(-1)).toContain(q.answer);
      expect(q.steps.join("\n")).not.toMatch(
        /[?？]|하자\.|보자\.|봅시다|[가-힣]요\.|[가-힣]니다\.|단계/,
      );
      for (const m of q.methods) expect(new Set(Object.values(m)).size).toBe(4);
      checkMath(
        [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap(Object.values),
          insight,
        ].join("\n"),
      );
      expect(() => author.solve(q.content, {})).toThrow();
      for (const change of ["", "-2", "0", "99999999", "□"]) {
        expect(() => author.solve(q.content.replace(/\d+/, change))).toThrow();
      }
      for (const text of [
        q.content + "\n",
        q.content.slice(1),
        q.content + " 단, 하나는 뺀다.",
        q.content.replace(/\$[^$]+\$/, ""),
      ]) {
        expect(() => author.solve(text)).toThrow();
      }
    });
  });
}

it.each(bouquets.cases)(
  "양쪽 상자와 꽃다발 각각의 송이 수가 필요하다 %#",
  (q) => {
    const [r, t, red, yellow] = ints(q.content);
    expect(q.parameters).toEqual({
      roses: r,
      tulips: t,
      roseBox: red,
      tulipBox: yellow,
    });
    // Compare how many bouquets can be made from each actual number of boxes.
    const fits = (per: number, box: number) =>
      seq(red * yellow)
        .map((i) => (i * box) / per)
        .filter(Number.isInteger);
    const roses = fits(r, red),
      tulips = fits(t, yellow);
    const first = roses.find((k) => tulips.includes(k))!;
    const [count, x, y] = ints(q.answer);
    expect(count).toBe(first);
    expect([x * red, y * yellow]).toEqual([r * count, t * count]);
    expect(roses[0]).toBeLessThan(count);
    expect(tulips[0]).toBeLessThan(count);
    expect(tulips.find((k) => k % red === 0)).not.toBe(count);
    expect(roses.find((k) => k % yellow === 0)).not.toBe(count);
    expect(q.branch === "one-box-fits").toBe(red % r === 0 || yellow % t === 0);
  },
);

it.each(panels.cases)(
  "그림 사이와 양 끝의 빈 곳을 실제로 세어 첫 공통 길이를 찾는다 %#",
  (q) => {
    const [w, h, g] = ints(q.content);
    const margins = q.content.includes("끝에도");
    expect(q.parameters).toEqual({ upper: w, lower: h, gap: g, margins });
    function widths(tile: number, space: number, edges: boolean) {
      return seq(20).map((n) => tile * n + space * (n - 1 + Number(edges) * 2));
    }
    const first = widths(w, g, margins),
      second = widths(h, g, margins);
    const width = first.find((n) => second.includes(n))!;
    expect(ints(q.answer)).toEqual([
      width,
      first.indexOf(width) + 1,
      second.indexOf(width) + 1,
    ]);
    expect(Math.max(first[0], second[0])).toBeLessThan(width);
    expect(
      widths(w, 0, margins).find((n) => widths(h, 0, margins).includes(n)),
    ).not.toBe(width);
    expect(
      widths(w, g, !margins).find((n) => widths(h, g, !margins).includes(n)),
    ).not.toBe(width);
  },
);

// Each member of the set is a witness failing exactly that one condition.
function missOne(flags: boolean[], witnesses: Set<number>) {
  if (flags.filter((v) => !v).length === 1) witnesses.add(flags.indexOf(false));
  return flags.every(Boolean);
}

it.each(twoNumbers.cases)(
  "상한과 서로 다름, 네 배수 조건을 각각 빼면 다른 짝이 생긴다 %#",
  (q) => {
    const [n, a, b, c, d] = ints(q.content);
    expect(q.parameters).toEqual({
      limit: n,
      sumA: a,
      sumB: b,
      gapA: c,
      gapB: d,
    });
    const relaxed = new Set<number>();
    const solutions: number[][] = [];
    for (let sum = 2; sum <= 4 * n; sum++) {
      for (let gap = 0; gap < sum; gap++) {
        const x = (sum - gap) / 2,
          y = (sum + gap) / 2;
        if (!Number.isInteger(x)) continue;
        if (
          missOne(
            [
              sum % a === 0,
              sum % b === 0,
              gap % c === 0,
              gap % d === 0,
              gap > 0,
              y <= n,
            ],
            relaxed,
          )
        )
          solutions.push([x, y]);
      }
    }
    expect(relaxed.size).toBe(6);
    expect(show(solutions.sort(([x, y], [u, v]) => x - u || y - v))).toBe(
      q.answer,
    );
    expect(q.branch === "remove-odd-sums").toBe(a % 2 === 1 && b % 2 === 1);
  },
);

it.each(tripleProducts.cases)(
  "각 쌍의 곱을 모두 검사해야 하며 같은 두 수나 두 조건 중 하나만으로는 답이 늘어난다 %#",
  (q) => {
    const [s, a, b] = ints(q.content);
    expect(q.parameters).toEqual({ total: s, a, b });
    const factors = new Set<number>(),
      products = new Set<number>();
    const answers: number[][] = [];
    for (let x = 1; x <= s; x++) {
      for (let y = x; y <= s; y++) {
        for (let z = y; z <= s; z++) {
          const numbers = [x * y, x * z, y * z];
          const distinct = x < y && y < z;
          const correctSum = x + y + z === s;
          if (
            missOne(
              [
                distinct,
                correctSum,
                ...[a, b].map((n) => numbers.every((v) => v % n === 0)),
              ],
              factors,
            )
          )
            answers.push([x, y, z]);
          if (distinct && correctSum)
            missOne(
              numbers.map((v) => v % a === 0 && v % b === 0),
              products,
            );
        }
      }
    }
    expect(factors.size).toBe(4);
    expect(products.size).toBe(3);
    expect(show(answers)).toBe(q.answer);
  },
);

it("목록 밖에 있는 지면 수치도 다시 풀고, 답이 없으면 거부한다", () => {
  const unseen = [
    [bouquets, "3", [30, 9, 20]],
    [panels, "4", [29, 6, 5]],
    [twoNumbers, "45", [6, 36, 13, 43]],
    [tripleProducts, "13", [3, 4, 6]],
  ] as const;
  for (const [f, number, answer] of unseen) {
    const fresh = f.cases[0].content.replace(/\d+/, number);
    expect(f.cases.some((c) => c.content === fresh)).toBe(false);
    expect(ints(f.solve(fresh))).toEqual(answer);
  }
  expect(() =>
    twoNumbers.solve(twoNumbers.cases[0].content.replace(/\d+/, "10")),
  ).toThrow();
  expect(() =>
    tripleProducts.solve(tripleProducts.cases[0].content.replace(/\d+/, "14")),
  ).toThrow();
});
