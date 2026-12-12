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

const [
  rows,
  unfinished,
  books,
  stickers,
  overlap,
  reverse,
  lengths,
  flowers,
  diameters,
  records,
  cuts,
  pieces,
] = g3MediumFamilies;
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
  "e3-1-6-2-c1": "분수",
  "e3-1-6-2-c5": "분수가 기준으로 삼는 전체",
  "e3-1-6-4-c1": "같은 분모의 뜻",
  "e3-1-6-4-c2": "분모가 같은 분수 비교",
  "e3-1-6-4-c3": "분수 크기와 전체 크기",
  "e3-2-4-3-c1": "분수만큼과 묶음",
  "e3-2-4-3-c3": "쓰고 남은 양의 분수",
  "e3-2-3-2-c1": "원의 성질",
  "e3-2-3-2-c2": "지름과 반지름의 관계",
  "e3-2-3-2-c3": "반지름과 원의 크기",
  "e3-1-6-5-c2": "단위분수 크기 비교",
  "e3-1-6-5-c3": "단위분수와 분모",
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
  expect(g3MediumFamilies.length).toBeGreaterThanOrEqual(8);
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
  const [first, ...parts] = math
    .replace(/\\,\\mathrm\{cm\}$/, "")
    .split(/([=<>])/);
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
        "answer",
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
        expect(text).not.toMatch(/\$[ \t]+\$/);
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
      const printed = [...seen].map((content) =>
        f.cases.find((q) => q.content === content)!,
      );
      for (const [index, current] of printed.entries()) {
        const next = printed[(index + 1) % printed.length];
        expect(current.branch).not.toBe(next.branch);
        expect(current.answer).not.toBe(next.answer);
      }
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
    // Removing "가장 적게" must allow a genuinely different answer,
    // even without a transfer that empties either classroom.
    expect(allowed.some((x) => x > 0 && x < ga)).toBe(true);
    expect(allowed.some((x) => x > ga && x < total)).toBe(true);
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

const fraction = (n: number, d: number) => `$\\frac{${n}}{${d}}$`;

it.each(overlap.cases)(
  "counts all physical two-colour strips and requires the colour and each window %#",
  (q) => {
    const [shared, gaBlue, ga, naBlue, na] = numbers(q.content);
    expect(q.parameters).toEqual({ gaBlue, ga, naBlue, na, shared });
    const width = ga + na - shared;
    const targets = new Set<number>();
    const witnesses = [new Set<number>(), new Set<number>(), new Set<number>()];
    const ones = (bits: number) => {
      let n = 0;
      while (bits) {
        n++;
        bits &= bits - 1;
      }
      return n;
    };
    // A set bit is a real blue square. Read the two ends independently.
    for (let strip = 0; strip < 2 ** width; strip++) {
      const left = ones(strip & (2 ** ga - 1)),
        right = ones(strip >>> (width - na));
      const middle = ones((strip >>> (ga - shared)) & (2 ** shared - 1));
      const checks = [
        left === gaBlue,
        right === naBlue,
        middle === 0 || middle === shared,
      ];
      if (checks.every(Boolean)) targets.add(ones(strip));
      if (checks.filter(Boolean).length === 2)
        witnesses[checks.indexOf(false)].add(ones(strip));
    }
    expect(
      [...targets]
        .sort((a, b) => a - b)
        .map((n) => fraction(n, width))
        .join(" 또는 "),
    ).toBe(q.answer);
    for (const extras of witnesses)
      expect([...extras].some((x) => !targets.has(x))).toBe(true);
    // One fewer shared cell is feasible too, but changes the whole.
    const changed = q.content.replace(`$${shared}$칸만`, `$${shared - 1}$칸만`);
    expect(overlap.solve(changed)).not.toBe(q.answer);
  },
);

it.each(reverse.cases)(
  "tries every possible move sequence including reversals and equality %#",
  (q) => {
    const [ga, whole, na, another] = numbers(q.content);
    expect(whole).toBe(another);
    expect(q.parameters).toEqual({ ga, na, whole });
    const [moves] = numbers(q.answer);
    const finishes: number[][] = [];
    let reachedTie = false;
    function play(a: number, b: number, t: number) {
      expect(a + b).toBe(ga + na);
      if (a === b) reachedTie = true;
      if ((a - b) * (ga - na) < 0) {
        finishes.push([t, a, whole, b, whole]);
        return;
      }
      if (t === moves) return;
      if (a > 0 && b < whole) play(a - 1, b + 1, t + 1);
      if (b > 0 && a < whole) play(a + 1, b - 1, t + 1);
    }
    play(ga, na, 0);
    expect(finishes).toEqual([numbers(q.answer)]);
    expect(reachedTie).toBe(q.branch.includes("같아진"));
    expect(moves).toBeGreaterThan(1);
    expect(moves).toBeLessThan(Math.abs(ga - na) + 1);
    // Without the minimum there is another reachable reversed pair, even
    // if the child never backtracks.
    const oneMore = moves + 1;
    const from = Math.max(ga, na) - oneMore;
    const to = Math.min(ga, na) + oneMore;
    expect(0 <= from && from < to && to <= whole).toBe(true);
    // Keeping just one starting fraction admits at least two starting
    // orders or move counts, even with the same whole.
    for (const fixed of [ga, na]) {
      const times = new Set(
        integers(1, whole - 1)
          .filter((x) => x !== fixed)
          .map((v) => {
            let high = Math.max(fixed, v),
              low = Math.min(fixed, v),
              turns = 0;
            while (high >= low) {
              high--;
              low++;
              turns++;
            }
            return turns;
          }),
      );
      expect(times.size).toBeGreaterThan(1);
    }
    expect(() =>
      reverse.solve(q.content.replace(`{${whole}}$`, `{${whole + 1}}$`)),
    ).toThrow();
  },
);

it.each(lengths.cases)(
  "separates strict fraction order from actual centimetre lengths %#",
  (q) => {
    const [gaCell, naCell, ga, whole] = numbers(q.content);
    const smaller = q.content.includes("작지만");
    expect(q.parameters).toEqual({ gaCell, naCell, ga, whole, smaller });
    const choices = integers(1, whole - 1);
    const byFraction = (x: number) => (smaller ? x < ga : x > ga);
    const byDistance = (x: number) =>
      smaller ? x * naCell > ga * gaCell : x * naCell < ga * gaCell;
    const actual = choices.filter((x) => byFraction(x) && byDistance(x));
    expect(actual.length).toBeGreaterThanOrEqual(2);
    expect(q.answer).toBe(actual.map((x) => fraction(x, whole)).join(", "));
    expect(choices.some((x) => byFraction(x) && !byDistance(x))).toBe(true);
    expect(choices.some((x) => !byFraction(x) && byDistance(x))).toBe(true);
    // Omitting either cell length admits at least one more answer while
    // preserving the other measurement and both comparison directions.
    for (const field of ["ga", "na"]) {
      expect(
        integers(1, 9).some((cell) =>
          choices.some((x) => {
            const a = ga * (field === "ga" ? cell : gaCell);
            const b = x * (field === "na" ? cell : naCell);
            return byFraction(x) && !byDistance(x) && (smaller ? b > a : b < a);
          }),
        ),
      ).toBe(true);
    }
    expect(choices.some((x) => x * naCell === ga * gaCell)).toBe(
      q.branch.includes("같은 길이"),
    );
    // If the cells really had the same length, the two required rankings
    // would be incompatible. Test both changed measurements on the page.
    const other = q.content.replace(`$${gaCell}\\,`, `$${naCell}\\,`);
    const opposite = q.content.replace(`$${naCell}\\,`, `$${gaCell}\\,`);
    expect(() => lengths.solve(other)).toThrow();
    expect(() => lengths.solve(opposite)).toThrow();
  },
);

it.each(flowers.cases)(
  "rebuilds the three real piles and reverses the first fraction's meaning %#",
  (q) => {
    const [first, whole, second, groups, gap] = numbers(q.content);
    const spent = q.content.includes("썼습니다");
    expect(q.parameters).toEqual({ first, whole, second, groups, gap, spent });
    const claimed = numbers(q.answer).join(",");
    const matches = new Set<string>(),
      different = new Set<string>();
    const omitted = new Set<number>();
    for (let total = whole; total <= 99; total += whole) {
      for (let board = 1; board < total; board++) {
        for (let leftover = 1; board + leftover < total; leftover++) {
          const after = board + leftover;
          if (after % groups) continue;
          const door = total - after;
          const answers = [total, board].join(",");
          const firstGroup = (first * total) / whole;
          const checks = [
            (spent ? door : after) === firstGroup,
            board * groups === second * after,
            Math.abs(board - leftover) === gap,
          ];
          if (checks.every(Boolean)) matches.add(answers);
          if (checks.filter(Boolean).length === 2 && answers !== claimed)
            omitted.add(checks.indexOf(false));
          if (checks[1] && checks[2] && (spent ? after : door) === firstGroup)
            different.add(answers);
        }
      }
    }
    expect(matches).toEqual(new Set([claimed]));
    expect(omitted.size).toBe(3);
    expect(different.size).toBe(1);
    expect(different.has(claimed)).toBe(false);
    const opposite = q.content.replace(
      spent ? "썼습니다" : "남겼습니다",
      spent ? "남겼습니다" : "썼습니다",
    );
    expect(numbers(flowers.solve(opposite)).join(",")).toBe([...different][0]);
  },
);

it.each(diameters.cases)(
  "tests both point orders and all three measurements on a ruler %#",
  (q) => {
    const [centres, between, diameter] = numbers(q.content);
    const order = [
      ...q.content.split("왼쪽부터 ")[1].matchAll(/\\mathrm\{([A-Z])\}/g),
    ]
      .map((m) => m[1])
      .join("");
    const segments = [
      ...q.content.matchAll(/\$\\overline\{\\mathrm\{([A-Z]{2})\}\}\$/g),
    ].map((m) => m[1]);
    const known = segments[4];
    const aim = known === "AB" ? "CD" : "AB";
    expect(segments).toEqual(["AB", "CD", "OP", "BC", known, aim, "AD"]);
    expect(["AOBCPD", "AOCBPD"]).toContain(order);
    expect(q.parameters).toEqual({
      centres,
      between,
      diameter,
      known,
      order: order.slice(2, 4),
    });
    const fields = [
      q.content,
      q.answer,
      ...q.steps,
      ...q.methods.flatMap(Object.values),
    ].join("\n");
    expect(
      fields.replace(
        /\$\\overline\{\\mathrm\{[A-Z]{2}\}\}\$|\$\\mathrm\{[A-Z]\}\$/g,
        "",
      ),
    ).not.toMatch(/[A-Z]/);
    const claimed = numbers(q.answer).join(",");
    const hits = new Set<string>(),
      missed = new Set<number>();
    for (let distance = 3; distance <= 25; distance++)
      for (let left = 1; left < distance; left++)
        for (let right = 1; right < distance; right++) {
          const firstEnd = left,
            secondEnd = distance - right;
          if (firstEnd === secondEnd) continue;
          const tests = [
            distance === centres,
            Math.abs(firstEnd - secondEnd) === between,
            (known === "AB" ? left : right) * 2 === diameter,
            (firstEnd < secondEnd ? "AOBCPD" : "AOCBPD") === order,
          ];
          const values = [
            2 * (known === "AB" ? right : left),
            left + distance + right,
          ].join(",");
          if (tests.every(Boolean)) hits.add(values);
          if (tests.filter(Boolean).length === 3 && values !== claimed)
            missed.add(tests.indexOf(false));
        }
    expect(hits).toEqual(new Set([claimed]));
    expect(missed.size).toBe(4);
    const flipped = q.content.replace(
      /\$\\mathrm\{([BC])\}\$/g,
      (_, letter: string) => `$\\mathrm{${letter === "B" ? "C" : "B"}}$`,
    );
    expect(diameters.solve(flipped)).not.toBe(q.answer);
    expect(() =>
      diameters.solve(q.content.replace("$\\mathrm{B}$", "$\\mathrm{C}$")),
    ).toThrow();
    expect(() =>
      diameters.solve(
        q.content.replace("\\overline{\\mathrm{AB}}", "\\mathrm{AB}"),
      ),
    ).toThrow();
    expect(() =>
      diameters.solve(q.content.replace("\\mathrm{P}", "P")),
    ).toThrow();
  },
);

it.each(records.cases)(
  "assigns all eight kinds of circle records, losing any one observation changes a radius %#",
  (q) => {
    const [a, b, c, k] = numbers(q.content);
    const measures = [a, b, c];
    expect(q.parameters).toEqual({ records: measures, diameters: k });
    const claimed = new Set(
      q.answer.split(" 또는 ").map((part) => numbers(part).join(",")),
    );
    const hits = new Set<string>(),
      missing = new Set<number>();
    for (let mask = 0; mask < 8; mask++) {
      const flags = measures.map((_, i) => Boolean(mask & (1 << i)));
      const correctCount = flags.filter(Boolean).length === k;
      const radii = measures.map((v, i) => (flags[i] ? v / 2 : v));
      const exactlyTwo = new Set(radii).size === 2;
      if (correctCount && exactlyTwo) hits.add(radii.join(","));
      if (correctCount && !exactlyTwo) missing.add(3);
      if (!correctCount && exactlyTwo) missing.add(4);
      if (!correctCount) continue;
      for (let i = 0; i < 3; i++)
        for (let r = 1; r <= 32; r++) {
          const other = radii.with(i, r);
          if (new Set(other).size === 2 && !claimed.has(other.join(",")))
            missing.add(i);
        }
    }
    expect(hits).toEqual(claimed);
    expect(missing.size).toBe(5);
    expect(
      q.steps.filter(
        (line) =>
          line.startsWith("(가)에만") ||
          line.startsWith("(나)에만") ||
          line.startsWith("(다)에만"),
      ).length,
    ).toBeGreaterThanOrEqual(3);
    const changed = q.content.replace(`$${k}$개`, `$${3 - k}$개`);
    expect(records.solve(changed)).not.toBe(q.answer);
  },
);

it.each(cuts.cases)(
  "checks every possible corner square and needs both original sides and its position %#",
  (q) => {
    const [width, height] = numbers(q.content);
    const corner =
      /(왼쪽 위|왼쪽 아래|오른쪽 위|오른쪽 아래) 조각이 그중 하나/.exec(
        q.content,
      )![1];
    const locations = ["왼쪽 위", "오른쪽 위", "왼쪽 아래", "오른쪽 아래"];
    expect(q.parameters).toEqual({ width, height, corner });
    const claimed = new Set(q.answer.split(" 또는 "));
    const arrangements = (w: number, h: number, fixed: string) => {
      const hits = new Set<string>();
      for (let edge = 0.5; edge < Math.min(w, h); edge += 0.5) {
        const squares = locations.flatMap((location) => {
          const x =
            location.split(" ")[0] === fixed.split(" ")[0] ? edge : w - edge;
          const y =
            location.split(" ")[1] === fixed.split(" ")[1] ? edge : h - edge;
          return location !== fixed && x === y
            ? [`${location} $${x}\\,\\mathrm{cm}$`]
            : [];
        });
        if (squares.length === 1) hits.add(squares[0]);
      }
      return hits;
    };
    expect(arrangements(width, height, corner)).toEqual(claimed);
    const extra = (answers: Set<string>) =>
      [...answers].some((x) => !claimed.has(x));
    expect(
      integers(3, 25).some(
        (w) => w !== height && extra(arrangements(w, height, corner)),
      ),
    ).toBe(true);
    expect(
      integers(3, 25).some(
        (h) => h !== width && extra(arrangements(width, h, corner)),
      ),
    ).toBe(true);
    expect(
      locations.some((label) => extra(arrangements(width, height, label))),
    ).toBe(true);
    expect(numbers(q.answer).every((n) => n < Math.min(width, height))).toBe(
      true,
    );
    if (Math.max(width, height) === 2 * Math.min(width, height))
      expect(q.steps.join(" ")).toContain("다른 두 조각이 생기지 않으므로");
    expect(() =>
      cuts.solve(q.content.replace(`$${width}\\,`, `$${height}\\,`)),
    ).toThrow();
  },
);

it.each(pieces.cases)(
  "requires both unit comparisons and both changes to the equal partitions %#",
  (q) => {
    const [ga, a, b] = numbers(q.content);
    const changeGa = q.content.includes("늘리고") ? a : -a;
    const changeNa = q.content.includes("늘려") ? b : -b;
    const [before, after] = q.content.match(/작았습니다|컸습니다/g)!;
    const smaller = before === "작았습니다";
    expect(after).not.toBe(before);
    expect(q.parameters).toEqual({ ga, changeGa, changeNa, smaller });
    const values = (base: number, u: number, v: number, omit = 0) => {
      const hits: string[] = [];
      if (base + u < 2) return hits;
      for (let n = 2; n <= 30; n++) {
        if (n + v < 2) continue;
        const first = smaller ? n > base : n < base;
        const second = smaller ? n + v < base + u : n + v > base + u;
        if ((omit === 1 || first) && (omit === 2 || second))
          hits.push(`처음 ${fraction(1, n)}, 나중 ${fraction(1, n + v)}`);
      }
      return hits;
    };
    const answers = values(ga, changeGa, changeNa);
    expect(answers.length).toBeGreaterThanOrEqual(2);
    expect(answers.join(" 또는 ")).toBe(q.answer);
    const extra = (hits: string[]) => hits.some((x) => !answers.includes(x));
    for (const omit of [1, 2])
      expect(extra(values(ga, changeGa, changeNa, omit))).toBe(true);
    expect(
      integers(2, 15).some((n) => extra(values(n, changeGa, changeNa))),
    ).toBe(true);
    expect(
      integers(1, 9).some((n) =>
        extra(values(ga, n * Math.sign(changeGa), changeNa)),
      ),
    ).toBe(true);
    expect(
      integers(1, 9).some((n) =>
        extra(values(ga, changeGa, n * Math.sign(changeNa))),
      ),
    ).toBe(true);
    expect(() => pieces.solve(q.content.replace(before, after))).toThrow();
  },
);

// Equality here deliberately ignores changes that only relabel, translate
// or rescale a task. These are diagnostics for the author's finite pools,
// not a replacement for the page's one-strategy selection rule.
it("avoids equivalent questions after exchanging colours or labels, turning the page or rescaling lengths", () => {
  function scale(values: number[]) {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const divisor = values.reduce(gcd);
    return values.map((n) => n / divisor);
  }
  const ascending = (x: number, y: number) => x - y;
  const repeats: string[] = [];
  function distinct(
    family: typeof rows,
    signature: (q: (typeof rows.cases)[number]) => unknown,
  ) {
    const first = new Map<string, number>();
    family.cases.forEach((q, i) => {
      const key = JSON.stringify(signature(q));
      if (first.has(key))
        repeats.push(`${family.id} ${first.get(key)} and ${i}: ${key}`);
      else first.set(key, i);
    });
  }
  distinct(rows, ({ parameters: p }) => [
    p.width,
    ...[p.first, p.second].map((x) => JSON.stringify(x)).sort(),
  ]);
  distinct(unfinished, ({ parameters: p }) => [
    p.left,
    p.increase,
    p.less,
    p.limit,
  ]);
  distinct(books, ({ content }) => {
    const [x, y, a, b] = numbers(content);
    return [
      [a, x % a],
      [b, y % b],
    ].sort();
  });
  distinct(stickers, ({ content, parameters }) => [
    Object.keys(parameters),
    scale(numbers(content)),
  ]);
  distinct(overlap, ({ content }) => {
    const [k, a, w, b, h] = numbers(content);
    const normal = [
      [w, a],
      [h, b],
    ].sort();
    const flipped = [
      [w, w - a],
      [h, h - b],
    ].sort();
    return [k, ...[normal, flipped].sort()[0]];
  });
  distinct(reverse, ({ content }) => {
    const [a, d, b] = numbers(content);
    return [
      d,
      ...[[a, b].sort(ascending), [d - a, d - b].sort(ascending)].sort()[0],
    ];
  });
  distinct(lengths, ({ content }) => {
    const [a, b, p, q] = numbers(content);
    return [scale([a, b]), p, q];
  });
  distinct(flowers, ({ content }) => {
    const [a, b, c, d] = numbers(content);
    return [
      scale([content.includes("썼습니다") ? b - a : a, b]),
      scale([c, d]),
    ];
  });
  distinct(diameters, ({ content, parameters }) => [
    parameters.order,
    scale(numbers(content)),
  ]);
  distinct(records, ({ content }) => {
    const [a, b, c, k] = numbers(content);
    return [k, scale([a, b, c].sort(ascending))];
  });
  distinct(cuts, ({ content }) => scale(numbers(content).sort(ascending)));
  distinct(pieces, ({ parameters: p }) => [p.changeGa, p.changeNa, p.smaller]);
  expect(repeats).toEqual([]);
});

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
  expect(
    overlap.solve(overlap.cases[0].content.replace("{1}{5}", "{2}{5}")),
  ).toBe("$\\frac{4}{10}$ 또는 $\\frac{6}{10}$");
  expect(
    reverse.solve(reverse.cases[0].content.replace("{5}{7}", "{4}{7}")),
  ).toBe("$2$번, 가 띠 $\\frac{2}{7}$, 나 띠 $\\frac{3}{7}$");
  expect(
    lengths.solve(lengths.cases[0].content.replace("{5}{7}", "{6}{7}")),
  ).toBe("$\\frac{3}{7}$, $\\frac{4}{7}$, $\\frac{5}{7}$");
  expect(
    flowers.solve(flowers.cases[0].content.replace("$10$송이", "$20$송이")),
  ).toBe("처음 $90$송이, 안내판에 붙인 꽃 $8$송이");
  expect(
    diameters.solve(diameters.cases[0].content.replace("$13\\,", "$15\\,")),
  ).toBe(
    "$\\overline{\\mathrm{CD}}$의 길이는 $18\\,\\mathrm{cm}$, $\\overline{\\mathrm{AD}}$의 길이는 $28\\,\\mathrm{cm}$",
  );
  expect(
    records.solve(records.cases[0].content.replace("$16\\,", "$14\\,")),
  ).toBe(
    "(가) $4\\,\\mathrm{cm}$, (나) $4\\,\\mathrm{cm}$, (다) $14\\,\\mathrm{cm}$",
  );
  expect(cuts.solve(cuts.cases[0].content.replace("$12\\,", "$10\\,"))).toBe(
    "오른쪽 위 $5\\,\\mathrm{cm}$ 또는 왼쪽 아래 $4\\,\\mathrm{cm}$",
  );
  expect(
    pieces.solve(pieces.cases[0].content.replace("$5$조각", "$6$조각")),
  ).toBe(
    "처음 $\\frac{1}{7}$, 나중 $\\frac{1}{6}$ 또는 처음 $\\frac{1}{8}$, 나중 $\\frac{1}{7}$",
  );
});
