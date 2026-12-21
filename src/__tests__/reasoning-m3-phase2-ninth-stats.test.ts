// @vitest-environment node
import { renderToString } from "katex";
import { expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2NinthStatsFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthStats";
import { m3WrittenPhase2NinthStatsTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthStats/targets";
import { matchesStatisticsFigure } from "@/lib/examStudy/statisticsFigure";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const math = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, token]) => token);
const integers = (text: string) =>
  [...text.matchAll(/\d+/g)].map(([n]) => Number(n));
const sorted = (values: Iterable<number>) => [...values].sort((a, b) => a - b);

function checkScatter(item: ExamStudyDraft) {
  const points = item.figureSpec?.points as [number, number][];
  const [axis, xCounts, yAxis, yCounts] = math(item.content)
    .slice(1, 5)
    .map(integers);
  const equalCount = /두 점수가 같은 학생은 모두 \$(\d+)\$명/u.exec(
    item.content,
  )?.[1];
  expect(axis).toEqual(yAxis);
  // Allocate positive counts to the six visible points directly. No off-diagonal
  // ordering or propagation rule is used to find the feasible assignments.
  const counts = new Map<string, [number, number]>();
  function visit(assignments: number[]) {
    const point = points[assignments.length];
    if (point) {
      const limit = Math.min(
        xCounts[axis.indexOf(point[0])],
        yCounts[axis.indexOf(point[1])],
      );
      for (let n = 1; n < limit; n++) visit([...assignments, n]);
      return;
    }
    const correct = axis.every((level, i) =>
      [0, 1].every(
        (dimension) =>
          points.reduce(
            (n, p, j) => (p[dimension] === level ? n + assignments[j] : n),
            0,
          ) === (dimension === 0 ? xCounts[i] : yCounts[i]),
      ),
    );
    if (!correct) return;
    if (
      equalCount !== undefined &&
      points.reduce(
        (total, [x, y], i) => total + (x === y ? assignments[i] : 0),
        0,
      ) !== Number(equalCount)
    )
      return;
    const uv: [number, number] = [0, 0];
    points.forEach(([x, y], i) => {
      if (x !== y) uv[x < y ? 0 : 1] += assignments[i];
    });
    counts.set(uv.join(), uv);
  }
  visit([]);
  const answerPairs = [
    ...math(item.answer)[1].matchAll(/\((\d+),(\d+)\)/g),
  ].map((m) => m.slice(1).join());
  expect(answerPairs).toHaveLength(counts.size);
  expect(new Set(answerPairs)).toEqual(new Set(counts.keys()));
  const signs = new Set([...counts.values()].map(([u, v]) => Math.sign(u - v)));
  expect(math(item.answer).slice(2)).toEqual(
    sorted(signs).map((sign) => ["u<v", "u=v", "u>v"][sign + 1]),
  );
}

function median(values: number[]) {
  return (
    (values[Math.floor((values.length - 1) / 2)] +
      values[Math.floor(values.length / 2)]) /
    2
  );
}

function summary(values: number[]) {
  const middle = Math.floor(values.length / 2);
  return [
    values[0],
    median(values.slice(0, middle)),
    median(values),
    median(values.slice(middle + 1)),
    values.at(-1),
  ].join();
}

function allSeven(five: number[]) {
  const matches: number[][] = [];
  function visit(selected: number[]) {
    if (selected.length === 6) {
      const sample = [...selected, five[4]];
      if (summary(sample) === five.join()) matches.push(sample);
      return;
    }
    for (let n = selected.at(-1)! + 1; n < five[4]; n++)
      visit([...selected, n]);
  }
  visit([five[0]]);
  return matches;
}

function checkOverlap(item: ExamStudyDraft) {
  const {
    values: a,
    series2: { values: b },
  } = item.figureSpec as {
    values: number[];
    series2: { values: number[] };
  };
  let maximum = 0;
  const possible = new Map<number, Set<number>>();
  for (const x of allSeven(a)) {
    for (const y of allSeven(b)) {
      const shared = x.filter((n) => y.includes(n));
      const unmarked = shared.filter((n) => !a.includes(n) && !b.includes(n));
      if (!unmarked.length) continue;
      maximum = Math.max(maximum, shared.length);
      const byCount = possible.get(shared.length) ?? new Set<number>();
      unmarked.forEach((n) => byCount.add(n));
      possible.set(shared.length, byCount);
    }
  }
  const [count, scores] = math(item.answer);
  expect(Number(count)).toBe(maximum);
  expect(integers(scores)).toEqual(sorted(possible.get(maximum)!));
  const example = item.solution!.match(
    /예를 들어 가를 \$([\d, ]+)\$, 나를 \$([\d, ]+)\$으?로 두면/,
  );
  expect(example).not.toBeNull();
  const [x, y] = example!.slice(1).map(integers);
  expect(x).toHaveLength(7);
  expect(y).toHaveLength(7);
  expect(new Set(x).size).toBe(7);
  expect(new Set(y).size).toBe(7);
  expect(summary(x)).toBe(a.join());
  expect(summary(y)).toBe(b.join());
  expect(x.filter((n) => y.includes(n))).toHaveLength(maximum);
  expect(x.some((n) => y.includes(n) && possible.get(maximum)!.has(n))).toBe(
    true,
  );
}

function enumerateSizes(five: number[], forbidden: number) {
  const [min, , middle, , max] = five;
  const counts = new Set<number>();
  // Exhaust all subsets containing the two extremes and the required median.
  function visit(n: number, picked: number[], low: number, high: number) {
    if (n === max) {
      const sample = [...picked, max];
      if (
        low === high + 1 &&
        sample.length >= 7 &&
        summary(sample) === five.join()
      )
        counts.add(sample.length);
      return;
    }
    if (n !== middle) visit(n + 1, picked, low, high);
    if (n !== forbidden)
      visit(
        n + 1,
        [...picked, n],
        low + Number(n < middle),
        high + Number(n > middle),
      );
  }
  visit(min + 1, [min], 1, 0);
  return counts;
}

function checkRankCapacity(item: ExamStudyDraft) {
  const {
    values: a,
    series2: { values: b },
  } = item.figureSpec as {
    values: number[];
    series2: { values: number[] };
  };
  const excluded = math(item.content).slice(2, 4).map(Number);
  const [firstSizes, secondSizes] = [a, b].map((five, i) =>
    enumerateSizes(five, excluded[i]),
  );
  const counts = [...firstSizes].filter((n) => secondSizes.has(n));
  expect(integers(math(item.answer)[0])).toEqual(sorted(counts));
  const example = item.solution!.match(
    /예로 가는 \$([\d, ]+)\$, 나는 \$([\d, ]+)\$/,
  );
  expect(example).not.toBeNull();
  for (const [i, five] of [a, b].entries()) {
    const sample = integers(example![i + 1]);
    expect(sample).toHaveLength(Math.max(...counts));
    expect(new Set(sample).size).toBe(sample.length);
    expect(sample).not.toContain(excluded[i]);
    expect(summary(sample)).toBe(five.join());
  }
}

const checks = [checkScatter, checkOverlap, checkRankCapacity];
const concepts = new Map(
  (["중1", "중2", "중3"] as const).flatMap((grade) =>
    getConceptBlankCoreGradeBank(grade).concepts.map(
      (c) => [c.id, c.section] as const,
    ),
  ),
);

for (const [
  familyIndex,
  author,
] of m3WrittenPhase2NinthStatsFamilies.entries()) {
  it(`independently enumerates and renders every printed variant of ${author.id}`, async () => {
    for (const id of m3WrittenPhase2NinthStatsTargets[author.id]) {
      expect(concepts.get(id)).toBe(`중3::7. 통계::${author.section}`);
    }
    for (const id of author.prerequisites ?? []) {
      expect(concepts.get(id)).toBeDefined();
      expect(concepts.get(id)?.endsWith(`::${author.section}`)).toBe(false);
    }
    expect(new Set(author.cases.map(({ branch }) => branch)).size).toBe(
      author.id === "reasoning-m3-high-scatter-marginal-multiplicities" ? 3 : 2,
    );
    const family = createReasoningFamily(author);
    const prompts = new Set<string>();
    for (const index of author.cases.keys()) {
      const item = family.generate(0, index);
      expect(prompts.has(item.content)).toBe(false);
      prompts.add(item.content);
      expect(item.difficulty).toBe("심화상");
      expect(family.verify(item)).toMatchObject({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
      });
      expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
      expect(family.verify({ ...item, figureSpec: null }).valid).toBe(false);
      checks[familyIndex](item);
      if (!item.figureSpec || !item.solution || item.rubric?.revision !== 2)
        throw Error("Missing required proof, figure or native rubric");
      expect(item.solution).not.toMatch(/^\s*(?:\d+[.)]|[①②③④⑤])\s|\?/m);
      expect(item.rubric.totalPoints).toBe(7);
      const bodies = [item.content, item.answer, item.solution];
      for (const [i, criterion] of item.rubric.criteria.entries()) {
        expect(item.solution).toContain(criterion.expected);
        if (criterion.role === "method") {
          expect(criterion.points).toBe(2);
          expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
          expect(criterion.scoring.full).toBe(criterion.expected);
          expect(criterion.carryForward.fromFactKeys).toEqual(
            item.rubric.criteria.slice(0, i).map(({ factKey }) => factKey),
          );
        } else {
          expect(criterion.points).toBe(1);
          expect(criterion.expected).toBe(item.answer);
        }
        bodies.push(
          ...criterion.alternatives,
          ...criterion.errors,
          ...criterion.scoring.partial.map(({ condition }) => condition),
        );
      }
      const badRubric = structuredClone(item.rubric);
      badRubric.criteria[0].scoring.partial[0].condition = "답만 적었다.";
      expect(family.verify({ ...item, rubric: badRubric }).valid).toBe(false);
      for (const token of bodies.flatMap(math)) {
        renderToString(token, { strict: "error", throwOnError: true });
      }
      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      if (!rendered.ok) throw Error(rendered.error);
      expect(rendered.droppedDimensions ?? []).toEqual([]);
      expect(matchesStatisticsFigure(item.figureSpec, rendered.svg)).toBe(true);
    }
  }, 30_000);
}
