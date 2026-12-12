import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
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
  for (const num of ["01", "06"]) {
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
        f.cases.map((q) => [q.content, q.figureSpec]),
        f.cases.map((q) => q.methods),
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
            ...integerRange(1, 99),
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
