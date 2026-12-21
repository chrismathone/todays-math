import katex from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2TwelfthStatisticsFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TwelfthStatistics";
import { m1WrittenPhase2TwelfthStatisticsTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TwelfthStatistics/targets";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { matchesStatisticsFigure } from "@/lib/examStudy/statisticsFigure";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";

const formulas = (text: string) =>
  [...text.matchAll(/\$([^$]+)\$/gu)].map((m) => m[1]);
const numbers = (text: string) => formulas(text).map(Number);
const ratio = (s: string) => {
  const m = /^\\frac\{(\d+)\}\{(\d+)\}$/u.exec(s);
  return m ? [Number(m[1]), Number(m[2])] : [Number(s), 1];
};

function tallyPrint(item: ExamStudyDraft) {
  const [lo, hi, ...given] = numbers(item.content);
  const [width, minimum] = given.slice(-2);
  const records = given
    .slice(0, -2)
    .flatMap((n, i) => Array<number>(n).fill(lo + i));
  expect(Math.max(...records)).toBe(hi);
  const eligible = [];
  // Grade the proposed table by assigning each student's printed observation.
  for (let start = lo - 3 * width; start <= hi; start++) {
    const counts = [0, 0, 0];
    for (const value of records) {
      const bin = counts.findIndex(
        (_, i) => start + i * width <= value && value < start + (i + 1) * width,
      );
      if (bin >= 0) counts[bin]++;
    }
    if (
      counts.every((n) => n >= minimum) &&
      counts.reduce((a, b) => a + b) === records.length
    )
      eligible.push(start, `(${counts.join(", ")})`);
  }
  expect(formulas(item.answer)).toEqual(eligible.map(String));
}

function sharePrint(item: ExamStudyDraft) {
  const [[a, ad], [b, bd], [added], [c, cd], ...reports] = formulas(
    item.content,
  ).map(ratio);
  const candidates = [];
  expect(a * cd).not.toBe(c * ad); // The first-class equation has nonzero slope.
  for (let firstTotal = 1; firstTotal <= 10000; firstTotal++) {
    if ((firstTotal * a) % ad !== 0 || (firstTotal * b) % bd !== 0) continue;
    const first = (firstTotal * a) / ad;
    const second = (firstTotal * b) / bd;
    const newTotal = firstTotal + 3 * added;
    if (first + second >= firstTotal || (first + added) * cd !== c * newTotal)
      continue;
    const checks = reports.map(
      ([p, q]) => (second + added) * q === p * newTotal,
    );
    expect(checks.filter(Boolean)).toHaveLength(1);
    candidates.push({
      firstTotal,
      newTotal,
      second: second + added,
      report: checks[0] ? "가" : "나",
    });
  }
  expect(candidates).toHaveLength(1);
  const [{ firstTotal, newTotal, second, report }] = candidates;
  const [count, share] = formulas(item.answer);
  const [p, q] = ratio(share);
  expect(Number(count)).toBe(firstTotal);
  expect(p * newTotal).toBe(second * q);
  expect(item.answer).toContain(report + " 보고서가 맞다");
}

function readAxes(svg: string) {
  const labels = svgLabels(svg).filter((label) => /^\d+$/u.test(label.text));
  const x = labels
    .filter((label) => label.anchor === "middle")
    .sort((a, b) => a.x - b.x);
  const y = labels
    .filter((label) => label.anchor === "end")
    .sort((a, b) => b.y - a.y);
  expect(x).toHaveLength(5);
  expect(y).toHaveLength(7);
  const edges = x.map(({ text }) => Number(text));
  const width = edges[1] - edges[0];
  const dx = (x[4].x - x[0].x) / 4;
  const dy = (y[0].y - y[6].y) / Number(y[6].text);
  expect(Number(y[0].text)).toBe(0);
  for (const [i, tick] of x.entries()) {
    expect(edges[i]).toBe(edges[0] + width * i);
    expect(tick.x).toBeCloseTo(x[0].x + dx * i, 1);
  }
  for (const tick of y)
    expect(tick.y).toBeCloseTo(y[0].y - dy * Number(tick.text), 1);
  return { edges, dx, dy, left: x[0].x, baseline: y[0].y };
}

function histogramPrint(item: ExamStudyDraft, svg: string) {
  const { edges, dx, dy, left } = readAxes(svg);
  const bars = [
    ...svg.matchAll(
      /<rect\b[^>]* x="([\d.]+)"[^>]* width="([\d.]+)" height="([\d.]+)"/gu,
    ),
  ];
  expect(bars).toHaveLength(4);
  const counts = bars.map(([, x, w, h], i) => {
    expect(Number(x)).toBeCloseTo(left + i * dx, 1);
    expect(Number(w)).toBeCloseTo(dx, 1);
    const height = Number(h) / dy;
    expect(height).toBeCloseTo(Math.round(height), 2);
    return Math.round(height);
  });
  const [total] = numbers(item.content);
  const [claimed] = numbers(item.answer);
  const witness = item.parameters.minimum
    ? (item.solution!.match(
        /\$\d+\$번 이상 \$\d+\$번 미만인 계급에서 .*?이다\./gu,
      ) ?? [])
    : item.solution!.split("\n").filter((s) => s.includes("미만인 계급에서는"));
  expect(witness).toHaveLength(4);
  let sum = 0;
  let atCeiling = 0;
  for (const [i, line] of witness.entries()) {
    const [lo, hi, ...pairs] = numbers(line);
    expect([lo, hi]).toEqual(edges.slice(i, i + 2));
    let count = 0;
    for (let j = 0; j < pairs.length; j += 2) {
      const [score, people] = pairs.slice(j, j + 2);
      expect(score).toBeGreaterThanOrEqual(lo);
      expect(score).toBeLessThan(hi);
      count += people;
      sum += score * people;
      if (score === hi - 1) atCeiling += people;
    }
    expect(count).toBe(counts[i]);
  }
  expect(sum).toBe(total);
  expect(atCeiling).toBe(claimed);
  // Give the next student a largest possible score while minimizing every other record.
  const least = counts.reduce((a, n, i) => a + n * edges[i], 0);
  const width = edges[1] - edges[0];
  if (item.parameters.minimum) {
    const pupils = counts.reduce((sum, n) => sum + n, 0);
    expect(least + pupils * (width - 2) + claimed - 1).toBeLessThan(total);
  } else expect(least + (claimed + 1) * (width - 1)).toBeGreaterThan(total);
}

function polygonPrint(item: ExamStudyDraft, svg: string) {
  const { edges, dx, dy, left, baseline } = readAxes(svg);
  const raw = /<polyline\b[^>]* points="([^"]+)"/u.exec(svg)?.[1];
  expect(raw).toBeDefined();
  const width = edges[1] - edges[0];
  const vertices = raw!.split(" ").map((pair, i) => {
    const [x, y] = pair.split(",").map(Number);
    expect(x).toBeCloseTo(left + (i - 0.5) * dx, 1);
    const value = (baseline - y) / dy;
    expect(value).toBeCloseTo(Math.round(value), 2);
    return [edges[0] + (i - 0.5) * width, Math.round(value)];
  });
  expect(vertices).toHaveLength(6);
  expect([vertices[0][1], vertices[5][1]]).toEqual([0, 0]);
  expect(vertices.slice(1, -1).every(([, y]) => y > 0)).toBe(true);
  const [p, q] = ratio(formulas(item.answer)[0]);
  const cut = p / q;
  let before = 0;
  let after = 0;
  for (const [i, [x, y]] of vertices.slice(0, -1).entries()) {
    const [x2, y2] = vertices[i + 1];
    const scaledLength = Math.max(0, Math.min(q * (x2 - x), p - q * x));
    if (cut > x && cut < x2) expect(y).toBe(y2);
    before += scaledLength * (y + y2);
    after += (q * (x2 - x) - scaledLength) * (y + y2);
  }
  expect(before).toBeGreaterThan(0);
  expect(before).toBe(after);
}

describe("중1 도수분포와 상대도수 심화하 서술형", () => {
  const bank = getConceptBlankCoreGradeBank("중1").concepts;
  for (const [i, author] of authors.entries()) {
    it(`${author.title}의 모든 변형을 인쇄된 발문과 그림으로 검산한다`, async () => {
      const anchors = targets[author.id];
      expect(anchors.length).toBeGreaterThan(0);
      for (const id of anchors)
        expect(bank.find((c) => c.id === id)?.section).toBe(
          `중1::8. 통계::${author.section}`,
        );
      for (const id of author.prerequisites!) {
        expect(bank.some((c) => c.id === id)).toBe(true);
        expect(id.localeCompare(anchors[0])).toBeLessThan(0);
      }
      const family = createReasoningFamily(author);
      expect([
        family.course,
        family.unitSections,
        family.formats,
        family.difficulties,
      ]).toEqual(["중1", [author.section], ["서술형"], ["심화하"]]);
      const domain = family.paramDomain;
      if (domain.kind !== "finite") throw Error("유한 문항군이 필요합니다.");
      expect(domain.size).toBe(
        author.id === "reasoning-m1-phase2-histogram-budget" ? 10 : 8,
      );
      for (const [index, parameters] of domain.enumerate().entries()) {
        const item = family.generate(0, index);
        expect(item.parameters).toEqual(parameters);
        expect(family.generate(domain.size, index)).toEqual(item);
        expect(family.verify(item).errors).toEqual([]);
        expect(family.verify({ ...item, answer: "다른 답" }).valid).toBe(false);
        expect(() =>
          author.solve(item.content + " 조건", item.figureSpec ?? undefined),
        ).toThrow();
        checkSolutionProse(item.solution!.split("\n"));
        for (const text of [item.content, item.answer, item.solution!])
          for (const formula of formulas(text))
            expect(() =>
              katex.renderToString(formula, {
                strict: "error",
                throwOnError: true,
              }),
            ).not.toThrow();
        if (i === 0) tallyPrint(item);
        if (i === 3) sharePrint(item);
        if (i === 1 || i === 2) {
          expect(family.representation).toBe("figure-required");
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
          const rendered = await renderFigureSpec(item.figureSpec!, {
            strict: true,
          });
          if (!rendered.ok) throw Error(JSON.stringify(rendered));
          expect(matchesStatisticsFigure(item.figureSpec!, rendered.svg)).toBe(
            true,
          );
          if (i === 1) histogramPrint(item, rendered.svg);
          if (i === 2) polygonPrint(item, rendered.svg);
        } else expect(item.figureSpec).toBeNull();
        const rubric = item.rubric;
        if (rubric?.revision !== 2)
          throw Error("서술형 채점 기준이 필요합니다.");
        expect(rubric.totalPoints).toBe(7);
        const methods = rubric.criteria.filter(({ role }) => role === "method");
        for (const [step, criterion] of methods.entries()) {
          expect(criterion.points).toBe(2);
          expect(criterion.scoring.partial).toEqual([
            { points: 1, condition: expect.stringMatching(/.+/u) },
          ]);
          expect(criterion.carryForward).toMatchObject({
            fromFactKeys: methods.slice(0, step).map(({ factKey }) => factKey),
            rule: "preserve-method-points",
          });
        }
        expect(rubric.criteria.at(-1)).toMatchObject({
          role: "answer",
          points: 1,
          expected: item.answer,
        });
      }
    }, 45_000);
  }
});
