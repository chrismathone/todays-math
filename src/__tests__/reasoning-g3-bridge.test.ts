// @vitest-environment node
import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  conceptsUsed,
  josaFaults,
  negativeSigns,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  g3BridgeFamilies as families,
  g3BridgeAnchors as anchors,
} from "@/lib/examStudy/families/reasoning/g3Bridge";
import { g3DepthFamilies } from "@/lib/examStudy/families/reasoning/g3Depth";
import { g3MediumFamilies } from "@/lib/examStudy/families/reasoning/g3Medium";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

const existing = [
  ...g3DepthFamilies,
  ...g3MediumFamilies,
  ...lowerFamilies.filter((f) => f.grade === "초3"),
];
const terms: Record<string, string> = {
  "e3-1-6-4-c1": "같은 분모의 뜻",
  "e3-1-6-4-c2": "분모가 같은 분수 비교",
  "e3-1-2-5-c1": "정사각형",
  "e3-2-3-2-c1": "원의 성질",
  "e3-2-3-2-c2": "지름과 반지름의 관계",
  "e3-1-5-6-c3": "시각 사이의 시간",
  "e3-1-5-6-c2": "분에서 초로 내림",
  "e3-2-5-3-c1": "들이의 합과 차",
  "e3-2-5-3-c2": "들이 계산의 올림",
  "e3-2-5-3-c3": "들이 계산의 내림",
  "e3-2-5-6-c1": "무게의 합과 차",
  "e3-2-5-6-c2": "무게 계산의 올림",
  "e3-2-5-6-c3": "무게 계산의 내림",
  "e3-2-6-1-c2": "합계",
  "e3-2-6-1-c3": "그림 한 개의 값",
  "e3-2-6-1-c4": "큰 그림과 작은 그림",
};
const author = (suffix: string) =>
  families.find((f) => f.id === "reasoning-g3-bridge-" + suffix)!;
const numbers = (v: string) =>
  Array.from(v.matchAll(/\d+/g), (m) => Number(m[0]));
const span = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const tuple = (row: number[]) => `$(${row.join(", ")})$`;
const frac = (a: number, b: number) => `$\\frac{${a}}{${b}}$`;
function distinct(items: unknown[]) {
  expect(new Set(items.map((x) => JSON.stringify(x))).size).toBe(items.length);
}
function unseen(f: ReasoningFamily, content: string, answer: string) {
  expect(f.cases.some((t) => t.content === content)).toBe(false);
  expect(f.solve(content)).toEqual(answer);
}

it("uses real textbook core concepts in the opposite difficulty and only the exact lesson", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e3.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e3.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { markdown: string }[];
  }[];
  const all = [...families, ...existing];
  for (const difficulty of ["심화상", "심화중"])
    expect(
      families.filter((f) => f.difficulty === difficulty).length,
    ).toBeGreaterThanOrEqual(5);
  distinct(all.map((f) => f.id));
  distinct(all.flatMap((f) => f.cases.map((q) => q.content)));
  distinct(families.flatMap((f) => f.cases.map((q) => q.answer)));
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect([...new Set(Object.values(anchors).flat())].sort()).toEqual(
    Object.keys(terms).sort(),
  );
  for (const f of families) {
    expect(f.grade).toBe("초3");
    expect(f.id).toMatch(/^reasoning-g3-bridge-[a-z]+(?:-[a-z]+)*$/);
    const ids = anchors[f.id];
    expect([1, 2]).toContain(ids.length);
    distinct([...ids]);
    expect(
      existing.some(
        (g) =>
          g.section === f.section &&
          g.difficulty !== f.difficulty &&
          ids.some((id) => conceptsOfStrategy(g.id).includes(id)),
      ),
    ).toBe(true);
    for (const id of ids) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::")).toEqual([
        "초3",
        expect.any(String),
        f.section,
      ]);
      const section = scripts.find((s) => s.sectionKey === concept.section)!;
      expect(section.title).toBe(f.section);
      expect(section.conceptIds).toContain(id);
      expect(
        section.dialogue.some((d) =>
          d.markdown.includes(`**${concept.term}**`),
        ),
      ).toBe(true);
    }
  }
  for (const lesson of ["1-6-4", "1-2-5"])
    expect(
      families.filter(
        (f) => f.section.startsWith(lesson) && f.difficulty === "심화상",
      ),
    ).toHaveLength(2);
});

const checked = new Set<string>();
function math(latex: string) {
  if (checked.has(latex)) return;
  checked.add(latex);
  katex.renderToString(latex, { strict: "error", throwOnError: true });
  if (!/[<>=]/.test(latex)) return;
  // Check the arithmetic in the model text independently of TeX parsing.
  const parts = latex
    .replace(/\\,\\mathrm\{(?:mL|L|g|kg|cm)\}$/, "")
    .split(/([<>=])/);
  const value = (v: string) => {
    expect(v, latex).toMatch(/^\d+(?:(?:\\times|\\div|[+-])\d+)*$/);
    return v.split(/(?=[+-])/).reduce((sum, piece) => {
      const [initial, ...ops] = piece.split(/(\\times|\\div)/);
      let n = +initial;
      for (let i = 0; i < ops.length; i += 2)
        n =
          ops[i] === "\\times"
            ? n * Number(ops[i + 1])
            : n / Number(ops[i + 1]);
      expect(Number.isSafeInteger(n), latex).toBe(true);
      return sum + n;
    }, 0);
  };
  let before = value(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const after = value(parts[i + 1]);
    expect(Math.sign(after - before), latex).toBe(
      parts[i] === "=" ? 0 : parts[i] === ">" ? -1 : 1,
    );
    before = after;
  }
}

for (const f of families)
  describe(f.id, () => {
    it("varies the mathematical conditions, solution path and grading evidence", () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["content", "parameters", "steps", "methods"] as const)
        distinct(f.cases.map((t) => t[key]));
      for (const key of ["answer", "branch"] as const) {
        const values = f.cases.map((t) => t[key]);
        for (const value of new Set(values)) {
          if (key === "branch") expect(value).toMatch(/^[가-힣 ]+$/);
          expect(values.filter((v) => v === value).length).toBeLessThanOrEqual(
            f.cases.length / 2,
          );
        }
      }
    });

    it.each(f.cases)(
      "re-solves every page and validates prose, notation and marks %#",
      (q) => {
        expect(f.solve(q.content)).toBe(q.answer);
        expect(proofreadReasoningCase(f, q).changes).toEqual([]);
        expect(q.content).toMatch(/구하고, .+써 보세요\.$/);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        for (const line of q.steps) {
          expect(line).toMatch(/다\.$/);
          expect(line).not.toMatch(
            /[?？]|[①-⑳]|단계|하자|해 ?보|봅시다|습니다|하세요|^\s*\$?\d+\$?[).]/,
          );
        }
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const m of q.methods) {
          distinct(Object.values(m));
          for (const s of Object.values(m))
            expect(s.length).toBeGreaterThan(10);
        }
        const text = [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(text).not.toMatch(
          /최소공배수|공약수|약수|배수|비율|넓이|통분|약분|방정식|미지수|좌표|최솟값|최댓값|미만|이상|이하|undefined|NaN|Infinity/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(negativeSigns(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(conceptsUsed(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, latex: string) => {
            math(latex);
            return "";
          }),
        ).not.toMatch(/[$\\]/);
      },
    );

    it("rejects changed rules, malformed numbers, omitted givens, trailing text and unexpected drawings", () => {
      for (const { content } of f.cases) {
        expect(() => f.solve(content, { version: 1 })).toThrow();
        const bad = [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 하나만 쓰세요.",
          content.replace(/\d+/, "-2"),
          content.replace(/\d+/, "999999999"),
        ];
        for (const match of content.matchAll(/\d+|\$[^$\n]+\$/g)) {
          bad.push(
            content.slice(0, match.index) +
              "□" +
              content.slice(match.index + match[0].length),
          );
        }
        const sentences = content.slice(0, -1).split(". ");
        for (const [i, sentence] of sentences.entries()) {
          const omitted = sentences.filter((_, j) => i !== j).join(". ") + ".";
          // The two-colour requirement is optional in the printed grammar,
          // but omitting it on a page where it applies admits new answers.
          if (sentence === "각 판에 두 색이 모두 있습니다")
            expect(f.solve(omitted)).not.toBe(f.solve(content));
          else bad.push(omitted);
        }
        for (const damaged of bad)
          expect(() => f.solve(damaged), damaged).toThrow();
      }
    });

    it("verifies every adapter draft and rejects changes to identity, answer, method, criteria or proof", () => {
      const adapter = createReasoningFamily(f);
      const seen = new Set<string>();
      const sequence = f.cases.map((_, i) => {
        const draft = adapter.generate(0, i);
        expect(adapter.verify(draft).errors).toEqual([]);
        expect(adapter.verify(draft).valid).toBe(true);
        const task = f.cases.find((q) => q.content === draft.content)!;
        const rubric = structuredClone(draft.rubric);
        if (rubric?.revision !== 2)
          throw new Error("Missing written solution rubric");
        expect(rubric.totalPoints).toBe(2 * task.methods.length + 1);
        expect(rubric.criteria.at(-1)).toMatchObject({
          role: "answer",
          points: 1,
          expected: task.answer,
        });
        for (const [j, m] of task.methods.entries()) {
          expect(rubric.criteria[j]).toMatchObject({
            role: "method",
            points: 2,
            alternatives: [m.alternative],
            errors: [m.error],
            scoring: {
              full: m.full,
              partial: [{ points: 1, condition: m.partial }],
            },
          });
        }
        rubric.criteria[0].scoring.partial[0].condition = task.methods[0].error;
        seen.add(draft.content);
        for (const change of [
          { answer: draft.answer + " 또는 없음" },
          {
            content: draft.content.replace(/\d+/, (v) => String(Number(v) + 1)),
          },
          { parameters: {} },
          { figureSpec: { version: 1 } },
          { solution: draft.solution.slice(1) },
          { difficultyBasis: ["바뀐 근거"] },
          { rubric: undefined },
          { rubric },
          {
            difficulty:
              f.difficulty === "심화상"
                ? ("심화중" as const)
                : ("심화상" as const),
          },
        ])
          expect(adapter.verify({ ...draft, ...change }).valid).toBe(false);
        return task;
      });
      expect(seen).toEqual(new Set(f.cases.map((q) => q.content)));
      for (const [i, t] of sequence.entries()) {
        const next = sequence[(i + 1) % sequence.length];
        expect(t.branch).not.toEqual(next.branch);
        expect(t.answer).not.toEqual(next.answer);
      }
    });
  });

const stars = author("fraction-stars");
// Prefix optimum with an extra reward for selecting the given card.
// Removing one card at a time detects every compulsory choice.
function starOptions(n: number, fixed: number, gap: number) {
  const best = (omit: number) => {
    const result = [0];
    for (let i = 1; i < n; i++) {
      const value = i === fixed ? n + 1 : 1;
      result[i] = Math.max(
        result[i - 1],
        i === omit ? 0 : (result[i - 1 - gap] ?? 0) + value,
      );
    }
    return result[n - 1] - (fixed ? n : 0);
  };
  const count = best(0);
  const required = span(1, n - 1).filter((x) => x !== fixed && best(x) < count);
  return `$${count}$장, ${required.map((x) => frac(x, n)).join(", ")}`;
}
it.each(stars.cases)(
  "has a real forced set and needs the fixed card, deck size and spacing %#",
  (q) => {
    const [parts, fixed, n, between] = numbers(q.content);
    expect(q.parameters).toEqual({ parts, fixed, between });
    expect(parts).toBe(n);
    expect(q.answer).toBe(starOptions(n, fixed, between));
    expect(starOptions(n, 0, between)).not.toBe(q.answer);
    expect(starOptions(n, 0, between)).not.toContain(frac(fixed, n));
    expect(starOptions(n, fixed, 0)).not.toBe(q.answer);
    expect(starOptions(n, fixed, between - 1)).not.toBe(q.answer);
    const extended = n + between + 1;
    const changed = q.content
      .replace(`$${n}$칸`, `$${extended}$칸`)
      .replace(frac(fixed, n), frac(fixed, extended));
    expect(starOptions(extended, fixed, between)).not.toBe(q.answer);
    expect(stars.solve(changed)).toBe(starOptions(extended, fixed, between));
    expect(() =>
      stars.solve(q.content.replace(frac(fixed, n), frac(fixed, n - 1))),
    ).toThrow();
  },
);
it("varies both sides of the star choice even after reflecting the deck", () => {
  distinct(
    stars.cases.map((q) => {
      const [n, k, , gap] = numbers(q.content);
      return [gap, Math.min(k, n - k), Math.max(k, n - k)];
    }),
  );
  const first = stars.cases[0];
  const fresh = first.content
    .replace("$11$칸", "$21$칸")
    .replace(frac(5, 11), frac(5, 21));
  unseen(stars, fresh, starOptions(21, 5, 1));
});

const panels = author("fraction-panels");
it.each(panels.cases)(
  "checks every allocation and exhibits a counterexample for each panel clue %#",
  (q) => {
    const [parts, blue] = numbers(q.content);
    const [, first, second] = q.content.match(
      /([가나]) 판의 파란 부분은 ([나다]) 판의 흰/,
    )!;
    const more = q.content.includes("큽니다.");
    const both = q.content.includes("각 판에 두 색이 모두");
    expect(q.parameters).toEqual({
      parts,
      blue,
      first,
      second,
      more,
      requireBoth: both,
    });
    const answers: string[] = [];
    const missing = new Set<number>();
    for (let a = 0; a <= parts; a++)
      for (let b = 0; b <= parts; b++)
        for (let c = 0; c <= parts; c++) {
          const sum = a + b + c;
          const compared = (first === "가" ? a : b) + (second === "나" ? b : c);
          const checks = [
            sum === blue,
            a < b,
            b < c,
            more ? compared > parts : compared < parts,
          ];
          if (both) checks.push([a, b, c].every((x) => x > 0 && x < parts));
          if (checks.every(Boolean)) answers.push(tuple([a, b, c]));
          if (checks.filter((x) => !x).length === 1)
            missing.add(checks.indexOf(false));
        }
    expect(missing.size).toBe(both ? 5 : 4);
    expect(answers.length).toBeGreaterThanOrEqual(3);
    expect(q.answer).toEqual(answers.join(", "));
    // A different denominator with the very same number of blue cells
    // changes the comparison with the other panel's white part.
    const sizes = [parts - 1, parts + 1];
    expect(
      sizes.some((n) => {
        const next: string[] = [];
        const min = Number(both);
        for (let a = min; a < n; a++)
          for (let b = a + 1; b < n; b++) {
            const c = blue - a - b;
            if (c <= b || c > n - min) continue;
            const coloured = first === "가" ? a : b;
            const white = n - (second === "나" ? b : c);
            if (more ? coloured > white : coloured < white)
              next.push(tuple([a, b, c]));
          }
        const result = next.join(", ");
        if (!result || result === q.answer) return false;
        expect(
          panels.solve(q.content.replace(`$${parts}$칸`, `$${n}$칸`)),
        ).toBe(result);
        return true;
      }),
    ).toBe(true);
    for (const triple of answers)
      expect(q.steps.slice(0, -1).join(" ")).toContain(triple);
    if (both) {
      const alternate = q.content.replace(
        "각 판에 두 색이 모두 있습니다. ",
        "",
      );
      const result = panels.solve(alternate);
      expect(result).not.toEqual(q.answer);
      expect(result).toContain(more ? `, ${parts})$` : "$(0, ");
    }
    const empty = q.content.replace(`모두 $${blue}$칸`, "모두 $2$칸");
    expect(() => panels.solve(empty)).toThrow();
  },
);
it("handles off-list panel counts in the printed order", () => {
  const example = panels.cases[0];
  const text = example.content
    .replace("$8$칸", "$16$칸")
    .replace("$14$칸", "$22$칸");
  unseen(
    panels,
    text,
    [
      [2, 5, 15],
      [3, 4, 15],
      [3, 5, 14],
      [4, 5, 13],
    ]
      .map(tuple)
      .join(", "),
  );
});

const rods = author("square-loop");
it.each(rods.cases)(
  "exhausts corner choices and requires both colour constraints and equal sides %#",
  (q) => {
    const [, sticks, redStart, redEnd, blueStart, blueEnd] = numbers(q.content);
    expect(q.parameters).toEqual({
      sticks,
      redStart,
      redEnd,
      blueStart,
      blueEnd,
    });
    const solutions: string[] = [];
    const missing = new Set<number>();
    for (let a = 1; a <= sticks - 3; a++)
      for (let b = a + 1; b <= sticks - 2; b++)
        for (let c = b + 1; c <= sticks - 1; c++)
          for (let d = c + 1; d <= sticks; d++) {
            const sides = [b - a, c - b, d - c, sticks - d + a];
            if (sides[0] !== sides[2] || sides[1] !== sides[3]) continue; // A rectangle can actually close.
            const ends = [a, b, c, d];
            const side = (k: number) => ends.find((x) => x >= k) ?? a;
            const checks = [
              sides[0] === sides[1],
              side(redStart) === side(redEnd),
              side(blueStart) !== side(blueEnd),
            ];
            if (checks.every(Boolean)) solutions.push(tuple(ends));
            if (checks.filter((x) => !x).length === 1)
              missing.add(checks.indexOf(false));
          }
    expect(missing.size).toBe(3);
    expect(solutions.length).toBeGreaterThanOrEqual(2);
    expect(solutions.join(", ")).toEqual(q.answer);
    for (const solution of solutions)
      expect(q.steps.slice(0, -1).join(" ")).toContain(solution);
    const shift = q.content.replace(
      /\$(\d+)\$번/g,
      (_, v: string) => `$${(Number(v) % sticks) + 1}$번`,
    );
    const rotated = solutions
      .map((s) =>
        numbers(s)
          .map((v) => (v % sticks) + 1)
          .sort((a, b) => a - b),
      )
      .sort(([a], [b]) => a - b);
    unseen(rods, shift, rotated.map(tuple).join(", "));
    expect(() =>
      rods.solve(q.content.replace(`$${sticks}$까지`, `$${sticks + 1}$까지`)),
    ).toThrow();
    expect(() =>
      rods.solve(q.content.replace(`$${redStart}$번`, `$${blueStart}$번`)),
    ).toThrow();
  },
);

const board = author("square-board");
it("does not reuse a grid by rotating it or looking from the opposite corner", () => {
  distinct(
    board.cases.map(({ content }) => {
      const [w, h, l, t, r, b] = numbers(content);
      return [
        [w, h, l, t, r, b],
        [h, w, t, l, b, r],
        [w, h, r, b, l, t],
        [h, w, b, r, t, l],
      ]
        .map((x) => x.join())
        .sort()[0];
    }),
  );
});
function boardResult([w, h, l, t, r, b]: number[]) {
  const holes = [
    [l, t],
    [w - r + 1, h - b + 1],
  ];
  for (let s = Math.min(w, h); s >= 1; s--) {
    let count = 0;
    for (let x = 1; x + s - 1 <= w; x++)
      for (let y = 1; y + s - 1 <= h; y++) {
        const covered = holes.some(
          ([i, j]) => i >= x && i < x + s && j >= y && j < y + s,
        );
        if (!covered) count++;
      }
    if (count) return `한 변 $${s}$칸, $${count}$가지`;
  }
  throw new Error("No empty square");
}
it.each(board.cases)(
  "counts all square locations and finds a witness for every number and each missing hole %#",
  (q) => {
    const values = numbers(q.content);
    const [width, height, left, top, right, bottom] = values;
    expect(q.parameters).toEqual({ width, height, left, top, right, bottom });
    expect(boardResult(values)).toBe(q.answer);
    expect(boardResult([width, height, 0, 0, right, bottom])).not.toBe(
      q.answer,
    );
    expect(boardResult([width, height, left, top, 0, 0])).not.toBe(q.answer);
    for (let i = 0; i < values.length; i++) {
      const witness = span(1, 16).some((v) => {
        const copy = values.slice();
        copy[i] = v;
        const [w, h, l, t, r, b] = copy;
        if (w < l + r || h < t + b) return false;
        const answer = boardResult(copy);
        if (answer === q.answer) return false;
        let k = 0;
        const changed = q.content.replace(/\$\d+\$/g, () => `$${copy[k++]}$`);
        if (board.cases.some((p) => p.content === changed)) return false;
        expect(board.solve(changed)).toEqual(answer);
        return true;
      });
      expect(witness, `condition ${i}`).toBe(true);
    }
    let k = 0;
    const sameHole = [
      width,
      height,
      left,
      top,
      width - left + 1,
      height - top + 1,
    ];
    expect(() =>
      board.solve(q.content.replace(/\$\d+\$/g, () => `$${sameHole[k++]}$`)),
    ).toThrow();
  },
);

it("does not reuse a panel after exchanging colours or a loop after turning it over", () => {
  distinct(
    panels.cases.map(({ content }) => {
      const [parts, total] = numbers(content);
      return [
        parts,
        content.includes("큽니다.") ? total : 3 * parts - total,
        content.includes("두 색이 모두"),
      ];
    }),
  );
  distinct(
    rods.cases.map(({ content }) => {
      const [, n, a, b, c, d] = numbers(content);
      const side = n / 4;
      return [
        side,
        b - a,
        d - c,
        Math.min((c - a + n) % side, (b - d + n) % side),
      ];
    }),
  );
});

const space = author("water-space"),
  buttons = author("water-buttons"),
  scale = author("scale-offset"),
  cart = author("rice-cart");
function quantities(text: string) {
  return Array.from(text.matchAll(/\$([^$\n]+)\$/g), ([, formula]) => {
    const [a, b] = numbers(formula);
    return /\\mathrm\{(?:kg|L)\}/.test(formula) ? a * 1000 + (b ?? 0) : a;
  });
}
function measure(x: number, unit: "mL" | "g") {
  const large = unit === "g" ? "kg" : "L";
  const parts: string[] = [];
  if (x >= 1000) parts.push(`${Math.floor(x / 1000)}\\,\\mathrm{${large}}`);
  if (x % 1000 || !x) parts.push(`${x % 1000}\\,\\mathrm{${unit}}`);
  return `$${parts.join("\\ ")}$`;
}
function replaceQuantity(
  text: string,
  i: number,
  value: number,
  unit: "mL" | "g",
) {
  let k = 0;
  return text.replace(/\$[^$\n]+\$/g, (s) =>
    k++ !== i ? s : s.includes("mathrm") ? measure(value, unit) : `$${value}$`,
  );
}
it("rejects swapped, oversized and non-canonical units in every measuring prompt", () => {
  for (const f of [space, buttons, scale, cart]) {
    for (const { content } of f.cases) {
      const unit = f === scale || f === cart ? "g" : "mL";
      for (const bad of [
        content.replace(/\\mathrm\{[^}]+\}/, "\\mathrm{cm}"),
        content.replace(
          `\\mathrm{${unit}}`,
          `\\mathrm{${unit === "mL" ? "g" : "mL"}}`,
        ),
        content.replace(/(\d+)(?=\\,\\mathrm\{(?:g|mL)\})/, "1000"),
        content.replace(/\$(\d+)/, (_, num: string) => `$0${num}`),
        content.replace(/\\,/, " "),
      ])
        expect(() => f.solve(bad)).toThrow();
    }
  }
});

function waterPairs([a, b, total, diff]: number[]) {
  const pairs: number[] = [];
  const sum = a + b - total;
  for (let empty = a; empty >= 0; empty--) {
    const other = sum - empty;
    if (other < 0 || other > b) continue;
    if (empty + diff === other || other + diff === empty)
      pairs.push(a - empty, b - other);
  }
  return pairs;
}
it.each(space.cases)(
  "tests all pairs of empty spaces and needs both vessels, the total and the difference %#",
  (q) => {
    const values = quantities(q.content);
    const [capacityA, capacityB, water, difference] = values;
    expect(q.parameters).toEqual({ capacityA, capacityB, water, difference });
    const pairs = waterPairs(values);
    expect([2, 4]).toContain(pairs.length);
    expect(quantities(q.answer)).toEqual(pairs);
    expect(water % 1000).toBeGreaterThan((capacityA + capacityB) % 1000);
    for (let i = 0; i < 4; i++) {
      const trial = values.slice();
      trial[i] += 2;
      const other = waterPairs(trial);
      expect(other.length).toBeGreaterThan(0);
      expect(other).not.toEqual(pairs);
      const text = replaceQuantity(q.content, i, trial[i], "mL");
      expect(quantities(space.solve(text))).toEqual(other);
    }
    expect(() =>
      space.solve(replaceQuantity(q.content, 2, capacityA + capacityB, "mL")),
    ).toThrow();
  },
);
it("includes the empty vessel boundary exactly once", () => {
  const q = space.cases[0];
  const [a, b] = quantities(q.content);
  const text = replaceQuantity(
    replaceQuantity(q.content, 2, a - 100, "mL"),
    3,
    b - 100,
    "mL",
  );
  expect(quantities(space.solve(text))).toEqual([a - b, b - 100, a - 100, 0]);
});

function buttonTotals([small, large, presses, limit, line]: number[]) {
  const outcomes = new Map<number, number>();
  for (let route = 0; route < 2 ** presses; route++) {
    let count = 0,
      total = 0;
    for (let i = 0; i < presses; i++) {
      if (route & (1 << i)) {
        count++;
        total += large;
      } else total += small;
      if (total > limit) break;
    }
    if (total > line && total <= limit) outcomes.set(count, total);
  }
  return [...outcomes].sort(([a], [b]) => a - b).flat();
}
it.each(buttons.cases)(
  "checks every press order, every clue and both open and closed fill boundaries %#",
  (q) => {
    const values = quantities(q.content);
    const [small, large, presses, limit, line] = values;
    expect(q.parameters).toEqual({ small, large, presses, line, limit });
    const solutions = buttonTotals(values);
    expect(quantities(q.answer)).toEqual(solutions);
    expect(solutions.length).toBeGreaterThanOrEqual(4);
    expect(solutions[0]).toBeGreaterThan(0);
    expect(solutions.at(-2)).toBeLessThan(presses);
    for (let i = 0; i < 5; i++) {
      const alternates =
        i === 3
          ? [limit + large - small]
          : i === 4
            ? [line - large + small]
            : [values[i] + 1, values[i] - 1];
      expect(
        alternates.some((value) => {
          const trial = values.slice();
          trial[i] = value;
          const result = buttonTotals(trial);
          if (!result.length || result.join() === solutions.join())
            return false;
          const content = replaceQuantity(q.content, i, value, "mL");
          expect(quantities(buttons.solve(content))).toEqual(result);
          return true;
        }),
      ).toBe(true);
    }
    const toMark = replaceQuantity(q.content, 4, solutions[1], "mL");
    const toTop = replaceQuantity(q.content, 3, solutions[1], "mL");
    expect(quantities(buttons.solve(toMark))).toEqual(solutions.slice(2));
    expect(quantities(buttons.solve(toTop))).toEqual(solutions.slice(0, 2));
  },
);

function checkScale(text: string) {
  const [r, b, total] = quantities(text);
  // Adding two single readings counts the error twice, the pair only once.
  const extra = r + b - total;
  const result = scale.solve(text);
  expect(quantities(result)).toEqual([r - extra, b - extra, Math.abs(extra)]);
  expect(result).toContain(extra > 0 ? "무겁게" : "가볍게");
  return result;
}
it.each(scale.cases)(
  "restores the signed error from all three readings and varies them independently %#",
  (q) => {
    const [red, blue, together] = quantities(q.content);
    expect(q.parameters).toEqual({ red, blue, together });
    expect(together % 1000).toBeLessThan(Math.max(red % 1000, blue % 1000));
    expect(checkScale(q.content)).toBe(q.answer);
    for (const [i, n] of [red, blue, together].entries()) {
      const variation = replaceQuantity(q.content, i, n + 1, "g");
      expect(checkScale(variation)).not.toEqual(q.answer);
    }
    expect(() =>
      scale.solve(replaceQuantity(q.content, 2, red + blue, "g")),
    ).toThrow();
    expect(() =>
      scale.solve(replaceQuantity(q.content, 2, red, "g")),
    ).toThrow();
  },
);

function interval([limit, x, y, z]: number[], load: boolean) {
  const d = load ? 1 : -1;
  const offsets = [0, d * x, d * (x - y), d * (x - y + z)];
  const low = -Math.min(...offsets),
    high = limit - Math.max(...offsets);
  for (const value of [low, high]) {
    const levels = offsets.map((n) => n + value);
    expect(levels.every((v) => v >= 0 && v <= limit)).toBe(true);
  }
  expect(offsets.some((n) => n + low - 1 < 0)).toBe(true);
  expect(offsets.some((n) => n + high + 1 > limit)).toBe(true);
  return [low, high];
}
it.each(cart.cases)(
  "both loading schedules have tight endpoints, a kg carry and no redundant move %#",
  (q) => {
    const values = quantities(q.content);
    const [limit, first, second, third] = values;
    const loadFirst = q.content.includes("을 싣고");
    expect(q.parameters).toEqual({ loadFirst, limit, first, second, third });
    const result = interval(values, loadFirst);
    expect(quantities(q.answer)).toEqual(result);
    const available = limit - (loadFirst ? third : second);
    expect(
      (available % 1000) + ((loadFirst ? second : first) % 1000),
    ).toBeGreaterThanOrEqual(1000);
    expect(
      q.steps.some((line) =>
        line.includes("$1000\\,\\mathrm{g}$을 $1\\,\\mathrm{kg}$으로"),
      ),
    ).toBe(true);
    for (let i = 0; i < 4; i++) {
      const trial = values.slice();
      trial[i]++;
      const next = interval(trial, loadFirst);
      expect(next).not.toEqual(result);
      expect(
        quantities(cart.solve(replaceQuantity(q.content, i, trial[i], "g"))),
      ).toEqual(next);
    }
    expect(() =>
      cart.solve(
        q.content.replace(
          loadFirst ? "실었습니다" : "내렸습니다",
          loadFirst ? "내렸습니다" : "실었습니다",
        ),
      ),
    ).toThrow();
    expect(() =>
      cart.solve(replaceQuantity(q.content, 0, third - 1, "g")),
    ).toThrow();
  },
);

const festival = author("festival-pairs"),
  harvest = author("harvest-picture");
function pictureRows(text: string) {
  return Array.from(
    text.matchAll(
      /\$(?:\\blacksquare|\\bullet)(?:\\,(?:\\blacksquare|\\bullet))*\$/g,
    ),
    ([s]) => [
      s.match(/\\blacksquare/g)?.length ?? 0,
      s.match(/\\bullet/g)?.length ?? 0,
    ],
  ).slice(2);
}
const alternateLines = span(1, 6).flatMap((x) =>
  span(1, 7 - x).map((y) => [x, y]),
);
function changeRow(text: string, index: number, [u, v]: number[]) {
  let i = 0;
  const icons = [
    ...Array<string>(u).fill("\\blacksquare"),
    ...Array<string>(v).fill("\\bullet"),
  ];
  return text.replace(
    /\$\\blacksquare(?:\\,(?:\\blacksquare|\\bullet))+\$/g,
    (row) => (i++ === index ? `$${icons.join("\\,")}$` : row),
  );
}
function changeKey(text: string, index: number, value: number) {
  let i = 0;
  return text.replace(/\$\d+\$/g, (s) => (i++ === index ? `$${value}$` : s));
}
function reads(text: string) {
  const [large, small] = numbers(text);
  const rows = pictureRows(text);
  return {
    large,
    small,
    rows,
    values: rows.map(([x, y]) => large * x + small * y),
  };
}
it("uses different real graph rows even without the legend, names and row order", () => {
  distinct(
    [
      ...festival.cases,
      ...harvest.cases,
      ...existing.find((f) => f.id === "reasoning-g3-equal-rows")!.cases,
    ].map((q) =>
      pictureRows(q.content)
        .map((row) => row.join())
        .sort(),
    ),
  );
  for (const f of [festival, harvest])
    for (const q of f.cases) {
      expect(q.answer).not.toContain("연극는");
      expect(q.steps.join(" ")).not.toMatch(
        /연극는|연극를|연극가|요일와|요일는/,
      );
      expect(pictureRows(q.content)).toHaveLength(3);
      for (const damage of [
        q.content.replace("\\blacksquare", "\\square"),
        q.content.replace("\\bullet", "\\blacksquare"),
        q.content.replace("\\,", "\\quad"),
        changeRow(q.content, 1, [5, 5]),
        q.content.replace(/\$\d+\$/, "$1$"),
      ])
        expect(() => f.solve(damage)).toThrow();
    }
});
const activities = ["연극", "요리", "공예"];
function festivalByIntersections(content: string) {
  const { values } = reads(content);
  const total = values.reduce((a, b) => a + b) / 2;
  if (!Number.isInteger(total) || Math.max(...values) > total) return;
  // Each pair of activity lists covers the entire class. Repeated
  // names in the two lists are precisely the applicants for that pair.
  const pairs = [
    [1, 2],
    [0, 2],
    [0, 1],
  ].map(([x, y]) => ({
    label: `${activities[x]}·${activities[y]}`,
    count: values[x] + values[y] - total,
  }));
  const high = Math.max(...pairs.map((p) => p.count));
  const winners = pairs.filter((p) => p.count === high).map((p) => p.label);
  return `전체 $${total}$명, ${winners.join(", ")} ${winners.length > 1 ? "각 " : ""}$${high}$명`;
}
it.each(festival.cases)(
  "checks pair populations by intersections and makes each festival row and key essential %#",
  (q) => {
    const { large, small, rows, values } = reads(q.content);
    expect(q.parameters).toEqual({ large, small, rows });
    expect(festivalByIntersections(q.content)).toBe(q.answer);
    const icons = rows.map(([x, y]) => x + y);
    expect(
      values.some(
        (v, i) => v === Math.min(...values) && icons[i] > Math.min(...icons),
      ),
    ).toBe(true);
    // A single choice instead of two permits three disjoint groups.
    expect(numbers(q.answer)[0]).not.toBe(values.reduce((x, y) => x + y));
    const witness = (text: string) => {
      const result = festivalByIntersections(text);
      if (!result || result === q.answer) return false;
      expect(festival.solve(text)).toBe(result);
      return true;
    };
    for (let i = 0; i < 3; i++)
      expect(
        alternateLines.some((line) => witness(changeRow(q.content, i, line))),
      ).toBe(true);
    for (const [i, choices] of [
      span(small + 1, 20),
      span(1, large - 1),
    ].entries()) {
      expect(choices.some((n) => witness(changeKey(q.content, i, n)))).toBe(
        true,
      );
    }
    const larger = q.content
      .replace(`$${large}$명`, `$${large * 2}$명`)
      .replace(`$${small}$명`, `$${small * 2}$명`);
    const expected = festivalByIntersections(larger)!;
    unseen(festival, larger, expected);
  },
);

function correctionDay(
  values: number[],
  large: number,
  small: number,
  more: boolean,
) {
  if (new Set(values).size !== 3) return;
  const possible: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 3; j++) {
      if (Math.abs(values[i] - values[j]) === large - small)
        possible.push(values[i] < values[j] === more ? i : j);
    }
  if (possible.length !== 1) return;
  return possible[0];
}
it.each(harvest.cases)(
  "needs both symbol values, each day, the direction and the equality clue %#",
  (q) => {
    const { large, small, rows, values } = reads(q.content);
    const more = q.content.includes("합계보다 많고");
    expect(q.parameters).toEqual({ large, small, rows, more });
    const correct = (text: string) => {
      const { large: x, small: y, values: v } = reads(text);
      const up = text.includes("합계보다 많고");
      const day = correctionDay(v, x, y, up);
      if (day === undefined) return;
      const updated = v.slice();
      updated[day] += up ? x - y : y - x;
      const answer = harvest.solve(text);
      expect(answer).toContain(["월요일", "화요일", "수요일"][day]);
      expect(answer).toContain(
        up ? "작은 그림 한 개를 큰 그림으로" : "큰 그림 한 개를 작은 그림으로",
      );
      expect(numbers(answer)).toEqual(updated);
      return day;
    };
    const day = correct(q.content)!;
    expect(day).toBeDefined();
    // The same-day equality can be reached either by raising the smaller
    // value or lowering the larger one, since all rows have both glyphs.
    const reversed = q.content.replace(
      more ? "합계보다 많고" : "합계보다 적고",
      more ? "합계보다 적고" : "합계보다 많고",
    );
    const opposite = correct(reversed)!;
    expect(opposite).toBeDefined();
    expect(opposite).not.toBe(day);
    expect(rows[day][0] + rows[day][1]).not.toBe(
      rows[opposite][0] + rows[opposite][1],
    );
    for (const [i, n] of values.entries()) {
      const changed = values.slice();
      changed[i] = n + (more ? large - small : small - large);
      expect(new Set(changed).size === 2).toBe(i === day);
      expect(
        alternateLines.some((line) => {
          const other = changeRow(q.content, i, line);
          const candidate = reads(other);
          const index = correctionDay(candidate.values, large, small, more);
          if (index === undefined || candidate.values[i] === n) return false;
          expect(correct(other)).toBe(index);
          expect(harvest.solve(other)).not.toBe(q.answer);
          return true;
        }),
      ).toBe(true);
    }
    for (const [i, choices] of [
      span(small + 1, 16),
      span(1, large - 1),
    ].entries()) {
      expect(
        choices.some((n) => {
          const index = correct(changeKey(q.content, i, n));
          return index !== undefined && index !== day;
        }),
      ).toBe(true);
    }
  },
);

const compass = author("compass");
function circlePairs(ticks: number[], gap?: number, allowShared = false) {
  // Check every assignment of three marks to each drawing. Each radius
  // has to agree on both sides of the middle mark of its own triple.
  const groups: { mask: number; centre: number; radius: number }[] = [];
  for (let mask = 0; mask < 1 << ticks.length; mask++) {
    const points = ticks.filter((_, i) => mask & (1 << i));
    if (points.length !== 3) continue;
    const [l, c, r] = points;
    if (c - l === r - c) groups.push({ mask, centre: c, radius: r - c });
  }
  const pairs = new Map<string, number>();
  for (const a of groups)
    for (const b of groups) {
      if (a.radius >= b.radius || (!allowShared && a.mask & b.mask)) continue;
      const delta = 2 * (b.radius - a.radius);
      if (gap === undefined || gap === delta)
        pairs.set(tuple([a.centre, b.centre]), delta);
    }
  return pairs;
}
const pairAnswer = (pairs: Map<string, number>) =>
  [...pairs.keys()]
    .sort((a, b) => {
      const [u, v] = numbers(a),
        [x, y] = numbers(b);
      return u - x || v - y;
    })
    .join(", ");
it("changes the shape of the ruler marks, even up to scaling, reflection and translation", () => {
  distinct(
    compass.cases.map((q) => {
      const t = numbers(q.content).slice(0, 7);
      const distances = t.slice(1).map((x, i) => (x - t[i]) / (t[6] - t[0]));
      return [distances.join(), distances.reverse().join()].sort()[0];
    }),
  );
});
it.each(compass.cases)(
  "needs every ruler mark, the diameter difference and the six distinct roles %#",
  (q) => {
    const ticks = numbers(q.content);
    const gap = ticks.pop()!;
    expect(q.parameters).toEqual({ ticks, gap });
    const valid = circlePairs(ticks, gap);
    expect(pairAnswer(valid)).toBe(q.answer);
    expect(valid.size).toBeGreaterThanOrEqual(2);
    for (const t of ticks)
      expect(
        circlePairs(
          ticks.filter((x) => x !== t),
          gap,
        ).size,
      ).toBeLessThan(valid.size);
    const relaxed = circlePairs(ticks, gap, true);
    expect(
      [...relaxed.keys()].some(
        (k) => !valid.has(k) && numbers(k)[0] !== numbers(k)[1],
      ),
    ).toBe(true);
    const other = [...circlePairs(ticks)].find(([k]) => !valid.has(k))![1];
    expect(other).not.toBe(gap);
    const variant = (marks: number[], delta: number) => {
      let index = 0;
      return q.content.replace(/\d+/g, () =>
        String([...marks, delta][index++]),
      );
    };
    unseen(
      compass,
      variant(ticks, other),
      pairAnswer(circlePairs(ticks, other)),
    );
    const moved = ticks.map((x) => x + 11);
    unseen(compass, variant(moved, gap), pairAnswer(circlePairs(moved, gap)));
    for (const bad of [
      variant(ticks, 0),
      variant(ticks, gap + 1),
      variant([ticks[1], ...ticks.slice(1)], gap),
      variant(ticks.slice().reverse(), gap),
      q.content.replace("\\mathrm{cm}", "cm"),
      q.content.replace("여섯 점", "일곱 점"),
      q.content.replace("지름보다", "반지름보다"),
    ])
      expect(() => compass.solve(bad)).toThrow();
  },
);

const practice = author("practice");
function timeFacts(text: string) {
  const visible = numbers(text);
  const clocks = [0, 3, 6, 9].map((i) => 60 * visible[i + 1] + visible[i + 2]);
  return [...clocks, ...visible.slice(12)];
}
function changeTimes(text: string, [a, b, c, d, ...durations]: number[]) {
  const values = [a, b, c, d]
    .flatMap((t) => [9, Math.floor(t / 60), t % 60])
    .concat(durations);
  let i = 0;
  return text.replace(/\d+/g, () => String(values[i++]));
}
function allSchedules([a, b, c, d, ribbon, ball, rest]: number[]) {
  // At every second the student may wait or finish any permitted
  // performance followed by its rest. The last rest may extend past closing.
  const states = Array.from({ length: d - a + 1 }, () => new Set<number>());
  const stride = d - a + 1;
  states[0].add(0);
  for (let t = a; t < d; t++) {
    for (const code of states[t - a]) {
      states[t - a + 1].add(code);
      if (t + ribbon <= b)
        states[Math.min(t + ribbon + rest, d) - a].add(code + stride);
      if (t >= c && t + ball <= d)
        states[Math.min(t + ball + rest, d) - a].add(code + 1);
    }
  }
  const pairs = Array.from(states.at(-1)!, (s) => [
    Math.floor(s / stride),
    s % stride,
  ]);
  const best = Math.max(...pairs.map(([u, v]) => u + v));
  const choices = pairs
    .filter(([u, v]) => u + v === best)
    .sort(([x], [y]) => x - y);
  return {
    choices,
    best,
    left: Math.max(...pairs.map(([u]) => u)),
    right: Math.max(...pairs.map(([, v]) => v)),
    answer:
      `총 $${best}$번, ` +
      choices.map(([x, y]) => `(리본 $${x}$번, 공 $${y}$번)`).join(" 또는 "),
  };
}
it("uses different exercise times, lengths and gaps after stripping the hour and start time", () => {
  distinct(
    practice.cases.map((q) => {
      const [a, b, c, d, ...durations] = timeFacts(q.content);
      return [b - a, c - b, d - c, ...durations];
    }),
  );
});
it.each(practice.cases)(
  "exhausts wait and exercise choices by the second and checks every time constraint %#",
  (q) => {
    const visible = numbers(q.content);
    const facts = timeFacts(q.content);
    const [a, b, c, d, ribbon, ball, rest] = facts;
    expect(q.parameters).toEqual({
      ribbonTime: [visible[1], visible[2], visible[4], visible[5]],
      ballTime: [visible[7], visible[8], visible[10], visible[11]],
      ribbon,
      ball,
      rest,
    });
    expect(b % 60 < a % 60 || d % 60 < c % 60).toBe(true);
    expect(q.steps.join(" ")).toContain("$1$분을 $60$초로");
    const { answer, best, left, right, choices } = allSchedules(facts);
    expect(answer).toBe(q.answer);
    expect(allSchedules([a, b, c, d, ribbon, ball, 0]).best).toBeGreaterThan(
      best,
    );
    expect(c - b).toBeLessThan(rest);
    expect(choices.length).toBe(best === left + right ? 1 : 2);
    // Changing any one of the four clock readings, two exercise lengths
    // or mandatory rest has a valid witness with a different optimal set.
    for (const [i, v] of [
      a + ribbon,
      b - ribbon,
      c + ball,
      d - ball,
      2 * ribbon,
      2 * ball,
      1,
    ].entries()) {
      const trial = facts.slice();
      trial[i] = v;
      const other = allSchedules(trial).answer;
      expect(other).not.toBe(answer);
      unseen(practice, changeTimes(q.content, trial), other);
    }
    for (const shift of [-1, 0, 1]) {
      // The shortest interval for the two isolated maxima. At equality
      // the last ball performance must end exactly at closing.
      const finish =
        a + left * ribbon + right * ball + (left + right - 1) * rest + shift;
      const trial = [a, b, c, finish, ribbon, ball, rest];
      const outcome = allSchedules(trial);
      expect(outcome.best).toBe(left + right - Number(shift < 0));
      expect(practice.solve(changeTimes(q.content, trial))).toBe(
        outcome.answer,
      );
    }
    for (const bad of [
      q.content.replace(/\$\d+\$초/, "$60$초"),
      q.content.replace(/\$\d+\$분/, "$60$분"),
      q.content.replace("적어도", "많아야"),
      q.content.replace("중간에 멈출 수 없습니다", "중간에 멈출 수 있습니다"),
      changeTimes(q.content, [a, a, c, d, ribbon, ball, rest]),
      changeTimes(q.content, [a, b, b - 1, d, ribbon, ball, rest]),
      changeTimes(q.content, [a, b, c, d, ribbon, ball, 0]),
    ])
      expect(() => practice.solve(bad)).toThrow();
  },
);
