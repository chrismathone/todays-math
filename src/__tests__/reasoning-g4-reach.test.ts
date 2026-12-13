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
  "e4-2-2-4-c3": "삼각형의 각 분류",
  "e4-2-4-1-c2": "수선",
  "e4-2-4-1-c3": "수선의 성질",
  "e4-2-5-3-c1": "자료의 점 찍기",
  "e4-2-5-3-c2": "변화 예상의 한계",
  "e4-2-6-3-c1": "대각선",
  "e4-2-6-3-c3": "한 꼭짓점의 대각선",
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
  expect(g4ReachFamilies).toHaveLength(12);
  expect(new Set(g4ReachFamilies.map((f) => f.section)).size).toBe(6);
  for (const level of ["심화중", "심화상"])
    expect(g4ReachFamilies.filter((f) => f.difficulty === level)).toHaveLength(
      6,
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
      for (const key of ["parameters", "steps", "methods", "answer"] as const)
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

it.each(family("blue-angles").cases)(
  "가와 나의 빨간 각·분류·연결 및 도 단위를 하나씩 풀면 다른 파란 각이 생긴다 %#",
  (q) => {
    const { redA, redB, kindA, kindB, link, amount } = q.parameters as {
      redA: number;
      redB: number;
      kindA: string;
      kindB: string;
      link: string;
      amount: number;
    };
    const results: number[] = [];
    const changed = [false, false, false, false, false, false];
    function good(red: number, x: number, kind: string) {
      const last = 180 - red - x;
      if (last <= 0) return false;
      const highest = Math.max(red, x, last);
      return kind === "예각" ? highest < 90 : highest > 90;
    }
    for (let x = 0.5; x < 179; x += 0.5)
      for (let y = 0.5; y < 179; y += 0.5) {
        const a = good(redA, x, kindA),
          b = good(redB, y, kindB);
        const fit =
          link === "합"
            ? x + y === amount
            : link === "같음"
              ? x === y
              : link === "차"
                ? Math.abs(x - y) === amount
                : link === "가의 각이 큼"
                  ? x - y === amount
                  : y - x === amount;
        const whole = Number.isInteger(x) && Number.isInteger(y);
        if (a && b && whole && fit) results.push(x, y);
        if (a && b && fit && !whole) changed[5] = true;
        if (a && b && !fit && whole) changed[4] = true;
        if (!whole || !fit || a === b) continue;
        if (!a && b) {
          if (!changed[0] && series(1, 89).some((red) => good(red, x, kindA)))
            changed[0] = true;
          if (x + redA < 180) changed[2] = true;
        }
        if (a && !b) {
          if (!changed[1] && series(1, 89).some((red) => good(red, y, kindB)))
            changed[1] = true;
          if (y + redB < 180) changed[3] = true;
        }
      }
    expect(results).toEqual(numbers(q.answer));
    expect(changed).toEqual([true, true, true, true, true, true]);
  },
);

function orders<T>(values: readonly T[]): T[][] {
  return values.length
    ? values.flatMap((v, i) =>
        orders(values.filter((_, j) => i !== j)).map((row) => [v, ...row]),
      )
    : [[]];
}
it.each(family("angle-ring").cases)(
  "원 둘레의 모든 순열에서 두 개수 조건을 각각 풀면 이웃의 짝이 더 생긴다 %#",
  (q) => {
    const { tiles, rights, acutes, focus } = q.parameters as {
      tiles: number[];
      rights: number;
      acutes: number;
      focus: string;
    };
    const center =
      tiles[
        [
          "가장 작은",
          "작은 쪽에서 두 번째인",
          "가운데인",
          "큰 쪽에서 두 번째인",
          "가장 큰",
        ].indexOf(focus)
      ];
    const good = new Set<string>(),
      rightOnly = new Set<string>(),
      acuteOnly = new Set<string>();
    const all = orders(tiles);
    expect(all.length).toBe(120);
    for (const row of all) {
      const triangles = row.map((x, i) => {
        const y = row[(i + 4) % 5];
        return [x, y, 180 - x - y];
      });
      const r = triangles.filter((tri) => tri.includes(90)).length;
      const a = triangles.filter((tri) =>
        tri.every((deg) => deg > 0 && deg < 90),
      ).length;
      const pos = row.indexOf(center);
      const pair = [row[(pos + 1) % 5], row[(pos + 4) % 5]]
        .sort((a, b) => a - b)
        .join(",");
      if (r === rights) rightOnly.add(pair);
      if (a === acutes) acuteOnly.add(pair);
      if (r === rights && a === acutes) good.add(pair);
    }
    expect(good.size).toBeGreaterThanOrEqual(2);
    expect([...good].sort().join(",")).toBe(numbers(q.answer).join(","));
    expect(rightOnly.size).toBeGreaterThan(good.size);
    expect(acuteOnly.size).toBeGreaterThan(good.size);
  },
);

it.each(family("foot").cases)(
  "삼각형 전체에서 수선을 내린 결과, 두 기록과 직각을 각각 뺀 반례 %#",
  (q) => {
    const { reports } = q.parameters as {
      reports: ([string, string, number] | [string, string, number, string])[];
    };
    function fits(a: number, b: number, center: string, leftAtH: number) {
      const atA = center === "A" ? 180 - a : a,
        atB = center === "B" ? 180 - b : b;
      const rightAtH = center === "H" ? 180 - leftAtH : leftAtH;
      const pa = 180 - leftAtH - atA,
        pb = 180 - rightAtH - atB;
      if (pa <= 0 || pb <= 0) return [];
      return reports.map(([triangle, point, value, sign]) => {
        if (sign)
          return (
            (triangle === "PHA" ? atA - pa : atB - pb) ===
            (sign === "크다" ? value : -value)
          );
        if (triangle === "PAB")
          return (
            value === (point === "P" ? 180 - a - b : point === "A" ? a : b)
          );
        if (triangle === "PHA") return value === (point === "P" ? pa : atA);
        return value === (point === "P" ? pb : atB);
      });
    }
    const hits: string[] = [];
    let firstOnly = false,
      secondOnly = false;
    for (let a = 1; a < 180; a++)
      for (let b = 1; a + b < 180; b++) {
        if (a === 90 || b === 90) continue;
        const center = a > 90 ? "A" : b > 90 ? "B" : "H";
        const [x, y] = fits(a, b, center, 90);
        if (x && y) hits.push([center, 180 - a - b, a, b].join(","));
        if (x && !y) firstOnly = true;
        if (!x && y) secondOnly = true;
      }
    const answer = q.answer
      .split(" 또는 ")
      .map((s) =>
        [s.match(/\\mathrm\{([ABH])\}/)![1], ...numbers(s)].join(","),
      );
    expect(hits.sort()).toEqual(answer.sort());
    expect(firstOnly && secondOnly).toBe(true);
    // Tilt PH while keeping the three points collinear. Each endpoint's
    // triangle must still have three positive angles adding to 180°.
    let tilted = false;
    outer: for (const h of [88, 92, 89, 91, 70, 110])
      for (const middle of ["A", "B", "H"])
        for (let a = 1; a < 180; a++)
          for (let b = 1; a + b < 180; b++) {
            const [x, y] = fits(a, b, middle, h);
            if (
              x &&
              y &&
              !hits.includes([middle, 180 - a - b, a, b].join(","))
            ) {
              tilted = true;
              break outer;
            }
          }
    expect(tilted).toBe(true);
  },
);

// Each subset of horizontal lines forces exactly the vertical lines
// carrying dots not yet covered. Surplus vertical lines cannot be optimal.
function gridBest(rows: number[][]) {
  const colors = ["빨강", "노랑", "초록", "파랑", "보라"];
  const plans = new Map<string, number>();
  for (let chosen = 0; chosen < 2 ** rows.length; chosen++) {
    const horizontal = rows.flatMap((_, i) =>
      (chosen >> i) & 1 ? ["가나다라마"[i]] : [],
    );
    const vertical = new Set(
      rows.flatMap((r, i) => ((chosen >> i) & 1 ? [] : r)),
    );
    const lines = [...horizontal, ...colors.filter((_, i) => vertical.has(i))];
    plans.set(lines.join("·"), lines.length);
  }
  const least = Math.min(...plans.values());
  const groups = [...plans.keys()].filter((k) => plans.get(k) === least).sort();
  return `가장 적은 수는 $${least}$개이고, 가능한 모음은 ${groups.join(", ")}`;
}
it.each(family("grid-lines").cases)(
  "최소 수선 모음을 대조하고 모든 점을 하나씩 지워 새 답 확인 %#",
  (q) => {
    const { rows } = q.parameters as { rows: number[][] };
    expect(gridBest(rows)).toBe(q.answer);
    for (const [i, line] of rows.entries())
      for (const color of line) {
        const without = rows.map((r, k) =>
          i === k ? r.filter((c) => c !== color) : r,
        );
        expect(gridBest(without)).not.toBe(q.answer);
      }
  },
);
it("점 배치를 가로와 세로만 바꾸거나 이름만 바꾼 예제를 중복하지 않는다", () => {
  const signatures = family("grid-lines").cases.map((q) => {
    const { rows } = q.parameters as { rows: number[][] };
    const columnCounts = [...new Set(rows.flat())].map(
      (c) => rows.filter((r) => r.includes(c)).length,
    );
    return (
      [
        rows
          .map((r) => r.length)
          .sort()
          .join(""),
        columnCounts.sort().join(""),
      ]
        .sort()
        .join("/") +
      ":" +
      q.answer.split(", ").length
    );
  });
  expect(new Set(signatures).size).toBe(signatures.length);
});

it.each(family("diagonal-route").cases)(
  "한 걸음씩 가능한 길을 모두 걷고, 길의 종류나 재방문 금지를 풀어 반례 확인 %#",
  (q) => {
    const { size, goal, moves } = q.parameters as {
      size: number;
      goal: string;
      moves: string[];
    };
    const vertices = "ABCDEFGH".slice(0, size);
    function walk(skip: number) {
      const hits: string[] = [];
      function visit(path: string) {
        if (path.length === 4) {
          if (path.endsWith(goal)) hits.push(path.slice(1, 3));
          return;
        }
        const now = vertices.indexOf(path.at(-1)!);
        const rule = path.length - 1 === skip ? "?" : moves[path.length - 1];
        for (let distance = 1; distance < size; distance++) {
          const next = vertices[(now + distance) % size];
          if (skip !== 3 && path.includes(next)) continue;
          const kind = distance === 1 || distance === size - 1 ? "E" : "D";
          if (rule === "?" || rule === kind) visit(path + next);
        }
      }
      visit("A");
      return hits.sort();
    }
    const wanted = walk(-1);
    expect(wanted.length).toBeGreaterThanOrEqual(2);
    const listed = Array.from(
      q.answer.matchAll(/\$\(\\mathrm\{([B-H])\},\\mathrm\{([B-H])\}\)\$/g),
      (m) => m[1] + m[2],
    );
    expect(listed).toEqual(wanted);
    for (const [i, rule] of moves.entries())
      if (rule !== "?") expect(walk(i).length).toBeGreaterThan(wanted.length);
    expect(walk(3).length).toBeGreaterThan(wanted.length);
    const wrong = q.methods[1].error.match(
      /\\mathrm\{([A-H])\},\\mathrm\{([A-H])\}/,
    )!;
    expect(walk(3)).toContain(wrong[1] + wrong[2]);
    expect(wanted).not.toContain(wrong[1] + wrong[2]);
  },
);

it.each(family("cuts").cases)(
  "모든 대각선 두 개를 실제로 나누어 끝점 중복을 세고, 차와 표시의 독립성 확인 %#",
  (q) => {
    const { sides, gap, first, second, together } = q.parameters as {
      sides: number;
      gap: number;
      first: string;
      second: string;
      together: boolean;
    };
    const polygon = "ABCDEFGHIJKL".slice(0, sides);
    const possible: string[] = [];
    let endpoints = false,
      ignoreGap = false,
      ignoreMarks = false;
    for (const x of polygon.slice(2, -1))
      for (const y of polygon.slice(2, -1)) {
        if (x >= y) continue;
        const pieces = ["A"];
        for (const vertex of polygon.slice(1)) {
          pieces[pieces.length - 1] += vertex;
          if (x === vertex || y === vertex) pieces.push("A" + vertex);
        }
        const sizes = pieces.map((part) => part.length).sort((a, b) => a - b);
        expect(sizes[0]).toBeGreaterThanOrEqual(3);
        expect(sizes[0] + sizes[1] + sizes[2]).toBe(sides + 4);
        const fit = sizes[2] - sizes[0] === gap;
        const shared = pieces.some(
          (part) => part.includes(first) && part.includes(second),
        );
        if (fit && shared !== together) ignoreMarks = true;
        if (!fit && shared === together) ignoreGap = true;
        if (!fit || shared !== together) continue;
        possible.push(x + y);
        if ([x, y].some((v) => v === first || v === second)) endpoints = true;
      }
    const printed = Array.from(
      q.answer.matchAll(
        /\$\(\\overline\{\\mathrm\{A([C-K])\}\},\\overline\{\\mathrm\{A([C-K])\}\}\)\$/g,
      ),
      (m) => m[1] + m[2],
    );
    expect(printed).toEqual(possible);
    expect(possible.length).toBeGreaterThanOrEqual(2);
    expect(endpoints && ignoreGap && ignoreMarks).toBe(true);
  },
);

it.each(family("rental").cases)(
  "자전거 한 대씩 확인하고 눈금선, 높이 중복 금지, 순위가 각각 꼭 필요한지 확인 %#",
  (q) => {
    const { unit, previous, from, relative, count } = q.parameters as {
      unit: number;
      previous: number[];
      from: string;
      relative: string;
      count: number;
    };
    const weekdays = "월화수목금토";
    const day = weekdays[previous.length];
    const changes = previous.slice(1).map((x, i) => x - previous[i]);
    const forecast = previous.at(-1)! + changes[weekdays.indexOf(from)];
    const positions: number[] = [];
    const relaxed = [false, false, false];
    for (let value = 0; value <= Math.max(...previous) + unit; value++) {
      const sorted = [...previous, value].sort((a, b) =>
        relative === "높은" ? b - a : a - b,
      );
      const rules = [
        value % unit === 0,
        !previous.includes(value),
        sorted.indexOf(value) === count,
      ];
      if (rules.every(Boolean)) positions.push(value);
      rules.forEach((ok, i) => {
        if (!ok && rules.every((v, j) => j === i || v)) relaxed[i] = true;
      });
    }
    expect(positions.length).toBeGreaterThan(0);
    expect(relaxed).toEqual([true, true, true]);
    expect(q.answer.startsWith(day + "요일의 세로줄")).toBe(true);
    expect(numbers(q.answer).map((height) => height * unit)).toEqual([
      forecast,
      ...positions,
    ]);
    if (positions.every((x) => x === forecast))
      expect(q.answer.endsWith("예상은 반드시 맞았다.")).toBe(true);
    else if (positions.includes(forecast))
      expect(
        q.answer.endsWith("예상은 맞았을 수도 있고 틀렸을 수도 있다."),
      ).toBe(true);
    else expect(q.answer.endsWith("예상은 틀렸다.")).toBe(true);
    const firstDay = weekdays.indexOf(from);
    const newDay = changes.findIndex(
      (x, i) =>
        x !== changes[firstDay] && previous.at(-1)! + x >= 0 && i !== firstDay,
    );
    expect(newDay).toBeGreaterThanOrEqual(0);
    const different = q.content.replace(
      `${from}요일에서 ${weekdays[firstDay + 1]}요일까지와`,
      `${weekdays[newDay]}요일에서 ${weekdays[newDay + 1]}요일까지와`,
    );
    const other = family("rental").solve(different);
    expect(numbers(other)).toEqual([
      (previous.at(-1)! + changes[newDay]) / unit,
      ...positions.map((v) => v / unit),
    ]);
    expect(other).not.toEqual(q.answer);
    for (const damaged of [
      q.content.replace("높이가 서로 달랐다", "높이가 같아도 된다"),
      q.content.replace("점보다", "점만큼"),
      q.content.replace("요일부터", "요일까지"),
      q.content.replace("요일에서", "요일과"),
      q.content.replace(`${day}요일 점보다`, "월요일 점보다"),
    ])
      expect(() => family("rental").solve(damaged)).toThrow();
  },
);

it("같은 순서의 자전거 수를 옮기거나 위아래만 뒤집어 반복하지 않는다", () => {
  const rows = family("rental").cases;
  const orders = rows.map(({ parameters }) => {
    const previous = parameters.previous as number[];
    const order = [...previous]
      .sort((a, b) => a - b)
      .map((v) => previous.indexOf(v));
    return [order.join(""), order.reverse().join("")].sort()[0];
  });
  expect(new Set(orders).size).toBe(rows.length);
  for (const phrase of [
    "반드시 맞았다",
    "맞았을 수도 있고 틀렸을 수도 있다",
    "예상은 틀렸다",
  ])
    expect(rows.filter((q) => q.answer.includes(phrase))).toHaveLength(4);
});

// For the independent audit, find actual horizontal positions along
// the two time intervals. A touch at the shared day is the same position
// on both pieces, so a Set counts it only once.
function locations(start: number, second: number, end: number, level: number) {
  const places = new Set<number>();
  for (const [day, a, b] of [
    [0, start, second],
    [1, second, end],
  ]) {
    if (a === b) {
      if (a === level) return Infinity;
      continue;
    }
    const where = (level - a) / (b - a);
    if (where >= 0 && where <= 1) places.add(day + where);
  }
  return places.size;
}

it.each(family("birds").cases)(
  "이틀의 새 수를 한 마리씩 바꾸며 만나는 위치와 각 예상의 성패를 따로 대조한다 %#",
  (q) => {
    const {
      unit,
      monday,
      tuesday,
      sum,
      lower,
      lowCount,
      upper,
      highCount,
      repeat,
    } = q.parameters as {
      unit: number;
      monday: number;
      tuesday: number;
      sum: number;
      lower: number;
      lowCount: number;
      upper: number;
      highCount: number;
      repeat: boolean;
    };
    const hits: number[][] = [];
    const relaxed = [false, false, false, false];
    for (let wed = 0; wed <= sum; wed++)
      for (let thu = 0; thu <= sum; thu++) {
        const conditions = [
          wed + thu === sum,
          wed % unit === 0 && thu % unit === 0,
          locations(tuesday, wed, thu, lower) === lowCount,
          locations(tuesday, wed, thu, upper) === highCount,
        ];
        if (conditions.every(Boolean)) hits.push([wed, thu]);
        conditions.forEach((ok, i) => {
          if (!ok && conditions.every((v, j) => j === i || v))
            relaxed[i] = true;
        });
      }
    expect(relaxed).toEqual([true, true, true, true]);
    expect(hits.length).toBeGreaterThan(1);
    const checkAnswer = (answer: string, same: boolean) => {
      const report = Array.from(
        answer.matchAll(
          /\$\((\d+),(\d+)\)\$에서는 (두 날 모두 맞았|두 날 모두 틀렸|수요일만 맞았|목요일만 맞았)/g,
        ),
      );
      expect(report.map((m) => [+m[1] * unit, +m[2] * unit])).toEqual(hits);
      const wedGuess = same ? monday : tuesday * 2 - monday;
      const thuGuess = same ? tuesday : tuesday * 3 - monday * 2;
      for (const [i, [wed, thu]] of hits.entries()) {
        const right = [];
        if (wed === wedGuess) right.push("수요일");
        if (thu === thuGuess) right.push("목요일");
        expect(report[i][3]).toBe(
          right.length === 2
            ? "두 날 모두 맞았"
            : right.length === 1
              ? right[0] + "만 맞았"
              : "두 날 모두 틀렸",
        );
      }
    };
    checkAnswer(q.answer, repeat);
    const orders = [
      "월요일에서 화요일까지 변한 방향과 양이 수요일과 목요일에도 하루씩 그대로 이어질",
      "월요일과 화요일의 수가 수요일과 목요일에 차례로 한 번 더 나타날",
    ];
    if (tuesday * 3 >= monday * 2) {
      const other = family("birds").solve(
        q.content.replace(orders[Number(repeat)], orders[Number(!repeat)]),
      );
      checkAnswer(other, !repeat);
      expect(other).not.toEqual(q.answer);
    }
    for (const damaged of [
      q.content.replace("같은 곳은 한 번만 센다.", ""),
      q.content.replace("목요일의 수를 더하면", "목요일의 수를 빼면"),
      q.content.replace("화요일 점부터", "월요일 점부터"),
      q.content.replace(`${upper}$마리 눈금선`, () => `${lower}$마리 눈금선`),
      q.content.replace(`${sum}$마리이다.`, () => `${sum + 1}$마리이다.`),
    ])
      expect(() => family("birds").solve(damaged)).toThrow();
  },
);

it("도형의 조건을 유효한 새 조건으로 바꾼 뒤에도 문항 목록 없이 답을 다시 구한다", () => {
  const revise = (suffix: string, was: string, now: string) => {
    const f = family(suffix);
    const old = f.cases[0];
    const amended = old.content.replace(was, () => now);
    expect(f.cases.every((q) => q.content !== amended)).toBe(true);
    const answer = f.solve(amended);
    expect(answer).not.toEqual(old.answer);
    return answer;
  };
  expect(numbers(revise("blue-angles", "$73^\\circ$", "$74^\\circ$"))).toEqual([
    63, 11, 64, 10, 65, 9,
  ]);
  expect(
    numbers(revise("angle-ring", "큰 쪽에서 두 번째인", "가장 작은")),
  ).toEqual([20, 23, 20, 54]);
  const points = revise("foot", "$23^\\circ$", "$25^\\circ$");
  expect(points.match(/\\mathrm\{[ABH]\}/g)).toEqual([
    "\\mathrm{A}",
    "\\mathrm{H}",
  ]);
  expect(numbers(points)).toEqual([14, 115, 51, 64, 65, 51]);
  expect(revise("grid-lines", "나에서 파랑", "나에서 초록")).toEqual(
    "가장 적은 수는 $3$개이고, 가능한 모음은 가·나·다, 가·다·초록, 가·초록·파랑",
  );
  expect(
    revise("diagonal-route", "\\mathrm{D}", "\\mathrm{B}").match(
      /\\mathrm\{[B-H]\}/g,
    ),
  ).toEqual(["C", "E", "C", "F", "D", "F"].map((v) => `\\mathrm{${v}}`));
  expect(
    revise("cuts", "조각이 있다.", "조각이 없다.").match(
      /\\overline\{\\mathrm\{A[A-L]\}\}/g,
    ),
  ).toEqual(
    ["C", "E", "D", "E", "E", "F", "E", "G"].map(
      (v) => `\\overline{\\mathrm{A${v}}}`,
    ),
  );
});
