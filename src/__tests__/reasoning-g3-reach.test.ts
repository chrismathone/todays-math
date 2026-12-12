// @vitest-environment node
import { readFileSync } from "node:fs";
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
  g3ReachAnchors as anchors,
  g3ReachFamilies as families,
} from "@/lib/examStudy/families/reasoning/g3Reach";
import { g3BridgeFamilies } from "@/lib/examStudy/families/reasoning/g3Bridge";
import { g3DepthFamilies } from "@/lib/examStudy/families/reasoning/g3Depth";
import { g3MediumFamilies } from "@/lib/examStudy/families/reasoning/g3Medium";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

const existing = [
  ...g3DepthFamilies,
  ...g3MediumFamilies,
  ...g3BridgeFamilies,
  ...lowerFamilies.filter((f) => f.grade === "초3"),
];
const author = (name: string) =>
  families.find((f) => f.id === "reasoning-g3-reach-" + name)!;
const numbers = (text: string) =>
  Array.from(text.matchAll(/\d+/g), (m) => +m[0]);
const tuple = (xs: number[]) => `$(${xs.join(", ")})$`;
const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const distinct = (xs: unknown[]) =>
  expect(new Set(xs.map((x) => JSON.stringify(x))).size).toBe(xs.length);
const known: Record<string, string> = {
  "e3-1-3-1-c1": "나눗셈",
  "e3-1-3-1-c4": "몫",
  "e3-1-6-1-c1": "전체를 똑같이 나누기",
};
function unseen(f: ReasoningFamily, content: string, answer: string) {
  expect(f.cases.some((q) => q.content === content)).toBe(false);
  expect(f.solve(content)).toBe(answer);
}

it("links real shared concepts at both levels within each new lesson", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e3.json", "utf8"),
  ) as { concepts: { id: string; term: string; section: string }[] };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e3.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { markdown: string }[];
  }[];
  const all = [...families, ...existing];
  distinct(all.map((f) => f.id));
  distinct(all.flatMap((f) => f.cases.map((c) => c.content)));
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect([...new Set(Object.values(anchors).flat())].sort()).toEqual(
    Object.keys(known).sort(),
  );
  expect(new Set(families.map((f) => f.section.split(" ")[0]))).toEqual(
    new Set(["1-3-1", "1-6-1"]),
  );
  for (const family of families) {
    expect(family.grade).toBe("초3");
    expect(family.id).toMatch(/^reasoning-g3-reach-[a-z]+(?:-[a-z]+)*$/);
    expect(existing.some((f) => f.section === family.section)).toBe(false);
    const ids = anchors[family.id];
    expect([1, 2]).toContain(ids.length);
    distinct([...ids]);
    expect(
      families.some(
        (other) =>
          other.section === family.section &&
          other.difficulty !== family.difficulty &&
          ids.some((id) => anchors[other.id].includes(id)),
      ),
    ).toBe(true);
    for (const id of ids) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(known[id]);
      expect(concept.section.split("::").at(-1)).toBe(family.section);
      const lesson = lessons.find((s) => s.sectionKey === concept.section)!;
      expect(lesson.title).toBe(family.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some((d) =>
          d.markdown.includes("**" + concept.term + "**"),
        ),
      ).toBe(true);
    }
  }
});

// In addition to strict KaTeX in proofreadReasoningCase, check the truth of
// every printed arithmetic equality and comparison, including rubric examples.
const checked = new Set<string>();
function checkMath(formula: string) {
  if (checked.has(formula)) return;
  checked.add(formula);
  if (!/[=<>]/.test(formula)) return;
  const parts = formula.replace(/\\,\\mathrm\{cm\}$/, "").split(/([=<>])/);
  const value = (s: string) => {
    expect(s, formula).toMatch(/^\d+(?:(?:[+-]|\\div|\\times)\d+)*$/);
    const result = s.split(/(?=[+-])/).reduce((total, term) => {
      const [n, ...ops] = term.split(/(\\times|\\div)/);
      let product = Number(n);
      for (let i = 0; i < ops.length; i += 2) {
        const x = Number(ops[i + 1]);
        product = ops[i] === "\\times" ? product * x : product / x;
      }
      expect(Number.isSafeInteger(product), formula).toBe(true);
      return total + product;
    }, 0);
    expect(result, formula).toBeGreaterThanOrEqual(0);
    return result;
  };
  for (let i = 1; i < parts.length; i += 2) {
    const left = value(parts[i - 1]),
      right = value(parts[i + 1]);
    expect(Math.sign(left - right), formula).toBe(
      parts[i] === "=" ? 0 : parts[i] === ">" ? 1 : -1,
    );
  }
}

for (const family of families)
  describe(family.id, () => {
    it("varies the conditions, strategy branches, answers and worked evidence", () => {
      const cases = family.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["content", "parameters", "steps", "methods"] as const)
        distinct(cases.map((c) => c[key]));
      for (const key of ["answer", "branch"] as const) {
        const values = cases.map((c) => c[key]);
        for (const value of new Set(values)) {
          if (key === "branch") expect(value).toMatch(/^[가-힣 ]+$/);
          expect(
            values.filter((v) => v === value).length,
            value,
          ).toBeLessThanOrEqual(cases.length / 2);
        }
      }
    });
    it.each(family.cases)(
      "re-solves the source and the proofread page and checks all student and teacher text %#",
      (q) => {
        expect(family.solve(q.content)).toBe(q.answer);
        const { corrected, changes, insight } = proofreadReasoningCase(
          family,
          q,
        );
        expect(family.solve(corrected.content)).toBe(corrected.answer);
        expect(changes).toEqual([]);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        for (const line of q.steps) {
          expect(line).toMatch(/다\.$/);
          expect(line).not.toMatch(
            /[?？①-⑳]|단계|하자|해 ?보|봅시다|합니다|습니다|하세요|^\s*\$?\d+\$?[).]/,
          );
        }
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const method of q.methods) {
          distinct(Object.values(method));
          for (const evidence of Object.values(method))
            expect(evidence.length).toBeGreaterThan(12);
        }
        const printed = [
          insight,
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(printed).not.toMatch(
          /절댓값|음수|비율|확률|합동|넓이|공배수|약수|배수|통분|약분|방정식|미지수|좌표|최솟값|최댓값|이상|이하|미만|undefined|NaN|Infinity/,
        );
        expect(bareNumbers(printed)).toEqual([]);
        expect(negativeSigns(printed)).toEqual([]);
        expect(conceptsUsed(printed)).toEqual([]);
        expect(josaFaults(printed)).toEqual([]);
        expect(
          printed.replace(/\$([^$\n]+)\$/g, (_, value: string) => {
            checkMath(value);
            return "";
          }),
        ).not.toMatch(/[$\\]/);
      },
    );
    it("rejects partial rules, unbounded data, dropped conditions and foreign figures", () => {
      for (const { content } of family.cases) {
        expect(() => family.solve(content, { version: 1 })).toThrow();
        const bad = [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 하나만 쓰세요.",
        ];
        for (const match of content.matchAll(/\$[^$\n]+\$/g)) {
          const start = match.index;
          const end = start + match[0].length;
          for (const replacement of ["", "□", "$-1$", "$00000$", "$999999999$"])
            bad.push(
              content.slice(0, start) + replacement + content.slice(end),
            );
        }
        const rules = content.slice(0, -1).split(". ");
        rules.forEach((_, index) =>
          bad.push(rules.filter((_, j) => j !== index).join(". ") + "."),
        );
        for (const damaged of bad)
          expect(() => family.solve(damaged), damaged).toThrow();
      }
    });
    it("enumerates every draft and detects alterations to print, score and underlying givens", () => {
      const engine = createReasoningFamily(family);
      const cycle = family.cases.map((_, i) => {
        const draft = engine.generate(0, i);
        expect(engine.verify(draft)).toMatchObject({ valid: true, errors: [] });
        const task = family.cases.find((q) => q.content === draft.content)!;
        const rubric = structuredClone(draft.rubric);
        if (rubric?.revision !== 2) throw new Error("Missing rubric");
        expect(rubric.totalPoints).toBe(task.methods.length * 2 + 1);
        task.methods.forEach((m, index) => {
          expect(rubric.criteria[index]).toMatchObject({
            points: 2,
            expected: m.full,
            alternatives: [m.alternative],
            errors: [m.error],
            scoring: { partial: [{ points: 1, condition: m.partial }] },
          });
        });
        expect(rubric.criteria.at(-1)).toMatchObject({
          role: "answer",
          points: 1,
          expected: task.answer,
        });
        rubric.criteria[0].scoring.partial[0].condition = task.methods[0].error;
        for (const change of [
          { answer: "다른 답" },
          { parameters: {} },
          { content: draft.content.slice(1) },
          { figureSpec: { version: 1 } },
          { solution: draft.solution.slice(1) },
          { rubric },
          { difficultyBasis: [] },
        ]) {
          expect(engine.verify({ ...draft, ...change }).valid).toBe(false);
        }
        return task;
      });
      distinct(cycle.map((q) => q.content));
      cycle.forEach((current, i) => {
        const next = cycle[(i + 1) % cycle.length];
        expect(next.branch).not.toBe(current.branch);
        expect(next.answer).not.toBe(current.answer);
      });
    });
  });

const rings = author("rings");
it.each(rings.cases)(
  "requires the minimum, attendance and return per child %#",
  (q) => {
    const [atLeast, children, returned] = numbers(q.content);
    expect(q.parameters).toEqual({ children, atLeast, returned });
    function answers(total: number, give: number, low: number) {
      const result: string[] = [];
      for (let late = low; late < total; late++) {
        let pool = 0;
        for (let child = late; child < total; child++) pool += give;
        let perChild = 0;
        while (pool >= late) {
          pool -= late;
          perChild++;
        }
        if (!pool) result.push(tuple([late, perChild]));
      }
      return result;
    }
    const valid = answers(children, returned, atLeast);
    expect(valid.length).toBeGreaterThanOrEqual(2);
    expect(valid.join(", ")).toBe(q.answer);
    for (const changed of [
      answers(children, returned, 1),
      answers(children === 10 ? 9 : children + 1, returned, atLeast),
      answers(children, returned === 9 ? 8 : returned + 1, atLeast),
    ])
      expect(changed).not.toEqual(valid);
    const relax = q.content.replace(`적어도 $${atLeast}$명`, "적어도 $1$명");
    unseen(rings, relax, answers(children, returned, 1).join(", "));
    for (const pair of valid)
      expect(q.steps.slice(0, -1).join(" ")).toContain(pair);
    expect(() =>
      rings.solve(
        q.content
          .replace(`적어도 $${atLeast}$명`, "적어도 $9$명")
          .replace(`모두 $${children}$명`, "모두 $8$명"),
      ),
    ).toThrow();
  },
);

const clips = author("clips");
it.each(clips.cases)(
  "checks every pack allocation and proves that opening even one pack changes the possible loose counts %#",
  (q) => {
    const input = numbers(q.content);
    const held = input.slice(0, 3),
      packs = input.slice(3, 7),
      loose = input[7];
    expect(q.parameters).toEqual({ held, packs, loose });
    const quota = input.reduce((x, y) => x + y) / 3;
    const allocations = (inventory: number[], open = -1) => {
      const found = new Set<string>();
      function place(i: number, remaining: number[]) {
        if (i === packs.length) {
          for (let x = 0; x <= loose; x++)
            for (let y = 0; y <= loose - x; y++) {
              const individual = [x, y, loose - x - y];
              if (individual.every((v, j) => v <= remaining[j]))
                found.add(tuple(individual));
            }
        } else if (i === open) place(i + 1, remaining);
        else
          remaining.forEach((free, j) => {
            if (free < packs[i]) return;
            const next = remaining.slice();
            next[j] -= packs[i];
            place(i + 1, next);
          });
      }
      place(
        0,
        inventory.map((n) => quota - n),
      );
      return [...found].sort();
    };
    const answers = allocations(held);
    expect(answers.length).toBeGreaterThanOrEqual(2);
    expect(q.answer).toBe(
      `한 모둠에 $${quota}$개, 낱개는 ${answers.join(", ")}`,
    );
    for (const row of answers)
      expect(q.steps.slice(0, -1).join(" ")).toContain(row);
    for (const pack of packs.keys()) {
      const flexible = allocations(held, pack);
      expect(flexible.length).toBeGreaterThan(answers.length);
    }
    // Reassign a different existing stock to each group, preserving the total.
    const rotated = [held[2], held[0], held[1]];
    const updated = q.content.replace(
      held.map((n) => `$${n}$개`).join(", "),
      rotated.map((n) => `$${n}$개`).join(", "),
    );
    const next = allocations(rotated);
    expect(next).not.toEqual(answers);
    unseen(clips, updated, `한 모둠에 $${quota}$개, 낱개는 ${next.join(", ")}`);
    for (const index of input.keys()) {
      let pos = 0;
      const damaged = q.content.replace(/\d+/g, (v) =>
        pos++ === index ? String(+v + 1) : v,
      );
      expect(() => clips.solve(damaged)).toThrow();
    }
  },
);

const notepaper = author("notepaper");
it.each(notepaper.cases)(
  "paints all possible rows and relaxes each condition separately %#",
  (q) => {
    const [top, bottom, mixed] = numbers(q.content);
    expect(q.parameters).toEqual({ top, bottom, mixed });
    const correct: string[] = [];
    const counter = new Set<number>();
    for (let up = 1; up <= top; up++)
      for (let down = 1; down <= bottom; down++) {
        const blue = up + down;
        const end = Math.min(up, bottom);
        const difference = Math.abs(end - down);
        const equal = blue === top + bottom - blue;
        if (equal && difference === mixed) correct.push(tuple([up, down]));
        if (!equal && difference === mixed) counter.add(0);
        if (equal && difference !== mixed) counter.add(1);
      }
    expect(correct.join(", ")).toBe(q.answer);
    // A non-prefix colouring can keep exactly the same sizes and mixed column
    // count even after a blue square has moved farther right in either row.
    for (const pair of correct) {
      const [a, b] = numbers(pair);
      const rows = [
        span(1, top).map((i) => i <= a),
        span(1, bottom).map((i) => i <= b),
      ];
      rows.forEach((row, r) => {
        for (let x = 0; x < row.length; x++)
          for (let y = x + 1; y < row.length; y++) {
            if (!row[x] || row[y]) continue;
            row[x] = false;
            row[y] = true;
            const delta = rows[1].filter((v, j) => rows[0][j] !== v).length;
            const last = rows.map((line) => line.lastIndexOf(true) + 1);
            if (delta === mixed && !correct.includes(tuple(last)))
              counter.add(2 + r);
            row[x] = true;
            row[y] = false;
          }
      });
    }
    expect(counter.has(0) && counter.has(1)).toBe(true);
    expect(counter.has(2) || counter.has(3)).toBe(true);
    const reverse = q.content.replace(
      `윗줄은 $${top}$칸, 아랫줄은 $${bottom}$칸`,
      `윗줄은 $${bottom}$칸, 아랫줄은 $${top}$칸`,
    );
    unseen(
      notepaper,
      reverse,
      correct
        .map((p) => numbers(p).reverse())
        .sort(([a], [b]) => a - b)
        .map(tuple)
        .join(", "),
    );
    expect(() =>
      notepaper.solve(q.content.replace(`$${mixed}$줄`, `$${bottom + 1}$줄`)),
    ).toThrow();
  },
);

const folds = author("folds");
it.each(folds.cases)(
  "unfolds all cuts and checks equal-sized pieces, the cut count and the exact crease %#",
  (q) => {
    const [length, fold, cuts] = numbers(q.content);
    expect(q.parameters).toEqual({ length, fold, cuts });
    const [pieces, ...positions] = numbers(q.answer);
    const marks = positions
      .flatMap((d) => (d < fold ? [fold - d, fold + d] : [fold + d]))
      .sort((a, b) => a - b);
    expect(positions.length).toBe(cuts);
    expect(marks).toEqual(
      span(1, pieces - 1).map((i) => (i * length) / pieces),
    );
    const valid = (n: number, k: number, c: number) => {
      const possibilities: string[] = [];
      for (let w = 1; w < n; w++) {
        if (n % w) continue;
        const distances = new Set<number>();
        let ok = true;
        for (let boundary = w; boundary < n; boundary += w) {
          const mirror = 2 * k - boundary;
          if (mirror === boundary || (mirror > 0 && mirror % w !== 0)) {
            ok = false;
            break;
          }
          distances.add(Math.abs(k - boundary));
        }
        if (ok && distances.size === c)
          possibilities.push(
            `$${n / w}$조각, 접은 선에서 오른쪽으로 ${[...distances]
              .sort((a, b) => a - b)
              .map((v) => `$${v}$칸`)
              .join(", ")} 떨어진 곳`,
          );
      }
      return possibilities;
    };
    expect(valid(length, fold, cuts)).toEqual([q.answer]);
    // Another possible width would divide the original sheet perfectly;
    // being forced to cut through every layer is a binding restriction.
    const countOptions = span(cuts + 1, 2 * cuts + 1).filter(
      (p) => !(length % p),
    );
    expect(countOptions.length).toBeGreaterThanOrEqual(2);
    expect(valid(length, fold, cuts - 1)).not.toContain(q.answer);
    expect(valid(length + 1, fold, cuts)).not.toContain(q.answer);
    expect(valid(length, fold - 1, cuts)).not.toContain(q.answer);
    expect(() =>
      folds.solve(q.content.replace(`왼쪽 $${fold}$칸`, `왼쪽 $${length}$칸`)),
    ).toThrow();
  },
);
it("solves an unseen mixed-layer strip", () => {
  const page = folds.cases[0].content
    .replace("$12$개", "$16$개")
    .replace("왼쪽 $2$칸", "왼쪽 $6$칸");
  unseen(folds, page, "$4$조각, 접은 선에서 오른쪽으로 $2$칸, $6$칸 떨어진 곳");
});
