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
import {
  g3DepthFamilies,
  g3DepthAnchors,
} from "@/lib/examStudy/families/reasoning/g3Depth";
import {
  g3MediumFamilies,
  g3MediumAnchors,
} from "@/lib/examStudy/families/reasoning/g3Medium";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

const existing = [
  ...g3DepthFamilies,
  ...g3MediumFamilies,
  ...lowerFamilies.filter((f) => f.grade === "초3"),
];
const currentAnchors: Record<string, readonly string[]> = {
  ...g3DepthAnchors,
  ...g3MediumAnchors,
  "reasoning-g3-overlapping-recordings": ["e3-1-5-6-c3", "e3-1-5-6-c1"],
  "reasoning-g3-balance-exchange": ["e3-2-5-6-c1"],
};
const terms: Record<string, string> = {
  "e3-1-6-4-c1": "같은 분모의 뜻",
  "e3-1-6-4-c2": "분모가 같은 분수 비교",
  "e3-1-2-5-c1": "정사각형",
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
  distinct(all.map((f) => f.id));
  distinct(all.flatMap((f) => f.cases.map((q) => q.content)));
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
          ids.some((id) => currentAnchors[g.id]?.includes(id)),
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
    .replace(/\\,\\mathrm\{(?:mL|g|cm)\}$/, "")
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
        for (const sentence of content.split(/(?<=\.) /))
          bad.push(content.replace(sentence, "").trim());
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
        seen.add(draft.content);
        for (const change of [
          { answer: draft.answer + " 또는 없음" },
          { content: draft.content.replace(/\d+/, "0") },
          { parameters: {} },
          { figureSpec: { version: 1 } },
          { solution: draft.solution.slice(1) },
          { difficultyBasis: ["바뀐 근거"] },
          { rubric: undefined },
          {
            difficulty:
              f.difficulty === "심화상"
                ? ("심화중" as const)
                : ("심화상" as const),
          },
        ])
          expect(adapter.verify({ ...draft, ...change }).valid).toBe(false);
        return f.cases.find((q) => q.content === draft.content)!;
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
    expect(q.parameters).toEqual({ parts, blue, first, second, more });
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
