import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  assertNativeRubric,
  type NativeRubricLegacy,
} from "@/contracts/nativeDescriptive.contract";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import * as lower from "@/lib/examStudy/families/reasoning/elementary34";
import * as upper from "@/lib/examStudy/families/reasoning/elementary56";
import * as middle12 from "@/lib/examStudy/families/reasoning/middle12";
import * as middle3 from "@/lib/examStudy/families/reasoning/middle3";
import { g5PartsFamilies } from "@/lib/examStudy/families/reasoning/g5Parts";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m1StatisticsAnchors as anchors,
  m1StatisticsFamilies as families,
} from "@/lib/examStudy/families/reasoning/m1Statistics";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";

const prefix = "reasoning-m1-statistics-";
function family(name: string) {
  const found = families.find((f) => f.id === prefix + name);
  if (!found) throw Error("유형 누락 " + name);
  return found;
}

const terms: Record<string, string> = {
  "m1-08-01-c5": "최빈값",
  "m1-08-01-c6": "변량이 짝수 개일 때의 중앙값",
  "m1-08-01-c7": "평균과 변량의 총합",
  "m1-08-02-c2": "줄기 · 잎",
  "m1-08-02-c3": "줄기와 잎 그림 그리기",
  "m1-08-02-c4": "줄기와 잎 그림의 좋은 점",
  "m1-08-04-c2": "직사각형의 가로와 세로",
  "m1-08-04-c5": "직사각형의 넓이의 합",
  "m1-08-04-c3": "직사각형의 넓이와 도수",
  "m1-08-05-c3": "양 끝 처리",
  "m1-08-05-c5": "도수분포다각형의 넓이",
  "m1-08-05-c2": "도수분포다각형의 점",
  "m1-08-06-c1": "상대도수",
  "m1-08-06-c5": "도수 구하기",
  "m1-08-06-c7": "도수의 총합이 다른 두 자료의 비교",
};

it("기본 개념 은행과 교재의 같은 차시에서 두 난도가 실제 핵심 개념을 공유한다", () => {
  const bank = JSON.parse(readFileSync("data/concept-blank/m1.json", "utf8"))
    .concepts as { id: string; section: string; term: string }[];
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/m1.json", "utf8"),
  ) as { sectionKey: string; conceptIds: string[] }[];
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect(new Set(Object.values(anchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const num of ["01", "02", "04", "05", "06"]) {
    const code = `m1-08-${num}-`;
    const pair = families.filter((f) =>
      anchors[f.id].some((id) => id.startsWith(code)),
    );
    expect(pair.map((f) => f.difficulty).sort()).toEqual(["심화상", "심화중"]);
    expect(
      anchors[pair[0].id].some((id) => anchors[pair[1].id].includes(id)),
    ).toBe(true);
    for (const f of pair) {
      expect(f.id).toMatch(/^reasoning-m1-statistics-[a-z-]+$/);
      expect(f.grade).toBe("중1");
      expect(new Set(anchors[f.id]).size).toBe(anchors[f.id].length);
      expect(anchors[f.id].length).toBeLessThanOrEqual(2);
      for (const id of anchors[f.id]) {
        const c = bank.find((v) => v.id === id)!;
        expect(id.startsWith(code)).toBe(true);
        expect(c.term).toBe(terms[id]);
        expect(c.section.split("::").at(-1)).toBe(f.section);
        expect(
          lessons.find((l) => l.sectionKey === c.section)?.conceptIds,
        ).toContain(id);
      }
    }
  }
});

function fullText(q: ReasoningCase) {
  return [
    q.content,
    q.answer,
    ...q.steps,
    ...q.methods.flatMap((m) => Object.values(m)),
  ].join("\n");
}

for (const f of families) {
  describe(f.id, () => {
    it("조건, 문항 및 채점 기준이 모두 다르며 순환 연습에서 답과 갈래가 이어지지 않는다", () => {
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      for (const values of [
        f.cases.map((q) => q.parameters),
        f.cases.map((q) => q.answer),
        f.cases.map((q) => [q.content, q.figureSpec]),
        ...(["full", "partial", "alternative", "error"] as const).map((field) =>
          f.cases.map((q) => q.methods.map((m) => m[field])),
        ),
      ]) {
        expect(new Set(values.map((x) => JSON.stringify(x))).size).toBe(n);
      }
      const compiled = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => {
        const draft = compiled.generate(0, i);
        const q = f.cases.find(
          (row) =>
            JSON.stringify(row.parameters) === JSON.stringify(draft.parameters),
        )!;
        expect(verifyDraft(compiled, draft), draft.content).toMatchObject({
          valid: true,
          errors: [],
          checks: ["independent-solution", "native-rubric"],
        });
        const rubric = structuredClone(draft.rubric);
        if (rubric?.revision !== 2)
          throw Error("서술형 문항에는 개정 채점 기준이 필요합니다.");
        expect(rubric.totalPoints).toBe(2 * q.methods.length + 1);
        const method = rubric.criteria.find((c) => c.role === "method");
        const partial = method?.scoring.partial.at(0);
        if (!partial) throw Error("풀이의 부분점수 기준이 없습니다.");
        expect(partial.condition).toBe(q.methods[0].partial);
        partial.condition = "답만 썼다.";

        // A valid legacy rubric can retain the same marks and expectations,
        // but it cannot express the required method-level scoring rules.
        const legacy: NativeRubricLegacy = {
          revision: 1,
          totalPoints: rubric.totalPoints,
          criteria: rubric.criteria.map(
            ({ criterionId, expected, points, alternatives, errors }) => ({
              criterionId,
              expected,
              points,
              alternatives,
              errors,
            }),
          ),
        };
        assertNativeRubric(legacy);
        for (const edit of [
          { content: draft.content.slice(1) },
          { answer: "변조" },
          { solution: draft.solution.replace(q.steps[0], "") },
          { parameters: { ...draft.parameters, hiddenAnswer: q.answer } },
          { figureSpec: draft.figureSpec ? null : {} },
          { rubric },
          { rubric: legacy },
          { rubric: undefined },
        ])
          expect(compiled.verify({ ...draft, ...edit }).valid).toBe(false);
        return q;
      });
      for (const key of ["answer", "branch"] as const) {
        const counts = new Map<string, number>();
        cycle.forEach((q, i) => {
          counts.set(q[key], (counts.get(q[key]) ?? 0) + 1);
          expect(q[key]).not.toBe(cycle[(i + 1) % n][key]);
        });
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(n / 2);
      }
    });
    it.each(f.cases)(
      "원문·교정본 독립 검산, strict KaTeX, 조사와 수치 등식 검토 %#",
      (q) => {
        const { corrected, changes, numericLinks } = proofreadReasoningCase(
          f,
          q,
        );
        expect(changes).toEqual([]);
        expect(numericLinks).toBeGreaterThanOrEqual(3);
        for (const row of [q, corrected])
          expect(f.solve(row.content, row.figureSpec)).toBe(row.answer);
        const all = fullText(q);
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all)).toEqual([]);
        expect(q.content.length).toBeLessThan(260);
        expect(q.content).toMatch(/설명하시오\.$/);
        expect(q.steps.length).toBeGreaterThanOrEqual(5);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.steps.every((v) => v.endsWith("다."))).toBe(true);
        expect(all).not.toMatch(
          /\$\$|NaN|undefined|Infinity|피타고라스|이차방정식|연립방정식|좌표평면|삼각비|일차함수|판별식|단계|[?？]|하자\.|보자\.|입니다\.|  +/,
        );
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const m of q.methods)
          expect(new Set(Object.values(m)).size).toBe(4);
      },
    );
    it("한 글자씩 훼손한 발문과 빠진 조건, 손상된 도표를 거절한다", () => {
      for (const q of f.cases) {
        const t = q.content;
        for (let i = 0; i < t.length; i++) {
          const bad = t.slice(0, i) + "※" + t.slice(i + 1);
          try {
            f.solve(bad, q.figureSpec);
          } catch {
            continue;
          }
          throw Error("손상된 발문을 허용했습니다. " + bad);
        }
        for (const bad of [
          t + "\n",
          t.slice(0, -1),
          t.replace(/\$[^$]+\$/, ""),
          t.split("\n\n")[0],
          t.replace(/\d+/, "00127"),
        ].filter((s) => s !== t))
          expect(() => f.solve(bad, q.figureSpec)).toThrow();
        expect(() =>
          f.solve(t, { ...q.figureSpec, answer: q.answer }),
        ).toThrow();
        if (q.figureSpec) {
          expect(() => f.solve(t)).toThrow();
          for (const field of Object.keys(q.figureSpec)) {
            const bad = { ...q.figureSpec };
            delete bad[field];
            expect(() => f.solve(t, bad)).toThrow();
          }
        }
      }
    });
  });
}

it("모든 표가 strict 엔진에서 행별로 올바른 수와 이름을 인쇄한다", async () => {
  for (const f of families)
    for (const { figureSpec: fig } of f.cases) {
      if (fig?.kind !== "table") continue;
      const result = await renderFigureSpec(fig, { strict: true });
      if (!result.ok) throw Error(result.error);
      expect(result.droppedDimensions).toBeUndefined();
      const labels = svgLabels(result.svg);
      const matrix = [fig.headers as string[], ...(fig.rows as string[][])];
      const ys = [...new Set(labels.map((l) => l.y))].sort((a, b) => a - b);
      expect(
        ys.map((y) =>
          labels
            .filter((l) => l.y === y)
            .sort((a, b) => a.x - b.x)
            .map((l) => l.text),
        ),
      ).toEqual(matrix);
      if (matrix[0][0] === "줄기") {
        const leaves = labels.filter((l) => l.anchor === "start");
        const stems = labels.filter(
          (l) => l.anchor === "middle" && /^\d$/.test(l.text),
        );
        expect(leaves).toHaveLength(3);
        expect(stems).toHaveLength(3);
        expect(new Set(leaves.map((l) => l.x)).size).toBe(1);
        for (const leaf of leaves) {
          const stem = stems.find((v) => v.y === leaf.y)!;
          expect(stem.x).toBeLessThan(leaf.x);
          // Multiple leaves must not run together like the digits of one number.
          const n = leaf.text.split(" ").length;
          if (n > 1) expect(leaf.width).toBeGreaterThan(n * stem.width!);
        }
      }
    }
}, 60000);

function integerRange(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}
const wholeNumbers = (s: string) => (s.match(/\d+/g) ?? []).map(Number);

// A rejected or impossible edit proves nothing. For each datum find a
// feasible printed alternative, leaving every other character unchanged.
function witness(
  f: ReasoningFamily,
  q: ReasoningCase,
  tag: string,
  edits: Iterable<[string, ReasoningCase["figureSpec"]]>,
) {
  for (const [text, fig] of edits) {
    let other: string;
    try {
      other = f.solve(text, fig);
    } catch {
      continue;
    }
    if (other && other !== q.answer) return;
  }
  throw Error(
    `반례 없음 · ${f.title} / ${tag} / ${q.content} / ${JSON.stringify(q.figureSpec)}`,
  );
}
function numericClues(f: ReasoningFamily, q: ReasoningCase) {
  const t = q.content;
  for (const match of t.matchAll(/\$([^$]+)\$/g)) {
    const [s, token] = match;
    const start = match.index!;
    const replace = (v: string) =>
      t.slice(0, start) + v + t.slice(start + s.length);
    expect(() => f.solve(replace(""), q.figureSpec)).toThrow();
    const candidates = token.includes("frac")
      ? integerRange(2, 9).flatMap((d) =>
          integerRange(1, d - 1).map((n) => `\\frac{${n}}{${d}}`),
        )
      : token.startsWith("0.")
        ? integerRange(1, 9).map((x) => String(x / 10))
        : [
            ...integerRange(1, Number(token) > 99 ? 500 : 99),
            ...integerRange(1, 19).map((x) => x + 0.5),
          ].map(String);
    witness(
      f,
      q,
      s,
      candidates.map((v) => [replace(`$${v}$`), q.figureSpec]),
    );
  }
}

it.each(families)(
  "숫자 하나씩만 바꾸어 풀이가 달라지는 새 문항을 찾는다 $id",
  (f) => {
    for (const q of f.cases) numericClues(f, q);
  },
);

const increasing = (a: number, b: number) => a - b;
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
function modes(xs: number[]) {
  const counts = new Map<number, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  const high = Math.max(...counts.values());
  return [...counts].filter(([, n]) => n === high).map(([x]) => x);
}

it.each(family("corrections").cases)(
  "기록 하나를 원래 없던 값으로도 바꾸어 중앙값과 최빈값 단서를 따로 검산한다 %#",
  (q) => {
    const nums = (q.content.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
    const limit = nums.pop()!;
    const kept = (v: number) =>
      q.content.includes("이하")
        ? v <= limit
        : q.content.includes("미만")
          ? v < limit
          : q.content.includes("이상")
            ? v >= limit
            : v > limit;
    const good: string[] = [];
    let withoutMode = false,
      withoutMedian = false;
    for (const from of nums) {
      for (const to of integerRange(0, nums.at(-1)! + 1)) {
        if (from === to) continue;
        const sheet = nums.flatMap((x) => (x === from ? [x, to] : [x, x]));
        const only = modes(sheet).length === 1;
        // Count by rank, without using the author's partition into groups.
        const rank = (k: number) =>
          Math.min(
            ...sheet.filter((x) => sheet.filter((v) => v <= x).length >= k),
          );
        const ok = kept((rank(nums.length) + rank(nums.length + 1)) / 2);
        if (only && ok) good.push(`$(${from}, ${to})$`);
        if (!only && ok && !nums.includes(to)) withoutMode = true;
        if (only && !ok) withoutMedian = true;
      }
    }
    expect([withoutMode, withoutMedian]).toEqual([true, true]);
    expect(good.join(", ")).toBe(q.answer);
    expect(q.parameters).toEqual({
      values: nums,
      limit,
      relation: q.content.match(/이하|미만|이상|초과/)![0],
    });
  },
);

it.each(family("mode-totals").cases)(
  "중복을 허용해 모든 자료를 나열하고, 공동 최빈값으로 풀면 추가되는 답과 각 풀이의 예를 검증한다 %#",
  (q) => {
    const [n, lo, hi, mean, t] = (q.content.match(/\d+(?:\.\d+)?/g) ?? []).map(
      Number,
    );
    expect(q.parameters).toEqual({ n, lo, hi, mean, mode: t });
    const required = Math.round(mean * n);
    const good = new Set<number>(),
      tied = new Set<number>();
    const data = [lo, hi];
    function search(left: number, minimum: number) {
      const room = n - data.length;
      if (left < room * minimum || left > room * hi) return;
      if (!room) {
        const frequent = modes(data);
        if (frequent.includes(t))
          (frequent.length === 1 ? good : tied).add(
            sum(data.filter((x) => x !== t)),
          );
        return;
      }
      for (let next = minimum; next <= hi; next++) {
        data.push(next);
        search(left - next, next);
        data.pop();
      }
    }
    search(required - lo - hi, lo);
    expect([...good].sort(increasing)).toEqual(wholeNumbers(q.answer));
    expect([...tied].some((v) => !good.has(v))).toBe(true);
    const shown = new Set<number>();
    for (const step of q.steps) {
      const m =
        /^\$(\d+)\$[이가] \$(\d+)\$번 나오면.*실제로 \$([\d+]+)=(\d+)\$/.exec(
          step,
        );
      if (!m) continue;
      const rest = m[3].split("+").map(Number);
      const sample = rest.concat(
        Array<number>(Number(m[2])).fill(Number(m[1])),
      );
      expect([
        Math.min(...sample),
        Math.max(...sample),
        sample.length,
        sum(sample) / n,
      ]).toEqual([lo, hi, n, mean]);
      expect(modes(sample)).toEqual([t]);
      expect(rest).not.toContain(t);
      expect(sum(rest)).toBe(Number(m[4]));
      shown.add(sum(rest));
    }
    expect(shown).toEqual(good);
  },
);

it.each(family("rounded-share").cases)(
  "한 명씩 늘려 정확히 절반인 반올림 경계와 계급 밖의 도수까지 검증한다 %#",
  (q) => {
    const [f, tenths, p, d] = wholeNumbers(q.content.replace(/0\./, ""));
    const outside = q.content.includes("들지 않은");
    expect(q.parameters).toEqual({
      count: f,
      rounded: tenths / 10,
      num: p,
      den: d,
      outside,
    });
    const answers = new Set<number>();
    let half = false,
      excluded = false;
    for (let n = f; n <= 20 * f; n++) {
      const first = outside ? n - f : f;
      const low = (2 * tenths - 1) * n,
        high = (2 * tenths + 1) * n;
      const value = 20 * first;
      if ((value === low || value === high) && (n * p) % d === 0) half = true;
      if (value < low || value >= high) continue;
      if ((n * p) % d !== 0) excluded = true;
      for (let last = 0; last <= n - first; last++)
        if ((n - first - last) * d === p * n) answers.add(last);
    }
    expect([half, excluded]).toEqual([true, true]);
    expect([...answers].sort(increasing)).toEqual(wholeNumbers(q.answer));
  },
);

it.each(family("daily-shares").cases)(
  "반별 도수와 하루 전체의 비교를 다시 계산하고 표의 네 상대도수를 하나씩 바꾼다 %#",
  (q) => {
    const f = family("daily-shares");
    const [am, pm, size] = wholeNumbers(q.content);
    const fig = q.figureSpec!;
    const rows = fig.rows as string[][];
    const rates = rows.flatMap((row) => row.slice(1).map(Number));
    const relation = q.content.includes("더 큰") ? "큰" : "작은";
    expect(q.parameters).toEqual({ am, pm, size, rates, relation });
    const [r, s, u, v] = rates;
    const sign = relation === "큰" ? 1 : -1;
    expect(sign * (r - u)).toBeGreaterThan(0);
    expect(sign * (s - v)).toBeGreaterThan(0);
    const a = Math.round(am * r) + Math.round(pm * s);
    const valid: number[] = [],
      reverse: number[] = [];
    let equal = false;
    for (let m = 1; m < size; m++) {
      const x = Math.round(u * m),
        y = Math.round(v * (size - m));
      if (x / m !== u || y / (size - m) !== v) continue;
      const diff = sign * ((x + y) / size - a / (am + pm));
      if (!diff) equal = true;
      else if (diff > 0) valid.push(m);
      else reverse.push(m);
    }
    expect(equal).toBe(q.branch.includes("같은 인원"));
    expect(wholeNumbers(q.answer)).toEqual(valid);
    expect(reverse.length).toBeGreaterThan(0);
    const opposite = q.content.replace(
      "더 " + relation,
      "더 " + (sign > 0 ? "작은" : "큰"),
    );
    expect(wholeNumbers(f.solve(opposite, fig))).toEqual(reverse);
    for (const i of [0, 1])
      for (const j of [1, 2]) {
        const edit = (v: string) => {
          const table = structuredClone(rows);
          table[i][j] = v;
          return { ...fig, rows: table };
        };
        expect(() => f.solve(q.content, edit(""))).toThrow();
        witness(
          f,
          q,
          `표 ${i},${j}`,
          integerRange(1, 99).map((n) => [q.content, edit(String(n / 100))]),
        );
      }
  },
);

function leafRows(q: ReasoningCase) {
  const fig = q.figureSpec!;
  expect(fig).toMatchObject({
    headers: ["줄기", "잎"],
    align: ["center", "left"],
  });
  const rows = fig.rows as string[][];
  expect(q.parameters.leaves).toEqual(rows.map((row) => row[1]));
  expect(q.parameters.firstStem).toBe(Number(rows[0][0]));
  expect(Object.keys(q.parameters).sort()).toEqual(
    q.content.includes("점수 차")
      ? ["firstStem", "gap", "goal", "leaves", "rule"]
      : [
          ...(q.content.includes("더한 자료") ? ["add"] : []),
          "firstStem",
          "goal",
          "leaves",
          ...(q.content.includes("뺀 자료") ? ["remove"] : []),
        ],
  );
  return rows.map(([stem, digits], i) => {
    expect(Number(stem)).toBe(Number(rows[0][0]) + i);
    return digits.split(" ").map((x) => ({
      stem: Number(stem),
      digit: x === "□" ? null : Number(x),
    }));
  });
}

for (const name of ["score-gaps", "reversed-leaves"]) {
  const f = family(name);
  it.each(f.cases)(
    `${name}에서 보이는 잎을 하나씩 고친 반례와 훼손한 그림을 대조한다 %#`,
    (q) => {
      const rows = q.figureSpec!.rows as string[][];
      const edit = (i: number, j: number, token: string) => {
        const copy = structuredClone(rows);
        const values = copy[i][1].split(" ");
        values[j] = token;
        copy[i][1] = values.join(" ");
        return { ...q.figureSpec, rows: copy };
      };
      for (const [i, row] of leafRows(q).entries()) {
        const shifted = structuredClone(rows);
        shifted[i][0] = String((Number(shifted[i][0]) + 1) % 10);
        expect(() =>
          f.solve(q.content, { ...q.figureSpec, rows: shifted }),
        ).toThrow();
        for (const [j, { digit }] of row.entries()) {
          expect(() => f.solve(q.content, edit(i, j, "10"))).toThrow();
          expect(() =>
            f.solve(q.content, edit(i, j, digit === null ? "1" : "□")),
          ).toThrow();
          if (digit === null) continue;
          witness(
            f,
            q,
            `${i + 1}행 ${j + 1}번째 잎`,
            integerRange(0, 9).map((v) => [q.content, edit(i, j, String(v))]),
          );
        }
      }
    },
  );
}

it("같은 점수 차도 세는 대상과 요구한 결론이 서로 다르다", () => {
  const prompts = family("score-gaps").cases;
  // Hold the entire diagram AND the gap fixed. Only the counting rule varies.
  const max = prompts.filter((q) => q.parameters.goal === "max");
  const fixed = max.find((q) => q.parameters.rule === "pairs")!.figureSpec;
  expect(max).toHaveLength(4);
  const observed = Object.fromEntries(
    max.map((q) => {
      expect(wholeNumbers(q.content)).toEqual([4]);
      return [
        q.parameters.rule,
        wholeNumbers(family("score-gaps").solve(q.content, fixed)),
      ];
    }),
  );
  expect(observed).toEqual({
    pairs: [6, 41],
    participants: [8, 42],
    teams: [3, 41, 42],
    triples: [2, 41, 45],
  });
});
it.each(family("score-gaps").cases)(
  "모든 잎을 대입해 짝과 조를 직접 세고 가능한 배정을 전부 비교한다 %#",
  (q) => {
    const entries = leafRows(q).flat();
    const clues = wholeNumbers(q.content);
    const gap = clues[0],
      observed = clues.at(1);
    const rule = q.content.includes("한 쌍에만")
      ? "teams"
      : q.content.includes("상대가 한 명")
        ? "participants"
        : q.content.includes("한 조로")
          ? "triples"
          : "pairs";
    const goal = observed ?? (q.content.includes("가장 클") ? "max" : "all");
    expect(q.parameters).toMatchObject({ gap, goal, rule });
    const results = integerRange(0, 9).map((digit) => {
      const scores = entries.map((v) => v.stem * 10 + (v.digit ?? digit));
      const degree = scores.map(
        (x) => scores.filter((y) => Math.abs(x - y) === gap).length,
      );
      const links = scores.flatMap((x, i) =>
        scores.flatMap((y, j) => (x + gap === y ? [[i, j]] : [])),
      );
      // Independent: try all subsets of the eligible pairs and discard those
      // using a student more than once.
      let best = 0;
      for (let mask = 0; mask < 2 ** links.length; mask++) {
        const members = links.filter((_, i) => (mask >> i) & 1).flat();
        if (new Set(members).size === members.length)
          best = Math.max(best, members.length / 2);
      }
      const byRule = {
        pairs: sum(degree) / 2,
        participants: degree.filter(Boolean).length,
        teams: best,
        triples: links.reduce(
          (n, [, j]) => n + links.filter(([i]) => i === j).length,
          0,
        ),
      };
      return {
        count: byRule[rule],
        byRule,
        score: scores[entries.findIndex((e) => e.digit === null)],
        sorted: scores.every((v, i) => !i || scores[i - 1] <= v),
      };
    });
    function answer(rows: typeof results) {
      const scoresFor = (n: number) =>
        rows.filter((v) => v.count === n).map((v) => v.score);
      const counts = [...new Set(rows.map((v) => v.count))].sort(increasing);
      if (goal === "max") return [counts.at(-1)!, ...scoresFor(counts.at(-1)!)];
      if (goal === "all") return counts.flatMap((n) => [n, ...scoresFor(n)]);
      return scoresFor(goal);
    }
    const valid = results.filter((r) => r.sorted);
    expect(new Set(valid.map((v) => v.count)).size).toBeGreaterThan(1);
    expect(answer(valid)).toEqual(wholeNumbers(q.answer));
    expect(answer(results)).not.toEqual(answer(valid));
    for (const other of [
      "pairs",
      "participants",
      "teams",
      "triples",
    ] as const) {
      if (other === rule) continue;
      const different = answer(
        valid.map((v) => ({ ...v, count: v.byRule[other] })),
      );
      expect(different, other).not.toEqual(answer(valid));
      if (goal === "max")
        expect(different.slice(1), other).not.toEqual(answer(valid).slice(1));
    }
  },
);

it.each(family("reversed-leaves").cases)(
  "모든 숫자를 다섯 빈칸에 넣고 자료 조정·자리바꿈·잎 순서·최댓값 조건을 각각 뺀다 %#",
  (q) => {
    const printed = leafRows(q).flat();
    const present = printed.map((v) => 10 * v.stem + (v.digit ?? 0));
    const places = printed.flatMap((v, i) => (v.digit === null ? [i] : []));
    expect(places).toHaveLength(5);
    const [edit] = wholeNumbers(q.content);
    const add = q.content.includes("더한 자료") ? edit : 0;
    const remove = q.content.includes("뺀 자료") ? edit : 0;
    const goal = q.content.includes("서로 다른")
      ? "different"
      : q.content.includes("차가 최대")
        ? "extremes"
        : q.content.includes("가장 적을")
          ? "same"
          : "all";
    expect(q.parameters).toMatchObject({
      goal,
      ...(add ? { add } : {}),
      ...(remove ? { remove } : {}),
    });
    const correct: number[][] = [],
      relaxed: number[][] = [],
      noEdit: number[][] = [];
    const withoutReversal: number[][] = [];
    const counts = Array<number>(100).fill(0);
    const reverse = integerRange(0, 99).map(
      (v) => 10 * (v % 10) + Math.floor(v / 10),
    );
    const key = () => places.map((i) => present[i]).sort(increasing);
    for (let code = 0; code < 100000; code++) {
      let rest = code;
      for (const i of places) {
        present[i] = 10 * printed[i].stem + (rest % 10);
        rest = Math.floor(rest / 10);
      }
      counts.fill(0);
      let sorted = true;
      present.forEach((v, j) => {
        counts[v]++;
        if (j && present[j - 1] > v) sorted = false;
      });
      const ok = () => present.every((v) => counts[v] === counts[reverse[v]]);
      if (sorted && ok()) noEdit.push(key());
      if (add) counts[add]++;
      if (remove) {
        if (!places.some((i) => present[i] === remove)) continue;
        counts[remove]--;
      }
      if (!ok() || (add && counts[add] !== counts[reverse[add]])) {
        if (sorted) withoutReversal.push(key());
        continue;
      }
      relaxed.push(key());
      if (sorted) correct.push(key());
    }
    const value = (row: number[]) => {
      if (goal === "all") return 0;
      if (goal === "different") return new Set(row).size;
      if (goal === "extremes") return row.at(-1)! - row[0];
      return -row.filter((x) => reverse[x] === x).length;
    };
    const select = (data: number[][]) => {
      const scores = data.map(value);
      const maximum = Math.max(...scores);
      return [
        ...new Set(
          data
            .filter((_, i) => scores[i] === maximum)
            .map((xs) => `$(${xs.join(", ")})$`),
        ),
      ]
        .sort()
        .join(", ");
    };
    expect(select(correct)).toEqual(q.answer);
    if (goal !== "all")
      expect(new Set(correct.map(value)).size).toBeGreaterThan(1);
    if (edit) expect(select(noEdit)).not.toEqual(q.answer);
    expect(select(relaxed)).not.toEqual(q.answer);
    expect(withoutReversal.length).toBeGreaterThan(0);
    expect(select([...correct, ...withoutReversal])).not.toEqual(q.answer);
  },
);

const graphs = families.filter((f) =>
  ["histogram", "freqPolygon"].includes(String(f.cases[0].figureSpec?.kind)),
);
const graphValues = (q: ReasoningCase) => q.figureSpec!.values as number[];
const graphClasses = (q: ReasoningCase) => q.figureSpec!.classes as number[];

for (const f of graphs) {
  it.each(f.cases)(
    `${f.title}의 계급과 도수는 각각 답을 결정하는 지면 조건이다 %#`,
    (q) => {
      const fig = q.figureSpec!,
        classes = graphClasses(q);
      const width = classes[1] - classes[0];
      expect(q.parameters.width).toBe(width);
      const high = graphValues(q);
      const low = (fig.series2 as { values: number[] } | undefined)?.values;
      expect(q.parameters[low ? "upper" : "values"]).toEqual(high);
      if (low) {
        const [count, area] = wholeNumbers(q.content);
        expect(q.parameters).toEqual({
          width,
          upper: high,
          lower: low,
          count,
          group: q.content.includes("가 반의 실제") ? "가" : "나",
          area,
        });
      }
      for (const [i] of classes.entries()) {
        const corrupted = classes.slice();
        corrupted[i]++;
        expect(() =>
          f.solve(q.content, { ...fig, classes: corrupted }),
        ).toThrow();
      }
      witness(
        f,
        q,
        "계급의 크기",
        integerRange(1, 14).map((w) => [
          q.content,
          { ...fig, classes: classes.map((x) => (x / width) * w) },
        ]),
      );
      for (const row of low ? [high, low] : [high]) {
        const change = (i: number, v: number) => {
          const values = row.slice();
          values[i] = v;
          return {
            ...fig,
            ...(row === high
              ? { values }
              : { series2: { label: "작은 도수", values } }),
          };
        };
        for (const [i] of row.entries()) {
          for (const corrupt of [-1, 1.5, 13])
            expect(() => f.solve(q.content, change(i, corrupt))).toThrow();
          witness(
            f,
            q,
            `${i + 1}번째 위치의 ${row === high ? "실선" : "점선"}`,
            integerRange(1, 12).map((v) => [q.content, change(i, v)]),
          );
        }
      }
    },
  );
}

// Read the printed axis ticks, not the coordinates internal to the engine.
// A good JSON round trip alone cannot show that a bar or dot is legible.
it("strict SVG에서 두 축과 모든 직사각형·꺾은선을 역으로 읽어 자료를 복원한다", async () => {
  for (const f of graphs)
    for (const q of f.cases) {
      const fig = q.figureSpec!;
      const result = await renderFigureSpec(fig, { strict: true });
      if (!result.ok) throw Error(result.error);
      expect(result.droppedDimensions).toBeUndefined();
      const { svg } = result;
      expect(svg).toMatch(/viewBox="0 0 240 /);
      const labels = svgLabels(svg);
      const names = labels.map((l) => l.text);
      expect(names).toEqual(expect.arrayContaining(["(명)", "(분)"]));
      const ticks = labels.filter((l) => /^\d+$/.test(l.text));
      const xs = ticks
        .filter((l) => l.anchor === "middle")
        .sort((a, b) => a.x - b.x);
      const ys = ticks
        .filter((l) => l.anchor === "end")
        .sort((a, b) => b.y - a.y);
      expect(xs.map((l) => Number(l.text))).toEqual(graphClasses(q));
      expect(ys.map((l) => Number(l.text))).toEqual([0, 2, 4, 6, 8, 10, 12]);
      const delta = xs[1].x - xs[0].x;
      const one = (ys[0].y - ys[6].y) / 12;
      const height = (y: number) => (ys[0].y - y) / one;
      xs.forEach(({ x }, i) => expect(x).toBeCloseTo(xs[0].x + i * delta, 1));
      ys.forEach(({ y }, i) => expect(height(y)).toBeCloseTo(i * 2, 1));
      if (fig.kind === "histogram") {
        const bars = [...svg.matchAll(/<rect\b[^>]+>/g)]
          .map((m) => m[0])
          .filter((tag) => tag.includes('fill="#c5d4e8"'));
        expect(bars).toHaveLength(graphValues(q).length);
        bars.forEach((tag, i) => {
          const get = (key: string) =>
            Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
          expect(get("x")).toBeCloseTo(xs[i].x, 1);
          expect(get("x") + get("width")).toBeCloseTo(xs[i + 1].x, 1);
          expect(height(get("y"))).toBeCloseTo(graphValues(q)[i], 1);
          expect(height(get("y") + get("height"))).toBeCloseTo(0, 1);
        });
        continue;
      }
      const lines = [...svg.matchAll(/<polyline points="([^"]+)"[^>]*>/g)]
        .map((m) => ({
          dashed: m[0].includes("stroke-dasharray"),
          points: m[1].split(" ").map((p) => p.split(",").map(Number)),
        }))
        .filter((l) => l.points.length === xs.length + 1);
      const rows = [graphValues(q)];
      if (fig.series2) {
        expect(names).toEqual(expect.arrayContaining(["큰 도수", "작은 도수"]));
        rows.push((fig.series2 as { values: number[] }).values);
      }
      expect(lines).toHaveLength(rows.length);
      lines.forEach(({ points, dashed }, j) => {
        expect(dashed).toBe(j === 1);
        const expected = [0, ...rows[j], 0];
        points.forEach(([x, y], i) => {
          expect(x).toBeCloseTo(xs[0].x + (i - 0.5) * delta, 1);
          expect(height(y)).toBeCloseTo(expected[i], 1);
        });
      });
    }
}, 60000);

it.each(family("retained").cases)(
  "모든 도수 배열을 만들고 끝 조건, 엄격한 순서, 보존할 계급 또는 넓이 한도를 따로 적용한다 %#",
  (q) => {
    const values = graphValues(q),
      width = graphClasses(q)[1];
    const ends = q.content.includes("높이 차")
      ? "diff"
      : q.content.includes("높이의 합")
        ? "sum"
        : q.content.includes("배이다")
          ? "ratio"
          : "same";
    const nums = wholeNumbers(q.content);
    const k = ends === "same" ? 0 : nums.shift()!;
    const goal = q.content.includes("둘째 계급에")
      ? "second"
      : (nums.at(0) ?? "loss");
    expect(q.parameters).toEqual({
      width,
      values,
      ends,
      ...(k ? { k } : {}),
      goal,
    });
    type Row = { pos: number; loss: number; heights: number[] };
    const filtered: Row[] = [],
      relaxed: Row[] = [],
      weak: Row[] = [];
    const row: number[] = [];
    const n = sum(values);
    function enumerate(i: number, total: number) {
      if (i < 5) {
        for (let v = 0; v <= values[i]; v++) {
          row[i] = v;
          enumerate(i + 1, total + v);
        }
        return;
      }
      if (total === n) return;
      const big = Math.max(row[0], row[4]),
        small = Math.min(row[0], row[4]);
      const ok =
        ends === "ratio"
          ? small > 0 && big / small === k
          : ends === "sum"
            ? big + small === k
            : big - small === k;
      for (let peak = 1; peak <= 3; peak++) {
        if (
          !row.every(
            (v, i) => !i || (i <= peak ? v >= row[i - 1] : v <= row[i - 1]),
          )
        )
          continue;
        const strict = row.every((v, i) => !i || v !== row[i - 1]);
        const cand = {
          pos: peak + 1,
          loss: (n - total) * width,
          heights: row.slice(),
        };
        if (ok) weak.push(cand);
        if (strict) relaxed.push(cand);
        if (strict && ok) filtered.push(cand);
      }
    }
    enumerate(0, 0);
    function summarize(rows: Row[], ignoreGoal = false) {
      if (!ignoreGoal && typeof goal === "number") {
        return [2, 3, 4].flatMap((p) => {
          const least = rows
            .filter((r) => r.pos === p)
            .reduce((n, r) => Math.min(n, r.loss), Infinity);
          return least > goal ? [] : [p, least];
        });
      }
      const second = rows.reduce((n, r) => Math.max(n, r.heights[1]), 0);
      const eligible =
        !ignoreGoal && goal === "second"
          ? rows.filter((r) => r.heights[1] === second)
          : rows;
      const least = eligible.reduce((n, r) => Math.min(n, r.loss), Infinity);
      return [
        least,
        ...eligible
          .filter((r) => r.loss === least)
          .sort(
            (a, b) =>
              a.pos - b.pos ||
              a.heights[0] - b.heights[0] ||
              a.heights[4] - b.heights[4],
          )
          .flatMap((v) => v.heights),
      ];
    }
    const wanted = summarize(filtered);
    expect(wanted).toEqual(wholeNumbers(q.answer));
    expect(summarize(relaxed)).not.toEqual(wanted);
    expect(summarize(weak)).not.toEqual(wanted);
    if (goal === "second")
      expect(summarize(filtered, true)[0]).toBeLessThan(wanted[0]);
    if (typeof goal === "number")
      expect(
        filtered.some(
          (r) => !wanted.filter((_, i) => !(i % 2)).includes(r.pos),
        ),
      ).toBe(true);
    const compared = q.steps.filter((v) => v.startsWith("왼쪽에서"));
    expect(compared).toHaveLength(3);
    compared.forEach((text, i) => {
      const rows = filtered.filter((r) => r.pos === i + 2);
      if (!rows.length) {
        expect(text).toContain("불가능하다");
        return;
      }
      const least = rows.reduce((n, r) => Math.min(n, r.loss), Infinity);
      const shown = [...text.matchAll(/\(([\d, ]+)\)/g)]
        .map((m) => wholeNumbers(m[1]))
        .filter((v) => v.length === 5);
      expect(shown.sort()).toEqual(
        rows
          .filter((r) => r.loss === least)
          .map((r) => r.heights)
          .sort(),
      );
    });
  },
);

// Place one pupil at a time. The key contains the four occupied capacities,
// the number who moved, and whether the required one-way trip occurred.
// Bit j in a value means j of those pupils crossed the middle boundary.
function possibleMoves(
  counts: number[],
  target: number[],
  oneWay: boolean,
  adjacentOnly = true,
) {
  const base = Math.max(...target) + 1;
  const n = sum(counts);
  expect(n).toBeLessThan(31);
  expect(sum(target)).toBe(n);
  const powers = target.map((_, i) => base ** i);
  const firstGoesRight = counts[0] > target[0];
  let states = new Map([[0, 1]]);
  counts.forEach((people, from) => {
    for (let person = 0; person < people; person++) {
      const next = new Map<number, number>();
      for (const [key, mask] of states) {
        const occupancy = Math.floor(key / 64);
        for (let to = 0; to < 4; to++) {
          if (adjacentOnly && Math.abs(from - to) > 1) continue;
          if (Math.floor(occupancy / powers[to]) % base === target[to])
            continue;
          const firstBoundary = oneWay && from + to === 1;
          if (firstBoundary && (from === 0) !== firstGoesRight) continue;
          const moved = Number(from !== to),
            middle = Number(from < 2 !== to < 2);
          const index =
            (key + 64 * powers[to] + 2 * moved) | Number(firstBoundary);
          next.set(index, (next.get(index) ?? 0) | (mask << middle));
        }
      }
      states = next;
    }
  });
  const results = new Map<number, number[]>();
  for (const [key, mask] of states) {
    if (oneWay && !(key & 1)) continue;
    const moved = (key % 64) >> 1;
    if (moved)
      results.set(
        moved,
        integerRange(0, n).filter((v) => mask & (1 << v)),
      );
  }
  return results;
}

it.each(family("neighbors").cases)(
  "학생을 한 명씩 배정하여 이동 방향·총인원·가운데를 넘은 인원과 제한을 뺀 반례를 구한다 %#",
  (q) => {
    const values = graphValues(q),
      width = graphClasses(q)[1],
      n = sum(values);
    const numbers = wholeNumbers(q.content);
    const shape = q.content.includes("양 끝의")
      ? "ends"
      : q.content.includes("두 직사각형의 넓이의 합")
        ? "alternate"
        : q.content.includes("매번")
          ? "rise"
          : "same";
    const k = shape === "same" ? 0 : numbers.shift()!;
    const goal = q.content.includes("한 방향")
      ? "one"
      : (numbers.at(0) ?? "all");
    expect(q.parameters).toEqual({
      width,
      values,
      shape,
      ...(k ? { k } : {}),
      goal,
    });
    const increments =
      shape === "ends"
        ? [0, k, k, 0]
        : shape === "rise"
          ? [0, k, 2 * k, 3 * k]
          : [0, 0, 0, 0];
    const target =
      shape === "alternate"
        ? [1, k, 1, k].map((x) => (n * x) / (2 * k + 2))
        : increments.map((x) => (n - sum(increments)) / 4 + x);
    expect(target.every(Number.isInteger)).toBe(true);
    const moves = possibleMoves(values, target, goal === "one");
    function wanted(options: Map<number, number[]>) {
      if (typeof goal === "number") return options.get(goal) ?? [];
      return [...options.keys()]
        .map((m) => (goal === "one" ? n - m : m))
        .sort(increasing);
    }
    const answers = wanted(moves);
    expect(answers.length).toBeGreaterThanOrEqual(2);
    expect(wholeNumbers(q.answer)).toEqual([
      Math.max(...target) * width,
      ...answers,
    ]);
    expect(
      wanted(possibleMoves(values, target, goal === "one", false)),
    ).not.toEqual(answers);
    if (goal === "one")
      expect(wanted(possibleMoves(values, target, false))).not.toEqual(answers);
    if (typeof goal === "number")
      expect(new Set([...moves.values()].flat()).size).toBeGreaterThan(
        answers.length,
      );
    // When there are two relations, keep the numerical one exactly.
    // Only drop equality of the ends or equality of adjacent area sums.
    if (shape === "ends" || shape === "alternate") {
      const [a, b, c, d] = target;
      const alternatives = integerRange(1, n).flatMap((x) =>
        shape === "ends"
          ? [
              [a + x, b + x, c - x, d - x],
              [a - x, b - x, c + x, d + x],
            ]
          : [
              [a, b, c - x, d + x],
              [a, b, c + x, d - x],
            ],
      );
      expect(
        alternatives.some(
          (row) =>
            Math.min(...row) > 0 &&
            Math.max(...row) !== Math.max(...target) &&
            wanted(possibleMoves(values, row, goal === "one")).length > 0,
        ),
      ).toBe(true);
    }
    // Without the height condition one can move the required number to
    // neighboring classes but obtain a different maximum rectangle area.
    let different = false;
    for (const changed of typeof goal === "number"
      ? [goal]
      : integerRange(1, n))
      for (let start = 0; start < 4; start++) {
        let left = changed;
        const placed = values.slice();
        for (let j = 0; j < 4; j++) {
          const from = (start + j) % 4;
          const used = Math.min(values[from], left);
          placed[from] -= used;
          placed[from < 2 ? from + 1 : from - 1] += used;
          left -= used;
        }
        if (goal === "one" && placed[0] === values[0]) continue;
        if (!left && Math.max(...placed) !== Math.max(...target))
          different = true;
      }
    expect(different).toBe(true);

    const starts = q.steps.find((t) => t.includes("그대로 있는 학생"))!;
    const flows = [...starts.matchAll(/\$(\d+)-(\d+)-(\d+)=(\d+)\$명/g)].map(
      (m) => m.slice(1).map(Number),
    );
    expect(flows.map(([n]) => n)).toEqual(values);
    expect(flows[0][1]).toBe(0);
    expect(flows[3][2]).toBe(0);
    const minimum = Math.min(...moves.keys());
    expect(sum(flows.map(([, l, r]) => l + r))).toBe(minimum);
    const final = flows.map(
      ([, , , stays], i) =>
        stays + (flows[i - 1]?.[2] ?? 0) + (flows[i + 1]?.[1] ?? 0),
    );
    expect(final).toEqual(target);
    if (typeof goal === "number") {
      const trips = q.steps.filter((t) => t.includes("가운데를 넘은 학생은"));
      const center = trips.map((t) => {
        const [m] = wholeNumbers(t);
        const [l, r] = [
          ...t.matchAll(
            /왼쪽에서 \$(\d+)\$쌍, 오른쪽에서 \$\d+-\d+=(\d+)\$쌍/g,
          ),
        ][0]
          .slice(1)
          .map(Number);
        expect(minimum + 2 * (l + r + m)).toBe(goal);
        expect([l, l + m, m + r, r].every((v, i) => v <= flows[i][3])).toBe(
          true,
        );
        return flows[1][2] + flows[2][1] + 2 * m;
      });
      expect(center).toEqual(answers);
    } else {
      const [left, right, middle, total] = wholeNumbers(
        q.steps.find((t) => t.includes("학생이 겹치지 않는다"))!,
      );
      expect(total).toBe(left + middle + right);
      if (goal === "one") expect(left).toBe(0);
      expect(
        [left, left + middle, middle + right, right].every(
          (v, i) => flows[i][3] >= v,
        ),
      ).toBe(true);
      expect(integerRange(0, total).map((x) => minimum + 2 * x)).toEqual(
        [...moves.keys()].sort(increasing),
      );
    }
  },
);

// Interpolate the printed lines on a common subdivision. End differences
// are integral, so each isolated zero occurs at a subdivision point when the
// number of subdivisions is a multiple of the difference change.
const meetingRules = ["total", "edge", "flip", "up"] as const;
type MeetingRule = (typeof meetingRules)[number];
function actualMeetings(
  a: number[],
  b: number[],
  rule: MeetingRule,
  extend = true,
) {
  const first = extend ? [0, ...a, 0] : a,
    second = extend ? [0, ...b, 0] : b;
  let hits = 0;
  for (let i = 1; i < first.length; i++) {
    const start = first[i - 1] - second[i - 1];
    const end = first[i] - second[i];
    if (!start && !end) return Infinity;
    const steps = Math.max(1, Math.abs(end - start));
    const height = (j: number) => start * (steps - j) + end * j;
    for (let j = 0; j < steps; j++) {
      if (i === 1 && j === 0 && extend) continue;
      if (height(j) !== 0) continue;
      const before =
        j === 0 ? (i === 1 ? 0 : first[i - 2] - second[i - 2]) : height(j - 1);
      const after = height(j + 1);
      if (
        rule === "total" ||
        (rule === "edge" && j > 0) ||
        (rule === "flip" && before * after < 0) ||
        (rule === "up" && before < 0 && after > 0)
      )
        hits++;
    }
  }
  if (!extend && rule === "total" && first.at(-1) === second.at(-1)) hits++;
  return hits;
}

it.each(family("meetings").cases)(
  "두 선을 잘게 나누어 접점·방향·선분 겹침·넓이 제한을 구별하고 조건별 반례를 찾는다 %#",
  (q) => {
    const a = graphValues(q),
      edges = graphClasses(q);
    const [k] = wholeNumbers(q.content);
    const width = edges[1] - edges[0];
    const rule = q.content.includes("양 끝점을 제외")
      ? "total"
      : q.content.includes("이웃한 두 계급")
        ? "edge"
        : q.content.includes("위아래")
          ? "flip"
          : "up";
    const goal = q.content.includes("정확히")
      ? "exact"
      : q.content.includes("미만")
        ? "limit"
        : "peak";
    expect(q.parameters).toEqual({
      width,
      values: a,
      rule,
      goal,
      ...(k ? { k } : {}),
    });

    function solution(mode: MeetingRule, extend = true, limit = k) {
      const areas = new Map<number, number[]>();
      for (let h = 1; h <= 12; h++) {
        const b = Array<number>(5).fill(h);
        const hits = actualMeetings(a, b, mode, extend);
        const area = sum(b) * width;
        if (
          hits === Infinity ||
          hits === 0 ||
          (goal === "limit" && area >= limit)
        )
          continue;
        const grouped = areas.get(hits) ?? [];
        grouped.push(area);
        areas.set(hits, grouped);
      }
      if (!areas.size) return [];
      if (goal === "exact") return areas.get(k) ?? [];
      const counts = [...areas.keys()].sort(increasing);
      if (goal === "peak") {
        const peak = counts.at(-1)!;
        return [peak, ...areas.get(peak)!];
      }
      return counts.flatMap((n) => [n, Math.max(...areas.get(n)!)]);
    }
    const valid = solution(rule);
    expect(wholeNumbers(q.answer)).toEqual(valid);
    expect(solution(rule, false)).not.toEqual(valid);
    for (const other of meetingRules)
      if (other !== rule) expect(solution(other), other).not.toEqual(valid);
    if (goal === "limit") {
      expect(solution(rule, true, Infinity)).not.toEqual(valid);
      expect(valid.length).toBeGreaterThanOrEqual(4);
    }
    if (goal === "peak") expect(valid[0]).toBeGreaterThanOrEqual(2);

    // With unequal frequencies the same count can yield a new area, or
    // a new number of crossings can beat the old optimum.
    let unequal = false;
    for (let h = 1; h <= 12 && !unequal; h++)
      for (let j = 0; j < 5 && !unequal; j++)
        for (let v = 1; v <= 12; v++) {
          if (h === v) continue;
          const b = Array<number>(5).fill(h);
          b[j] = v;
          const count = actualMeetings(a, b, rule);
          if (!count || count === Infinity) continue;
          const area = sum(b) * width;
          if (goal === "limit") {
            const index = valid.findIndex((x, i) => i % 2 === 0 && x === count);
            if (area < k && (index === -1 || area > valid[index + 1]))
              unequal = true;
          } else if (
            goal === "exact"
              ? count === k && !valid.includes(area)
              : count > valid[0] ||
                (count === valid[0] && !valid.slice(1).includes(area))
          )
            unequal = true;
        }
    expect(unequal).toBe(true);
  },
);

it.each(family("mixed").cases)(
  "점의 소속을 모두 정해 양 끝까지 사다리꼴 넓이를 합하고 조건을 하나씩 뺀다 %#",
  (q) => {
    const f = family("mixed");
    const fig = q.figureSpec!;
    const edges = graphClasses(q),
      hi = graphValues(q);
    const series = fig.series2 as { label: string; values: number[] };
    const lo = series.values;
    const [k, area] = wholeNumbers(q.content);
    const first = q.content.includes("가 반의 실제");
    const correct: number[][] = [];
    let withoutCount = false,
      withoutArea = false;
    for (let mask = 0; mask < 32; mask++) {
      const winners = hi.map((_, i) => Boolean(mask & (1 << i)));
      const which = hi.map((x, i) => (winners[i] === first ? x : lo[i]));
      const marks = winners.flatMap((yes, i) =>
        yes ? [(edges[i] + edges[i + 1]) / 2] : [],
      );
      const ys = [0, ...which, 0],
        dx = edges[1] - edges[0];
      const twice = sum(ys.slice(1).map((y, i) => dx * (ys[i] + y)));
      if (twice === 2 * area && marks.length === k) correct.push(marks);
      if (twice === 2 * area && marks.length !== k) withoutCount = true;
      if (twice !== 2 * area && marks.length === k) withoutArea = true;
    }
    const answer = [...q.answer.matchAll(/\(([^)]+)\)/g)].map((m) =>
      wholeNumbers(m[1]),
    );
    expect(correct.sort()).toEqual(answer.sort());
    const examples = q.steps.filter((s) => s.includes("계급 번호가"));
    expect(examples).toHaveLength(correct.length);
    const shown = examples.map((text) => {
      const [numbers, a, b] = [...text.matchAll(/\(([^)]+)\)/g)].map((m) =>
        wholeNumbers(m[1]),
      );
      expect(a.map((v, i) => Math.max(v, b[i]))).toEqual(hi);
      expect(a.map((v, i) => Math.min(v, b[i]))).toEqual(lo);
      expect(sum(first ? a : b) * (edges[1] - edges[0])).toBe(area);
      expect(numbers).toEqual(a.flatMap((v, i) => (v > b[i] ? [i + 1] : [])));
      return numbers.map((i) => (edges[i - 1] + edges[i]) / 2);
    });
    expect(shown.sort()).toEqual(correct);
    expect(withoutCount).toBe(true);
    expect(withoutArea).toBe(true);
    const exchange = q.content.replace(
      /[가나] 반의 실제/,
      (first ? "나" : "가") + " 반의 실제",
    );
    witness(f, q, "넓이가 주어진 반", [[exchange, fig]]);
    for (const corrupted of [
      { ...fig, label: "작은 도수" },
      { ...fig, series2: { ...series, label: "큰 도수" } },
      { ...fig, series2: { ...series, values: lo.slice(1) } },
      { ...fig, series2: { ...series, values: hi } },
      { ...fig, series2: { ...series, hidden: [1] } },
    ])
      expect(() => f.solve(q.content, corrupted)).toThrow();
  },
);

// The coordinator registers new families separately. Include that work even
// in a branch where the public collections do not yet import either module.
const existing: ReasoningFamily[] = [
  ...Object.values(lower).flat(),
  ...Object.values(upper).flat(),
  ...Object.values(middle12).flat(),
  ...Object.values(middle3).flat(),
  ...g5PartsFamilies,
].filter((f) => !f.id.startsWith(prefix));
const shape = (text: string) =>
  text
    .replace(/\d+(?:\.\d+)?/g, "#")
    .replace(/\$(?:이|가|은|는|과|와|을|를|으로|로)(?![가-힣])/g, "$")
    .replace(/[\s$]/g, "");

it.each(["score-gaps", "reversed-leaves", "retained", "neighbors", "meetings"])(
  "%s 유형은 수치와 그림을 지워도 발문이 모두 다르고 조건과 목표의 모든 조합을 다룬다",
  (name) => {
    const f = family(name);
    const statements = f.cases.map((q) => shape(q.content));
    expect(new Set(statements).size).toBe(f.cases.length);
    const conditions = new Set<string>(),
      goals = new Set<string>(),
      combinations = new Set<string>();
    for (const { parameters: p } of f.cases) {
      const rule = String(
        p.rule ??
          p.ends ??
          p.shape ??
          (p.add ? "add" : p.remove ? "remove" : "unchanged"),
      );
      const goal = typeof p.goal === "number" ? "prescribed" : String(p.goal);
      conditions.add(rule);
      goals.add(goal);
      combinations.add(rule + "/" + goal);
    }
    expect([conditions.size, goals.size].sort()).toEqual([3, 4]);
    expect(combinations.size).toBe(12);
  },
);

it("Reach를 포함한 기존 전체 목록 및 다른 차시와 숫자를 지운 발문·풀이·유형명이 겹치지 않는다", () => {
  const seen = new Map<string, string>();
  const keys = (f: ReasoningFamily) =>
    new Set([
      shape(f.title),
      shape(f.insight),
      ...f.cases.flatMap((q) => [shape(q.content), shape(q.steps.join(""))]),
    ]);
  for (const f of existing) for (const key of keys(f)) seen.set(key, f.id);
  expect(families).toHaveLength(10);
  for (const f of families) {
    const items = keys(f);
    for (const key of items) {
      expect(seen.get(key), f.id).toBeUndefined();
      seen.set(key, f.id);
    }
  }
});

// Index every printed prompt, including the common bank. Before registration
// the public suite alone cannot detect collisions with these local cases.
it("공통 유한 영역 전체에서 각 중1 통계 발문은 그림을 빼고도 정확히 한 번 나온다", () => {
  const authors = new Map([...existing, ...families].map((f) => [f.id, f]));
  const normalized = (q: ReasoningCase) => q.content.replace(/[\s$]/g, "");
  const occurrences = new Map<string, string[]>();
  for (const f of authors.values())
    for (const q of f.cases) {
      const key = normalized(q);
      const ids = occurrences.get(key) ?? [];
      ids.push(f.id);
      occurrences.set(key, ids);
    }
  for (const f of families)
    for (const q of f.cases) {
      expect(occurrences.get(normalized(q)), q.content).toEqual([f.id]);
    }
});
