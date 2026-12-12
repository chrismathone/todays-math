import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  conceptsUsed,
  josaFaults,
  negativeSigns,
} from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import * as lower from "@/lib/examStudy/families/reasoning/elementary34";
import * as upper from "@/lib/examStudy/families/reasoning/elementary56";
import * as middle12 from "@/lib/examStudy/families/reasoning/middle12";
import * as middle3 from "@/lib/examStudy/families/reasoning/middle3";
import { g4ReachFamilies } from "@/lib/examStudy/families/reasoning/g4Reach";
import {
  g5PartsAnchors as anchors,
  g5PartsFamilies as families,
} from "@/lib/examStudy/families/reasoning/g5Parts";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { chainHolds, parseChain, fr } from "./helpers/highIneq";
import { mathsIn } from "./helpers/texFloat";

const byName = (name: string) =>
  families.find((f) => f.id === `reasoning-g5-parts-${name}`)!;
const integers = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const through = (n: number) => Array.from({ length: n + 1 }, (_, i) => i);
const tuples = (rows: number[][]) =>
  rows.map((row) => `$(${row.join(", ")})$`).join(", ");
const shape = (s: string) =>
  s
    .replace(/\d+(?:\.\d+)?/g, "#")
    .replace(/\$(?:이|가|은|는|과|와|을|를|으로|로)(?![가-힣])/g, "$")
    .replace(/\s/g, "");
const terms: Record<string, string> = {
  "e5-2-2-4-c1": "대분수의 곱셈",
  "e5-2-2-4-c2": "세 분수의 곱셈",
  "e5-2-2-3-c2": "(진분수)$\\times$(진분수)",
  "e5-2-2-2-c1": "(자연수)$\\times$(진분수)",
  "e5-2-2-2-c2": "(자연수)$\\times$(대분수)",
  "e5-2-2-1-c1": "(진분수)$\\times$(자연수)",
  "e5-2-2-1-c2": "(대분수)$\\times$(자연수)",
  "e5-1-5-2-c1": "대분수의 부분끼리 더하기",
  "e5-1-5-2-c2": "분수 부분의 받아올림",
  "e5-1-5-4-c2": "자연수 $1$ 받아내리기",
  "e5-1-4-1-c1": "크기가 같은 분수",
  "e5-1-4-1-c2": "같은 수로 나누어 크기가 같은 분수 만들기",
  "e5-1-4-1-c3": "같은 크기를 나타내는 분수",
  "e5-1-5-1-c1": "받아올림이 없는 진분수의 덧셈",
  "e5-1-5-1-c2": "분수 덧셈의 단위 맞추기",
};
it("실제 교재 차시마다 한 개념을 공유하는 서로 다른 두 난도를 연결한다", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e5.json", "utf8"),
  ) as {
    concepts: { id: string; section: string; term: string }[];
  };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e5.json", "utf8"),
  ) as {
    grade: string;
    sectionKey: string;
    title: string;
    conceptIds: string[];
  }[];
  const previous = [
    ...Object.values(lower).flat(),
    ...Object.values(upper).flat(),
    ...Object.values(middle12).flat(),
    ...Object.values(middle3).flat(),
    ...g4ReachFamilies,
  ].filter((f) => !f.id.startsWith("reasoning-g5-parts-"));
  const issued = new Set(
    previous.flatMap((f) => f.cases.map((q) => shape(q.content))),
  );
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect(new Set(Object.values(anchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  const sections = new Set(Object.keys(terms).map((k) => k.split("-c")[0]));
  expect(sections).toEqual(
    new Set([
      "e5-1-4-1",
      "e5-1-5-1",
      "e5-1-5-2",
      "e5-1-5-4",
      "e5-2-2-1",
      "e5-2-2-2",
      "e5-2-2-3",
      "e5-2-2-4",
    ]),
  );
  expect(families).toHaveLength(2 * sections.size);
  expect(new Set(families.map((f) => f.section)).size).toBe(sections.size);
  for (const key of sections) {
    const pair = families.filter((f) =>
      anchors[f.id].some((id) => id.startsWith(key + "-c")),
    );
    expect(pair).toHaveLength(2);
    expect(pair.map((f) => f.difficulty).sort()).toEqual(["심화상", "심화중"]);
    expect(
      anchors[pair[0].id].some((id) => anchors[pair[1].id].includes(id)),
    ).toBe(true);
    expect(pair[0].insight).not.toBe(pair[1].insight);
  }
  for (const f of families) {
    expect(f.grade).toBe("초5");
    expect(f.id).toMatch(/^reasoning-g5-parts-[a-z]+(?:-[a-z]+)*$/);
    expect(previous.some((old) => old.title === f.title)).toBe(false);
    const ids = anchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const c = concepts.find((c) => c.id === id)!;
      expect(c.term).toBe(terms[id]);
      expect(c.section.split("::").at(-1)).toBe(f.section);
      const book = lessons.find((l) => l.sectionKey === c.section)!;
      expect(book.title).toBe(f.section);
      expect(book.grade).toBe(f.grade);
      expect(book.conceptIds).toContain(id);
    }
    const rows = f.cases.map((q) => shape(q.content));
    for (const row of rows) expect(issued.has(row), f.title).toBe(false);
    for (const row of rows) issued.add(row);
  }
});

// The existing exact parser treats juxtaposition as multiplication. Read the
// elementary mixed-number notation explicitly and admit only natural divisors.
function arithmetic(tex: string) {
  const normalized = tex
    .replace(/\\,?\\mathrm\{[a-zA-Z]+\}/g, "")
    .replace(/(\d+)\\frac\{(\d+)\}\{(\d+)\}/g, (_, w, n, d) => {
      if (!(+w > 0 && +n > 0 && +n < +d)) throw Error("대분수 오류 " + tex);
      return `(${w}+\\frac{${n}}{${d}})`;
    })
    .replace(/\\div([1-9]\d*)/g, "\\times\\frac{1}{$1}");
  if (normalized.includes("\\div")) throw Error("나눗셈 오류 " + tex);
  if (!/[=<>]/.test(normalized)) return 0;
  const chain = parseChain(normalized);
  if (!chain || !chainHolds(chain, {}))
    throw Error("등호 또는 부등호 오류 " + tex);
  return chain.rels.length;
}
it("답이 같아도 중간 분수, 부등호, 대분수 또는 나눗셈이 틀리면 검출한다", () => {
  expect(arithmetic("1\\frac{1}{2}+\\frac{1}{2}=2<3")).toBe(2);
  for (const tex of [
    "2+1=4=3",
    "\\frac{2}{3}<\\frac{4}{6}",
    "1\\frac{7}{4}=2\\frac{3}{4}",
    "3\\div\\frac{1}{2}=6",
  ])
    expect(() => arithmetic(tex)).toThrow();
});

for (const author of families) {
  describe(author.id, () => {
    const cases = author.cases;
    it("조건과 채점 근거를 개별화하고 순환 경계에서도 답과 갈래가 겹치지 않는다", () => {
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const field of [
        "parameters",
        "content",
        "steps",
        "methods",
      ] as const)
        expect(
          new Set(cases.map((q) => stableStringify(q[field]))).size,
          field,
        ).toBe(cases.length);
      for (const key of ["full", "partial", "alternative", "error"] as const)
        expect(
          new Set(cases.map((q) => q.methods.map((m) => m[key]).join("\n")))
            .size,
          key,
        ).toBe(cases.length);
      for (const key of ["branch", "answer"] as const) {
        const values = cases.map((q) => q[key]);
        expect(new Set(values).size).toBeGreaterThanOrEqual(2);
        for (const value of new Set(values))
          expect(values.filter((v) => v === value).length).toBeLessThanOrEqual(
            cases.length / 2,
          );
      }
      const family = createReasoningFamily(author);
      const cycle = cases.map((_, i) => family.generate(-13, i));
      const branch = (s: string) => cases.find((q) => q.content === s)!.branch;
      expect(new Set(cycle.map((d) => d.content))).toEqual(
        new Set(cases.map((q) => q.content)),
      );
      for (const [i, draft] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(branch(draft.content)).not.toBe(branch(next.content));
        expect(draft.answer).not.toBe(next.answer);
        expect(verifyDraft(family, draft).valid).toBe(true);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("부분점수가 없습니다.");
        rubric.criteria[0].scoring.partial[0].condition = "결론만 썼다.";
        for (const damage of [
          { content: next.content },
          { parameters: next.parameters },
          { answer: next.answer },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { rubric },
          { figureSpec: {} },
          { difficulty: "응용" as const },
        ])
          expect(family.verify({ ...draft, ...damage }).valid).toBe(false);
      }
    });
    it.each(cases)(
      "지면 원문·교정본, 엄격한 수식·조사, 풀이 전개, 훼손 검사 %#",
      (q) => {
        expect(author.solve(q.content)).toBe(q.answer);
        const report = proofreadReasoningCase(author, q);
        const { changes, corrected, insight } = report;
        if ("numericLinks" in report)
          expect(report.numericLinks).toBeGreaterThanOrEqual(8);
        expect(author.solve(corrected.content)).toBe(corrected.answer);
        expect(changes).toEqual([]);
        expect(corrected).toEqual(q);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.steps.join("\n")).not.toMatch(
          /[?？]|하자\.|보자\.|봅시다|[가-힣]요\.|니다\.|단계/,
        );

        expect(
          q.content.replace(/\$[^$]*\$/g, "수").length,
        ).toBeLessThanOrEqual(230);
        expect(q.content).not.toMatch(
          /통분|약분|분모를 같게|받아올림|받아내림/,
        );
        for (const m of q.methods)
          expect(new Set(Object.values(m)).size).toBe(4);
        const text = [
          author.title,
          insight,
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap(Object.values),
        ].join("\n");
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(negativeSigns(text)).toEqual([]);
        expect(text.replace(/\$[^$\n]+\$/g, "")).not.toMatch(/[a-zA-Z$]/);
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|\$\$|방정식|문자식|비례|비율|분수의 나눗셈|소수의 나눗셈|좌표|\\square|\\sqrt|\\cdot|\\le|\\ge|\d+\.\d+/,
        );
        expect(conceptsUsed(text)).not.toContain("분수의나눗셈");
        const relations = mathsIn(text).reduce(
          (s, tex) => s + arithmetic(tex),
          0,
        );
        expect(relations).toBeGreaterThanOrEqual(8);
        expect(() => author.solve(q.content, {})).toThrow();
        for (const bad of ["", "-1", "0", "0001", "99999999", "□"])
          expect(() => author.solve(q.content.replace(/\d+/, bad))).toThrow();
        for (const edited of [
          q.content + "\n",
          q.content.slice(1),
          q.content + " 단, 하나는 제외한다.",
          q.content.split("\n\n")[0],
        ])
          expect(() => author.solve(edited)).toThrow();
        for (const token of mathsIn(q.content))
          expect(() =>
            author.solve(q.content.replace(`$${token}$`, "")),
          ).toThrow();
      },
    );
  });
}

// Change exactly one printed measurement and require a different *valid*
// conclusion. A parser exception or an infeasible variant is not a witness.
function varyEach(
  data: number[],
  max: number,
  answer: (row: number[]) => string | undefined,
) {
  const original = answer(data);
  expect(original).toBeTruthy();
  for (const i of data.keys()) {
    const found = through(max).some((alt) => {
      if (alt === data[i] || alt === 0) return false;
      const changed = answer(data.map((x, k) => (i === k ? alt : x)));
      return !!changed && changed !== original;
    });
    expect(found, `${data.join(",")} / ${i}`).toBe(true);
  }
}
const fractionString = (n: number, d: number) => {
  const p = fr(n, d),
    w = Math.floor(p.n / p.d);
  return p.d === 1 ? String(w) : `${w || ""}\\frac{${p.n % p.d}}{${p.d}}`;
};

function flocks([total, black, left, came]: number[]) {
  if (black >= total || left >= total) return;
  const final = total - left + came,
    rows: number[][] = [];
  for (const count of through(final)) {
    if (
      fr(count, final).n !== fr(black, total).n ||
      fr(count, final).d !== fr(black, total).d
    )
      continue;
    // Count the departing white sheep instead of either requested number.
    for (const whites of through(Math.min(left, total - black)).reverse()) {
      const blacks = left - whites;
      if (blacks > black) continue;
      const inBlack = count - (black - blacks);
      if (0 <= inBlack && inBlack <= came) rows.push([blacks, came - inBlack]);
    }
  }
  return tuples(rows);
}
it.each(byName("pasture").cases)(
  "두 색의 가능한 이동을 전수 조사하고 네 마릿수를 한 가지씩 바꾼다 %#",
  (q) => {
    const values = integers(q.content),
      [total, black, left, came] = values;
    expect(q.parameters).toEqual({ total, black, left, came });
    expect(flocks(values)).toBe(q.answer);
    varyEach(values, 64, flocks);
    expect(q.branch === "resident-colours").toBe(total - left < came);
    const pairs = mathsIn(q.answer).map(integers);
    expect(pairs.length).toBe(Math.min(total - left, came) + 1);
    for (const [gone, fresh] of pairs) {
      const present = black - gone;
      const newBlack = came - fresh;
      expect(
        [present, total - left - present, newBlack, fresh].every((x) => x >= 0),
      ).toBe(true);
      expect((present + newBlack) * total).toBe(black * (total - left + came));
      // Replacing one new white by black (or vice versa) keeps both group
      // sizes and the departure feasible but breaks the equal-fraction clue.
      const wrong = fresh ? fresh - 1 : fresh + 1;
      expect((present + came - wrong) * total).not.toBe(
        black * (total - left + came),
      );
    }
    expect(() =>
      byName("pasture").solve(
        q.content.replace("크기가 같다", "크기가 다르다"),
      ),
    ).toThrow();
  },
);

function displays([a, b, c, x, y, z]: number[]) {
  if (a < x || b < y || c < z) return;
  const hits: number[][] = [];
  let best = Infinity;
  for (let p = 0; p <= a; p++)
    for (let r = 0; r <= b; r++) {
      if (p * b !== r * a) continue;
      for (let t = 0; t <= c; t++) {
        if (r * c !== t * b) continue;
        const kept = Math.min(p, x) + Math.min(r, y) + Math.min(t, z);
        const moves = x + y + z - kept + (p + r + t - kept);
        if (moves < best) {
          hits.length = 0;
          best = moves;
        }
        if (moves === best) hits.push([p, r, t]);
      }
    }
  return `최소 $${best}$번, 마지막에 불이 켜진 칸 수 ${tuples(hits)}`;
}
it.each(byName("panorama").cases)(
  "전체 칸·켠 칸 여섯 조건을 따로 바꾸고 세 줄의 모든 길이에서 최선의 전환을 찾는다 %#",
  (q) => {
    const data = integers(q.content);
    const totals = data.slice(0, 3),
      lit = data.slice(3);
    expect(q.parameters).toEqual({ totals, lit });
    expect(displays(data)).toBe(q.answer);
    varyEach(data, 42, displays);
    const [limit, ...solutions] = mathsIn(q.answer).map(integers);
    expect(solutions).toHaveLength(q.branch === "one-length" ? 1 : 2);
    expect(+limit[0]).toBeGreaterThan(0);
    for (const target of solutions) {
      expect(target.some((x, i) => x < lit[i])).toBe(true);
      expect(target.some((x, i) => x > lit[i])).toBe(true);
      expect(new Set(target.map((x, i) => x / totals[i])).size).toBe(1);
    }
    // Giving up agreement in any one row saves actual switches.
    for (let i = 0; i < 3; i++)
      expect(solutions.some((xs) => xs[i] !== lit[i])).toBe(true);
    expect(() =>
      byName("panorama").solve(q.content.replace("한 칸을", "두 칸을")),
    ).toThrow();
  },
);

function trays(ticks: number[], base: number) {
  const run = (first: number, other: number) => {
    const remaining = [...ticks];
    let clock = 0;
    while (remaining.some((t) => t > 0)) {
      for (const t of [0, 2])
        if (remaining[t] === 0 && remaining[t + 1] > 0) remaining[t + 1]--;
      if (remaining[first]) remaining[first]--;
      else if (remaining[other]) remaining[other]--;
      clock++;
    }
    return clock;
  };
  const a = run(0, 2),
    b = run(2, 0);
  if (a === b) return;
  return `잣과자부터 $${fractionString(a, base)}$시간, 콩과자부터 $${fractionString(b, base)}$시간, 먼저 구울 것은 ${a < b ? "잣과자" : "콩과자"}`;
}
it.each(byName("oven").cases)(
  "굽는 동안 식히는 두 과정을 한 칸씩 재현하고 네 시간을 각각 바꾼다 %#",
  (q) => {
    const parts = mathsIn(q.content).map(integers);
    const [nutBake, nutCool, beanBake, beanCool] = parts;
    expect(q.parameters).toEqual({ nutBake, nutCool, beanBake, beanCool });
    const base = through(180).find(
      (n) => n > 0 && parts.every(([, d]) => n % d === 0),
    )!;
    const ticks = parts.map(([n, d]) => n * (base / d));
    expect(trays(ticks, base)).toBe(q.answer);
    varyEach(ticks, base - 1, (row) => trays(row, base));
    const [a, b, c, d] = ticks;
    expect(q.branch === "first-last").toBe(
      a + b > a + c + d || c + d > a + c + b,
    );
    expect(a + c + Math.max(b, d)).toBeLessThan(base);
    expect(new Set(parts.map((p) => p[1])).size).toBeGreaterThanOrEqual(3);
    // Cooling inside the oven would make the orders take the same total time.
    expect(a + b + c + d).toBeGreaterThan(a + c + Math.max(b, d));
    expect(() =>
      byName("oven").solve(q.content.replace("밖에서", "안에서")),
    ).toThrow();
  },
);

function equalPieces(n: number, d: number) {
  const rows: number[][] = [];
  // For an independent finite oracle: (nx-d)(ny-d)=d². The two
  // factors are positive, and x<=y means the first cannot exceed d.
  for (let p = 1; p <= d; p++) {
    if ((d * d) % p) continue;
    const x = (p + d) / n,
      y = ((d * d) / p + d) / n;
    if (x >= 2 && Number.isInteger(x) && Number.isInteger(y)) rows.push([x, y]);
  }
  return rows;
}
it.each(byName("chocolate").cases)(
  "단위분수의 합을 거꾸로 구성하고 한 판씩 한 조각이라는 조건을 각각 푼다 %#",
  (q) => {
    const [n, d] = integers(q.content);
    expect(q.parameters).toEqual({ amount: [n, d] });
    const rows = equalPieces(n, d);
    expect(tuples(rows)).toBe(q.answer);
    expect(rows.some(([x, y]) => x === y)).toBe(
      q.branch === "equal-cuts-possible",
    );
    expect(rows.length).toBeLessThan(
      Math.floor((2 * d) / n) - Math.floor(d / n),
    );
    for (const [x, y] of rows) {
      expect(fr(x + y, x * y)).toEqual(fr(n, d));
      for (const [a, b, fromA, fromB] of [
        [x * 2, y, 2, 1],
        [x, y * 2, 1, 2],
      ]) {
        expect(fr(fromA * b + fromB * a, a * b)).toEqual(fr(n, d));
        expect(rows).not.toContainEqual([a, b].sort((i, j) => i - j));
      }
      // One extra cut on an unselected piece preserves the portions, but
      // the affected bar would no longer be evenly split.
      expect(rows).not.toContainEqual([x, y + 1]);
      expect(fr(x + y + 1, x * (y + 1))).not.toEqual(fr(n, d));
    }
    expect(equalPieces(1, d + 1)).not.toEqual(rows);
    expect(() =>
      byName("chocolate").solve(q.content.replace("한 조각씩", "두 조각씩")),
    ).toThrow();
  },
);

it("사례표에 없는 수와 해가 없는 조건도 독립 검산한다", () => {
  const fresh = (id: string, edit: (s: string) => string) => {
    const f = byName(id);
    const text = edit(f.cases[0].content);
    expect(f.cases.some((q) => q.content === text)).toBe(false);
    return text;
  };
  const flock = fresh("pasture", (s) => s.replace("$13$", "$10$"));
  expect(byName("pasture").solve(flock)).toBe(flocks(integers(flock)));
  expect(() => byName("pasture").solve(flock.replace("$10$", "$9$"))).toThrow();
  const sign = fresh("panorama", (s) => s.replace("$9$칸", "$10$칸"));
  expect(byName("panorama").solve(sign)).toBe(displays(integers(sign)));
  expect(() =>
    byName("panorama").solve(sign.replace("$6$칸", "$49$칸")),
  ).toThrow();
  const pan = fresh("oven", (s) => s.replace("{1}{12}", "{1}{6}"));
  expect(byName("oven").solve(pan)).toBe(trays([2, 6, 3, 2], 12));
  expect(() => byName("oven").solve(pan.replace("{1}{2}", "{1}{6}"))).toThrow();
  const bar = fresh("chocolate", (s) => s.replace("{1}{3}", "{5}{12}"));
  expect(byName("chocolate").solve(bar)).toBe(tuples(equalPieces(5, 12)));
  expect(() =>
    byName("chocolate").solve(bar.replace("{5}{12}", "{7}{8}")),
  ).toThrow();
});

type Measure = readonly [number, number, number];
function readMeasures(text: string) {
  return [
    ...text.matchAll(
      /\$(\d+)\\frac\{(\d+)\}\{(\d+)\}\\,\\mathrm\{[A-Za-z]+\}\$/g,
    ),
  ].map((m): Measure => [+m[1], +m[2], +m[3]]);
}
function units(data: readonly Measure[]) {
  const base = through(240).find(
    (x) => x > 0 && data.every((q) => x % q[2] === 0),
  )!;
  return { base, values: data.map(([w, n, d]) => w * base + n * (base / d)) };
}

function trackPositions([a, b, left, right, d]: number[], base: number) {
  if (a <= base || b <= base || a % base === 0 || b % base === 0 || d < 2)
    return;
  const results: string[] = [];
  for (let w = 1; w <= Math.min(left, right); w++) {
    for (let n = 1; n < d; n++) {
      const matches = ([distance, end]: number[]) => {
        const value = (distance + w * base) * d + n * base;
        return end * base * d <= value && value < (end + 1) * base * d;
      };
      if (matches([a, left]) && matches([b, right]))
        results.push(`$${w}\\frac{${n}}{${d}}\\,\\mathrm{km}$`);
    }
  }
  return results.join(", ");
}
it.each(byName("cycling").cases)(
  "두 주행 기록의 자연수 부분, 두 거리와 공통으로 더한 대분수의 분모를 각각 바꾼다 %#",
  (q) => {
    const [one, two] = readMeasures(q.content);
    const [endOne, endTwo, denominator] = integers(q.content).slice(-3);
    expect(q.parameters).toEqual({ one, two, endOne, endTwo, denominator });
    const { values, base } = units([one, two]);
    const given = [...values, endOne, endTwo, denominator];
    expect(trackPositions(given, base)).toBe(q.answer);
    varyEach(given, base * 7, (x) => trackPositions(x, base));
    const ways = readMeasures(q.answer);
    const branches = new Set(
      ways.map(([w, n, d]) => {
        expect(d).toBe(denominator);
        expect(n > 0 && n < d).toBe(true);
        return [endOne - one[0] - w, endTwo - two[0] - w].join();
      }),
    );
    expect(branches).toEqual(
      q.branch === "one-carry" ? new Set(["0,1"]) : new Set(["0,0", "1,1"]),
    );
    expect(() =>
      byName("cycling").solve(q.content.replace("같은 거리", "다른 거리")),
    ).toThrow();
  },
);

const articles = ["가", "나", "다", "라", "마"];
function parcelSplits(weights: number[], base: number) {
  const all: {
    limit: number;
    single: number[];
    other: number[];
    equal: boolean;
  }[] = [];
  // Each partition has one side with either one or two crates.
  for (let a = 0; a < 5; a++)
    for (let b = a; b < 5; b++) {
      const single = a === b ? [a] : [a, b];
      const other = through(4).filter((j) => !single.includes(j));
      const sum = (indices: number[]) =>
        indices.reduce((s, i) => s + weights[i], 0);
      all.push({
        limit: Math.max(sum(single), sum(other)),
        single,
        other,
        equal: sum(single) === sum(other),
      });
    }
  const min = Math.min(...all.map((o) => o.limit));
  const ways = all.filter((o) => o.limit === min);
  const text = (xs: number[]) =>
    xs.map((i) => articles[i]).join("·") + " 한 번";
  const result = ways
    .map((o) =>
      o.single.includes(4) ? [o.single, o.other] : [o.other, o.single],
    )
    .map((s) => s.map(text).join("과 "))
    .join(" 또는 ");
  return {
    answer: `$${fractionString(min, base)}\\,\\mathrm{kg}$, ${result}`,
    ways,
    all,
  };
}
it.each(byName("lift").cases)(
  "다섯 짐의 모든 두 묶음과 동률을 조사하고 짐 하나씩만 변경한다 %#",
  (q) => {
    const weights = readMeasures(q.content);
    const { base, values } = units(weights);
    expect(q.parameters).toEqual({ weights });
    const { all, answer, ways } = parcelSplits(values, base);
    expect(all.length).toBe(15);
    expect(answer).toBe(q.answer);
    expect(ways.length).toBe(q.branch === "exact-balance" ? 1 : 2);
    for (const way of ways) {
      expect(way.equal).toBe(q.branch === "exact-balance");
      expect(way.single).toHaveLength(2);
      expect(way.single).toContain(4);
      const carry = (indices: number[]) =>
        indices.reduce((s, i) => s + (values[i] % base), 0) >= base;
      expect(carry(way.single) || carry(way.other)).toBe(true);
    }
    // Increasing one mass enough to exceed the previous limit, keeping every
    // other mass fixed, is always a feasible (but different) two-trip task.
    for (let i = 0; i < 5; i++) {
      const heavier = values.map((x, j) =>
        j === i ? ways[0].limit * 2 + x : x,
      );
      expect(parcelSplits(heavier, base).answer).not.toEqual(answer);
    }
    expect(() =>
      byName("lift").solve(q.content.replace("두 번에", "세 번에")),
    ).toThrow();
    expect(() =>
      byName("lift").solve(q.content.replace("쪼개지 않고", "쪼개어")),
    ).toThrow();
  },
);

function ascents([height, up, slide]: number[], base: number) {
  if (
    slide >= up ||
    height <= up ||
    [height, up, slide].some((t) => t <= base || t % base === 0)
  )
    return;
  const outcomes: { round: number; clamp: number; last: number }[] = [];
  // For each requested braking turn, simulate the travel, clipping the
  // very last movement to the pole. A brake after arrival is inadmissible.
  for (let clamp = 0; clamp <= 24; clamp++) {
    let level = 0;
    for (let round = 1; round <= 25; round++) {
      const last = Math.min(up, height - level);
      level += last;
      if (level === height) {
        if (clamp < round) outcomes.push({ round, clamp, last });
        break;
      }
      if (round !== clamp) level -= slide;
    }
  }
  if (!outcomes.length) return;
  const best = Math.min(...outcomes.map((o) => o.round));
  const soonest = outcomes.filter((o) => o.round === best);
  const saved = soonest.filter((o) => o.clamp);
  if (saved.length === 0) return;
  const unassisted = soonest.find((o) => !o.clamp);
  const metres = (x: number) => `$${fractionString(x, base)}\\,\\mathrm{m}$`;
  const turns = saved.map((o) => `$${o.clamp}$번째`).join(", ");
  const answer = `최소 $${best}$번 올라야 한다. 집게를 ${turns} 오르기 직후 중 한 번 쓰면 마지막에 ${metres(saved[0].last)} 오른다${unassisted ? `. 쓰지 않으면 마지막에 ${metres(unassisted.last)} 오른다` : ". 쓰지 않으면 이 횟수로는 도착할 수 없다"}`;
  return { answer, unassisted, saved, best };
}
it.each(byName("climber").cases)(
  "집게 사용 시점, 도중에 멈출 때의 실제 거리와 각 조건의 단독 반례 %#",
  (q) => {
    const [height, up, slide] = readMeasures(q.content);
    expect(q.parameters).toEqual({ height, up, slide });
    const { base, values } = units([height, up, slide]);
    const result = ascents(values, base)!;
    expect(result.answer).toBe(q.answer);
    expect(Boolean(result.unassisted)).toBe(q.branch === "brake-optional");
    expect(result.saved.length).toBe(result.best - 1);
    expect(new Set(result.saved.map((x) => x.last)).size).toBe(1);
    expect(up[1] * slide[2]).toBeLessThan(slide[1] * up[2]);
    varyEach(values, values[0] + base, (row) => ascents(row, base)?.answer);
    // Without the one-use limit the robot can avoid sliding after every ascent.
    const unlimited = Math.ceil(values[0] / values[1]);
    const lastDistance = values[0] - (unlimited - 1) * values[1];
    expect(unlimited).toBeLessThanOrEqual(result.best);
    if (unlimited === result.best) {
      expect(lastDistance).toBeLessThan(result.saved[0].last);
      expect(lastDistance).not.toBe(result.unassisted?.last);
    }
    expect(() =>
      byName("climber").solve(q.content.replace("한 번만 써서", "두 번 써서")),
    ).toThrow();
  },
);

function treeRows([length, second, third]: number[], base: number) {
  const rows: string[] = [];
  for (let a = 1; a < length; a++)
    for (let b = 1; a + b < length; b++) {
      const c = length - a - b;
      const remaining = [a, b, c, a + b, b + c].sort((p, q) => q - p);
      if (remaining[0] === second && remaining[1] === third)
        rows.push(
          `$(${[a, b, c].map((x) => fractionString(x, base)).join(", ")})$`,
        );
    }
  return rows;
}
it.each(byName("grove").cases)(
  "이웃한 세 차를 직접 조립해 여섯 차를 다시 재고 세 기록을 한 값씩 바꾼다 %#",
  (q) => {
    const gaps = readMeasures(q.content);
    expect(q.parameters).toEqual({ gaps });
    const { base, values } = units(gaps);
    const [length, second, third] = values;
    const solutions = treeRows(values, base);
    expect(solutions.join(", ")).toBe(q.answer);
    expect(solutions).toHaveLength(q.branch === "central-tree" ? 2 : 4);
    expect(2 * third === length).toBe(q.branch === "central-tree");
    expect(length % base).toBeLessThan(Math.min(second % base, third % base));
    // The farthest two non-extreme gaps can only come from opposite
    // endpoints of the same interior tree if they add to the full span.
    expect(second + third).toBeGreaterThan(length);
    for (const row of [
      [length - 1, second, third],
      [length, second + 1, third],
      [length, second, third + 1],
    ]) {
      const fresh = treeRows(row, base);
      expect(fresh.length).toBeGreaterThan(0);
      expect(fresh.some((x) => !solutions.includes(x))).toBe(true);
    }
    expect(() =>
      byName("grove").solve(q.content.replace("큰 것부터", "작은 것부터")),
    ).toThrow();
  },
);

it("독립 풀이가 대분수 차시의 미등록 조건을 읽고 빈 해집합과 부적절한 분수는 거절한다", () => {
  for (const [id, from, to] of [
    ["cycling", "1\\frac{3}{8}", "1\\frac{1}{5}"],
    ["lift", "7\\frac{1}{2}", "8\\frac{1}{3}"],
    ["climber", "5\\frac{2}{3}", "6\\frac{1}{3}"],
    ["grove", "5\\frac{1}{3}", "5\\frac{1}{6}"],
  ]) {
    const f = byName(id),
      text = f.cases[0].content.replace(from, to);
    expect(f.cases.some((q) => q.content === text)).toBe(false);
    const { base, values } = units(readMeasures(text));
    const answer =
      id === "cycling"
        ? trackPositions([...values, ...integers(text).slice(-3)], base)
        : id === "lift"
          ? parcelSplits(values, base).answer
          : id === "climber"
            ? ascents(values, base)!.answer
            : treeRows(values, base).join(", ");
    expect(answer).toBeTruthy();
    expect(f.solve(text)).toBe(answer);
    expect(() =>
      f.solve(text.replace(/\\frac\{\d+\}\{\d+\}/, "\\frac{4}{4}")),
    ).toThrow();
  }
  for (const [id, from, to] of [
    ["cycling", "$7$", "$14$"],
    ["climber", "1\\frac{5}{6}", "3\\frac{1}{6}"],
    ["grove", "4\\frac{3}{4}", "9\\frac{1}{4}"],
  ]) {
    const f = byName(id);
    expect(() => f.solve(f.cases[0].content.replace(from, to))).toThrow();
  }
});

function carouselTrace([step, runs, first]: number[], base: number) {
  if (step <= base || step % base === 0 || first >= base || runs > 99) return;
  let position = 0,
    count = 0;
  for (let tick = 0; tick < runs * step; tick++) {
    if (++position === base) position = 0;
    if (position === first) count++;
  }
  let more = 0;
  do {
    position = (position + 1) % base;
    more++;
  } while (position !== first);
  return `$${count}$번, $${fractionString(more, base)}$바퀴`;
}
it.each(byName("carousel").cases)(
  "회전판을 한 눈금씩 움직여 정지 순간을 한 번만 세고 세 조건을 각각 바꾼다 %#",
  (q) => {
    const [w, n, d, runs, num, den] = integers(q.content);
    expect(q.parameters).toEqual({ turn: [w, n, d], runs, first: [num, den] });
    const {
      base,
      values: [step, first],
    } = units([
      [w, n, d],
      [0, num, den],
    ]);
    const data = [step, runs, first];
    expect(carouselTrace(data, base)).toBe(q.answer);
    expect(q.branch === "one-more-arrival").toBe((runs * step) % base >= first);
    varyEach(data, 2 * base, (z) => carouselTrace(z, base));
    expect(() =>
      byName("carousel").solve(
        q.content.replace(
          "다시 출발할 때에는 세지 않는다",
          "다시 출발할 때에도 센다",
        ),
      ),
    ).toThrow();
  },
);
function weighed([x, y, z, a, b, c]: number[], base: number) {
  if (a <= base || a >= b || b >= c || [a, b, c].some((n) => n % base === 0))
    return;
  const records = new Map<number, string[]>();
  for (const i of [a, b, c])
    for (const j of [a, b, c])
      for (const k of [a, b, c]) {
        if (i === j || i === k || j === k) continue;
        const bags = [
          ...Array<number>(x).fill(i),
          ...Array<number>(y).fill(j),
          ...Array<number>(z).fill(k),
        ];
        const mass = bags.reduce((p, q) => p + q, 0);
        const ware = (v: number) => "가나다"[[i, j, k].indexOf(v)];
        records.set(mass, [
          ...(records.get(mass) ?? []),
          `(${ware(c)}, ${ware(b)})`,
        ]);
      }
  const entries = [...records].sort(([i], [j]) => i - j);
  const unit = (v: number) => `$${fractionString(v, base)}\\,\\mathrm{kg}$`;
  const same = entries
    .filter(([, ways]) => ways.length > 1)
    .map(([v, ways]) => `${unit(v)}일 때 ${ways.sort().join(", ")}`);
  return (
    `가능한 합은 ${entries.map(([v]) => unit(v)).join(", ")}이다. ` +
    (same.length
      ? `항상 구별할 수는 없다. 겹치는 경우는 ${same.join(" / ")}`
      : "항상 구별할 수 있다")
  );
}
it.each(byName("grain").cases)(
  "포대 하나씩을 더해 여섯 배치를 비교하고 여섯 단서의 반례를 구한다 %#",
  (q) => {
    const counts = integers(q.content).slice(0, 3),
      weights = readMeasures(q.content);
    expect(q.parameters).toEqual({ counts, weights });
    const { base, values } = units(weights);
    const data = [...counts, ...values.map((x) => x * 3)];
    expect(weighed(data, 3 * base)).toBe(q.answer);
    varyEach(data, 12 * base, (row) => weighed(row, 3 * base));
    const labels = q.answer.match(/\([가나다], [가나다]\)/g) ?? [];
    expect(q.branch === "overlapping-weights").toBe(labels.length > 0);
    expect(new Set(labels).size).toBe(labels.length);
    expect(() =>
      byName("grain").solve(
        q.content.replace("창고마다 서로 다르고", "창고마다 같고"),
      ),
    ).toThrow();
  },
);
it("멈췄다가 다시 출발하는 점과 마지막 정지가 모두 별에 걸려도 중복해서 세지 않는다", () => {
  const f = byName("carousel");
  const s = f.cases[0].content
    .replace("1\\frac{2}{5}", "1\\frac{1}{3}")
    .replace("\\frac{3}{4}", "\\frac{1}{3}");
  expect(f.solve(s)).toBe("$6$번, $1$바퀴");
  const g = byName("grain");
  const text = g.cases[0].content.replace("1\\frac{2}{7}", "1\\frac{1}{3}");
  expect(g.cases.some((q) => q.content === text)).toBe(false);
  expect(g.solve(text)).toBe(weighed([2, 4, 7, 24, 28, 33], 21));
  expect(() =>
    g.solve(text.replace("1\\frac{1}{3}", "1\\frac{1}{7}")),
  ).toThrow();
});

// Reserve pairs from the same class first, independently of the solver's
// enumeration of pairs between different classes. The remaining three counts
// then determine each cross-class edge.
function pairing([n, p, q]: number[], base: number) {
  const a = (n * p) / base,
    b = (n * q) / base,
    c = n - a - b;
  if (n % 2 || n > 99 || ![a, b, c].every((t) => Number.isInteger(t) && t >= 1))
    return;
  let best = n;
  const solutions = new Set<string>();
  for (let i = 0; 2 * i <= a; i++)
    for (let j = 0; 2 * j <= b; j++)
      for (let k = 0; 2 * k <= c; k++) {
        const same = i + j + k;
        if (same > best) continue;
        const x = a - 2 * i,
          y = b - 2 * j,
          z = c - 2 * k;
        const edges = [x + y - z, y + z - x, z + x - y].map((t) => t / 2);
        if (edges.some((t) => t < 0 || !Number.isInteger(t))) continue;
        if (same < best) solutions.clear();
        best = same;
        solutions.add(tuples([edges]));
      }
  if (solutions.size !== 1) return;
  return `같은 반끼리 $${best}$쌍, 서로 다른 반끼리 차례로 ${[...solutions][0]}`;
}
it.each(byName("partners").cases)(
  "같은 반끼리 맺는 짝을 먼저 모두 정해 최소와 유일성을 확인하고 반별 분수를 바꾼다 %#",
  (q) => {
    const [students, x, y, u, v] = integers(q.content);
    expect(q.parameters).toEqual({ students, first: [x, y], second: [u, v] });
    const a = (x * students) / y,
      b = (u * students) / v;
    const data = [students, a, b];
    expect(pairing(data, students)).toBe(q.answer);
    varyEach(data, 98, (z) => pairing(z, students));
    const [within, ab, bc, ca] = integers(q.answer);
    const remaining = [a - ab - ca, b - ab - bc, students - a - b - bc - ca];
    expect(remaining.every((t) => t >= 0 && t % 2 === 0)).toBe(true);
    expect(remaining.reduce((x, t) => x + t / 2, 0)).toBe(within);
    expect(within > 0).toBe(q.branch === "forced-classmates");
    // A less economical way really exists. Each class has at least two pupils.
    expect(
      [a, b, students - a - b].reduce((n, p) => n + Math.floor(p / 2), 0),
    ).toBeGreaterThan(within);
    expect(() =>
      byName("partners").solve(q.content.replace("가장 적을", "가장 많을")),
    ).toThrow();
  },
);
function saleRecords([n, x, y]: number[], base: number, allowThree = false) {
  const buyers = (n * x) / base,
    sold = (n * y) / base,
    ones = n - buyers;
  if (
    n > 99 ||
    buyers >= n ||
    y <= base ||
    y % base === 0 ||
    ![sold, buyers].every(Number.isInteger)
  )
    return;
  const results: number[][] = [];
  for (let two = 0; two <= buyers; two++)
    for (let four = 0; four <= buyers - two; four++) {
      const other = buyers - two - four,
        left = sold - ones - 2 * two - 4 * four;
      // Only if three-ticket packs are admitted could these have a different total.
      const seven = (left - 3 * other) / 4;
      if (seven < 0 || seven > other || !Number.isInteger(seven)) continue;
      if (allowThree ? seven < other : seven === other)
        results.push([ones, two, four, seven]);
    }
  return tuples(results.sort((a, b) => a[3] - b[3]));
}
it.each(byName("passes").cases)(
  "입장권 장수와 사람 수를 대조하고, 세 장도 허용하면 추가로 가능한 배분이 생긴다 %#",
  (q) => {
    const [people, , , , , , a, d, w, b, e] = integers(q.content);
    expect(q.parameters).toEqual({ people, group: [a, d], units: [w, b, e] });
    const buyers = (people * a) / d,
      sold = people * w + (people * b) / e;
    const data = [people, buyers, sold];
    expect(saleRecords(data, people)).toBe(q.answer);
    expect(saleRecords(data, people, true)).toBeTruthy();
    varyEach(data, 4 * people, (z) => saleRecords(z, people));
    const rows = mathsIn(q.answer).map(integers);
    expect(rows.length).toBeGreaterThanOrEqual(2);
    for (const [one, two, four, seven] of rows) {
      expect(one + two + four + seven).toBe(people);
      expect(two + four + seven).toBe(buyers);
      expect(one + 2 * two + 4 * four + 7 * seven).toBe(sold);
    }
    expect(rows[0][3] >= 2).toBe(q.branch === "too-many-buyers");
    expect(() =>
      byName("passes").solve(q.content.replace("$4$장", "$3$장")),
    ).toThrow();
  },
);
it("새로 인원이 바뀐 두 행사에서 분수를 그대로 적용하고 인원이 정수가 아닌 경우를 배제한다", () => {
  for (const [name, n] of [
    ["partners", 20],
    ["passes", 16],
  ] as const) {
    const f = byName(name);
    const edit = (m: number) => f.cases[0].content.replace(`$${n}$`, `$${m}$`);
    const expected =
      name === "partners"
        ? pairing([40, 8, 7], 20)
        : saleRecords([32, 10, 36], 16);
    expect(expected).toBeTruthy();
    expect(f.cases.some((q) => q.content === edit(2 * n))).toBe(false);
    expect(f.solve(edit(2 * n))).toBe(expected);
    expect(() => f.solve(edit(n - 1))).toThrow();
  }
});

type Pair = readonly [number, number];
function fractionsIn(text: string): Pair[] {
  return Array.from(
    text.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g),
    (m) => [+m[1], +m[2]] as const,
  );
}
function pictureCount([a, b, c, d]: number[], base: number) {
  if (Math.max(a, b, c, d) >= base) return;
  // Try every count of watercolour portraits in a gallery of base² works.
  const size = base * base,
    portraits = (base - a) * base;
  for (let x = 0; x <= portraits; x++) {
    if ((c * base - x) * base !== a * base * b) continue;
    const target = (portraits / base) * d;
    return `별실을 ${x >= target ? "연다" : "열지 않는다"}. 차이는 $${fractionString(Math.abs(x - target), size)}$`;
  }
}
function scaleParts(parts: Pair[]) {
  return units(parts.map(([n, d]) => [0, n, d] as const));
}
it.each(byName("gallery").cases)(
  "전체 수채화로 판단하면 결론이 반대가 되고 각 기준을 하나 바꾸어도 답이 바뀐다 %#",
  (q) => {
    const parts = fractionsIn(q.content);
    const [landscapes, amongLandscapes, watercolours, threshold] = parts;
    expect(q.parameters).toEqual({
      landscapes,
      amongLandscapes,
      watercolours,
      threshold,
    });
    const { base, values } = scaleParts(parts);
    expect(pictureCount(values, base)).toBe(q.answer);
    varyEach(values, base, (row) => pictureCount(row, base));
    const [land, among, total, gate] = values;
    expect(q.branch === "open").toBe(total < gate);
    const actual = total * base - land * among;
    expect(actual).toBeGreaterThan(0);
    expect(actual).toBeLessThan((base - land) * base);
    if (actual === (base - land) * gate)
      expect(q.answer).toBe("별실을 연다. 차이는 $0$");
    expect(() =>
      byName("gallery").solve(q.content.replace("이상이면", "초과이면")),
    ).toThrow();
  },
);
function boardSpace([a, b, c, d]: number[], w: number, h: number) {
  if (a >= w || b >= h || c >= w || d >= h) return;
  // Materialise both cut-outs on every possible grid placement.
  const occupied = new Uint8Array(w * h);
  let least = w * h,
    most = 0;
  for (let x = 0; x <= w - a; x++)
    for (let y = 0; y <= h - b; y++) {
      occupied.fill(0);
      for (let u = x; u < x + a; u++)
        for (let v = y; v < y + b; v++) occupied[v * w + u] = 1;
      for (let l = 0; l <= w - c; l++)
        for (let t = 0; t <= h - d; t++) {
          let free = w * h - a * b;
          for (let i = l; i < l + c; i++)
            for (let j = t; j < t + d; j++) if (!occupied[j * w + i]) free--;
          least = Math.min(least, free);
          most = Math.max(most, free);
        }
    }
  return [least, most];
}
const sheetAnswer = (pair: number[], scale: number) => {
  const [a, b] = pair.map(
    (n) => `$${fractionString(n, scale)}\\,\\mathrm{m}^{2}$`,
  );
  return `가장 작을 때는 서로 마주 보는 두 꼭짓점에 한 장씩 맞추어 ${a}, 가장 클 때는 같은 꼭짓점에 두 장을 맞추어 ${b}`;
};
function boardGrid(text: string) {
  const [a, b, c, d] = fractionsIn(text);
  const {
    values: [x, u],
    base: w,
  } = scaleParts([a, c]);
  const {
    values: [y, v],
    base: h,
  } = scaleParts([b, d]);
  return { w, h, lengths: [x, y, u, v] };
}
it.each(byName("sheets").cases)(
  "색지 배치를 전수 조사하고 길이 네 개와 방향 고정의 필요성을 각각 확인한다 %#",
  (q) => {
    const [redWidth, redHeight, blueWidth, blueHeight] = fractionsIn(q.content);
    expect(q.parameters).toEqual({
      redWidth,
      redHeight,
      blueWidth,
      blueHeight,
    });
    const { w, h, lengths } = boardGrid(q.content);
    const [a, b, c, d] = lengths;
    const extrema = boardSpace(lengths, w, h)!;
    expect(sheetAnswer(extrema, w * h)).toBe(q.answer);
    expect(q.branch === "overlap-required").toBe(
      extrema[0] + a * b + c * d > w * h,
    );
    varyEach(lengths, Math.max(w, h), (row) =>
      boardSpace(row, w, h)?.join(","),
    );
    // Turn only the blue sheet. A permitted corner layout would improve one
    // of the extrema, so ignoring the horizontal-edge rule is unsound.
    const S = w * h,
      redW = a * h,
      redH = b * w,
      blueW = d * w,
      blueH = c * h;
    const most = Math.min(redW, blueW) * Math.min(redH, blueH);
    const least = Math.max(redW + blueW - S, 0) * Math.max(redH + blueH - S, 0);
    const uncovered = S * S - redW * redH - blueW * blueH;
    expect(
      uncovered + most > extrema[1] * S || uncovered + least < extrema[0] * S,
    ).toBe(true);
    expect(() =>
      byName("sheets").solve(q.content.replace("나란히", "수직으로")),
    ).toThrow();
  },
);
it("전시회와 게시판의 미등록 분수에서도 다시 풀고 거짓 전시 기록은 거절한다", () => {
  const g = byName("gallery");
  const text = g.cases[0].content.replace("{7}{9}", "{4}{5}");
  const { values, base } = scaleParts(fractionsIn(text));
  expect(g.cases.some((q) => q.content === text)).toBe(false);
  expect(g.solve(text)).toBe(pictureCount(values, base));
  expect(() => g.solve(text.replace("{4}{5}", "{1}{8}"))).toThrow();
  const s = byName("sheets");
  const shifted = s.cases[0].content.replace("{4}{9}", "{2}{3}");
  const { lengths, w, h } = boardGrid(shifted);
  expect(s.cases.some((q) => q.content === shifted)).toBe(false);
  expect(s.solve(shifted)).toBe(sheetAnswer(boardSpace(lengths, w, h)!, w * h));
  expect(() => s.solve(shifted.replace("{2}{3}", "{4}{3}"))).toThrow();
});

function flight([a, b, c]: number[], [d, e, f]: number[]) {
  if (a <= d || a % d === 0 || b >= e || c >= f) return;
  const scale = 2 * d * e * f;
  // One tick per equal distance unit. Record the whole height history, not
  // just the five turning points. The middle sample must have a direction.
  let level = a * (scale / d);
  const trace = [level];
  for (let hit = 0; hit < 3; hit++) {
    const peak = level;
    while (level > 0) trace.push(--level);
    if (hit === 2) break;
    const next = hit === 0 ? (peak * b) / e : (peak * c) / f;
    while (level < next) trace.push(++level);
  }
  const mid = (trace.length - 1) / 2;
  if (!Number.isInteger(mid) || trace[mid - 1] === trace[mid + 1]) return;
  const m = (n: number) => `$${fractionString(n, scale)}\\,\\mathrm{m}$`;
  const direction =
    trace[mid + 1] > trace[mid - 1] ? "올라가는 중" : "내려가는 중";
  return `총거리 ${m(trace.length - 1)}, 높이 ${m(trace[mid])}, ${direction}`;
}
it.each(byName("bounce").cases)(
  "공의 높이를 같은 거리마다 기록하고 중간의 높이와 방향을 양옆 기록으로 검증한다 %#",
  (q) => {
    const [w, n, d, b, e, c, f] = integers(q.content);
    expect(q.parameters).toEqual({
      start: [w, n, d],
      first: [b, e],
      second: [c, f],
    });
    const data = [w * d + n, b, c],
      den = [d, e, f];
    const result = flight(data, den);
    expect(result).toBe(q.answer);
    expect(result?.endsWith("올라가는 중")).toBe(q.branch === "rising");
    varyEach(
      data.map((t) => t * 2),
      8 * Math.max(...den),
      (row) =>
        flight(
          row,
          den.map((t) => t * 2),
        ),
    );
    expect(() =>
      byName("bounce").solve(q.content.replace("거리의 절반", "시간의 절반")),
    ).toThrow();
  },
);

function paintResults(
  [cans, supply, left, right, portion]: number[],
  base: number,
) {
  if (
    cans > 8 ||
    [supply, left, right].some((x) => x <= base || x % base === 0) ||
    portion >= base
  )
    return;
  const possibilities = new Map<number, number>();
  let chooseFirst = 0,
    chooseSecond = 0;
  // Give the cans distinct names. Send every subset to the first studio
  // and pour the returned paint one can at a time under both decisions.
  for (let mask = 0; mask < 2 ** cans; mask++) {
    let a = 0,
      b = 0,
      count = 0;
    for (let i = 0; i < cans; i++) {
      const inFirst = (mask & (1 << i)) !== 0;
      if (inFirst) count++;
      const full = supply * (inFirst ? left : right);
      a += full * (inFirst ? portion : base);
      b += full * (inFirst ? base : portion);
    }
    chooseFirst = Math.max(chooseFirst, a);
    chooseSecond = Math.max(chooseSecond, b);
    possibilities.set(count, Math.min(a, b));
  }
  const best = Math.max(...possibilities.values());
  const rows = [...possibilities]
    .filter(([, t]) => t === best)
    .map(([i]) => [i, cans - i]);
  return {
    text: `$${fractionString(best, base ** 3)}\\,\\mathrm{L}$, ${tuples(rows)}`,
    rows,
    best,
    ifKnown: Math.min(chooseFirst, chooseSecond),
  };
}
function paintInputs(text: string) {
  const [w, n, d, cans, x, u, v, y, r, s, p, q] = integers(text);
  const white: Measure = [w, n, d],
    studioA: Measure = [x, u, v],
    studioB: Measure = [y, r, s];
  const { base, values } = units([white, studioA, studioB, [0, p, q]]);
  return {
    parameters: { cans, white, studioA, studioB, share: [p, q] },
    base,
    data: [cans, ...values],
  };
}
it.each(byName("paint").cases)(
  "각 통의 목적지를 따로 정해 전수 검사하고 어느 작업실인지 먼저 알 수 있을 때와 구별한다 %#",
  (q) => {
    const { parameters, base, data } = paintInputs(q.content);
    expect(q.parameters).toEqual(parameters);
    const result = paintResults(data, base)!;
    expect(result.text).toBe(q.answer);
    expect(result.rows.length > 1).toBe(q.branch === "several-best-splits");
    expect(result.ifKnown).toBeGreaterThan(result.best);
    varyEach(data, 5 * base, (row) => paintResults(row, base)?.text);
    expect(() =>
      byName("paint").solve(q.content.replace("보낸 뒤", "보내기 전에")),
    ).toThrow();
  },
);
it("중간에 방향이 바뀌는 공과 한 통의 일부만 받는 조건의 훼손을 거절하며, 새 분수도 계산한다", () => {
  const f = byName("bounce"),
    text = f.cases[0].content;
  expect(() => f.solve(text.replace("{2}{5}", "{2}{3}"))).toThrow();
  expect(() =>
    f.solve(text.replace("{2}{5}", "{1}{3}").replace("{3}{4}", "{1}{2}")),
  ).toThrow();
  const next = text.replace("{2}{5}", "{3}{7}");
  expect(f.cases.some((q) => q.content === next)).toBe(false);
  expect(f.solve(next)).toBe(flight([3, 3, 3], [2, 7, 4]));
  const g = byName("paint"),
    paint = g.cases[0].content;
  expect(() => g.solve(paint.replace("{2}{5}", "{5}{5}"))).toThrow();
  const changed = paint.replace("{2}{5}", "{3}{5}").replace("$3$통", "$6$통");
  expect(g.cases.some((q) => q.content === changed)).toBe(false);
  const { base, data } = paintInputs(changed);
  expect(g.solve(changed)).toBe(paintResults(data, base)!.text);
});

// Quotient out transformations that leave a family's actual choices unchanged.
// In the warehouse problem even translating the counts and masses changes only
// a common offset. Interchanging the two lists preserves the collisions as well.
const increasing = (a: number, b: number) => a - b;
const rescale = (xs: number[]) => xs.map((x) => fr(x, Math.max(...xs)));
function spacings(xs: number[]) {
  const [a, b, c] = [...xs].sort(increasing);
  return rescale([b - a, c - b].sort(increasing));
}
function footprint(name: string, text: string) {
  const nums = integers(text);
  const fs = fractionsIn(text);
  const lengths = () => units(readMeasures(text)).values;
  switch (name) {
    case "pasture": {
      const [n, black, gone, incoming] = nums;
      return rescale([n, Math.min(black, n - black), gone, incoming]);
    }
    case "panorama": {
      const [a, b, c, ...lit] = nums;
      const changed = [a, b, c].map((x, i) => x - lit[i]);
      return [lit, changed]
        .map((v) => JSON.stringify(rescale([a, b, c, ...v])))
        .sort()[0];
    }
    case "oven": {
      const [a, b, c, d] = scaleParts(fs).values;
      return [rescale([a, b, c, d]), rescale([c, d, a, b])]
        .map((row) => JSON.stringify(row))
        .sort()[0];
    }
    case "chocolate":
      return fr(...fs[0]);
    case "cycling":
      return [
        fs.map((q) => fr(...q)),
        nums.at(-1),
        nums[7] - nums[3] - (nums[6] - nums[0]),
      ];
    case "lift":
      return rescale(lengths().sort(increasing));
    case "climber":
    case "grove":
      return rescale(lengths());
    case "carousel":
      return [fr((nums[1] * nums[3]) % nums[2], nums[2]), fr(...fs[1])];
    case "grain":
      return [spacings(nums.slice(0, 3)), spacings(lengths())]
        .map((v) => JSON.stringify(v))
        .sort();
    case "partners": {
      const [n, x, d, y, e] = nums;
      const a = (n * x) / d,
        b = (n * y) / e;
      return rescale([a, b, n - a - b].sort(increasing));
    }
    case "passes": {
      const [n, , , , , , x, d, w, y, e] = nums;
      const group = (n * x) / d;
      return [group, w * n + (n * y) / e - n - group];
    }
    case "gallery":
      return fs.map(([n, d]) => fr(Math.min(n, d - n), d));
    case "sheets": {
      const { values, base } = scaleParts(fs);
      return values.sort(increasing).map((n) => fr(n, base));
    }
    case "bounce":
      return fs.slice(1).map((q) => fr(...q));
    case "paint": {
      const {
        data: [n, , a, b, c],
        base,
      } = paintInputs(text);
      return [n, rescale([a, b].sort(increasing)), fr(c, base)];
    }
    default:
      throw Error("처음 보는 유형 " + name);
  }
}
it.each(families)(
  "일괄 확대, 이름 바꾸기 등으로 같아지는 발문이 없는지 유형별로 검사한다 $id",
  (f) => {
    const name = f.id.replace("reasoning-g5-parts-", "");
    const keys = f.cases.map((q) => JSON.stringify(footprint(name, q.content)));
    const repeated = keys.filter((key, i) => keys.indexOf(key) < i);
    expect(repeated).toEqual([]);
  },
);

// Each variable printed datum must have a witness with all the other spans
// byte-identical. In particular a parsing error is never a changed solution.
function* alternatives(token: string) {
  if (/^\d+$/.test(token)) {
    for (let n = 1; n <= 99; n++) yield String(n);
    return;
  }
  const parts = /^(\d*)\\frac\{(\d+)\}\{(\d+)\}(.*)$/.exec(token);
  if (!parts) throw Error("바꿀 수치가 없는 조건 " + token);
  const [, whole, num, den, tail] = parts;
  if (whole) {
    for (const n of [Number(whole) + 1, 1, 2, 3, 4])
      yield token.replace(/^\d+/, String(n));
  }
  // Immediate neighbours above and below the given fraction, including
  // cases where the existing denominator has no intermediate numerator.
  for (const k of [2, 3, 4]) {
    for (const delta of [-1, 1]) {
      const top = Number(num) * k + delta,
        bottom = Number(den) * k;
      if (top > 0 && top < bottom && bottom <= 99)
        yield `${whole}\\frac{${top}}{${bottom}}${tail}`;
    }
  }
  for (let d = 2; d <= 48; d++)
    for (let n = 1; n < d; n++)
      if (fr(n, d).d === d) yield `${whole}\\frac{${n}}{${d}}${tail}`;
}
it.each(families)(
  "각 발문의 수치 단서 하나씩만 바꿔 실제 지면 풀이가 달라지는 반례를 찾는다 $id",
  (f) => {
    const rows = f.cases.map((q) =>
      Array.from(q.content.matchAll(/\$([^$]+)\$/g)),
    );
    const varying = rows[0].flatMap((_, i) =>
      new Set(rows.map((row) => row[i][1])).size > 1 ? [i] : [],
    );
    expect(varying.length).toBeGreaterThan(0);
    for (const [r, q] of f.cases.entries()) {
      for (const i of varying) {
        const token = rows[r][i];
        const prefix = q.content.slice(0, token.index);
        const suffix = q.content.slice(token.index! + token[0].length);
        expect(() => f.solve(prefix + suffix)).toThrow();
        let witness: string | undefined;
        const peers = rows.map((row) => row[i][1]);
        for (const candidates of [peers, alternatives(token[1])]) {
          for (const other of candidates) {
            if (other === token[1]) continue;
            const amended = prefix + "$" + other + "$" + suffix;
            let result: string;
            try {
              result = f.solve(amended);
            } catch {
              continue;
            }
            if (result && result !== q.answer) {
              witness = amended;
              break;
            }
          }
          if (witness) break;
        }
        expect(
          witness,
          `${f.title} 문항 ${r}의 조건 ${i} (${token[1]})`,
        ).toBeTruthy();
      }
    }
  },
);
