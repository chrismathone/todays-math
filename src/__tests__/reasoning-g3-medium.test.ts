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
import {
  g3MediumAnchors,
  g3MediumFamilies,
} from "@/lib/examStudy/families/reasoning/g3Medium";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

const [rows, unfinished, books, stickers] = g3MediumFamilies;
const numbers = (text: string) =>
  [...text.matchAll(/\d+/g)].map((m) => Number(m[0]));
const integers = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i);

const terms: Record<string, string> = {
  "e3-2-2-3-c1": "나머지",
  "e3-2-2-3-c2": "나누어떨어진다",
  "e3-2-2-3-c3": "나머지와 나누는 수의 관계",
  "e3-2-2-3-c5": "나머지가 너무 클 때",
  "e3-1-2-5-c1": "정사각형",
  "e3-1-2-5-c2": "직사각형과 정사각형의 관계",
};
it("uses real grade-three concept terms in the exact lesson of each strategy", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e3.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e3.json", "utf8"),
  ) as { sectionKey: string; title: string; conceptIds: string[] }[];
  expect(Object.keys(g3MediumAnchors).sort()).toEqual(
    g3MediumFamilies.map((f) => f.id).sort(),
  );
  expect(
    g3MediumFamilies.filter(
      (f) =>
        g3MediumAnchors[f.id].includes("e3-2-2-3-c1") ||
        g3MediumAnchors[f.id].includes("e3-2-2-3-c5"),
    ).length,
  ).toBeGreaterThanOrEqual(3);
  for (const family of g3MediumFamilies) {
    const anchors = g3MediumAnchors[family.id];
    expect([1, 2]).toContain(anchors.length);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const id of anchors) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::")).toEqual([
        "초3",
        expect.any(String),
        family.section,
      ]);
      const lesson = scripts.find((s) => s.sectionKey === concept.section)!;
      expect(lesson.title).toBe(family.section);
      expect(lesson.conceptIds).toContain(id);
    }
  }
});

function arithmetic(text: string) {
  // Independent evaluation of every elementary integer expression, including
  // intermediate equalities; valid TeX alone does not catch a wrong product.
  expect(text).toMatch(/^\d+(?:(?:\\times|\\div|[+-])\d+)*$/);
  const terms = text.split(/(?=[+-])/);
  return terms.reduce((sum, term) => {
    const [initial, ...ops] = term.split(/(\\times|\\div)/);
    let value = Number(initial);
    for (let i = 0; i < ops.length; i += 2)
      value =
        ops[i] === "\\times"
          ? value * Number(ops[i + 1])
          : value / Number(ops[i + 1]);
    return sum + value;
  }, 0);
}
function checkMath(math: string) {
  katex.renderToString(math, { throwOnError: true, strict: "error" });
  if (!/[=<>]/.test(math)) return;
  const [first, ...parts] = math.split(/([=<>])/);
  let previous = arithmetic(first);
  for (let i = 0; i < parts.length; i += 2) {
    const next = arithmetic(parts[i + 1]);
    if (parts[i] === "=") expect(next, math).toBe(previous);
    else if (parts[i] === "<") expect(next, math).toBeGreaterThan(previous);
    else expect(next, math).toBeLessThan(previous);
    previous = next;
  }
}

for (const f of g3MediumFamilies) {
  describe(f.id, () => {
    it("has independent prompts, varied Korean branches and no dominant answer", () => {
      expect(f.id).toMatch(/^reasoning-g3-[a-z]+(?:-[a-z]+)*$/);
      expect(f.grade).toBe("초3");
      expect(f.difficulty).toBe("심화중");
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      for (const field of [
        "content",
        "parameters",
        "methods",
        "steps",
      ] as const)
        expect(new Set(f.cases.map((q) => JSON.stringify(q[field]))).size).toBe(
          f.cases.length,
        );
      for (const field of ["branch", "answer"] as const) {
        const values = f.cases.map((q) => q[field]);
        for (const value of new Set(values)) {
          if (field === "branch") expect(value).toMatch(/^[가-힣 ]+$/);
          expect(values.filter((v) => v === value).length).toBeLessThanOrEqual(
            values.length / 2,
          );
        }
      }
    });
    it.each(f.cases)(
      "re-solves every printed case, rejects mutilated givens and checks all arithmetic %#",
      (q) => {
        expect(f.solve(q.content)).toBe(q.answer);
        expect(proofreadReasoningCase(f, q).changes).toEqual([]);
        expect(() => f.solve(q.content, { version: 1 })).toThrow();
        for (const damaged of [
          q.content.slice(1),
          q.content + "\n",
          q.content.slice(0, -1),
          q.content + " 한 가지 더.",
          q.content.replace(/\d+/, "-2"),
          q.content.replace(/\d+/, "123456789012345"),
        ])
          expect(() => f.solve(damaged)).toThrow();
        for (const m of q.content.matchAll(/\d+/g)) {
          const damaged =
            q.content.slice(0, m.index) +
            "□" +
            q.content.slice(m.index + m[0].length);
          expect(() => f.solve(damaged)).toThrow();
        }
        expect(q.content).toMatch(/구하고, .+써 보세요\.$/);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        for (const line of q.steps) {
          expect(line).toMatch(/다\.$/);
          expect(line).not.toMatch(/[?？]|[①-⑳]|단계|해 보|습니다|하세요/);
        }
        for (const criterion of q.methods) {
          expect(new Set(Object.values(criterion)).size).toBe(4);
          for (const value of Object.values(criterion))
            expect(value.length).toBeGreaterThan(10);
        }
        const text = [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap(Object.values),
        ].join("\n");
        expect(text).not.toMatch(
          /구슬|저울|그림그래프|최소공배수|공약수|배수|통분|약분|방정식|미지수|좌표|최솟값|최댓값|미만|이상|이하|undefined|NaN|Infinity/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(negativeSigns(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(conceptsUsed(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, math: string) => {
            checkMath(math);
            return "";
          }),
        ).not.toMatch(/[$\\]/);
      },
    );
    it("also verifies the printed adapter and rejects a single field changed anywhere in a draft", () => {
      const family = createReasoningFamily(f);
      const seen = new Set<string>();
      for (let i = 0; i < f.cases.length; i++) {
        const draft = family.generate(0, i);
        const checked = family.verify(draft);
        expect(checked.errors).toEqual([]);
        expect(checked.valid).toBe(true);
        seen.add(draft.content);
        for (const edit of [
          { content: draft.content.replace(/\d+/, "99") },
          { answer: draft.answer + " 또는 없음" },
          { parameters: {} },
          { figureSpec: { version: 1 } },
          { solution: draft.solution.slice(2) },
          { rubric: undefined },
          { difficulty: "심화상" as const },
        ])
          expect(family.verify({ ...draft, ...edit }).valid).toBe(false);
      }
      expect(seen).toEqual(new Set(f.cases.map((q) => q.content)));
    });
  });
}

// Each missing clue must actually change a requested answer, not merely admit
// a different hidden configuration producing that same answer.
it.each(rows.cases)(
  "each observation cuts off a different end of the row count %#",
  (q) => {
    const [width, count] = numbers(q.content);
    const trials = [
      ...q.content.matchAll(
        /처음보다 \$(\d+)\$장 (많으면|적으면) 채운 줄 수는 ([^.]+)\./g,
      ),
    ].map(([, v, way, effect]) => [
      Number(v) * (way === "많으면" ? 1 : -1),
      effect.includes("늘어") ? 1 : effect.includes("줄어") ? -1 : 0,
    ]);
    expect(q.parameters).toEqual({
      width,
      rows: count,
      first: trials[0],
      second: trials[1],
    });
    const totals = integers(10, 99);
    const check = (n: number, w: number) => {
      const filled = (s: number) => {
        let lines = 0;
        for (; s >= w; s -= w) lines++;
        return lines;
      };
      const base = filled(n);
      return [
        base === count,
        ...trials.map(
          ([change, effect]) => filled(n + change) - base === effect,
        ),
      ];
    };
    const valid = totals.filter((n) => check(n, width).every(Boolean));
    expect(valid.length).toBeGreaterThanOrEqual(2);
    expect(numbers(q.answer)).toEqual(valid);
    for (const i of [0, 1, 2]) {
      expect(
        totals.some(
          (n) =>
            !valid.includes(n) &&
            check(n, width).every((yes, j) => yes || j === i),
        ),
      ).toBe(true);
    }
    expect(
      integers(2, 9).some((w) =>
        totals.some((n) => !valid.includes(n) && check(n, w).every(Boolean)),
      ),
    ).toBe(true);
  },
);

it.each(unfinished.cases)(
  "the written check, extra groups and final remainder each exclude false divisions %#",
  (q) => {
    const [written, left, increase, limit] = numbers(q.content);
    const less = q.content.includes("작았습니다");
    expect(q.parameters).toEqual({
      written,
      left,
      increase,
      limit,
      less,
    });
    const hits: string[] = [];
    const missing = new Set<number>();
    for (let d = 1; d <= 9; d++)
      for (let original = 10; original <= 99; original++) {
        const quotient = Math.floor(original / d),
          remainder = original % d;
        if (quotient <= written) continue;
        const checks = [
          original - d * written === left,
          quotient === written + increase,
          less ? remainder < limit : remainder > limit,
        ];
        if (checks.every(Boolean)) hits.push(`$${original}\\div${d}$`);
        if (checks.filter(Boolean).length === 2)
          missing.add(checks.indexOf(false));
      }
    expect(hits.join(", ")).toBe(q.answer);
    expect(missing.size).toBe(3);
  },
);

it.each(books.cases)(
  "both destinations matter and neither class alone forces the best move %#",
  (q) => {
    const [ga, na, a, b] = numbers(q.content);
    expect(q.parameters).toEqual({ ga, na, gaSize: a, naSize: b });
    const total = ga + na;
    const positions = integers(0, total).filter((x) => x !== ga);
    const allowed = positions.filter(
      (x) => x % a === 0 && (total - x) % b === 0,
    );
    const cost = (x: number) => Math.abs(ga - x);
    const minimum = Math.min(...allowed.map(cost));
    const best = allowed.filter((x) => cost(x) === minimum);
    expect(best).toHaveLength(1);
    const end = best[0];
    expect(q.answer).toBe(
      `${end < ga ? "가 반에서 나 반으로" : "나 반에서 가 반으로"} $${minimum}$권, 가 반 $${end}$권, 나 반 $${total - end}$권`,
    );
    const cheaper = positions.filter((x) => cost(x) < minimum);
    expect(cheaper.some((x) => x % a === 0)).toBe(true);
    expect(cheaper.some((x) => (total - x) % b === 0)).toBe(true);
    for (const x of positions.filter(
      (x) => x % a === 0 && cost(x) <= minimum,
    )) {
      const step = q.steps.find((line) =>
        line.startsWith(
          `${x < ga ? "가 반에서 나 반으로" : "나 반에서 가 반으로"} $${cost(x)}$권을 옮기면`,
        ),
      )!;
      expect(step).toContain(
        x === end ? "한 권도 남지 않는다" : `$${(total - x) % b}$권이 남아`,
      );
    }
  },
);

it.each(stickers.cases)(
  "classifies actual populations and requires each sticker or card count %#",
  (q) => {
    const [a, b, c] = numbers(q.content);
    const combined = q.content.includes("두 색을 합해");
    const single = q.content.includes("한 장만 붙은 카드는");
    expect(q.parameters).toEqual(
      combined
        ? { cards: a, stickers: b, ...(single ? { single: c } : { blank: c }) }
        : { blue: a, yellow: b, ...(single ? { single: c } : { marked: c }) },
    );
    const possible = new Set<string>();
    const missed = new Set<number>();
    const claimed = numbers(q.answer).join(",");
    const cap = Math.max(a, b, c) + 1;
    for (let both = 0; both <= cap; both++)
      for (let x = 0; x <= cap; x++)
        for (let y = 0; y <= cap; y++) {
          // Combined reports count none, one, both. Separate colour reports
          // count only blue, only yellow, both. Empty cards never affect the latter.
          const observed = combined
            ? [both + x + y, both * 2 + y, single ? y : x]
            : [x + both, y + both, single ? x + y : x + y + both];
          const target = [both, single ? x : y].join(",");
          const ok = observed.map((v, i) => v === [a, b, c][i]);
          if (ok.every(Boolean)) possible.add(target);
          if (ok.filter(Boolean).length === 2 && target !== claimed)
            missed.add(ok.indexOf(false));
        }
    expect(possible).toEqual(new Set([claimed]));
    expect(missed.size).toBe(3);
  },
);

it("solves fresh valid texts that are not in any case list", () => {
  expect(rows.solve(rows.cases[0].content.replace("$5$줄", "$7$줄"))).toBe(
    "$43$장, $44$장, $45$장",
  );
  expect(
    unfinished.solve(unfinished.cases[0].content.replace("몫 $5$", "몫 $6$")),
  ).toBe("$29\\div4$, $35\\div5$");
  expect(books.solve(books.cases[0].content.replace("$44$권", "$50$권"))).toBe(
    "가 반에서 나 반으로 $4$권, 가 반 $25$권, 나 반 $54$권",
  );
  expect(
    stickers.solve(stickers.cases[0].content.replace("$19$장", "$20$장")),
  ).toBe("정사각형 카드 $7$장, 딱지가 한 장만 붙은 카드 $6$장");
});
