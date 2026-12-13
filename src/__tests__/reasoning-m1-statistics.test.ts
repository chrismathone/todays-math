import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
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
        expect(draft.rubric?.totalPoints).toBe(2 * q.methods.length + 1);
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].scoring.partial[0].condition = "답만 썼다.";
        for (const edit of [
          { content: draft.content.slice(1) },
          { answer: "변조" },
          { solution: draft.solution.replace(q.steps[0], "") },
          { parameters: { ...draft.parameters, hiddenAnswer: q.answer } },
          { figureSpec: draft.figureSpec ? null : {} },
          { rubric },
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
      ? ["firstStem", "gap", "leaves"]
      : ["firstStem", "leaves"],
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

it.each(family("score-gaps").cases)(
  "한 자리 숫자를 전부 채우고 모든 학생의 짝을 양쪽에서 센다 %#",
  (q) => {
    const entries = leafRows(q).flat();
    const [gap] = wholeNumbers(q.content);
    expect(q.parameters.gap).toEqual(gap);
    const trials = integerRange(0, 9).map((v) => {
      const sheet = entries.map(({ stem, digit }) => stem * 10 + (digit ?? v));
      const count =
        sum(
          sheet.map((x) => sheet.filter((y) => Math.abs(x - y) === gap).length),
        ) / 2;
      const sorted = sheet.every((x, i) => i === 0 || x >= sheet[i - 1]);
      return {
        value: sheet[entries.findIndex((x) => x.digit === null)],
        count,
        sorted,
      };
    });
    function best(ignoreOrder: boolean) {
      const allowed = trials.filter((s) => ignoreOrder || s.sorted);
      const high = Math.max(...allowed.map((t) => t.count));
      return [
        high,
        ...allowed.filter((t) => t.count === high).map((t) => t.value),
      ];
    }
    expect(best(false)).toEqual(wholeNumbers(q.answer));
    expect(best(true)).not.toEqual(best(false));
    // Without reusing students no more than half the roster can form pairs.
    expect(best(false)[0]).toBeGreaterThan(Math.floor(entries.length / 2));
  },
);

it.each(family("reversed-leaves").cases)(
  "모든 숫자를 다섯 빈칸에 넣어 순서와 뒤집은 횟수가 동시에 맞는 자료만 얻는다 %#",
  (q) => {
    const printed = leafRows(q).flat();
    const present = printed.map(({ stem, digit }) => 10 * stem + (digit ?? 0));
    const places = printed.flatMap(({ digit }, i) =>
      digit === null ? [i] : [],
    );
    expect(places).toHaveLength(5);
    const correct: string[] = [],
      relaxed = new Set<string>();
    let withoutReversal = false;
    // Includes leaves 0 and every digit outside the three shown stems.
    const counts = Array<number>(100).fill(0);
    const reverse = integerRange(0, 99).map(
      (x) => 10 * (x % 10) + Math.floor(x / 10),
    );
    for (let code = 0; code < 100000; code++) {
      let rest = code;
      for (const i of places) {
        present[i] = 10 * printed[i].stem + (rest % 10);
        rest = Math.floor(rest / 10);
      }
      counts.fill(0);
      let sorted = true;
      for (let j = 0; j < present.length; j++) {
        counts[present[j]]++;
        if (j > 0 && present[j] < present[j - 1]) sorted = false;
      }
      if (present.some((n) => counts[n] !== counts[reverse[n]])) {
        if (sorted) withoutReversal = true;
        continue;
      }
      const key = `$(${places
        .map((i) => present[i])
        .sort(increasing)
        .join(", ")})$`;
      if (sorted) correct.push(key);
      relaxed.add(key);
    }
    expect(correct.sort().join(", ")).toBe(q.answer);
    expect(relaxed.size).toBeGreaterThan(correct.length);
    expect(withoutReversal).toBe(true);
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
      } else if (fig.kind === "freqPolygon") {
        expect(q.parameters).toEqual({
          width,
          values: high,
          meetings: wholeNumbers(q.content)[0],
        });
      } else expect(q.parameters).toEqual({ width, values: high });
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
  "기록을 남기는 모든 방법과 양 끝·높이 조건을 각각 푼 반례를 조사한다 %#",
  (q) => {
    const values = graphValues(q),
      w = graphClasses(q)[1];
    let best = -1,
      withoutEnds = -1,
      allowEqual = -1;
    const optimal: number[][] = [];
    const byPeak = new Map<number, number[]>();
    const row: number[] = [];
    function enumerate(i: number, n: number) {
      if (i < 5) {
        for (let v = 0; v <= values[i]; v++) {
          row[i] = v;
          enumerate(i + 1, n + v);
        }
        return;
      }
      if (n === sum(values)) return;
      const peak = row.indexOf(Math.max(...row));
      const strict =
        peak > 0 &&
        peak < 4 &&
        row.every(
          (v, i) => !i || (i <= peak ? v > row[i - 1] : v < row[i - 1]),
        );
      if (strict) withoutEnds = Math.max(withoutEnds, n);
      if (row[0] !== row[4]) return;
      if (
        [1, 2, 3].some((p) =>
          row.every(
            (v, i) => !i || (i <= p ? v >= row[i - 1] : v <= row[i - 1]),
          ),
        )
      )
        allowEqual = Math.max(allowEqual, n);
      if (!strict) return;
      const previous = byPeak.get(peak);
      if (!previous || sum(previous) < n) byPeak.set(peak, row.slice());
      if (n < best) return;
      if (n > best) {
        best = n;
        optimal.length = 0;
      }
      optimal.push(row.slice());
    }
    enumerate(0, 0);
    // Each candidate in the exposition must attain its own upper bound,
    // even when another peak eventually gives a better solution.
    const compared = q.steps.filter((text) => text.startsWith("왼쪽에서"));
    expect(compared).toHaveLength(3);
    compared.forEach((text, i) => {
      const peak = i + 1;
      expect(wholeNumbers(text)[0]).toBe(peak + 1);
      const optimum = byPeak.get(peak);
      if (optimum)
        expect(wholeNumbers(text.match(/\(([^)]+)\)/)![1])).toEqual(optimum);
      else expect(text).toContain("불가능하다");
    });
    expect(withoutEnds).toBeGreaterThan(best);
    expect(allowEqual).toBeGreaterThan(best);
    expect(wholeNumbers(q.answer)[0]).toBe((sum(values) - best) * w);
    expect(
      [...q.answer.matchAll(/\(([^)]+)\)/g)]
        .map((m) => wholeNumbers(m[1]))
        .sort(),
    ).toEqual(optimal.sort());
  },
);

// Place individual students one by one. The key records four destination
// tallies in base (capacity + 1), bit k records whether k students moved.
function possibleMoves(counts: number[], adjacentOnly: boolean) {
  const cap = sum(counts) / 4,
    base = cap + 1;
  expect(cap).toBe(Math.floor(cap));
  expect(sum(counts)).toBeLessThan(31);
  let states = new Map([[0, 1]]);
  counts.forEach((n, from) => {
    for (let person = 0; person < n; person++) {
      const next = new Map<number, number>();
      for (const [key, mask] of states) {
        for (let to = 0; to < 4; to++) {
          if (adjacentOnly && Math.abs(from - to) > 1) continue;
          if (Math.floor(key / base ** to) % base === cap) continue;
          const index = key + base ** to;
          next.set(
            index,
            (next.get(index) ?? 0) | (mask << Number(to !== from)),
          );
        }
      }
      states = next;
    }
  });
  const mask = states.get(base ** 4 - 1) ?? 0;
  return integerRange(1, sum(counts)).filter((k) => mask & (1 << k));
}
it.each(family("neighbors").cases)(
  "학생을 한 명씩 배정하여 가능한 모든 인원과 한 계급 제한의 반례를 센다 %#",
  (q) => {
    const values = graphValues(q);
    const moves = possibleMoves(values, true);
    expect(wholeNumbers(q.answer)).toEqual([
      (sum(values) * graphClasses(q)[1]) / 4,
      ...moves,
    ]);
    expect(possibleMoves(values, false).some((k) => !moves.includes(k))).toBe(
      true,
    );
    // Without equal areas, moving one student from the first class suffices.
    expect(values[0]).toBeGreaterThan(0);
    expect(moves).not.toContain(1);
    const starts = q.steps.find((t) => t.includes("그대로 있는 학생"))!;
    const flows = [...starts.matchAll(/\$(\d+)-(\d+)-(\d+)=(\d+)\$명/g)].map(
      (m) => m.slice(1).map(Number),
    );
    expect(flows.map(([n]) => n)).toEqual(values);
    expect(flows[0][1]).toBe(0);
    expect(flows[3][2]).toBe(0);
    expect(sum(flows.map(([, l, r]) => l + r))).toBe(moves[0]);
    const final = flows.map(
      ([, , , stays], i) =>
        stays + (flows[i - 1]?.[2] ?? 0) + (flows[i + 1]?.[1] ?? 0),
    );
    expect(final).toEqual(Array<number>(4).fill(sum(values) / 4));
    const [left, right, middle, total] = wholeNumbers(
      q.steps.find((t) => t.includes("학생이 겹치지 않는다"))!,
    );
    expect(total).toBe(left + middle + right);
    const needs = [left, left + middle, middle + right, right];
    expect(needs.every((v, i) => flows[i][3] >= v)).toBe(true);
    expect(integerRange(0, total).map((x) => moves[0] + 2 * x)).toEqual(moves);
  },
);

// Interpolate the printed lines on a common subdivision. End differences
// are integral, so each isolated zero occurs at a subdivision point when the
// number of subdivisions is a multiple of the difference change.
function actualMeetings(a: number[], b: number[], extend = true) {
  const first = extend ? [0, ...a, 0] : a,
    second = extend ? [0, ...b, 0] : b;
  let hits = 0;
  for (let i = 1; i < first.length; i++) {
    const start = first[i - 1] - second[i - 1];
    const end = first[i] - second[i];
    if (!start && !end) return Infinity;
    const steps = Math.max(1, Math.abs(end - start));
    for (let j = 0; j < steps; j++) {
      if (i === 1 && j === 0 && extend) continue;
      if (start * (steps - j) + end * j === 0) hits++;
    }
  }
  if (!extend && first.at(-1) === second.at(-1)) hits++;
  return hits;
}

it.each(family("meetings").cases)(
  "모든 정수 높이에서 두 꺾은선을 잘게 나누어 접점과 겹침을 구분한다 %#",
  (q) => {
    const a = graphValues(q),
      edges = graphClasses(q);
    const [k] = wholeNumbers(q.content);
    const valid: number[] = [],
      shortened: number[] = [];
    const width = edges[1] - edges[0];
    let unequal = false;
    for (let h = 1; h <= 12; h++) {
      const b = Array<number>(5).fill(h);
      if (actualMeetings(a, b) === k) valid.push(width * sum(b));
      if (actualMeetings(a, b, false) === k) shortened.push(width * sum(b));
      for (let j = 0; j < 5; j++) {
        const altered = b.slice();
        altered[j] = h === 12 ? 11 : h + 1;
        if (actualMeetings(a, altered) === k) unequal = true;
      }
    }
    expect(valid).toEqual(wholeNumbers(q.answer));
    expect(shortened).not.toEqual(valid);
    // Five equal heights always give an area divisible by five widths.
    // Changing one by one gives an area that no uniform graph can have.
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

it("Reach를 포함한 기존 전체 목록 및 다른 차시와 숫자를 지운 발문·풀이·유형명이 겹치지 않는다", () => {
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
      .replace(/\s/g, "");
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
