// @vitest-environment node
import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2NinthMediumFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthMedium";
import { m3WrittenPhase2NinthMediumTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthMedium/targets";
import { matchesStatisticsFigure } from "@/lib/examStudy/statisticsFigure";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

function math(text: string) {
  return [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, token]) => token);
}

function integers(text: string) {
  return [...text.matchAll(/\d+/g)].map(([n]) => Number(n));
}

function combinations<T>(values: T[], size: number, repeats = false): T[][] {
  if (size === 0) return [[]];
  return values.flatMap((item, i) =>
    combinations(values.slice(i + Number(!repeats)), size - 1, repeats).map(
      (rest) => [item, ...rest],
    ),
  );
}

function median(row: number[]) {
  return (
    (row[Math.floor((row.length - 1) / 2)] + row[Math.floor(row.length / 2)]) /
    2
  );
}

function five(row: number[], half: number) {
  return [
    row[0],
    median(row.slice(0, half)),
    median(row),
    median(row.slice(-half)),
    row.at(-1)!,
  ];
}

function same(left: number[], right: number[]) {
  return left.every((x, i) => right[i] === x);
}

function records(summary: number[], length: number, repeats = false) {
  const [first, , , , last] = summary;
  const inner = Array.from(
    { length: last - first - 1 + (repeats ? 2 : 0) },
    (_, i) => first + i + Number(!repeats),
  );
  return combinations(inner, length - 2, repeats)
    .map((middle) => [first, ...middle, last])
    .filter((row) => same(five(row, Math.floor(length / 2)), summary));
}

const checks: Record<string, (draft: ExamStudyDraft) => void> = {
  "reasoning-m3-medium-quadratic-neighbor-signs"(draft) {
    const [, , term] = math(draft.content);
    const [, sum, product] = integers(term);
    const delta = Math.sqrt(sum ** 2 - 4 * product);
    const roots = [(sum - delta) / 2, (sum + delta) / 2];
    expect(roots.every(Number.isInteger)).toBe(true);
    const actual = math(draft.answer).flatMap(integers);
    const sign = (x: number) => Math.sign(x * x - sum * x + product);
    if (draft.parameters.exactlyOneZero) {
      const candidates = Array.from({ length: sum + 1 }, (_, i) => i).filter(
        (x) => (sign(x) === 0) !== (sign(x + 1) === 0),
      );
      expect(actual).toEqual(candidates);
      return;
    }
    // The negative interval is open between the two verified roots. Only
    // consecutive integers at its boundaries can straddle it.
    expect(actual).toEqual(delta === 1 ? [] : [roots[0], roots[1] - 1]);
    for (const n of actual)
      expect([sign(n), sign(n + 1)].sort()).toEqual([-1, 0]);
  },

  "reasoning-m3-medium-quadratic-root-windows"(draft) {
    const [, , b] = integers(math(draft.content)[0]);
    const [p, next, q, end] = math(draft.content).slice(2).map(Number);
    // Both roots are positive, so their product k/2 is positive. For the
    // upper bound use the largest possible product from the printed windows.
    const possible = [];
    for (let k = 1; k < 2 * next * end; k++) {
      const d = b * b - 8 * k;
      if (d <= 0) continue;
      const small = (b - Math.sqrt(d)) / 4;
      const large = (b + Math.sqrt(d)) / 4;
      if (p < small && small <= next && q <= large && large < end)
        possible.push(k);
    }
    expect(integers(math(draft.answer).at(-1)!)).toEqual(possible);
    expect(possible.length).toBeGreaterThan(1);
  },

  "reasoning-m3-medium-scatter-pair-midpoints"(draft) {
    const points = draft.figureSpec?.points as [number, number][];
    const [, firstY, limit] = math(draft.content);
    expect(points[0]).toEqual([1, Number(firstY)]);
    const edges = combinations(points, 2).filter(
      ([p, q]) => q[0] - p[0] <= Number(limit),
    );
    const covers = combinations(edges, 3).filter(
      (cover) => new Set(cover.flat().map(([x]) => x)).size === 6,
    );
    expect(covers).toHaveLength(3);
    const expected = covers.flatMap((cover) => {
      const mids = cover
        .map(([p, q]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])
        .sort(([x], [y]) => x - y);
      const first = Math.sign(mids[1][1] - mids[0][1]);
      const second = Math.sign(mids[2][1] - mids[1][1]);
      return first === second && first !== 0
        ? [
            [
              cover.map(([p, q]) => "(" + p[0] + "," + q[0] + ")").join(" "),
              first > 0 ? "증가" : "감소",
            ].join(" "),
          ]
        : [];
    });
    const actual = [
      ...draft.answer.matchAll(
        /((?:\$\(\d+,\d+\)\$(?:, )?){3})(?:는|은|에서는) (증가|감소) 방향/g,
      ),
    ].map(([, pairs, order]) => math(pairs).join(" ") + " " + order);
    expect(actual.sort()).toEqual(expected.sort());
    if (expected.length === 0) expect(draft.answer).toContain("짝짓기는 없다");
  },

  "reasoning-m3-medium-box-even-rounding"(draft) {
    const summary = draft.figureSpec?.values as number[];
    const [, minimum, center] = math(draft.content).map(Number);
    expect([summary[0], summary[2]]).toEqual([minimum, center]);
    const actual = math(draft.answer).map(integers);
    const before = records(summary, 6);
    const expected = new Set(
      before.map((row) =>
        five(
          row.map((x) => 2 * Math.floor(x / 2)),
          3,
        ).join(","),
      ),
    );
    expect(expected.size).toBeGreaterThan(0);
    expect(actual.map((row) => row.join(",")).sort()).toEqual(
      [...expected].sort(),
    );
    const { values: reference } = draft.figureSpec?.series2 as {
      values: number[];
    };
    expect(draft.answer).toContain(
      expected.has(reference.join(","))
        ? "나와 같은 그림이 가능하다"
        : "나와 같은 그림은 불가능하다",
    );
  },

  "reasoning-m3-medium-box-quartile-conventions"(draft) {
    const a = draft.figureSpec?.values as number[];
    const { values: b } = draft.figureSpec?.series2 as { values: number[] };
    const [, minimum, center] = math(draft.content).map(Number);
    expect([a[0], a[2], b[0], b[2]]).toEqual([
      minimum,
      center,
      minimum,
      center,
    ]);
    const repeats = draft.content.includes(
      "같은 점수를 받은 사람이 있을 수 있다.",
    );
    const fromA = records(a, 7, repeats);
    expect(fromA.length).toBeGreaterThan(0);
    const inner = Array.from(
      { length: b[4] - b[0] - 1 + (repeats ? 2 : 0) },
      (_, i) => b[0] + i + Number(!repeats),
    );
    expect(
      combinations(inner, 5, repeats).some((row) =>
        same(five([b[0], ...row, b[4]], 4), b),
      ),
    ).toBe(true);
    const matches = fromA.filter((row) => same(five(row, 4), b));
    expect(matches.length).toBeLessThanOrEqual(1);
    expect(math(draft.answer).map(integers)).toEqual(matches);
    if (!matches.length) {
      const lower = fromA.every((row) => five(row, 4)[1] !== b[1]);
      const upper = fromA.every((row) => five(row, 4)[3] !== b[3]);
      expect(draft.answer).toContain(
        lower && upper
          ? "아래쪽 절반과 위쪽 절반에서 모두"
          : lower
            ? "아래쪽 절반에서"
            : "위쪽 절반에서",
      );
    }
  },
};

const concepts = new Map(
  (["중1", "중2", "중3"] as const).flatMap((grade) =>
    getConceptBlankCoreGradeBank(grade).concepts.map(
      (entry) => [entry.id, entry.section] as const,
    ),
  ),
);

describe.each(m3WrittenPhase2NinthMediumFamilies)("$id", (author) => {
  it("independently checks every printed case and its native rubric and strict rendering", async () => {
    const family = createReasoningFamily(author);
    const { paramDomain } = family;
    if (paramDomain.kind !== "finite") throw Error("Expected a finite family");
    const size =
      author.id === "reasoning-m3-medium-quadratic-neighbor-signs" ||
      author.id === "reasoning-m3-medium-box-quartile-conventions"
        ? 10
        : 8;
    expect(paramDomain.size).toBe(size);
    expect(family.directSelectionOnly).toBe(true);
    const targets = m3WrittenPhase2NinthMediumTargets[author.id];
    expect(targets.length).toBeGreaterThan(0);
    expect(
      new Set(author.cases.map(({ branch }) => branch)).size,
    ).toBeGreaterThan(1);
    for (const id of targets)
      expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
    for (const id of author.prerequisites ?? []) {
      expect(concepts.has(id)).toBe(true);
      expect(id.slice(0, 8) < targets[0].slice(0, 8)).toBe(true);
    }

    const prompts = new Set<string>();
    for (const index of author.cases.keys()) {
      const draft = family.generate(0, index);
      expect(draft.parameters).toEqual(paramDomain.enumerate()[index]);
      expect(family.verify(draft)).toMatchObject({ valid: true });
      expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
      expect(
        family.verify({ ...draft, content: draft.content + " 추가 조건" })
          .valid,
      ).toBe(false);
      prompts.add(draft.content);
      checks[author.id](draft);
      const { rubric, solution } = draft;
      if (!rubric || rubric.revision !== 2 || !solution)
        throw Error("Expected a native rubric and solution");
      expect(solution).not.toMatch(/^\s*(?:\d+[.)]|[①②③④⑤])\s|\?/m);
      expect(rubric.totalPoints).toBe(7);
      expect(rubric.criteria).toHaveLength(4);
      const renderedText = [draft.content, draft.answer, solution];
      for (const [i, criterion] of rubric.criteria.entries()) {
        expect(solution).toContain(criterion.expected);
        if (criterion.role === "method") {
          expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
          expect(criterion.carryForward).toMatchObject({
            fromFactKeys: rubric.criteria
              .slice(0, i)
              .map(({ factKey }) => factKey),
            rule: "preserve-method-points",
          });
        } else {
          expect(criterion.points).toBe(1);
          expect(criterion.expected).toBe(draft.answer);
        }
        renderedText.push(
          ...criterion.alternatives,
          ...criterion.errors,
          ...criterion.scoring.partial.map(({ condition }) => condition),
        );
      }
      const altered = structuredClone(rubric);
      altered.criteria[0].scoring.partial[0].condition = "답만 적었다.";
      expect(family.verify({ ...draft, rubric: altered }).valid).toBe(false);
      for (const token of renderedText.flatMap(math))
        renderToString(token, { strict: "error", throwOnError: true });
      if (draft.figureSpec) {
        expect(family.verify({ ...draft, figureSpec: null }).valid).toBe(false);
        const rendered = await renderFigureSpec(draft.figureSpec, {
          strict: true,
        });
        if (!rendered.ok) throw Error(rendered.error);
        expect(rendered.droppedDimensions ?? []).toEqual([]);
        expect(matchesStatisticsFigure(draft.figureSpec, rendered.svg)).toBe(
          true,
        );
      } else {
        expect(author.id).toContain("quadratic");
      }
    }
    expect(prompts.size).toBe(size);
  });
});
