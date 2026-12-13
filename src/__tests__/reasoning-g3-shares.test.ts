// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  conceptsUsed,
  josaFaults,
  negativeSigns,
} from "@/lib/elementary/rules";
import { reasoningJosa } from "@/lib/examStudy/families/reasoning/reasoningJosa";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { g3DepthFamilies } from "@/lib/examStudy/families/reasoning/g3Depth";
import { g3ReachFamilies } from "@/lib/examStudy/families/reasoning/g3Reach";
import { g3BridgeFamilies } from "@/lib/examStudy/families/reasoning/g3Bridge";
import { g3MediumFamilies } from "@/lib/examStudy/families/reasoning/g3Medium";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";
import {
  g3SharesFamilies as families,
  g3SharesAnchors as anchors,
} from "@/lib/examStudy/families/reasoning/g3Shares";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

const previous = [
  ...g3DepthFamilies,
  ...g3MediumFamilies,
  ...g3BridgeFamilies,
  ...g3ReachFamilies,
  ...lowerFamilies.filter((f) => f.grade === "초3"),
];
const family = (suffix: string) =>
  families.find((f) => f.id === "reasoning-g3-shares-" + suffix)!;
const distinct = (items: readonly unknown[]) =>
  expect(new Set(items.map((v) => JSON.stringify(v))).size).toBe(items.length);
const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const digits = (str: string) =>
  Array.from(str.matchAll(/\d+/g), (m) => Number(m[0]));
const tex = (v: number | string) => `$${v}$`;
const frac = (a: number, b: number) => tex(`\\frac{${a}}{${b}}`);
const tuple = (xs: readonly (number | string)[]) => tex(`(${xs.join(", ")})`);
const terms: Record<string, string> = {
  "e3-1-6-3-c1": "분수와 똑같이 나눈 조각",
  "e3-1-6-3-c2": "분자가 $1$인 분수가 모인 크기",
  "e3-1-6-7-c1": "소수 비교의 첫 단계",
  "e3-1-6-7-c2": "소수 한 자리 비교",
  "e3-2-4-1-c1": "묶음 전체의 분수",
  "e3-2-4-1-c2": "분모가 세는 묶음",
  "e3-2-4-1-c3": "묶는 방법과 분수",
  "e3-2-4-2-c1": "전체의 단위분수만큼",
  "e3-2-4-2-c2": "단위분수만큼과 나눗셈",
  "e3-2-4-4-c2": "가분수",
  "e3-2-4-4-c5": "가분수의 경계",
  "e3-2-4-5-c1": "대분수",
  "e3-2-4-5-c2": "대분수를 가분수로 바꾸기",
  "e3-2-4-6-c1": "가분수의 크기 비교",
  "e3-2-4-6-c2": "대분수의 크기 비교",
  "e3-2-4-6-c3": "가분수와 대분수 비교",
};

it("uses actual textbook concepts shared by the two levels of each new lesson", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e3.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e3.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { markdown: string }[];
  }[];
  const all = [...previous, ...families];
  distinct(all.map((f) => f.id));
  distinct(all.flatMap((f) => f.cases.map((c) => c.content)));
  const wording = (s: string) =>
    s.replace(/\$[^$]+\$/g, "#").replace(/[^가-힣#]/g, "");
  const earlier = new Set(
    previous.flatMap((f) => f.cases.map((q) => wording(q.content))),
  );
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect([...new Set(Object.values(anchors).flat())].sort()).toEqual(
    Object.keys(terms).sort(),
  );
  for (const level of ["심화중", "심화상"]) {
    const selected = families.filter((f) => f.difficulty === level);
    expect(selected.map((f) => f.section.split(" ")[0]).sort()).toEqual([
      "1-6-3",
      "1-6-7",
      "2-4-1",
      "2-4-2",
      "2-4-4",
      "2-4-5",
      "2-4-6",
    ]);
  }
  for (const f of families) {
    expect(f.id).toMatch(/^reasoning-g3-shares-[a-z]+(?:-[a-z]+)*$/);
    expect(f.grade).toBe("초3");
    expect(previous.some((old) => old.section === f.section)).toBe(false);
    for (const q of f.cases)
      expect(earlier.has(wording(q.content))).toBe(false);
    const ids = anchors[f.id];
    expect([1, 2]).toContain(ids.length);
    distinct(ids);
    const other = families.find(
      (g) => g.section === f.section && g.difficulty !== f.difficulty,
    )!;
    expect(ids.some((id) => anchors[other.id].includes(id))).toBe(true);
    for (const id of ids) {
      const c = concepts.find((v) => v.id === id)!;
      expect(c.term).toBe(terms[id]);
      expect(c.section.split("::").at(-1)).toBe(f.section);
      const lesson = lessons.find((v) => v.sectionKey === c.section)!;
      expect(lesson.title).toBe(f.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some((d) => d.markdown.includes("**" + c.term + "**")),
      ).toBe(true);
    }
  }
});

for (const f of families)
  describe(f.id, () => {
    it("has separate mathematical prompts, proofs, scoring and balanced branches", () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      for (const k of [
        "parameters",
        "content",
        "answer",
        "steps",
        "methods",
      ] as const)
        distinct(f.cases.map((q) => q[k]));
      for (const k of ["branch", "answer"] as const) {
        const items = f.cases.map((q) => q[k]);
        for (const v of new Set(items))
          expect(items.filter((x) => x === v).length, v).toBeLessThanOrEqual(
            items.length / 2,
          );
      }
    });
    it.each(f.cases)(
      "re-solves the original and the exact proofread page %#",
      (q) => {
        expect(f.solve(q.content)).toBe(q.answer);
        const { corrected, changes, numericLinks, insight } =
          proofreadReasoningCase(f, q);
        expect(f.solve(corrected.content)).toBe(corrected.answer);
        expect(changes).toEqual([]);
        expect(numericLinks).toBeGreaterThan(0);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(
          q.content.replace(/\$[^$]+\$/g, "수").length,
        ).toBeLessThanOrEqual(215);
        for (const s of q.steps) {
          expect(s).toMatch(/다\.$/);
          expect(s).not.toMatch(
            /[?？①-⑳]|단계|하자|해 ?보|봅시다|합니다|습니다|하세요|^\s*\$?\d+\$?[).]/,
          );
        }
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const m of q.methods) {
          distinct(Object.values(m));
          for (const field of Object.values(m))
            expect(field.length).toBeGreaterThan(12);
        }
        const text = [
          f.title,
          insight,
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(text).not.toMatch(
          /좌표|절댓값|음수|비율|평균|확률|공배수|약수|배수|통분|약분|방정식|미지수|최솟값|최댓값|이상|이하|미만|undefined|NaN|Infinity/,
        );
        expect(text.replace(/\$[^$\n]+\$/g, "")).not.toMatch(/[$\\0-9A-Za-z]/);
        expect(bareNumbers(text)).toEqual([]);
        expect(conceptsUsed(text)).toEqual([]);
        expect(negativeSigns(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(text).not.toMatch(/\\div(?:0|\d{2})/);
        // The shared proofreader checks particles on math itself. Counters
        // written after the math have their own Korean final sounds.
        expect(text).not.toMatch(
          /\$(?:(?:쪽|장|칸|점|명|권|묶음|번|조각)(?:가|를|는|와|로)|(?:개|자루|자리|가지|봉지)(?:이|을|은|과|으로))(?![가-힣])/u,
        );
        // Comparisons and changes of representation are allowed. Arithmetic
        // must use whole counts only, never fractions or decimal operands.
        for (const [formula] of text.matchAll(/\$[^$]+\$/g)) {
          expect(
            (formula.match(/[+\-]|\\(?:times|div|cdot)/g) ?? []).length,
          ).toBeLessThanOrEqual(1);
          if (/\\frac|\d\.\d/.test(formula))
            expect(formula).not.toMatch(/[+\-]|\\(?:times|div|cdot)/);
        }
      },
    );
    it("rejects truncated, injected, unbounded or missing printed conditions", () => {
      for (const q of f.cases) {
        expect(() => f.solve(q.content, { version: 1 })).toThrow();
        const sentences = q.content.slice(0, -1).split(/(?<=[가-힣])\. /);
        const damaged = [
          q.content.slice(1),
          q.content.slice(0, -1),
          q.content + "\n",
          q.content + " 하나만 쓰세요.",
          ...sentences.map(
            (_, i) => sentences.filter((_, j) => j !== i).join(". ") + ".",
          ),
        ];
        for (const m of q.content.matchAll(/\$[^$\n]+\$/g)) {
          for (const v of ["", "□", "$-1$", "$00000$", "$999999999$"])
            damaged.push(
              q.content.slice(0, m.index) +
                v +
                q.content.slice(m.index + m[0].length),
            );
        }
        for (const page of damaged) expect(() => f.solve(page), page).toThrow();
      }
    });
    it("round-trips every draft and refuses mutations to givens, answer, rubric or solution", () => {
      const adapter = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => {
        const draft = adapter.generate(0, i);
        expect(adapter.verify(draft)).toMatchObject({
          valid: true,
          errors: [],
        });
        const q = f.cases.find((c) => c.content === draft.content)!;
        expect(draft.parameters).toEqual(q.parameters);
        const rubric = structuredClone(draft.rubric);
        if (rubric?.revision !== 2) throw Error("Missing method rubric");
        expect(rubric.totalPoints).toBe(2 * q.methods.length + 1);
        q.methods.forEach((m, j) =>
          expect(rubric.criteria[j]).toMatchObject({
            points: 2,
            expected: m.full,
            alternatives: [m.alternative],
            errors: [m.error],
            scoring: { partial: [{ points: 1, condition: m.partial }] },
          }),
        );
        rubric.criteria[0].scoring.partial[0].condition = q.methods[0].error;
        const other = f.cases[(f.cases.indexOf(q) + 1) % f.cases.length];
        for (const patch of [
          { rubric },
          { parameters: other.parameters },
          { answer: "다른 답" },
          { content: other.content },
          { solution: other.steps.join("\n") },
          { figureSpec: { version: 1 } },
          { difficultyBasis: [] },
        ]) {
          expect(adapter.verify({ ...draft, ...patch }).valid).toBe(false);
        }
        return q;
      });
      distinct(cycle.map((q) => q.content));
      cycle.forEach((q, i) => {
        const next = cycle[(i + 1) % cycle.length];
        expect(next.branch).not.toBe(q.branch);
        expect(next.answer).not.toBe(q.answer);
      });
    });
  });

// For every independent printed datum, replace only that datum (including
// every repetition of a common denominator). A second valid result is a
// witness that dropping the clue would no longer determine the answer.
function witnesses(
  f: ReasoningFamily,
  values: number[],
  actual: string,
  domains: number[][],
  answer: (row: number[]) => string,
  page: (row: number[]) => string,
) {
  expect(answer(values)).toBe(actual);
  for (let i = 0; i < values.length; i++) {
    const choices = domains[i].map((n) =>
      values.map((v, j) => (j === i ? n : v)),
    );
    const different = choices.find((row) => {
      const result = answer(row);
      return (
        result &&
        result !== actual &&
        !f.cases.some((c) => c.content === page(row))
      );
    });
    expect(
      different,
      `${values} missing alternative for field ${i}`,
    ).toBeDefined();
    expect(f.solve(page(different!))).toBe(answer(different!));
  }
}
function change(text: string, values: readonly (number | string)[]) {
  let i = 0;
  return reasoningJosa(text.replace(/\$[^$]+\$/g, () => tex(values[i++])));
}

const scraps = family("scraps");
it.each(scraps.cases)(
  "accounts for two distinct originals, including same-colour cuts %#",
  (q) => {
    const [first, second, red, yellow] = digits(q.content);
    expect(q.parameters).toEqual({ first, second, red, yellow });
    const answer = ([a, b, r, y]: number[]) => {
      if (a === b) return "";
      // Glue the smaller scraps back in either colour, then try both
      // colours for the other cut without reusing that first original.
      const rows = new Set<number>();
      const total = r + y - (a - 1) - (b - 1);
      for (const x of [0, 1])
        for (const z of [0, 1]) {
          const uncut = [r, y];
          uncut[x] -= a;
          uncut[z] -= b;
          if (uncut.some((n) => n < 0)) continue;
          rows.add(uncut[0] + Number(!x) + Number(!z));
        }
      return [...rows]
        .sort((x, y) => x - y)
        .map((v) => frac(v, total))
        .join(", ");
    };
    witnesses(
      scraps,
      [first, second, red, yellow],
      q.answer,
      [span(2, 9), span(2, 9), span(1, 16), span(1, 16)],
      answer,
      (v) => change(q.content, v),
    );
    const values = q.answer.split(", ");
    expect(values.length).toBeGreaterThanOrEqual(2);
    for (const v of values) {
      const [x, n] = digits(v);
      expect(x * (red + yellow)).not.toBe(red * n);
      expect(q.steps.join(" ")).toContain(frac(1, n));
      expect(q.steps.join(" ")).toContain("넓이");
      expect(q.steps.slice(0, -1).join(" ")).toContain(v);
    }
    expect(() =>
      scraps.solve(change(q.content, [first, second, 1, 1])),
    ).toThrow();
    expect(() =>
      scraps.solve(q.content.replace("다른 한 조각", "같은 조각")),
    ).toThrow();
  },
);
it("distinguishes all original cuts after forgetting colour names", () => {
  distinct(
    scraps.cases.map((q) => {
      const [a, b, r, y] = digits(q.content);
      return [a, b, Math.min(r, y), Math.max(r, y)];
    }),
  );
});

const pouch = family("pouch");
function drawAnswer([d, red, yellow, big, small]: number[]) {
  const blue = d - red - yellow;
  if (blue <= 0 || big <= small) return "";
  // Build all possible draws one piece at a time. Success means the
  // greatest and next greatest counts both reach their respective goals.
  const stock = [red, yellow, blue];
  let frontier = [[0, 0, 0]],
    last: number[][] = [];
  for (let k = 0; k <= d; k++) {
    const bad = frontier.filter((row) => {
      const [a, b] = [...row].sort((x, y) => y - x);
      return a < big || b < small;
    });
    if (!bad.length)
      return `$${k}$조각이고 한 조각 덜 꺼내서 만들 수 없는 경우는 ${last
        .sort((a, b) => a[0] - b[0] || a[1] - b[1])
        .map(tuple)
        .join(", ")}`;
    last = bad;
    const next = new Map<string, number[]>();
    for (const row of bad)
      for (const i of [0, 1, 2]) {
        if (row[i] === stock[i]) continue;
        const more = row.slice();
        more[i]++;
        next.set(more.join(), more);
      }
    frontier = Array.from(next.values());
  }
  return "";
}
it.each(pouch.cases)(
  "certifies the least guaranteed draw and every smaller obstruction %#",
  (q) => {
    const [red, whole, yellow, d, large, e, small, g] = digits(q.content);
    expect([d, e, g]).toEqual([whole, whole, whole]);
    expect(q.steps.join(" ")).toContain(frac(1, whole));
    expect(q.parameters).toEqual({ whole, red, yellow, large, small });
    const page = ([n, a, b, x, y]: number[]) =>
      change(
        q.content,
        [a, b, x, y].map((v) => `\\frac{${v}}{${n}}`),
      );
    const smallDomain = span(1, 10);
    witnesses(
      pouch,
      [whole, red, yellow, large, small],
      q.answer,
      [span(5, 25), span(1, 18), span(1, 18), smallDomain, smallDomain],
      drawAnswer,
      page,
    );
    for (const row of q.answer.match(/\$\([^)]+\)\$/g)!)
      expect(q.steps.slice(0, -1).join(" ")).toContain(row);
    const example = q.steps.find((s) => s.startsWith("예를 들어 "))!;
    const [prior, next] = Array.from(example.matchAll(/\$\([^)]+\)\$/g), (m) =>
      digits(m[0]),
    );
    const count = digits(q.answer)[0];
    expect(q.answer).toContain(tuple(prior));
    expect(next.reduce((s, x) => s + x, 0)).toBe(count);
    expect(next.filter((x, i) => x === prior[i] + 1)).toHaveLength(1);
    expect(
      next.every(
        (x, i) => x >= prior[i] && x <= [red, yellow, whole - red - yellow][i],
      ),
    ).toBe(true);
    expect(
      next.some(
        (x, i) => x >= large && next.some((y, j) => j !== i && y >= small),
      ),
    ).toBe(true);
    expect(() =>
      pouch.solve(q.content.replace(frac(red, whole), frac(red, whole + 1))),
    ).toThrow();
    expect(() =>
      pouch.solve(page([whole, red, yellow, whole, small])),
    ).toThrow();
    expect(() =>
      pouch.solve(q.content.replace("다른 색", "같은 색")),
    ).toThrow();
  },
);
it("changes draw structures even after relabelling the three colours", () => {
  distinct(
    pouch.cases.map((q) => {
      const [r, d, y, , a, , b] = digits(q.content);
      return [[r, y, d - r - y].sort((i, j) => i - j), a, b];
    }),
  );
});

const middle = family("middle");
const decimal = (v: number) => `${Math.floor(v / 10)}.${v % 10}`;
const decimals = (s: string) =>
  [...s.matchAll(/\$(\d)\.(\d)\$/g)].map(
    (m) => 10 * Number(m[1]) + Number(m[2]),
  );
it.each(middle.cases)(
  "checks both strict rankings including all tied digits %#",
  (q) => {
    const [start, end] = decimals(q.content);
    expect(q.parameters).toEqual({ start, end });
    const reverse = (v: number) => (v % 10) * 10 + Math.floor(v / 10);
    const between = (x: number, y: number, z: number) =>
      (x < y && y < z) || (x > y && y > z);
    const choices = span(0, 99);
    const answer = ([a, b]: number[]) =>
      choices
        .filter(
          (v) =>
            between(a, v, b) && between(reverse(a), reverse(v), reverse(b)),
        )
        .map((v) => tex(decimal(v)))
        .join(", ");
    const values = choices.filter((x) => x % 10);
    witnesses(middle, [start, end], q.answer, [values, values], answer, (v) =>
      change(q.content, v.map(decimal)),
    );
    const proper = choices.filter((v) => between(start, v, end));
    const other = choices.filter((v) =>
      between(reverse(start), reverse(v), reverse(end)),
    );
    expect(proper.some((v) => !other.includes(v))).toBe(true);
    expect(other.some((v) => !proper.includes(v))).toBe(true);
    expect(() => middle.solve(change(q.content, ["1.2", "1.3"]))).toThrow();
    expect(() =>
      middle.solve(q.content.replace("오른쪽 숫자부터", "왼쪽 숫자부터")),
    ).toThrow();
  },
);
it("uses different ranges even up to shifts and transposition", () => {
  distinct(
    middle.cases.map((q) => {
      const [a, b, c, d] = digits(q.content);
      return [b < d, [c - a, Math.abs(d - b)].sort()];
    }),
  );
});

const records = family("records");
function permute(values: number[]): number[][] {
  if (!values.length) return [[]];
  return values.flatMap((v, i) =>
    permute(values.filter((_, j) => j !== i)).map((other) => [v, ...other]),
  );
}
const rankOrders = permute([0, 1, 2, 3, 4]).map((order) => {
  const tally = (row: number[]) =>
    row.filter((x, i) => row.slice(0, i).every((y) => x > y));
  return { order, left: tally(order), right: tally([...order].reverse()) };
});
it.each(records.cases)(
  "verifies all five-card orders and both recorded sequences %#",
  (q) => {
    const values = decimals(q.content);
    const shown = values.pop()!;
    const [left, right, position] = digits(q.content).slice(10, 13);
    const cards = values;
    expect(q.parameters).toEqual({ cards, position, shown, left, right });
    const wholeParts = new Set(cards.map((x) => Math.floor(x / 10)));
    expect(wholeParts.size).toBeGreaterThan(1);
    expect(wholeParts.size).toBeLessThan(cards.length);
    expect(q.steps[0]).toContain("오른쪽");
    const sorted = [...values].sort((a, b) => a - b);
    const printed = (rank: number[]) =>
      tuple(rank.map((r) => decimal(sorted[r])));
    const matches = ([l, r, k, x]: number[]) =>
      rankOrders.filter(
        (v) =>
          v.left.length === l &&
          v.right.length === r &&
          sorted[v.order[k - 1]] === x,
      );
    const answer = (row: number[]) =>
      matches(row)
        .map((v) => printed(v.order))
        .sort()
        .join(", ");
    const page = ([l, r, k, x]: number[]) =>
      change(q.content, [...values.map(decimal), l, r, k, decimal(x)]);
    const data = [left, right, position, shown];
    witnesses(
      records,
      data,
      q.answer,
      [span(1, 5), span(1, 5), span(1, 5), values],
      answer,
      page,
    );
    for (const v of matches(data)) {
      const proof = q.steps.find((s) => s.startsWith(printed(v.order)))!;
      expect(proof).toContain(printed(v.left));
      expect(proof).toContain(printed(v.right));
    }
    const changed = values.map((x) =>
      x === shown ? x : x + 10 > 99 ? x - 10 : x + 10,
    );
    for (let i = 0; i < 5; i++) {
      if (values[i] === shown) continue;
      const copy = values.slice();
      if (values.includes(changed[i]))
        changed[i] = span(1, 99).find((n) => n % 10 && !values.includes(n))!;
      copy[i] = changed[i];
      const revised = change(q.content, [
        ...copy.map(decimal),
        left,
        right,
        position,
        decimal(shown),
      ]);
      const candidates = permute(copy)
        .filter((order) => {
          const highs = (list: number[]) =>
            list.filter((v, j) => v === Math.max(...list.slice(0, j + 1)))
              .length;
          return (
            order[position - 1] === shown &&
            highs(order) === left &&
            highs([...order].reverse()) === right
          );
        })
        .map((v) => tuple(v.map(decimal)))
        .sort();
      if (!candidates.length) expect(() => records.solve(revised)).toThrow();
      else expect(records.solve(revised)).toBe(candidates.join(", "));
    }
    expect(() => records.solve(page([4, 4, position, shown]))).toThrow();
    expect(() =>
      records.solve(q.content.replace("모든 수", "바로 앞 수")),
    ).toThrow();
  },
);
it("has different puzzles after removing card values, initial order and reflections", () => {
  distinct(
    records.cases.map((q) => {
      const cards = decimals(q.content);
      const shown = cards.pop()!;
      const rank = cards.sort((a, b) => a - b).indexOf(shown);
      const [l, r, pos] = digits(q.content).slice(10, 13);
      return [
        rank,
        [
          [l, r, pos],
          [r, l, 6 - pos],
        ].sort()[0],
      ];
    }),
  );
});

const marbles = family("marbles");
// Enumerate sorted bag contents. A witness needs an actual packing of
// all red marbles, with exactly the printed number of two-colour bags.
function bagAnswer([total, red, size, mixed]: number[]) {
  if (total % size || size < 2 || total <= red || mixed * size >= total)
    return "";
  const all = total / size;
  const possible: number[] = [];
  function fill(count: number, rest: number, atLeast: number): boolean {
    if (count === 0) return !rest;
    for (let k = atLeast; k < size && k <= rest; k++)
      if (fill(count - 1, rest - k, k)) return true;
    return false;
  }
  for (let number = 0; number <= all - mixed; number++)
    if (fill(mixed, red - number * size, 1)) possible.push(number);
  if (possible.includes(0)) return "";
  return possible.map((v) => frac(v, all)).join(", ");
}
it.each(marbles.cases)(
  "reconstructs actual bag fillings for every fraction %#",
  (q) => {
    const data = digits(q.content);
    const [total, red, size, mixed] = data;
    expect(q.parameters).toEqual({ total, red, size, mixed });
    witnesses(
      marbles,
      data,
      q.answer,
      [span(6, 90), span(1, total - 1), span(2, 9), span(1, 6)],
      bagAnswer,
      (v) => change(q.content, v),
    );
    const rows = q.steps.filter((s) =>
      s.includes("두 색을 섞을 봉지에 빨간 구슬을 차례로"),
    );
    const answers = q.answer.split(", ");
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows).toHaveLength(answers.length);
    for (const [i, line] of rows.entries()) {
      const [p, bags] = digits(answers[i]);
      const counts = digits(line.split("차례로 ")[1].split(" 넣으면")[0]);
      expect(line).toContain(answers[i]);
      expect(counts).toHaveLength(mixed);
      expect(counts.every((c) => c > 0 && c < size)).toBe(true);
      expect(counts.reduce((r, n) => r + n, p * size)).toBe(red);
      expect(
        counts.reduce((v, n) => v + size - n, (bags - mixed - p) * size),
      ).toBe(total - red);
    }
    expect(() =>
      marbles.solve(change(q.content, [total + 1, red, size, mixed])),
    ).toThrow();
    expect(() =>
      marbles.solve(change(q.content, [total, 1, size, mixed])),
    ).toThrow();
    expect(() =>
      marbles.solve(q.content.replace("두 색이 함께", "한 색만")),
    ).toThrow();
  },
);

const cartons = family("cartons");
function cartonAnswer([s, d]: number[]) {
  const possible: string[] = [];
  // Compare the fractions as actual selected book counts in both
  // packings. No use of the author's per-box increment.
  for (let boxes = 1; boxes < s; boxes++) {
    const packs = s - boxes;
    if (packs <= boxes || packs % boxes) continue;
    for (let a = 1; a <= boxes; a++)
      for (let b = 1; b <= packs; b++) {
        if (b - a !== d || a * packs !== b * boxes) continue;
        possible.push(tex(`(\\frac{${b}}{${packs}},\\frac{${a}}{${boxes}})`));
      }
  }
  return possible.join(", ");
}
it.each(cartons.cases)(
  "checks each pair including the all-marked possibility %#",
  (q) => {
    const [total, gap] = digits(q.content);
    expect(q.parameters).toEqual({ total, gap });
    witnesses(
      cartons,
      [total, gap],
      q.answer,
      [span(5, 35), span(1, total)],
      cartonAnswer,
      (v) => change(q.content, v),
    );
    const pairs = q.answer.split(", ");
    expect(pairs.length).toBeGreaterThanOrEqual(2);
    for (const item of pairs) {
      const [chosen, packs, marked, boxes] = digits(item);
      expect(chosen * boxes).toBe(packs * marked);
      expect(boxes + packs).toBe(total);
      expect(chosen - marked).toBe(gap);
      expect(q.steps.slice(0, -1).join(" ")).toContain(item);
    }
    // A non-uniform packing can meet the two numerical clues and still
    // have no valid equal-sized boxes. All boxes below are nonempty.
    const uneven = span(2, total - 1).some((boxes) =>
      span(1, boxes - 1).some((marked) => {
        const packed = total - boxes;
        const chosen = marked + gap;
        return (
          packed - chosen >= boxes - marked &&
          chosen * boxes !== packed * marked
        );
      }),
    );
    expect(uneven).toBe(true);
    expect(() => cartons.solve(change(q.content, [total, total]))).toThrow();
    expect(() => cartons.solve(q.content.replace("같은 수씩 ", ""))).toThrow();
  },
);
it("cannot obtain the same carton puzzle by scaling both readings", () => {
  distinct(
    cartons.cases.map((q) => {
      const [s, d] = digits(q.content);
      return [
        s / d,
        q.answer.split(", ").map((value) => {
          const [, a, , b] = digits(value);
          return a / b;
        }),
      ];
    }),
  );
});

const misread = family("misread");
function pencilAnswer([a, b, x, y, total]: number[], more: boolean) {
  function test(d: number, distance: number) {
    const accepted: number[] = [];
    for (let correct = 1; correct <= d + distance; correct++)
      if (Math.abs(d - correct) === distance) accepted.push(d * correct);
    return accepted;
  }
  const success: string[] = [];
  for (const r of test(a, x))
    for (const s of test(b, y))
      if (more ? r + s > total : r + s < total) success.push(tuple([r, s]));
  return success.join(", ");
}
it.each(misread.cases)(
  "checks both signs of both mistaken shares and strict equality %#",
  (q) => {
    const [, a, , b, gapA, gapB, bound] = digits(q.content);
    const more = q.content.includes("많았습니다");
    const row = [a, b, gapA, gapB, bound];
    expect(q.parameters).toEqual({ a, b, gapA, gapB, bound, more });
    const page = ([p, r, x, y, t]: number[]) =>
      change(q.content, [`\\frac{1}{${p}}`, `\\frac{1}{${r}}`, x, y, t]);
    witnesses(
      misread,
      row,
      q.answer,
      [span(2, 9), span(2, 9), span(1, 9), span(1, 9), span(1, 99)],
      (v) => pencilAnswer(v, more),
      page,
    );
    const swapped = q.content.replace(
      more ? "많았습니다" : "적었습니다",
      more ? "적었습니다" : "많았습니다",
    );
    const other = pencilAnswer(row, !more);
    if (other) expect(misread.solve(swapped)).toBe(other);
    else expect(() => misread.solve(swapped)).toThrow();
    expect(other).not.toBe(q.answer);
    const all = span(a, 99).flatMap((u) =>
      span(b, 99)
        .filter(
          (v) =>
            u % a === 0 &&
            v % b === 0 &&
            Math.abs(u / a - a) === gapA &&
            Math.abs(v / b - b) === gapB,
        )
        .map((v) => [u, v]),
    );
    expect(all).toHaveLength(4);
    expect(all.filter(([u, v]) => u + v === bound)).toHaveLength(1);
    expect(
      all
        .filter(([u, v]) => (more ? u + v > bound : u + v < bound))
        .map(tuple)
        .join(", "),
    ).toBe(q.answer);
    expect(() => misread.solve(q.content.replace("분모", "분자"))).toThrow();
    expect(() =>
      misread.solve(q.content.replace(frac(1, a), frac(2, a))),
    ).toThrow();
  },
);

const matches = family("matches");
// Allocate matches two and four first. After fixing their intersection,
// the first group can take fourth-only students and the fifth group can
// take second-only students. For the rest they compete for unused students.
// Group three can share those students independently.
function teamAnswer([size, ...ds]: number[], adjacent = true, wrap = true) {
  if (ds.some((d) => size % d)) return "";
  const [a, b, c, d, e] = ds.map((v) => size / v);
  for (let kids = 1; kids <= size; kids++) {
    const viable: number[] = [];
    for (let common = 0; common <= Math.min(b, d); common++) {
      const left = kids - (b + d - common);
      if (left < 0 || kids < c) continue;
      const first = Math.max(0, a - (d - common)),
        last = Math.max(0, e - (b - common));
      if (adjacent) {
        if (left < c || left < (wrap ? first + last : Math.max(first, last)))
          continue;
      } else if (kids < (wrap ? a + e : Math.max(a, e))) continue;
      viable.push(common);
    }
    if (viable.length)
      return `출전한 학생 $${kids}$명, 둘째와 넷째 경기에 모두 출전한 학생 ${viable.map((v) => tex(v) + "명").join(", ")}`;
  }
  return "";
}
it.each(matches.cases)(
  "independently seats each team and needs every match and rest rule %#",
  (q) => {
    const [size, ...terms] = digits(q.content);
    const denominators = terms.filter((_, i) => i % 2 === 1);
    expect(q.parameters).toEqual({ size, denominators });
    const row = [size, ...denominators];
    const page = ([n, ...ds]: number[]) =>
      change(q.content, [n, ...ds.map((d) => `\\frac{1}{${d}}`)]);
    witnesses(
      matches,
      row,
      q.answer,
      [span(8, 75), ...denominators.map(() => span(2, 9))],
      (v) => teamAnswer(v),
      page,
    );
    expect(teamAnswer(row, false, true)).not.toBe(q.answer);
    expect(teamAnswer(row, true, false)).not.toBe(q.answer);
    const [kids, ...overlap] = digits(q.answer);
    const [a, b, c, d, e] = denominators.map((x) => size / x);
    const proof = q.steps.filter((s) =>
      s.startsWith("셋째 경기에 더 나갈 수 있는"),
    );
    expect(proof).toHaveLength(overlap.length);
    for (const [i, p] of overlap.entries()) {
      const fresh = kids - a - e - p;
      const [
        ,
        usedFirst,
        freeFirst,
        ,
        usedLast,
        freeLast,
        ,
        ,
        ,
        required,
        extra,
        needed,
        one,
        ,
        used,
        two,
      ] = digits(proof[i]);
      expect(usedFirst).toBe(d - p);
      expect(usedLast).toBe(b - p);
      expect([required, extra, needed]).toEqual([c, fresh, c - fresh]);
      expect(one).toBe(used);
      expect(one + two + fresh).toBe(c);
      expect(one).toBeLessThanOrEqual(freeFirst);
      expect(two).toBeLessThanOrEqual(freeLast);
      expect(freeFirst + usedFirst).toBe(a);
      expect(freeLast + usedLast).toBe(e);
    }
    expect(() =>
      matches.solve(q.content.replace("마지막 경기", "넷째 경기")),
    ).toThrow();
    expect(() => matches.solve(page([size + 1, ...denominators]))).toThrow();
    expect(() => matches.solve(page([size, 2, 2, 2, 2, 2]))).toThrow();
  },
);
it("changes the game schedule even up to reversing the order or scaling the class", () => {
  distinct(
    matches.cases.map((q) => {
      const ds = digits(q.content)
        .slice(1)
        .filter((_, i) => i % 2 === 1);
      return [ds.join(), ds.reverse().join()].sort()[0];
    }),
  );
});

const turns = family("turns");
function turnedAnswer([t, b, k, f]: number[]) {
  if (t < b || t < k || t < f) return "";
  const pairs: string[] = [];
  // Enumerate how many unflipped cards remain improper. The other
  // unflipped ones remain proper both before and after the turn.
  for (let fixed = 0; fixed <= t - k; fixed++) {
    const up = k - (b - fixed),
      down = k - (f - fixed),
      same = k - up - down;
    if (Math.min(up, down, same) < 0) continue;
    pairs.push(tuple([up, same]));
  }
  return pairs.join(", ");
}
it.each(turns.cases)(
  "classifies every selected and unselected card, counting equal labels on both sides %#",
  (q) => {
    const data = digits(q.content).slice(0, 4);
    const [total, before, turned, after] = data;
    expect(q.parameters).toEqual({ total, before, turned, after });
    witnesses(
      turns,
      data,
      q.answer,
      data.map(() => span(1, 20)),
      turnedAnswer,
      (row) => change(q.content, [...row, 1]),
    );
    expect(turnedAnswer([total + 1, before, turned, after])).not.toBe(q.answer);
    const entries = [...q.answer.matchAll(/\$\((\d+), (\d+)\)\$/g)];
    expect(entries.length).toBeGreaterThanOrEqual(2);
    for (const [, p, z] of entries) {
      const turnedCards = [
        ...Array(+p).fill([1, 2]),
        ...Array(+z).fill([1, 1]),
        ...Array(turned - Number(p) - Number(z)).fill([2, 1]),
      ] as number[][];
      const leftProper = total - before - Number(p),
        leftLarge = total - turned - leftProper;
      expect(leftProper).toBeGreaterThanOrEqual(0);
      expect(leftLarge).toBeGreaterThanOrEqual(0);
      expect(+z).toBeGreaterThan(0);
      expect(turnedCards.filter(([a, b]) => a >= b).length + leftLarge).toBe(
        before,
      );
      expect(turnedCards.filter(([a, b]) => b >= a).length + leftLarge).toBe(
        after,
      );
      expect(q.steps.slice(0, -1).join(" ")).toContain(tuple([p, z]));
    }
    expect(() =>
      turns.solve(change(q.content, [total, before, total + 1, after, 1])),
    ).toThrow();
    expect(() => turns.solve(q.content.replace("가분수", "진분수"))).toThrow();
  },
);
const tiles = family("tiles");
function assignments(values: number[]) {
  const top = values.slice(0, 5),
    bottom = values.slice(5);
  const pairings = new Map<string, number[]>();
  let twoLarger = false,
    anotherCount = false;
  if (new Set(top).size !== 5 || new Set(bottom).size !== 5)
    return { answer: "", twoLarger, anotherCount };
  for (const { order } of rankOrders) {
    const selected = order.map((idx, i) => [top[i], bottom[idx]]);
    const ones = selected.filter(([x, y]) => x === y);
    const large = selected.filter(([x, y]) => x > y);
    if (ones.length === 1 && large.length !== 1) anotherCount = true;
    if (ones.length === 0 && large.length === 2) twoLarger = true;
    if (ones.length !== 1 || large.length !== 1) continue;
    const result = [ones[0][0], ...large[0]];
    pairings.set(result.join(), result);
  }
  const answer = [...pairings.values()]
    .sort(([a, b, c], [x, y, z]) => a - x || b - y || c - z)
    .map(([t, p, q]) => tex(`(\\frac{${t}}{${t}},\\frac{${p}}{${q}})`))
    .join(", ");
  return { answer, twoLarger, anotherCount };
}
it.each(tiles.cases)(
  "independently tests all 120 assignments, each card, and both classification clues %#",
  (q) => {
    const values = digits(q.content).slice(0, 10);
    const tops = values.slice(0, 5),
      bottoms = values.slice(5);
    expect(q.parameters).toEqual({ tops, bottoms });
    const page = (v: number[]) => change(q.content, [...v, 1, 1]);
    witnesses(
      tiles,
      values,
      q.answer,
      values.map(() => span(1, 19)),
      (v) => assignments(v).answer,
      page,
    );
    expect(assignments(values)).toMatchObject({
      anotherCount: true,
      twoLarger: true,
    });
    const verified = q.steps.filter((s) => s.includes("가능한 짝에"));
    expect(verified).toHaveLength(q.answer.split(", ").length);
    for (const s of verified) {
      const all = Array.from(s.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g), (m) => [
        +m[1],
        +m[2],
      ]);
      const [big, ...proper] = all;
      const same = proper[3];
      expect(big).toEqual(proper[4]);
      expect(big[0]).toBeGreaterThan(big[1]);
      expect(same[0]).toBe(same[1]);
      expect(proper.slice(0, 3).every(([x, y]) => x < y)).toBe(true);
      for (const [i, rack] of [tops, bottoms].entries())
        expect(proper.map((v) => v[i]).sort((x, y) => x - y)).toEqual(rack);
    }
    expect(tiles.solve(page([...tops].reverse().concat(bottoms)))).toBe(
      q.answer,
    );
    expect(() =>
      tiles.solve(page([...tops, ...tops.map((n) => n + 20)])),
    ).toThrow();
    expect(() =>
      tiles.solve(q.content.replace("그중 하나만", "그중 둘 다")),
    ).toThrow();
    expect(() => tiles.solve(q.content.replace("모두 한 번씩 ", ""))).toThrow();
  },
);
it("has distinct order patterns even after relabelling and reversing the roles of the two racks", () => {
  distinct(
    tiles.cases.map((q) => {
      const v = digits(q.content).slice(0, 10);
      const sorted = [...new Set(v)].sort((x, y) => x - y);
      const labels = v.map((n) => sorted.indexOf(n));
      return [
        labels.join(),
        labels
          .reverse()
          .map((n) => sorted.length - 1 - n)
          .join(),
      ].sort()[0];
    }),
  );
});

const notebook = family("notebook");
const mix = (a: number, b: number, d: number) => tex(`${a}\\frac{${b}}{${d}}`);
function originalMixed([k, wrong, right]: number[], improper = false) {
  if (wrong === right) return "";
  const out: string[] = [];
  for (let w = 1; w * k < wrong; w++)
    for (let d = 2; d * w < right; d++) {
      const r = right - w * d;
      if (w * k + r === wrong && (improper ? r >= d : r < d))
        out.push(mix(w, r, d));
    }
  return out.join(", ");
}
it.each(notebook.cases)(
  "reconstructs the proper fraction and exposes an invalid arithmetic match %#",
  (q) => {
    const data = digits(q.content);
    const [used, written, correct] = data;
    expect(q.parameters).toEqual({ used, written, correct });
    witnesses(
      notebook,
      data,
      q.answer,
      [span(2, 9), span(2, 65), span(2, 65)],
      (v) => originalMixed(v),
      (v) => change(q.content, v),
    );
    const wrong = originalMixed(data, true);
    expect(wrong).toBeTruthy();
    for (const value of wrong.split(", ")) {
      const [, r, d] = digits(value);
      expect(q.steps.join(" ")).toContain(frac(r, d));
    }
    for (const value of q.answer.split(", ")) {
      const [w, r, d] = digits(value);
      expect(d * w + r).toBe(correct);
      expect(used * w + r).toBe(written);
      expect(r).toBeGreaterThan(0);
      expect(r).toBeLessThan(d);
      expect(q.steps.join(" ")).toContain(frac(correct, d));
    }
    expect(() =>
      notebook.solve(change(q.content, [used, written, written])),
    ).toThrow();
    expect(() =>
      notebook.solve(q.content.replace("분모 대신", "분자 대신")),
    ).toThrow();
  },
);

const jumps = family("jumps");
// Exhaust all binary words in increasing length, including paths that
// cross a whole-number tick but never land on it.
function jumpOrders([d, w, r, p, t]: number[], block = true) {
  if (p === t || r >= d || d < 2) return;
  const goal = w * d + r;
  for (let len = 1; len <= 10; len++) {
    const ways: string[] = [];
    for (let mask = 0; mask < 2 ** len; mask++) {
      const row = span(0, len - 1).map((i) => (mask & (1 << i) ? p : t));
      let mark = 0;
      if (
        row.every((k) => {
          mark += k;
          return mark <= goal && (!block || mark % d !== 0);
        }) &&
        mark === goal
      )
        ways.push(tuple(row));
    }
    if (ways.length) return { len, ways: ways.sort() };
  }
}
function jumpAnswer(row: number[]) {
  const result = jumpOrders(row);
  return result ? `$${result.len}$번, ${result.ways.join(", ")}` : "";
}
it.each(jumps.cases)(
  "proves minimality and exhausts the order of the steps on the number line %#",
  (q) => {
    const [one, denominator, zero, short, long, whole, part, d] = digits(
      q.content,
    );
    expect([one, zero, d]).toEqual([1, 0, denominator]);
    const data = [denominator, whole, part, short, long];
    expect(q.parameters).toEqual({ denominator, whole, part, short, long });
    const page = ([d, w, r, p, t]: number[]) =>
      change(q.content, [`\\frac{1}{${d}}`, 0, p, t, `${w}\\frac{${r}}{${d}}`]);
    witnesses(
      jumps,
      data,
      q.answer,
      [span(2, 9), span(1, 5), span(1, d - 1), span(1, 9), span(1, 9)],
      jumpAnswer,
      page,
    );
    const normal = jumpOrders(data)!,
      free = jumpOrders(data, false)!;
    expect(normal).not.toEqual(free);
    expect(normal.ways.length).toBeGreaterThanOrEqual(2);
    const counterexample = q.steps.find((s) => s.startsWith("예를 들어 "))!;
    const rejected = free.ways.find((word) => counterexample.includes(word))!;
    expect(rejected).toBeDefined();
    expect(normal.ways).not.toContain(rejected);
    const stops: number[] = [];
    for (const jump of digits(rejected)) {
      const start = stops.at(-1) ?? 0;
      stops.push(start + jump);
      expect(counterexample).toContain(tex(`${start}+${jump}=${start + jump}`));
    }
    const blocked = stops.find((x) => x % d === 0);
    expect(stops.at(-1)).toBe(whole * d + part);
    expect(blocked).toBeDefined();
    expect(counterexample).toContain(`${tex(blocked!)}칸째`);
    expect(q.methods[1].error).toContain(rejected);
    expect(q.methods[1].error).toContain(`${tex(blocked!)}칸째`);
    expect(q.branch.includes("횟수가 늘어남")).toBe(normal.len > free.len);
    for (const way of normal.ways) {
      const trace = q.steps.find((s) => s.startsWith(way))!;
      let at = 0;
      for (const length of digits(way)) {
        expect(trace).toContain(tex(`${at}+${length}=${at + length}`));
        at += length;
        expect(at % d).not.toBe(0);
      }
      expect(at).toBe(whole * d + part);
    }
    // Omitting "fewest" also yields a different valid length.
    let paths = new Set([0]);
    let extra = false;
    for (let step = 1; paths.size; step++) {
      paths = new Set(
        [...paths]
          .flatMap((x) => [x + short, x + long])
          .filter((x) => x <= whole * d + part && x % d),
      );
      if (step > normal.len && paths.has(whole * d + part)) extra = true;
    }
    expect(extra).toBe(true);
    expect(() => jumps.solve(page([d, whole, d, short, long]))).toThrow();
    expect(() =>
      jumps.solve(q.content.replace("내려서면 안 됩니다", "내려서도 됩니다")),
    ).toThrow();
    expect(() =>
      jumps.solve(q.content.replace(frac(1, d), frac(1, d + 1))),
    ).toThrow();
  },
);
it("changes admissible short-long words rather than merely scaling the jumps", () => {
  distinct(
    jumps.cases.map((q) => {
      const [, d, , a, b, w, r] = digits(q.content);
      return jumpOrders([d, w, r, a, b])!.ways.map((word) =>
        digits(word)
          .map((x) => +(x === b))
          .join(""),
      );
    }),
  );
});

// Extract every part of every card from the printed math, including the
// shared denominator. Preserve the original form when changing one digit.
function cardData(content: string, record: boolean) {
  const printed = Array.from(
    content.matchAll(/\$([1-9])?\\frac\{(\d+)\}\{(\d+)\}\$/g),
  );
  expect(printed.length).toBe(6);
  const denominator = Number(printed[0][3]);
  expect(printed.every((m) => Number(m[3]) === denominator)).toBe(true);
  const cards = printed.map((m) => digits(m[0]).slice(0, -1));
  const marks = Array.from(content.matchAll(/\$(\d+)\$개/g), (m) =>
    Number(m[1]),
  );
  expect(marks.length).toBe(record ? 5 : 0);
  const input = [denominator, ...cards.flat(), ...marks];
  const domains = [
    span(2, 9),
    ...cards.flatMap((c) =>
      c.length === 1 ? [span(2, 70)] : [span(1, 9), span(1, denominator - 1)],
    ),
    ...marks.map(() => span(0, 5)),
  ];
  function decode([d, ...rest]: number[]) {
    const faces = cards.map((c) => rest.splice(0, c.length));
    const values = faces.map(([a, b]) => (b === undefined ? a : a * d + b));
    const ok = faces.every(([a, b]) => (b === undefined ? a >= d : b < d));
    const tokens = faces
      .map(([a, b]) => (b === undefined ? frac(a, d) : mix(a, b, d)))
      .map((t) => t.slice(1, -1));
    return { values, ok, tokens, counts: rest };
  }
  function page(row: number[]) {
    const { tokens, counts } = decode(row);
    return change(
      content,
      record ? [...tokens, ...counts] : [1, 2, 6, ...tokens],
    );
  }
  expect(page(input)).toBe(content);
  return { denominator, cards, marks, input, domains, decode, page };
}

const cover = family("cover");
// Exhaust Boolean visibility patterns. Testing all pairs of visible cards
// avoids assuming that the two edges of the cover are the only new issue.
function covers(values: number[], strict = false, continuous = true) {
  const ways: number[][] = [];
  for (let mask = 0; mask < 64; mask++) {
    const which = span(0, 5).filter((i) => mask & (1 << i));
    if (
      continuous &&
      which.length &&
      which[which.length - 1] - which[0] + 1 !== which.length
    )
      continue;
    const visible = values.filter((_, i) => !which.includes(i));
    if (
      visible.some((x, i) =>
        visible.slice(i + 1).some((y) => x > y || (strict && x === y)),
      )
    )
      continue;
    ways.push(which.map((i) => i + 1));
  }
  const min = Math.min(...ways.map((s) => s.length));
  if (min === 0) return "";
  return `${tex(min)}장, ${ways
    .filter((s) => s.length === min)
    .map(tuple)
    .join(", ")}`;
}
it.each(cover.cases)(
  "tests all 64 coverings and needs both equality and contiguity %#",
  (q) => {
    const { denominator, cards, input, domains, decode, page } = cardData(
      q.content,
      false,
    );
    expect(q.parameters).toEqual({ denominator, cards });
    const answer = (row: number[]) => {
      const { values, ok } = decode(row);
      return ok ? covers(values) : "";
    };
    witnesses(cover, input, q.answer, domains, answer, page);
    const { values } = decode(input);
    expect(covers(values, true)).not.toBe(q.answer);
    expect(covers(values, false, false)).not.toBe(q.answer);
    const proof = q.steps.slice(0, -1).join(" ");
    const hits = values.slice(1).flatMap((x, i) => (x < values[i] ? [i] : []));
    expect(hits).toHaveLength(2);
    const count = digits(q.answer)[0];
    for (let k = 2; k <= count; k++)
      for (let start = 1; start + k <= 7; start++) {
        const block = tuple(span(start, start + k - 1));
        expect(proof).toContain(block);
        if (q.answer.includes(block)) {
          const rest = values.filter(
            (_, i) => i + 1 < start || i + 1 >= start + k,
          );
          const line = rest
            .map((v) =>
              mix(Math.floor(v / denominator), v % denominator, denominator),
            )
            .join(", ");
          expect(proof).toContain(line);
        }
      }
    expect(() =>
      cover.solve(
        q.content.replace(
          "같은 수가 이어져도 됩니다",
          "같은 수가 이어지면 안 됩니다",
        ),
      ),
    ).toThrow();
    expect(() =>
      cover.solve(q.content.replace("이웃한 여러 장", "떨어진 여러 장")),
    ).toThrow();
    expect(() =>
      cover.solve(q.content.replace(/\\frac\{\d+\}/, "\\frac{0}")),
    ).toThrow();
    expect(() =>
      cover.solve(
        q.content.replace(`{${denominator}}$`, `{${denominator - 1}}$`),
      ),
    ).toThrow();
    const ordered = [...values]
      .sort((a, b) => a - b)
      .map((x) => frac(x, denominator).slice(1, -1));
    expect(() =>
      cover.solve(change(q.content, [1, 2, 6, ...ordered])),
    ).toThrow();
  },
);
it("uses sixteen different rank patterns even after reflecting both the row and its order", () => {
  distinct(
    cover.cases.map((q) => {
      const { input, decode } = cardData(q.content, false);
      const { values } = decode(input);
      const ranks = [...new Set(values)].sort((x, y) => x - y);
      const row = values.map((x) => ranks.indexOf(x));
      return [
        row.join(),
        row
          .reverse()
          .map((r) => ranks.length - 1 - r)
          .join(),
      ].sort()[0];
    }),
  );
});

const dots = family("dots");
const cardNames = [..."가나다라마바"];
// A bit chooses the recipient of the dot in each of the 15 comparisons.
// Index all 32,768 possible records once, regardless of error count.
function dotRecords() {
  const byScore = new Map<
    string,
    { pairs: number[][][]; lengths: Set<number> }
  >();
  const pairs = span(0, 5).flatMap((i) => span(i + 1, 5).map((j) => [i, j]));
  for (let mask = 0; mask < 2 ** pairs.length; mask++) {
    const tally = [0, 0, 0, 0, 0, 0],
      wrong: number[][] = [];
    for (const [k, pair] of pairs.entries()) {
      const upset = (mask & (1 << k)) !== 0;
      if (upset) wrong.push(pair);
      tally[pair[Number(!upset)]]++;
    }
    const key = tally.join();
    let record = byScore.get(key);
    if (!record) {
      record = { pairs: [], lengths: new Set<number>() };
      byScore.set(key, record);
    }
    record.lengths.add(wrong.length);
    if (wrong.length === 2) record.pairs.push(wrong);
  }
  return byScore;
}
const indexOfDots = dotRecords();
function allDotAnswers(values: number[], counts: number[]) {
  if (new Set(values).size !== 6) return;
  const order = span(0, 5).sort((a, b) => values[a] - values[b]);
  const all = [...counts, 15 - counts.reduce((s, x) => s + x, 0)];
  const sorted = order.map((i) => all[i]);
  const record = indexOfDots.get(sorted.join());
  if (!record?.pairs.length) return;
  const text = record.pairs
    .map((pairs) =>
      pairs
        .map(
          (p) =>
            `(${p
              .map((i) => cardNames[order[i]])
              .sort()
              .join(", ")})`,
        )
        .sort()
        .join("와 "),
    )
    .sort()
    .join(" 또는 ");
  return { sorted, text, record, all };
}
it.each(dots.cases)(
  "checks every possible set of comparisons and changes only one given at a time %#",
  (q) => {
    const { denominator, cards, marks, input, domains, decode, page } =
      cardData(q.content, true);
    expect(q.parameters).toEqual({ denominator, cards, marks });
    const answer = (row: number[]) => {
      const { values, ok, counts } = decode(row);
      return ok ? (allDotAnswers(values, counts)?.text ?? "") : "";
    };
    witnesses(dots, input, q.answer, domains, answer, page);
    const { values } = decode(input);
    const { record, text, all } = allDotAnswers(values, marks)!;
    // The same marks can arise with a different number of wrong pairs.
    expect(record.lengths.size).toBeGreaterThan(1);
    expect(record.lengths.has(2)).toBe(true);
    const correct = all.map((x) => tex(x) + "개").join(", ");
    for (const expected of text.split(" 또는 ")) {
      const line = q.steps.find(
        (s) => s.startsWith(expected) && s.includes(correct),
      );
      expect(line).toBeDefined();
      for (const [, x, y] of expected.matchAll(
        /\(([가나다라마바]), ([가나다라마바])\)/g,
      )) {
        const [small, large] = [x, y]
          .map((name) => values[cardNames.indexOf(name)])
          .sort((a, b) => a - b);
        expect(line).toContain(tex(`${small}<${large}`));
      }
    }
    expect(() => dots.solve(q.content.replace("두 번은", "세 번은"))).toThrow();
    expect(() =>
      dots.solve(q.content.replace("한 번씩 비교", "두 번씩 비교")),
    ).toThrow();
    expect(() =>
      dots.solve(q.content.replace("작은 쪽에", "큰 쪽에")),
    ).toThrow();
    expect(() =>
      dots.solve(
        q.content.replace(`{${denominator}}$`, `{${denominator - 1}}$`),
      ),
    ).toThrow();
    const { tokens } = decode(input);
    expect(() =>
      dots.solve(change(q.content, [...tokens, 5, 5, 5, 5, 5])),
    ).toThrow();
    tokens[0] = tokens[1];
    expect(() =>
      dots.solve(change(q.content, [...tokens, ...marks])),
    ).toThrow();
  },
);
it("varies the score pattern even after forgetting the six names and their printed values", () => {
  const scores = dots.cases.map((q) => {
    const { input, decode, marks } = cardData(q.content, true);
    return allDotAnswers(decode(input).values, marks)!.sorted;
  });
  distinct(scores);
  const mirrored = scores.map(
    (r) =>
      [
        r.join(),
        [...r]
          .reverse()
          .map((x) => 5 - x)
          .join(),
      ].sort()[0],
  );
  expect(new Set(mirrored).size).toBeGreaterThanOrEqual(12);
});
