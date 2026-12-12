import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  negativeSigns,
  conceptsUsed,
  runawayDecimals,
  arabicPolygons,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g4ReachFamilies,
  g4ReachAnchors,
} from "@/lib/examStudy/families/reasoning/g4Reach";
import { g4MediumFamilies } from "@/lib/examStudy/families/reasoning/g4Medium";
import { g4DepthFamilies } from "@/lib/examStudy/families/reasoning/g4Depth";
import { g4BridgeFamilies } from "@/lib/examStudy/families/reasoning/g4Bridge";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";

const family = (suffix: string) =>
  g4ReachFamilies.find((f) => f.id === `reasoning-g4-reach-${suffix}`)!;
const series = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);
const numbers = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const shape = (s: string) =>
  s
    .replace(/\d+(?:\.\d+)?/g, "#")
    .replace(/\$(?:을|를|이|가|은|는|과|와|으로|로)(?![가-힣])/g, "$");
const terms: Record<string, string> = {
  "e4-1-1-2-c1": "만의 자리",
  "e4-1-1-2-c2": "빈 자리의 $0$",
  "e4-1-2-5-c1": "삼각형의 세 각의 크기의 합",
  "e4-1-2-5-c2": "삼각형의 나머지 각",
};

it("두 교재의 실제 개념·차시와 난도 쌍을 대조하고 숫자·조사만 바꾼 발문을 거른다", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e4.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e4.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    grade: string;
    conceptIds: string[];
  }[];
  const previous = [
    ...g4BridgeFamilies,
    ...g4MediumFamilies,
    ...g4DepthFamilies,
    ...lowerFamilies.filter((f) => f.grade === "초4"),
  ];
  const forms = new Set(
    previous.flatMap((f) => f.cases.map((q) => shape(q.content))),
  );
  expect(Object.keys(g4ReachAnchors).sort()).toEqual(
    g4ReachFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(g4ReachAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const f of g4ReachFamilies) {
    expect(f.id).toMatch(/^reasoning-g4-reach-[a-z]+(?:-[a-z]+)*$/);
    expect(f.grade).toBe("초4");
    expect(previous.some((old) => old.section === f.section)).toBe(false);
    expect(
      new Set(
        g4ReachFamilies
          .filter((g) => g.section === f.section)
          .map((g) => g.difficulty),
      ),
    ).toEqual(new Set(["심화중", "심화상"]));
    const ids = g4ReachAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      const script = lessons.find((s) => s.sectionKey === concept.section)!;
      expect(script.title).toBe(f.section);
      expect(script.grade).toBe(f.grade);
      expect(script.conceptIds).toContain(id);
      const levels = g4ReachFamilies
        .filter((g) => g4ReachAnchors[g.id].includes(id))
        .map((g) => g.difficulty);
      expect(new Set(levels)).toEqual(new Set(["심화중", "심화상"]));
    }
    for (const q of f.cases) {
      expect(forms.has(shape(q.content)), q.content).toBe(false);
      forms.add(shape(q.content));
    }
  }
});

const checked = new Set<string>();
function formula(tex: string) {
  if (checked.has(tex)) return;
  katex.renderToString(tex, {
    strict: "error",
    throwOnError: true,
    trust: false,
  });
  expect(tex.replace(/\\mathrm\{[A-Z]+\}/g, ""), tex).not.toMatch(/[A-Z]/);
  expect(tex).not.toMatch(
    /\\angle|\\triangle|\\perp|\\parallel|\\frac|\\sqrt|\\le|\\ge|\\cdot/,
  );
  const clean = tex.replaceAll("^\\circ", "");
  if (/[=<>]/.test(clean)) {
    const sides = clean.split(/([=<>])/);
    const evaluate = (expr: string) => {
      expect(expr, tex).toMatch(/^\d+(?:(?:[+-]|\\times|\\div)\d+)*$/);
      return expr.split(/(?=[+-])/).reduce((sum, term) => {
        const [first, ...ops] = term.split(/(\\times|\\div)/);
        let value = Number(first);
        for (let i = 0; i < ops.length; i += 2)
          value =
            ops[i] === "\\times"
              ? value * Number(ops[i + 1])
              : value / Number(ops[i + 1]);
        return sum + value;
      }, 0);
    };
    for (let i = 1; i < sides.length; i += 2) {
      const x = evaluate(sides[i - 1]),
        y = evaluate(sides[i + 1]);
      expect(
        sides[i] === "=" ? x === y : sides[i] === "<" ? x < y : x > y,
        tex,
      ).toBe(true);
    }
  }
  checked.add(tex);
}

for (const author of g4ReachFamilies)
  describe(author.id, () => {
    const cases = author.cases;
    it("유한 영역의 독립 조건, 갈래 균형, 순환 경계, 개별 채점 및 훼손", () => {
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["parameters", "steps", "methods"] as const)
        expect(
          new Set(cases.map((q) => stableStringify(q[key]))).size,
          key,
        ).toBe(cases.length);
      for (const key of ["partial", "alternative", "full", "error"] as const)
        expect(
          new Set(cases.map((q) => q.methods.map((m) => m[key]).join("\n")))
            .size,
          key,
        ).toBe(cases.length);
      for (const key of ["branch", "answer"] as const) {
        for (const q of cases)
          expect(
            cases.filter((t) => t[key] === q[key]).length,
            q[key],
          ).toBeLessThanOrEqual(cases.length / 2);
      }
      const adapter = createReasoningFamily(author);
      const cycle = cases.map((_, i) => adapter.generate(-19, i));
      const rows = cycle.map((d) =>
        cases.find((q) => q.content === d.content)!,
      );
      expect(new Set(rows).size).toBe(cases.length);
      for (const [i, draft] of cycle.entries()) {
        const next = (i + 1) % cycle.length;
        expect(rows[i].branch).not.toBe(rows[next].branch);
        expect(draft.answer).not.toBe(cycle[next].answer);
        expect(verifyDraft(adapter, draft).errors).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("부분점수 없음");
        rubric.criteria[0].scoring.partial[0].condition = "정답을 따라 썼다.";
        for (const change of [
          { rubric },
          { content: cycle[next].content },
          { answer: cycle[next].answer },
          { parameters: cycle[next].parameters },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { figureSpec: { version: 1 } },
          { difficulty: "응용" as const },
        ])
          expect(adapter.verify({ ...draft, ...change }).valid).toBe(false);
      }
    });
    it.each(cases)(
      "원문과 교정본 모두 독립 검산, 조판, 산식, 서술과 발문 훼손 검사 %#",
      (q) => {
        const { changes, corrected, insight } = proofreadReasoningCase(
          author,
          q,
        );
        expect(changes).toEqual([]);
        expect(author.solve(q.content)).toBe(q.answer);
        expect(author.solve(corrected.content)).toBe(corrected.answer);
        expect(q.figureSpec).toBeUndefined();
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        expect(Object.keys(q.parameters).join(" ")).not.toMatch(
          /answer|steps?|result|seed|solution|branch|case|index|method/i,
        );
        expect(q.methods.length).toBeGreaterThanOrEqual(
          author.difficulty === "심화상" ? 3 : 2,
        );
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        for (const m of q.methods) {
          expect(new Set(Object.values(m)).size).toBe(4);
          expect(
            Math.min(...Object.values(m).map((v) => v.length)),
          ).toBeGreaterThan(10);
        }
        for (const line of q.steps) {
          expect(line).toMatch(/다\.$/);
          expect(line).not.toMatch(
            /[?？]|하자|보자|봅시다|세요|[습입]니다|까요|(?:^|\n)\s*(?:\d+[.)]|\(\d+\)|[①-⑳])|\d+\s*단계/,
          );
        }
        const text = [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
          insight,
          author.title,
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|\$\$|[∠△]|좌표|기울기|방정식|미지수|음수|평균|최댓값|최솟값|정수|구간|약수|공배수|통분|약분|비례|평행선|공식/,
        );
        for (const guard of [
          bareNumbers,
          josaFaults,
          negativeSigns,
          conceptsUsed,
          runawayDecimals,
          arabicPolygons,
        ])
          expect(guard(text)).toEqual([]);
        const pieces = text.split("$");
        expect(pieces.length % 2).toBe(1);
        for (let i = 1; i < pieces.length; i += 2) formula(pieces[i]);
        const body = q.content;
        for (const damaged of [
          body.slice(1),
          body.slice(0, -1),
          body.split("\n\n")[0],
          body + "\n",
          body + " 다른 조건이 있다.",
          body.replace(/\d+/, "-1"),
          body.replace(/\d+/, "000"),
          body.replace(/\d+/, "999999999999"),
          body.replace(/\$[^$]+\$/, "□"),
        ].filter((d) => d !== body))
          expect(() => author.solve(damaged), damaged).toThrow();
        expect(() => author.solve(body, { version: 1 })).toThrow();
      },
    );
  });

it.each(family("covered-digits").cases)(
  "모든 다섯 자리 수에서 숨긴 순서·간격·계산을 하나씩 풀어 본다 %#",
  (q) => {
    const { left, right, together, first, second, offset } = q.parameters as {
      left: number;
      right: number;
      together: boolean;
      first: string;
      second: string;
      offset: number;
    };
    const found: number[] = [];
    const counterexamples = [false, false, false];
    for (let num = 10000; num < 100000; num++) {
      const tail = String(num).slice(1);
      const visible = tail.replaceAll("0", "");
      if (visible !== String(left) + right && visible !== String(right) + left)
        continue;
      const matches = [
        visible === String(left) + right,
        tail.includes("00") === together,
        Math.floor(num / 10000) ===
          Number(tail["천백십일".indexOf(first)]) +
            Number(tail["천백십일".indexOf(second)]) +
            offset,
      ];
      if (matches.every(Boolean)) found.push(num, num - (num % 10000));
      if (matches.filter(Boolean).length === 2)
        counterexamples[matches.indexOf(false)] = true;
    }
    expect(numbers(q.answer)).toEqual(found);
    expect(found.length).toBe(4);
    expect(counterexamples).toEqual([true, true, true]);
  },
);

it.each(family("closest-cards").cases)(
  "두 수의 카드 사용량이 딱 맞는 경우에서 차의 최적값과 각 단서의 필요성 %#",
  (q) => {
    const { cards, smallZeros, shared } = q.parameters as {
      cards: number[];
      smallZeros: number;
      shared: string;
    };
    // Bucket all five-digit numbers by digit multiset and compare every
    // pair of complementary buckets, including non-consecutive leaders.
    const deck = cards.join("");
    const at = "만천백십일".indexOf(shared);
    const best = [Infinity, Infinity, Infinity];
    const winners = new Set<string>();
    const groups = new Map<string, number[]>();
    for (let value = 10000; value <= 99999; value++) {
      const digits = String(value).split("").sort().join("");
      let unused = deck;
      for (const v of digits) unused = unused.replace(v, "");
      if (unused.length !== 5) continue;
      if (!groups.has(digits)) groups.set(digits, []);
      groups.get(digits)!.push(value);
    }
    for (const [digits, lowValues] of groups) {
      let other = deck;
      for (const v of digits) other = other.replace(v, "");
      const count = digits.split("0").length - 1;
      for (const low of lowValues)
        for (const high of groups.get(other) ?? []) {
          if (low >= high) continue;
          const both = String(low)[at] === "0" && String(high)[at] === "0";
          const gap = high - low;
          if (both) best[1] = Math.min(best[1], gap);
          if (count === smallZeros) best[2] = Math.min(best[2], gap);
          if (!both || count !== smallZeros) continue;
          if (gap < best[0]) {
            best[0] = gap;
            winners.clear();
          }
          if (gap === best[0]) winners.add([low, high, gap].join(","));
        }
    }
    expect(winners).toEqual(new Set([numbers(q.answer).join(",")]));
    expect(best[1]).toBeLessThan(best[0]);
    expect(best[2]).toBeLessThan(best[0]);
    expect(best[0]).toBeLessThan(10000);
  },
);

it.each(family("angle-notes").cases)(
  "크기 순서를 무시했을 때의 반례와 세 각의 순서 전수 %#",
  (q) => {
    const { given, reading, difference, pair } = q.parameters as {
      given: string;
      reading: number;
      difference: number;
      pair: string;
    };
    const results: number[] = [];
    let wrongRank = false,
      noReading = false,
      noGap = false;
    for (let a = 1; a <= 60; a++)
      for (let b = a; 2 * b + a <= 180; b++) {
        const c = 180 - a - b;
        const actual = [a, b, c];
        const readingFits = actual.some((v) =>
          given === "한 각" ? v === reading : 180 - v === reading,
        );
        const options = [
          { gap: b - a, skip: "가장 큰 각", key: "작은 두 각" },
          { gap: c - a, skip: "가운데 각", key: "가장 작은 각과 가장 큰 각" },
          { gap: c - b, skip: "가장 작은 각", key: "큰 두 각" },
        ];
        const match = options.some(
          (p) =>
            p.gap === difference &&
            (pair.includes("나머지")
              ? !pair.startsWith(p.skip)
              : pair === p.key),
        );
        if (readingFits && match) results.push(...actual);
        if (!readingFits && match) noReading = true;
        if (readingFits && !match) {
          if (options.some((p) => p.gap === difference)) wrongRank = true;
          else noGap = true;
        }
      }
    expect(numbers(q.answer)).toEqual(results);
    expect([wrongRank, noReading, noGap]).toEqual([true, true, true]);
  },
);

it.each(family("lost-corners").cases)(
  "실제 조각을 나누어 확인한 모든 짝과 양 끝을 포함하는 조건의 반례 %#",
  (q) => {
    const { marked, plain, limit, feature, rule } = q.parameters as {
      marked: number[];
      plain: number[];
      limit: number;
      feature: string;
      rule: string;
    };
    const fits = (x: number, y: number) => {
      const value =
        feature === "작은 쪽의 크기"
          ? Math.min(x, y)
          : feature === "큰 쪽의 크기"
            ? Math.max(x, y)
            : Math.abs(x - y);
      const ok =
        value === limit
          ? rule.includes("같거나")
          : rule.includes("작다")
            ? value < limit
            : value > limit;
      return { value, ok };
    };
    const hits = new Set<string>();
    let samePaper = false,
      edge = false,
      fails = false;
    const sum = [...marked, ...plain].reduce((s, n) => s + n, 0);
    function partition(papers: number[], pieces: number[]): boolean {
      if (!papers.length) return !pieces.length;
      const target = papers[0];
      for (const [i, a] of pieces.entries())
        for (let j = i + 1; j < pieces.length; j++) {
          if (
            a + pieces[j] + target === 180 &&
            partition(
              papers.slice(1),
              pieces.filter((_, k) => k !== i && k !== j),
            )
          )
            return true;
        }
      return false;
    }
    for (const i of series(0, 2))
      for (const j of series(i, 2))
        for (const x of series(1, 179)) {
          const y = 540 - sum - x;
          if (y <= 0 || y >= 180) continue;
          const needed = marked.map(
            (v, k) => v + (i === k ? x : 0) + (j === k ? y : 0),
          );
          const feasible =
            i === j
              ? needed[i] === 180 &&
                partition(
                  needed.filter((_, k) => k !== i),
                  plain,
                )
              : partition(needed, [...plain, 0, 0]) &&
                plain.some(
                  (u, p) =>
                    u + needed[i] === 180 &&
                    plain.some((v, r) => p !== r && v + needed[j] === 180),
                );
          if (!feasible) continue;
          const { ok, value } = fits(x, y);
          if (i === j) {
            if (ok) samePaper = true;
            continue;
          }
          if (value === limit) edge = true;
          if (!ok) fails = true;
          else
            hits.add(
              `(${"가나다"[i]} $${x}^\\circ$, ${"가나다"[j]} $${y}^\\circ$)`,
            );
        }
    expect(hits.size).toBe(2);
    expect(q.answer).toBe([...hits].join(", "));
    expect([samePaper, edge, fails]).toEqual([true, true, true]);
  },
);

it("목록 밖의 온전한 발문도 새 조건대로 푼다", () => {
  function changed(id: string, source: string, replacement: string) {
    const f = family(id);
    const content = f.cases[0].content.replace(source, () => replacement);
    expect(f.cases.some((q) => q.content === content)).toBe(false);
    const solved = f.solve(content);
    expect(solved).not.toBe(f.cases[0].answer);
    return numbers(solved);
  }
  expect(changed("covered-digits", "$7$", "$6$")).toEqual([
    10026, 10000, 32006, 30000, 92600, 90000,
  ]);
  expect(changed("closest-cards", "$1$", "$3$")).toEqual([50980, 60234, 9254]);
  expect(changed("angle-notes", "$39^\\circ$", "$40^\\circ$")).toEqual([
    31, 40, 109, 40, 49, 91,
  ]);
  expect(changed("lost-corners", "$55^\\circ$보다", "$50^\\circ$보다")).toEqual(
    [102, 49],
  );
});
