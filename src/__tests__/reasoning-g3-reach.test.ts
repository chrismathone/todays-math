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
  "e3-1-2-1-c4": "반직선",
  "e3-1-2-1-c7": "직선의 일부 남기기",
  "e3-2-3-1-c3": "지름",
  "e3-2-3-1-c5": "지름을 반으로 나누기",
  "e3-1-6-6-c4": "$1$보다 큰 소수와 $0.1$",
  "e3-2-5-1-c3": "같은 컵으로 들이 비교",
  "e3-2-5-1-c4": "들이 비교의 기준",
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
  for (const level of ["심화중", "심화상"]) {
    const selected = families.filter((family) => family.difficulty === level);
    expect(selected).toHaveLength(6);
    distinct(selected.map((family) => family.section));
    expect(selected.flatMap((family) => family.cases)).toHaveLength(96);
  }
  distinct(all.map((f) => f.id));
  distinct(all.flatMap((f) => f.cases.map((c) => c.content)));
  distinct(families.flatMap((f) => f.cases.map((c) => c.answer)));
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect([...new Set(Object.values(anchors).flat())].sort()).toEqual(
    Object.keys(known).sort(),
  );
  expect(new Set(families.map((f) => f.section.split(" ")[0]))).toEqual(
    new Set(["1-3-1", "1-6-1", "1-2-1", "2-3-1", "1-6-6", "2-5-1"]),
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
  if (/\\(?:times|div)/.test(formula)) expect(formula).not.toMatch(/[+-]/);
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
      expect(cases).toHaveLength(16);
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
    const allocations = (
      inventory: number[],
      open = -1,
      bundles = packs,
      singles = loose,
    ) => {
      const equal =
        inventory.concat(bundles, singles).reduce((x, y) => x + y, 0) / 3;
      const found = new Set<string>();
      function place(i: number, remaining: number[]) {
        if (i === bundles.length) {
          for (let x = 0; x <= singles; x++)
            for (let y = 0; y <= singles - x; y++) {
              const individual = [x, y, singles - x - y];
              if (individual.every((v, j) => v <= remaining[j]))
                found.add(tuple(individual));
            }
        } else if (i === open) place(i + 1, remaining);
        else
          remaining.forEach((free, j) => {
            if (free < bundles[i]) return;
            const next = remaining.slice();
            next[j] -= bundles[i];
            place(i + 1, next);
          });
      }
      place(
        0,
        inventory.map((n) => equal - n),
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
      const isPack = index >= 3 && index <= 6;
      const testRows = span(
        isPack ? 2 : index < 3 ? 0 : 1,
        isPack ? 10 : 9,
      ).map((x) => input.map((v, j) => (j === index ? x : v)));
      const witness = testRows.find((row) => {
        if (row[index] === input[index] || new Set(row.slice(3, 7)).size !== 4)
          return false;
        if (row.reduce((a, b) => a + b, 0) % 3) return false;
        return (
          allocations(row.slice(0, 3), -1, row.slice(3, 7), row[7]).length > 0
        );
      })!;
      expect(witness).toBeDefined();
      const count = witness.reduce((a, b) => a + b, 0) / 3;
      expect(count).not.toBe(quota);
      const examples = allocations(
        witness.slice(0, 3),
        -1,
        witness.slice(3, 7),
        witness[7],
      );
      expect(clips.solve(changeCounts(q.content, witness))).toBe(
        `한 모둠에 $${count}$개, 낱개는 ${examples.join(", ")}`,
      );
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
    for (const i of [0, 1, 2]) {
      const newPlans = span(1, 24)
        .map((x) => [top, bottom, mixed].map((v, j) => (i === j ? x : v)))
        .map(([t, b, d]) => {
          const rows: string[] = [];
          for (let u = 1; u <= t; u++)
            for (let v = 1; v <= b; v++) {
              if (
                u + v === t - u + b - v &&
                Math.abs(Math.min(u, b) - Math.min(v, t)) === d
              )
                rows.push(tuple([u, v]));
            }
          return { t, b, d, answer: rows.join(", ") };
        });
      const other = newPlans.find((p) => p.answer && p.answer !== q.answer)!;
      expect(other).toBeDefined();
      expect(
        notepaper.solve(changeCounts(q.content, [other.t, other.b, other.d])),
      ).toBe(other.answer);
    }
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
    // At least two arithmetically possible partitions. At least one
    // requires checking the crease or a mark inside the doubled region.
    const countOptions = span(cuts + 1, 2 * cuts + 1).filter(
      (p) => !(length % p),
    );
    expect(countOptions.length).toBeGreaterThanOrEqual(2);
    expect(countOptions.some((p) => length / p < 2 * fold)).toBe(true);
    // Each single missing number has a concrete alternative partition,
    // even if that witness lies outside the authoring range for this grade.
    const different = (results: string[]) =>
      results.length === 1 && results[0] !== q.answer;
    expect(
      span(fold * 2, 84).some((n) => different(valid(n, fold, cuts))),
    ).toBe(true);
    expect(
      span(1, Math.floor(length / 2)).some((k) =>
        different(valid(length, k, cuts)),
      ),
    ).toBe(true);
    expect(span(1, 13).some((c) => different(valid(length, fold, c)))).toBe(
      true,
    );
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

const roman = (p: string) => `\\mathrm{${p}}`;
const point = (p: string) => `$${roman(p)}$`;
const pointGroup = (p: string) => `$(${[...p].map(roman).join(", ")})$`;
const labels = (text: string) =>
  Array.from(text.matchAll(/\\mathrm\{([A-Z]+)\}/g), (m) => m[1]);
const ray = (pair: string) => `$\\overrightarrow{${roman(pair)}}$`;
const segment = (pair: string) => `$\\overline{${roman(pair)}}$`;
const layers = author("layers");
it.each(layers.cases)(
  "intersects the actual intervals, including endpoints and unmarked tails %#",
  (q) => {
    const [, ...order] = labels(q.content);
    const names = order.join("");
    const [red, blue] = numbers(q.content);
    expect(q.parameters).toEqual({ names, red, blue });
    const size = names.length;
    const responses = (r: number, b: number) => {
      const answers = new Set<string>();
      const limits = (count: number, left: boolean) =>
        left ? [-1, count - 1] : [size - count, size];
      for (const [redLeft, blueLeft] of [
        [true, true],
        [false, false],
        [true, false],
        [false, true],
      ]) {
        const [x, y] = limits(r, redLeft),
          [u, v] = limits(b, blueLeft);
        const start = Math.max(x, u),
          end = Math.min(y, v);
        const common = Math.max(
          0,
          Math.min(end, size - 1) - Math.max(start, 0) + 1,
        );
        const single = r + b - 2 * common;
        const overlap =
          start > end
            ? "겹치는 부분이 없을 때"
            : start === end
              ? `점 ${point(names[start])}일 때`
              : start < 0
                ? `반직선 ${ray(names[end] + names[0])}일 때`
                : end === size
                  ? `반직선 ${ray(names[start] + names.at(-1))}일 때`
                  : `선분 ${segment(names[start] + names[end])}일 때`;
        answers.add(`${overlap} $${single}$개`);
      }
      return [...answers].join(", ");
    };
    expect(q.answer).toBe(responses(red, blue));
    for (const colour of [0, 1]) {
      const [r, b] = colour === 0 ? [1 + red, blue] : [red, 1 + blue];
      expect(responses(r, b)).not.toBe(q.answer);
    }
    const flipped = q.content
      .replace(
        order.map(point).join(", "),
        [...order].reverse().map(point).join(", "),
      )
      .replace(roman(names[0] + names.at(-1)), roman(names.at(-1)! + names[0]));
    const inverted = q.answer.replace(/\\mathrm\{([A-Z]+)\}/g, (_, p: string) =>
      roman(
        [...p]
          .map((letter) => names[size - 1 - names.indexOf(letter)])
          .join(""),
      ),
    );
    unseen(layers, flipped, inverted);
    expect(() =>
      layers.solve(
        q.content.replace("\\overleftrightarrow", "\\overrightarrow"),
      ),
    ).toThrow();
    expect(() =>
      layers.solve(q.content.replace(point("B"), point("A"))),
    ).toThrow();
  },
);

const traces = author("traces");
it.each(traces.cases)(
  "draws all directions and supplies a new solution after deleting each single observation %#",
  (q) => {
    const [, ...namesAndClues] = labels(q.content);
    const [excluded, edgePoint, p, r] = namesAndClues.splice(-4);
    const names = namesAndClues.join("");
    const [edge, first, second] = numbers(q.content);
    expect(q.parameters).toEqual({ names, pair: p + r, edge, first, second });
    expect(excluded).toBe(edgePoint);
    const wanted: string[] = [];
    const omit = new Set<number>();
    function draw(remaining: string, lines: string[], right: string) {
      if (!remaining.length) {
        const actual = [edgePoint, p, r].map(
          (point) => lines.filter((s) => s.includes(point)).length,
        );
        const wrong = [edge, first, second].map((x, i) => x !== actual[i]);
        if (!wrong.some(Boolean)) wanted.push(right);
        if (wrong.filter(Boolean).length === 1) omit.add(wrong.indexOf(true));
        return;
      }
      const i = names.indexOf(remaining[0]);
      draw(remaining.slice(1), [...lines, names.slice(0, i + 1)], right);
      draw(
        remaining.slice(1),
        [...lines, names.slice(i)],
        right + remaining[0],
      );
    }
    draw(names.slice(1), [], "");
    expect(omit.size).toBe(3);
    expect(wanted.length).toBeGreaterThanOrEqual(2);
    expect(q.answer).toEqual(wanted.sort().map(pointGroup).join(", "));
    const proof = q.steps.slice(0, -1).join(" ");
    for (const group of wanted) expect(proof).toContain(pointGroup(group));
    const relabel = (s: string) => s.replaceAll(roman("B"), roman("J"));
    const newNames = wanted.map((s) => s.replace("B", "J"));
    unseen(
      traces,
      relabel(q.content),
      newNames.sort().map(pointGroup).join(", "),
    );
    expect(() =>
      traces.solve(
        q.content.replace(
          `${point(edgePoint)}에는 $${edge}$개`,
          `${point(edgePoint)}에는 $9$개`,
        ),
      ),
    ).toThrow();
    expect(() =>
      traces.solve(q.content.replace(point("C"), point("D"))),
    ).toThrow();
  },
);

const repairs = author("repairs");
function restoreOptions(
  diameters: number,
  erased: number,
  intact: number,
  gain: boolean,
) {
  const answers = new Set<string>();
  // Enumerate how many diameters have each deletion count. For every possible
  // orientation of the single deletions, restore actual individual ends.
  for (let half = 0; half <= diameters; half++)
    for (let empty = 0; empty <= diameters; empty++) {
      if (half + empty + intact !== diameters || half + empty * 2 !== erased)
        continue;
      for (let orientation = 0; orientation < 2 ** half; orientation++) {
        const missing = new Set<number>();
        for (let d = 0; d < empty; d++) {
          missing.add(2 * d);
          missing.add(2 * d + 1);
        }
        for (let d = 0; d < half; d++)
          missing.add(2 * (empty + d) + ((orientation >> d) & 1));
        let ways = 0;
        for (const x of missing)
          for (const y of missing) {
            if (x >= y) continue;
            const touched = new Set([x >> 1, y >> 1]);
            const after = [...missing]
              .filter((v) => v !== x && v !== y)
              .map((v) => v >> 1);
            const completed = [...touched].filter(
              (d) => !after.includes(d),
            ).length;
            if (completed === Number(gain)) ways++;
          }
        answers.add(
          `한쪽만 남은 것은 $${half}$개, 다시 그리는 방법은 $${ways}$가지`,
        );
      }
    }
  return [...answers];
}
it.each(repairs.cases)(
  "restores every unordered pair, and needs the old totals as well as the new target %#",
  (q) => {
    const [diameters, erased, intact] = numbers(q.content);
    const gain = q.content.includes("한 개만 더 생기게");
    expect(q.parameters).toEqual({ diameters, erased, intact, gain });
    expect(restoreOptions(diameters, erased, intact, gain)).toEqual([q.answer]);
    const adjusted = q.content.replace(
      gain ? "한 개만 더 생기게" : "더 생기지 않게",
      gain ? "더 생기지 않게" : "한 개만 더 생기게",
    );
    const [opposite] = restoreOptions(diameters, erased, intact, !gain);
    expect(repairs.solve(adjusted)).toBe(opposite);
    expect(opposite).not.toBe(q.answer);
    // These three alternatives keep the two other numeric observations exact.
    for (const triple of [
      [diameters + 1, erased, intact],
      [diameters, erased - 1, intact],
      [diameters, erased, intact - 1],
    ]) {
      const alternate = restoreOptions(triple[0], triple[1], triple[2], gain);
      expect(alternate.length).toBe(1);
      expect(alternate[0]).not.toBe(q.answer);
    }
    expect(() =>
      repairs.solve(q.content.replace(`반지름 $${erased}$개`, "반지름 $99$개")),
    ).toThrow();
  },
);
it("reads a new set of erasures outside the authored cases", () => {
  const content = repairs.cases[0].content
    .replace("지름 $5$개", "지름 $8$개")
    .replace("반지름 $5$개", "반지름 $9$개");
  unseen(repairs, content, restoreOptions(8, 9, 2, true)[0]);
});

const tags = author("tags");
it.each(tags.cases)(
  "checks the two chord clues on unevenly spaced diameters and has a witness for each missing clue %#",
  (q) => {
    const words = labels(q.content);
    const [one, two, p, again, last] = words.splice(-5);
    const names = words.join("");
    expect([p, again, last]).toEqual(["P", "P", "P"]);
    const [first, second] = [
      ...q.content.matchAll(/원의 중심을 (지납니다|지나지 않습니다)/g),
    ].map((m) => m[1] === "지납니다");
    expect(q.parameters).toEqual({ names, one, two, first, second });
    const count = (names.length + 1) / 2;
    // Pick different inclinations for all diameters, identify opposite marks
    // by their actual direction, and place each possible missing label.
    const angles = span(1, count).map((i) => i * i * 3 + 4);
    const marks = [...angles, ...angles.map((a) => a + 180)].sort(
      (a, b) => a - b,
    );
    const missing = new Set<number>();
    const answers: string[] = [];
    const rotated: string[] = [];
    for (const previous of names) {
      const before = names.indexOf(previous) + 1;
      const circle = names.slice(0, before) + "P" + names.slice(before);
      const through = (s: string) =>
        Math.abs(marks[circle.indexOf(s[0])] - marks[circle.indexOf(s[1])]) ===
        180;
      const x = through(one) === first,
        y = through(two) === second;
      if (!x && y) missing.add(1);
      if (x && !y) missing.add(2);
      if (x && y) {
        const opposite = [...names].find((c) => through("P" + c))!;
        answers.push(pointGroup(previous + opposite));
        rotated.push(previous + opposite);
      }
    }
    expect(missing.size).toBe(2);
    expect(answers.length).toBeGreaterThanOrEqual(2);
    expect(q.answer).toBe(answers.join(", "));
    for (const pair of answers)
      expect(q.steps.slice(0, -1).join(" ")).toContain(pair);
    const next = names.slice(1) + names[0];
    const turned = q.content.replace(
      [...names].map(point).join(", "),
      [...next].map(point).join(", "),
    );
    unseen(
      tags,
      turned,
      rotated
        .sort((a, b) => next.indexOf(a[0]) - next.indexOf(b[0]))
        .map(pointGroup)
        .join(", "),
    );
    expect(() =>
      tags.solve(q.content.replace(segment(one), point(one))),
    ).toThrow();
    expect(() =>
      tags.solve(q.content.replace(segment(two), segment(one))),
    ).toThrow();
  },
);
it("rejects equivalent rotations of the same two diameter tests", () => {
  distinct(
    tags.cases.map((q) => {
      const words = labels(q.content);
      const [p, q2] = words.splice(-5);
      const flag = [
        ...q.content.matchAll(/원의 중심을 (지납니다|지나지 않습니다)/g),
      ].map((m) => m[1]);
      const representations = [words, [...words].reverse()].flatMap((row) =>
        row.map((_, i) => {
          const seq = row.slice(i).concat(row.slice(0, i));
          return [p, q2]
            .map(
              (pair, j) =>
                flag[j] +
                [...pair]
                  .map((c) => seq.indexOf(c))
                  .sort((a, b) => a - b)
                  .join("/"),
            )
            .sort()
            .join(" ");
        }),
      );
      return [words.length, representations.sort()[0]];
    }),
  );
});

it("uses upright points and the correct line, ray and segment marks even in feedback", () => {
  for (const f of families.filter((f) => f.geometryPoints))
    for (const q of f.cases) {
      const text = [
        q.content,
        q.answer,
        ...q.steps,
        ...q.methods.flatMap((m) => Object.values(m)),
      ].join("\n");
      expect(text.replace(/\$[^$\n]+\$/g, " ")).not.toMatch(/[A-Z]/);
      for (const [span, tex] of text.matchAll(/\$([^$\n]+)\$/g)) {
        const rest = tex
          .replace(
            /\\(?:overline|overrightarrow|overleftrightarrow)\{\\mathrm\{[A-Z]{2}\}\}/g,
            "",
          )
          .replace(/\\mathrm\{[A-Z]\}/g, "");
        expect(rest, span).not.toMatch(/[A-Z]/);
      }
      expect(() =>
        f.solve(q.content.replace("\\mathrm", "\\mathit")),
      ).toThrow();
    }
});

const stamps = author("stamps");
const onCard = (k: number) => (k / 10).toString();
it.each(stamps.cases)(
  "finds the first forbidden impression, including a partial double and a free run %#",
  (q) => {
    const [ones, units, zero, one, limitedDigit, ink] = numbers(q.content);
    expect([zero, one]).toEqual([0, 1]);
    const startTenths = ones * 10 + units;
    expect(q.parameters).toEqual({ startTenths, limitedDigit, ink });
    const solve = (s: number, d: number, k: number) => {
      const uses: number[] = [];
      for (let i = s; uses.length <= k; i++)
        for (const letter of onCard(i)) if (letter === String(d)) uses.push(i);
      return `마지막 수 $${onCard(uses[k] - 1)}$, 모두 $${uses[k] - s}$장`;
    };
    expect(solve(startTenths, limitedDigit, ink)).toBe(q.answer);
    expect(solve(startTenths + 1, limitedDigit, ink)).not.toBe(q.answer);
    expect(solve(startTenths, limitedDigit + 1, ink)).not.toBe(q.answer);
    const more = solve(startTenths, limitedDigit, ink + 2);
    expect(more).not.toBe(q.answer);
    const changed = q.content.replace(`$${ink}$번까지`, `$${ink + 2}$번까지`);
    expect(stamps.solve(changed)).toBe(more);
    expect(() =>
      stamps.solve(q.content.replace("$0.1$이", "$0.2$가")),
    ).toThrow();
    expect(q.steps.join(" ")).not.toMatch(/(\$\d+\.\d+\$)부터 \1까지/);
  },
);
it("works beyond the familiar single-digit and double-stamp stops", () => {
  const text = stamps.cases[0].content
    .replace("$1.2$", "$9.9$")
    .replace("$2$ 도장", "$1$ 도장")
    .replace("$4$번까지", "$2$번까지");
  unseen(stamps, text, "마지막 수 $10$, 모두 $2$장");
});
const mosaics = author("mosaics");
it.each(mosaics.cases)(
  "counts tenths for every choice and exhibits a collision if the tiles are reused %#",
  (q) => {
    const nums = numbers(q.content);
    const digits = nums.slice(0, 5);
    const gap = nums.at(-1)!;
    expect(q.parameters).toEqual({ digits, gap });
    const possible = (cards: number[], distance: number, reuse = false) => {
      const rows: string[] = [];
      for (let x = 11; x + distance < 100; x++) {
        const y = x + distance;
        const used = [Math.floor(x / 10), x % 10, Math.floor(y / 10), y % 10];
        if (!used.every((v) => cards.includes(v))) continue;
        if (!reuse && new Set(used).size !== 4) continue;
        rows.push(`$(${onCard(x)}, ${onCard(y)})$`);
      }
      return rows;
    };
    const answers = possible(digits, gap);
    expect(answers.length).toBeGreaterThanOrEqual(2);
    expect(answers.join(", ")).toBe(q.answer);
    for (const row of answers)
      expect(q.steps.slice(0, -1).join(" ")).toContain(row);
    for (const d of digits) {
      expect(
        possible(
          digits.filter((x) => x !== d),
          gap,
        ).length,
      ).toBeLessThan(answers.length);
    }
    expect(possible(digits, gap, true).length).toBeGreaterThan(answers.length);
    const next = span(1, 88).find(
      (k) => k !== gap && possible(digits, k).length,
    )!;
    const changed = q.content.replace(`$${gap}$개였`, `$${next}$개였`);
    unseen(mosaics, changed, possible(digits, next).join(", "));
    expect(() =>
      mosaics.solve(q.content.replace(`$${gap}$개였`, "$90$개였")),
    ).toThrow();
    expect(() =>
      mosaics.solve(q.content.replace(`$${digits[0]}$`, `$${digits[1]}$`)),
    ).toThrow();
  },
);
it("does not reproduce a digit set by translating or reflecting every tile", () => {
  distinct(
    mosaics.cases.map((q) => {
      const values = numbers(q.content).slice(0, 5);
      const distances = values.slice(1).map((x, i) => x - values[i]);
      return [distances.join(""), distances.reverse().join("")].sort()[0];
    }),
  );
});

const cups = author("cups");
// Independently give the cups sizes that make the two records equal.
// Replacing one count must be able to change a valid printed conclusion.
function pourAnswer([r, s, p, t, v, w]: number[]) {
  const red = t - s,
    blue = r - p;
  if (red <= 0 || blue <= 0 || red === blue) return "";
  const vase = v * red,
    bottle = w * blue;
  const diff = Math.abs(vase - bottle);
  if (!diff || (diff % red && diff % blue)) return "";
  const choices = [];
  if (!(diff % red)) choices.push(`빨간 컵 $${diff / red}$번`);
  if (!(diff % blue)) choices.push(`파란 컵 $${diff / blue}$번`);
  return `${vase > bottle ? "꽃병" : "물병"}, ${choices.join(" 또는 ")}`;
}
function changeCounts(content: string, givens: number[]) {
  let i = 0;
  return content.replace(/\$\d+\$/g, () => `$${givens[i++]}$`);
}
it.each(cups.cases)(
  "finds the entire difference and needs all six observations %#",
  (q) => {
    const counts = numbers(q.content);
    const [firstRed, firstBlue, secondRed, secondBlue, vase, bottle] = counts;
    expect(q.parameters).toEqual({
      firstRed,
      firstBlue,
      secondRed,
      secondBlue,
      vase,
      bottle,
    });
    expect(pourAnswer(counts)).toBe(q.answer);
    for (const i of counts.keys()) {
      const options = span(1, 9).map((n) =>
        counts.map((x, j) => (i === j ? n : x)),
      );
      const different = options.find(
        (row) => pourAnswer(row) && pourAnswer(row) !== q.answer,
      )!;
      expect(different).toBeDefined();
      expect(cups.solve(changeCounts(q.content, different))).toBe(
        pourAnswer(different),
      );
    }
    unseen(
      cups,
      changeCounts(q.content, [
        secondRed,
        secondBlue,
        firstRed,
        firstBlue,
        vase,
        bottle,
      ]),
      q.answer,
    );
    const red = firstRed - secondRed,
      blue = secondBlue - firstBlue;
    for (const invalid of [
      [firstRed, firstBlue, secondRed, secondBlue, red, blue],
      [firstRed, firstBlue, secondRed, secondBlue, 1, 1],
      [firstRed, firstBlue, secondRed, firstBlue, vase, bottle],
      [firstRed, firstBlue, firstRed, firstBlue, vase, bottle],
      [firstRed, secondBlue, secondRed, firstBlue, vase, bottle],
    ])
      expect(() => cups.solve(changeCounts(q.content, invalid))).toThrow();
  },
);
it("has distinct exchanges after cancelling common pours, even with colors swapped", () => {
  distinct(
    cups.cases.map(({ content }) => {
      const [a, b, c, d, e, f] = numbers(content);
      return a - c < d - b ? [a - c, d - b, e, f] : [d - b, a - c, f, e];
    }),
  );
});

const guarantee = author("guarantee");
function combinations(m: number, least = 1) {
  const choices: number[][] = [];
  for (let x = least; x <= m - least * 2; x++)
    for (let y = least; y <= m - x - least; y++)
      choices.push([x, y, m - x - y]);
  return choices;
}
// Match every pour with one at least as large. This is an exact oracle for
// arbitrary sizes: if a spot fails, enlarge that cup and all larger ones.
function paired(row: number[], other: number[], smaller: boolean) {
  const sorted = ([x, y, z]: number[]) =>
    [...Array(x).fill(3), ...Array(y).fill(2), ...Array(z).fill(1)] as number[];
  const a = sorted(smaller ? row : other),
    b = sorted(smaller ? other : row);
  return (
    a.length >= b.length &&
    b.every((v, i) => a[i] >= v) &&
    (a.length > b.length || b.some((v, i) => a[i] > v))
  );
}
function compareBy(
  [x, y, z]: number[],
  [u, v, w]: number[],
  [r, b, t]: number[],
  smaller: boolean,
) {
  const one = x * r + y * b + z * t;
  const two = u * r + v * b + w * t;
  return smaller ? one > two : one < two;
}
const sizes = span(3, 14).flatMap((red) =>
  span(2, red - 1).flatMap((blue) =>
    span(1, blue - 1).map((yellow) => [red, blue, yellow]),
  ),
);
it.each(guarantee.cases)(
  "checks all pour counts, the two excluded boundaries, and 364 ordered sets of cup sizes %#",
  (q) => {
    const givens = numbers(q.content);
    const [red, blue, yellow, pours] = givens;
    const smaller = q.content.includes("보다 작은");
    expect(q.parameters).toEqual({ red, blue, yellow, pours, smaller });
    expect(sizes).toHaveLength(364);
    const all = combinations(pours);
    const valid = all.filter((next) =>
      sizes.every((example) => compareBy(givens, next, example, smaller)),
    );
    expect(valid).toEqual(all.filter((next) => paired(givens, next, smaller)));
    expect(valid.map(tuple).join(", ")).toBe(q.answer);
    for (const row of valid)
      expect(q.steps.slice(0, -1).join(" ")).toContain(tuple(row));
    for (const order of [
      [1, 0, 2],
      [0, 2, 1],
    ]) {
      expect(
        valid.some((next) =>
          sizes.some(
            (example) =>
              !compareBy(
                givens,
                next,
                order.map((i) => example[i]),
                smaller,
              ),
          ),
        ),
      ).toBe(true);
    }
    expect(
      all.some(
        (next) =>
          !valid.includes(next) &&
          sizes.some((example) => compareBy(givens, next, example, smaller)),
      ),
    ).toBe(true);
    expect(
      combinations(pours, 0).some(
        (next) => next.includes(0) && paired(givens, next, smaller),
      ),
    ).toBe(true);
    const bad = all.map(([x, y]) => [
      smaller ? x > red : x < red,
      smaller ? x + y > red + blue : x + y < red + blue,
    ]);
    for (const i of [0, 1]) {
      // Each boundary is independent. The concrete counterexample in both
      // the main proof and the alternative rules out every violating triple.
      expect(bad.some((flags) => flags[i] && !flags[1 - i])).toBe(true);
      const details = numbers(q.methods[i].full);
      const alt = numbers(q.methods[i].alternative).slice(0, 3);
      const [r, b, y, first, boundary, second, required] = details;
      expect(numbers(q.steps[1 + 2 * i]).slice(3, 6)).toEqual([r, b, y]);
      expect(required).toBe(i === 0 ? red : red + blue);
      expect(boundary).toBe(required + (smaller ? 1 : -1));
      expect(first).toBe(red * r + blue * b + yellow * y);
      expect(second).toBe(first + (smaller ? 1 : -1));
      for (const sample of [[r, b, y], alt]) {
        expect(
          sample[0] > sample[1] && sample[1] > sample[2] && sample[2] > 0,
        ).toBe(true);
        expect(
          all.every(
            (next, index) =>
              !bad[index][i] || compareBy(givens, next, sample, !smaller),
          ),
        ).toBe(true);
      }
    }
    // Dropping a single numeric record allows a different valid answer.
    for (const i of givens.keys()) {
      const alternate = span(i === 3 ? 3 : 1, i === 3 ? 12 : 9)
        .map((n) => givens.map((v, j) => (j === i ? n : v)))
        .map((data) => {
          const answer = combinations(data[3])
            .filter((next) => paired(data, next, smaller))
            .map(tuple)
            .join(", ");
          return { data, answer };
        })
        .find(({ answer }) => answer && answer !== q.answer)!;
      expect(alternate).toBeDefined();
      expect(guarantee.solve(changeCounts(q.content, alternate.data))).toBe(
        alternate.answer,
      );
    }
    const swapped = q.content.replace(
      smaller ? "보다 작은" : "보다 큰",
      smaller ? "보다 큰" : "보다 작은",
    );
    const opposite = all.filter((next) => paired(givens, next, !smaller));
    if (opposite.length)
      expect(guarantee.solve(swapped)).toBe(opposite.map(tuple).join(", "));
    else expect(() => guarantee.solve(swapped)).toThrow();
    expect(() =>
      guarantee.solve(q.content.replace("세 가지 컵을 모두 써서 ", "")),
    ).toThrow();
    expect(() => guarantee.solve(q.content.replace("언제나 ", ""))).toThrow();
  },
);
it("agrees with exact pairing even with unequal totals, empty answer sets or a tie at the boundary", () => {
  for (const index of [0, 8]) {
    const content = guarantee.cases[index].content;
    const smaller = content.includes("보다 작은");
    for (const red of span(1, 4))
      for (const blue of span(1, 4))
        for (const yellow of span(1, 4)) {
          for (const pours of span(3, 12)) {
            const row = [red, blue, yellow, pours];
            const page = changeCounts(content, row);
            const possible = combinations(pours).filter((next) =>
              paired(row, next, smaller),
            );
            if (!possible.length) expect(() => guarantee.solve(page)).toThrow();
            else
              expect(guarantee.solve(page)).toBe(
                possible.map(tuple).join(", "),
              );
          }
        }
  }
});

it("varies the actual admissible choices rather than only scaling lengths, shares or cup counts", () => {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const primitive = (xs: number[]) => xs.map((x) => x / xs.reduce(gcd));
  distinct(
    rings.cases.map(({ content, answer }) => [
      ...numbers(content).slice(0, 2),
      ...numbers(answer).filter((_, i) => i % 2 === 0),
    ]),
  );
  distinct(clips.cases.map(({ answer }) => answer.split("낱개는 ")[1]));
  distinct(notepaper.cases.map(({ content }) => primitive(numbers(content))));
  distinct(
    folds.cases.map(({ content }) => {
      const [n, k, c] = numbers(content);
      return [...primitive([n, k]), c];
    }),
  );
  distinct(
    layers.cases.map(({ content }) => [
      labels(content).length - 1,
      ...numbers(content).sort((a, b) => a - b),
    ]),
  );
  // If a common number of yellow pours is added on both sides of a
  // 'smaller' problem, the admissible triples merely shift. The analogous
  // redundant shift for 'larger' is in red.
  distinct(
    guarantee.cases.map(({ content }) => {
      const [red, blue, yellow, pours] = numbers(content);
      const smaller = content.includes("보다 작은");
      return [
        smaller,
        smaller ? red : yellow,
        blue,
        pours - red - blue - yellow,
      ];
    }),
  );
});
