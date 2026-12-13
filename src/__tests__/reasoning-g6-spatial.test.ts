import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { contentDigest, logicalKey } from "@/lib/examStudy/identity";
import { assessSeat, seatCapacities } from "@/lib/printOverflow";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  g6SpatialFamilies,
  g6SpatialAnchors,
} from "@/lib/examStudy/families/reasoning/g6Spatial";
import * as elementary from "@/lib/examStudy/families/reasoning/elementary56";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

const [
  secondLook,
  threeSides,
  emptyPlace,
  uncovered,
  misprint,
  steady,
  gap,
  inverted,
  branches,
  wall,
  crease,
  cover,
] = g6SpatialFamilies;

const lessons: Record<string, Record<string, string>> = {
  "e6-2-3-1": { c1: "보는 방향", c2: "위·앞·옆에서 보기", c3: "가려지는 부분" },
  "e6-2-3-2": { c2: "가려진 쌓기나무 세기", c3: "한 그림으로 알 수 없는 개수" },
  "e6-2-3-3": {
    c1: "위에서 본 모양",
    c2: "앞에서 본 모양의 높이",
    c3: "여러 방향의 조건 맞추기",
  },
  "e6-2-3-5": {
    c1: "층별 모양",
    c2: "층별로 나타낸 모양 그리기",
    c3: "위층을 받치는 자리",
  },
  "e6-2-3-6": { c2: "합친 모양의 블록 수", c3: "돌려서 모양 비교하기" },
  "e6-2-6-2": { c2: "펼친 옆면의 가로", c3: "펼친 옆면의 세로" },
};
const data = /\d+(?:\.\d+)?/g;
const nums = (s: string) => Array.from(s.matchAll(data), (m) => Number(m[0]));
const span = (min: number, max: number) =>
  Array.from({ length: max - min + 1 }, (_, i) => min + i);
const stem = (s: string) => s.replace(data, "#").replace(/\s+/g, " ");

it("실제 교재와 개념 자료에 함께 있는 차시, 두 난도의 공통 개념과 기존 유형을 대조한다", () => {
  const bank = JSON.parse(
    readFileSync("data/concept-blank/e6.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e6.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { role: string; markdown: string; conceptIds?: string[] }[];
  }[];
  const earlier = Object.values(elementary)
    .flat()
    .filter((f) => f.grade === "초6" && !g6SpatialFamilies.includes(f));
  const ids = new Set(earlier.map((f) => f.id));
  const titles = new Set(earlier.map((f) => f.title));
  const prompts = new Set(
    earlier.flatMap((f) => f.cases.map((q) => stem(q.content))),
  );
  expect(g6SpatialFamilies).toHaveLength(Object.keys(lessons).length * 2);
  expect(Object.keys(g6SpatialAnchors).sort()).toEqual(
    g6SpatialFamilies.map((f) => f.id).sort(),
  );
  for (const [unit, terms] of Object.entries(lessons)) {
    const pair = g6SpatialFamilies.filter((f) =>
      g6SpatialAnchors[f.id].every((id) => id.startsWith(unit + "-c")),
    );
    expect(pair.map((f) => f.difficulty).sort()).toEqual(["심화상", "심화중"]);
    const [a, b] = pair.map((f) => g6SpatialAnchors[f.id]);
    expect(a.some((id) => b.includes(id))).toBe(true);
    expect(new Set([...a, ...b])).toEqual(
      new Set(Object.keys(terms).map((t) => unit + "-" + t)),
    );
    for (const f of pair) {
      expect(f.id).toMatch(/^reasoning-g6-spatial-[a-z]+(?:-[a-z]+)*$/);
      expect(ids.has(f.id) || titles.has(f.title)).toBe(false);
      ids.add(f.id);
      titles.add(f.title);
      expect(f.grade).toBe("초6");
      expect(f.title).not.toMatch(/심화|풀이|활용|이용|전략|\d/);
      const anchors = g6SpatialAnchors[f.id];
      expect([1, 2]).toContain(anchors.length);
      expect(new Set(anchors).size).toBe(anchors.length);
      for (const id of anchors) {
        const item = bank.concepts.find((c) => c.id === id)!;
        expect(item.term).toBe(terms[id.split("-").at(-1)!]);
        expect(item.section.split("::").at(-1)).toBe(f.section);
        const lesson = scripts.find((t) => t.sectionKey === item.section)!;
        expect(lesson.title).toBe(f.section);
        expect(lesson.conceptIds).toContain(id);
        expect(
          lesson.dialogue.some(
            (d) =>
              d.role === "teacher" &&
              d.conceptIds?.includes(id) &&
              d.markdown.includes(item.term),
          ),
        ).toBe(true);
      }
      for (const prompt of new Set(f.cases.map((q) => stem(q.content)))) {
        expect(prompts.has(prompt), prompt).toBe(false);
        prompts.add(prompt);
      }
    }
  }
});

// Only scalar arithmetic is used in the worked equalities. Check the value
// on both sides of *each* sign, including any intermediate calculations.
function checkArithmetic(formula: string) {
  if (!/[=<>]/.test(formula)) return;
  const parts = formula
    .replace(/\\,\\mathrm\{cm\}/g, "")
    .replace(/\s+/g, "")
    .replaceAll("\\times", "*")
    .replaceAll("\\div", "/")
    .split(/([=<>])/);
  function value(part: string) {
    if (!/^\d+(?:\.\d+)?(?:[+*/-]\d+(?:\.\d+)?)*$/.test(part))
      throw Error(formula);
    const tokens = part.split(/([+*/-])/);
    let sum = 0,
      term = +tokens[0];
    for (let i = 1; i < tokens.length; i += 2) {
      const n = +tokens[i + 1];
      if (tokens[i] === "*") term *= n;
      else if (tokens[i] === "/") term /= n;
      else {
        sum += term;
        term = tokens[i] === "+" ? n : -n;
      }
    }
    if (!Number.isFinite(sum + term) || sum + term < 0) throw Error(formula);
    return Math.round((sum + term) * 1e8);
  }
  let previous = value(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const next = value(parts[i + 1]);
    if ((previous === next ? "=" : previous < next ? "<" : ">") !== parts[i])
      throw Error(formula);
    previous = next;
  }
}
it("가운데 식만 틀린 경우와 성립하지 않는 비교를 거른다", () => {
  for (const x of ["1+3=2=4", "2-3=1", "2\\div0=3", "1+2>3"])
    expect(() => checkArithmetic(x)).toThrow();
});

function change(s: string, index: number, value: number) {
  let i = 0;
  return s.replace(data, (token) => (i++ === index ? String(value) : token));
}
// Require a solvable variant, not just a parse failure, when one clue is released.
function witness(f: ReasoningFamily, q: ReasoningCase, changes: string[]) {
  for (const text of changes) {
    if (text === q.content) continue;
    try {
      if (f.solve(text) !== q.answer) return text;
    } catch {
      continue;
    }
  }
  throw Error(
    `한 단서만 바꾸어 답이 달라지는 반례가 없음 ${q.content} / ${changes[0]}`,
  );
}
function vary(
  f: ReasoningFamily,
  q: ReasoningCase,
  index: number,
  values: number[],
) {
  return witness(
    f,
    q,
    values.map((v) => change(q.content, index, v)),
  );
}

for (const f of g6SpatialFamilies)
  describe(f.id, () => {
    it("조건, 논리 갈래, 발문, 풀이, 채점 근거의 다양성을 확인한다", () => {
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      for (const field of [
        "content",
        "parameters",
        "steps",
        "methods",
      ] as const)
        expect(
          new Set(f.cases.map((q) => JSON.stringify(q[field]))).size,
          field,
        ).toBe(n);
      for (const field of ["full", "partial", "alternative", "error"] as const)
        expect(
          new Set(f.cases.map((q) => q.methods.map((m) => m[field]).join(" ")))
            .size,
          field,
        ).toBe(n);
      for (const field of ["answer", "branch"] as const)
        for (const v of new Set(f.cases.map((q) => q[field])))
          expect(
            f.cases.filter((q) => q[field] === v).length * 2,
            v,
          ).toBeLessThanOrEqual(n);
      for (const [i, a] of f.cases.entries())
        for (const b of f.cases.slice(0, i)) {
          if (stem(a.content) !== stem(b.content)) continue;
          const [p, r] = [a, b].map((q) =>
            Object.values(q.parameters)
              .flat()
              .filter((v): v is number => typeof v === "number")
              .map((v) => Math.round(v * 100)),
          );
          expect(
            p.some((x, k) => x * r[0] !== p[0] * r[k]),
            a.content,
          ).toBe(true);
        }
    });
    it("서술형 첫 장의 배치와 검산을 확인하고 채점, 정답, 조건, 해설, 그림 변조를 거부한다", () => {
      const compiled = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => {
        const draft = compiled.generate(-37, i);
        const check = verifyDraft(compiled, draft);
        expect(check.errors).toEqual([]);
        expect(check.valid).toBe(true);
        expect(check.checks).toContain("independent-solution");
        const page = studyProblem({
          ...draft,
          id: `${f.id}-${i}`,
          familyId: compiled.id,
          familyVersion: compiled.version,
          title: f.title,
          course: compiled.course,
          unitSections: compiled.unitSections,
          logicalKey: logicalKey(compiled, draft.parameters),
          contentDigest: contentDigest(draft),
          seed: -37,
          variant: i,
          requirements: [],
          figureSvg: null,
        });
        expect(page.nativeDescriptive?.modelAnswer).toBe(draft.solution);
        const seat = assessSeat(page, seatCapacities([page])[0]);
        expect(seat.risky, draft.content).toBe(false);
        const q = f.cases.find((q) => q.content === draft.content)!;
        expect(q.parameters).toEqual(draft.parameters);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("채점 기준 누락");
        rubric.criteria[0].scoring.partial[0].condition = "변조";
        for (const delta of [
          { rubric },
          ...nums(q.content).map((n, j) => ({
            content: change(q.content, j, n + 1),
          })),
          {
            content: f.cases[(f.cases.indexOf(q) + 1) % f.cases.length].content,
          },
          { answer: draft.answer + "." },
          { solution: draft.solution.slice(1) },
          { content: draft.content.slice(1) },
          { parameters: { ...draft.parameters, seed: 2 } },
          { figureSpec: { version: 2 } },
          { difficultyBasis: ["변조"] },
        ]) {
          expect(compiled.verify({ ...draft, ...delta }).valid).toBe(false);
        }
        return q;
      });
      expect(new Set(cycle).size).toBe(f.cases.length);
      cycle.forEach((q, i) => {
        const next = cycle[(i + 1) % cycle.length];
        expect(q.branch).not.toBe(next.branch);
        expect(q.answer).not.toBe(next.answer);
      });
    });
    it.each(f.cases)(
      "지면을 교정 전후에 풀고 중간 식과 모든 조사, 문장, 지면 훼손을 검사한다 %#",
      (q) => {
        const { corrected, changes } = proofreadReasoningCase(f, q);
        expect(changes).toEqual([]);
        expect(f.solve(q.content)).toBe(q.answer);
        expect(f.solve(corrected.content)).toBe(corrected.answer);
        expect(q.figureSpec).toBeUndefined();
        expect(
          q.content.replace(/\\,\\mathrm\{cm\}/g, "").length,
        ).toBeLessThanOrEqual(275);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const m of q.methods)
          expect(new Set(Object.values(m)).size).toBe(4);
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        for (const s of q.steps) {
          expect(s).toMatch(/다\.$/);
          expect(s).not.toMatch(
            /[?？]|(?:하자|해\s*보자|해요|습니다|봅시다)\.|단계|^\s*(?:\d+[.)]|[①-⑳])/,
          );
        }
        for (const s of [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
          f.insight,
        ]) {
          expect(s).not.toMatch(
            /NaN|undefined|Infinity|합는|합가|차은|차이이다|\$\$|방정식|좌표|연립|음수|기울기|최댓값|최솟값|함수|\\sqrt|\\pi|\\cdot/,
          );
          expect(bareNumbers(s)).toEqual([]);
          expect(runawayDecimals(s)).toEqual([]);
          expect(josaFaults(s)).toEqual([]);
          expect(s).not.toMatch(
            /\$(?:개|차례)(?:이|은|과|을)(?=\s|[,.])|\$(?:층|칸|번|줄|쌍)(?:가|는|와|를)(?=\s|[,.])/,
          );
          for (const [, formula] of s.matchAll(/\$([^$\n]+)\$/g))
            checkArithmetic(formula);
        }
        for (const invalid of [
          q.content + "\n",
          q.content + " 단서",
          q.content.slice(1),
          q.content.replace("$", ""),
          q.content.replace(data, "9999"),
        ])
          expect(() => f.solve(invalid)).toThrow();
        for (const sentence of q.content.split(/(?<=\.)\s+/))
          expect(() => f.solve(q.content.replace(sentence, ""))).toThrow();
        expect(() => f.solve(q.content, { version: 1 })).toThrow();
      },
    );
  });

it.each(secondLook.cases)(
  "층별 가림과 두 번 보인 개체를 직접 대조한다 %#",
  (q) => {
    const [front, back, visible, removed] = nums(q.content);
    expect(q.parameters).toEqual({ front, back, visible, removed });
    const pairs: number[][] = [];
    for (const [near, far] of [
      [front, back],
      [back, front],
    ]) {
      for (
        let height = removed;
        height <= Math.max(front, back) + visible;
        height++
      ) {
        const labels = span(1, height);
        const before = labels.map((layer) => Number(layer > near));
        if (before.reduce((a, b) => a + b, 0) !== visible) continue;
        const after = labels.map((layer) =>
          Number(layer > far && layer + removed <= height),
        );
        const types = labels.map((_, i) => 2 * before[i] + after[i]);
        pairs.push([
          height,
          types.filter((v) => v === 3).length,
          types.filter((v) => v === 1).length,
        ]);
      }
    }
    expect(pairs).toHaveLength(2);
    // A second view from the same side would reveal no new cube.
    expect(
      pairs.some(
        ([, both, fresh]) =>
          both !== Math.max(visible - removed, 0) || fresh > 0,
      ),
    ).toBe(true);
    expect(nums(q.answer)).toEqual(pairs.flat());
    [front, back, visible, removed].forEach((v, i) =>
      vary(secondLook, q, i, [v + 1, v - 1, 1, 2, 3]),
    );
    expect(() =>
      secondLook.solve(q.content.replace("반대쪽에서", "같은 쪽에서")),
    ).toThrow();
    expect(() => secondLook.solve(change(q.content, 3, 99))).toThrow();
  },
);

// Choose red/white separately at each visible position. Equal observation
// triples have the same possible continuations, so keep just their extremes.
it.each(threeSides.cases)(
  "세 방향의 기록을 만드는 모든 칠하기를 자리별로 누적한다 %#",
  (q) => {
    const [side, height, front, right, back] = nums(q.content);
    expect(q.parameters).toEqual({ side, height, front, right, back });
    let states = new Map<number, [number, number]>([[0, [0, 0]]]);
    const radix = side * height + 1;
    for (let i = 0; i < side; i++)
      for (let j = 0; j < side; j++) {
        const step =
          Number(i === 0) * radix * radix +
          Number(i === side - 1) +
          Number(j === side - 1) * radix;
        if (step === 0) continue;
        for (let k = 0; k < height; k++) {
          const next = new Map(states);
          for (const [key, [lo, hi]] of states) {
            const prev = next.get(key + step);
            next.set(
              key + step,
              prev
                ? [Math.min(prev[0], lo + 1), Math.max(prev[1], hi + 1)]
                : [lo + 1, hi + 1],
            );
          }
          states = next;
        }
      }
    const expected = states.get((front * radix + right) * radix + back)!;
    expect(nums(q.answer)).toEqual(expected);
    expect(expected[1]).toBeGreaterThan(expected[0]);
    // The two incorrect counts in the rubric must lie strictly outside
    // the allowable range even if two independent bounds are equal.
    const seen = front + right + back;
    expect(seen - nums(q.methods[1].error)[0]).toBeLessThan(expected[0]);
    expect(seen - nums(q.methods[2].error)[0]).toBeGreaterThan(expected[1]);
    const placements = q.steps.filter((s) => s.startsWith("두 번 셀 "));
    expect(placements).toHaveLength(2);
    placements.forEach((s, i) => {
      const ends = s.match(
        /맨 앞 기둥에 \$(\d+)\$개를 놓고, 맨 뒤 기둥에 \$\d+-\d+=(\d+)\$개를 놓는다/,
      )!;
      const [f, b] = ends.slice(1).map(Number);
      const parts = [f, b, front - f, back - b, right - f - b];
      const sizes = [1, 1, side - 1, side - 1, side - 2];
      expect(parts.every((n, j) => n >= 0 && n <= height * sizes[j])).toBe(
        true,
      );
      expect(parts.reduce((sum, n) => sum + n, 0)).toBe(expected[i]);
    });
    // Red in an interior cell would increase the maximum without changing a single view.
    expect(side * side * height - (side * 3 - 2) * height).toBeGreaterThan(0);
    for (const i of span(0, 4))
      vary(
        threeSides,
        q,
        i,
        span(i === 0 ? 3 : 1, i === 0 ? 6 : i === 1 ? 8 : side * height),
      );
    expect(() =>
      threeSides.solve(q.content.replace("적어도 한 방향", "오직 한 방향")),
    ).toThrow();
    expect(() =>
      threeSides.solve(change(q.content, 2, side * height + 1)),
    ).toThrow();
  },
);

it.each(emptyPlace.cases)(
  "앞줄을 빠짐없이 나누고 뒷줄의 받침, 빈칸과 전체 수를 검증한다 %#",
  (q) => {
    const [stock, ...heights] = nums(q.content);
    expect(q.parameters).toEqual({ heights, stock });
    const answers = new Set<string>();
    const differentHeights = new Set<string>();
    let differentBlanks = false;
    for (let a = 1; a < stock; a++)
      for (let b = 1; b < stock - a; b++) {
        const front = [a, b, stock - a - b];
        const possible = heights.map((h, i) =>
          span(0, h).filter((v) => Math.max(v, front[i]) === h),
        );
        for (const l of possible[0])
          for (const m of possible[1])
            for (const r of possible[2]) {
              const rear = [l, m, r];
              const occupied = rear.filter(Boolean);
              const same = new Set(occupied).size === 1;
              if (occupied.length !== 2) {
                if (same) differentBlanks = true;
                continue;
              }
              const empty = rear.indexOf(0);
              const record = `빈칸은 ${["왼쪽", "가운데", "오른쪽"][empty]}, 전체 $${stock + l + m + r}$개`;
              (same ? answers : differentHeights).add(record);
            }
      }
    expect(new Set(q.answer.split(" / "))).toEqual(answers);
    const trials = q.steps.filter((s) =>
      /^뒷줄 (왼쪽|가운데|오른쪽) 칸이 비면/.test(s),
    );
    const shown = new Set<string>();
    expect(trials).toHaveLength(3);
    trials.forEach((s, i) => {
      const example = s.match(
        /왼쪽부터 더하면 \$(\d+)\+(\d+)\+(\d+)=.*?뒷줄은 \$(\d+)\\times2=/,
      );
      if (!example) return;
      const [a, b, c, level] = example.slice(1).map(Number);
      expect(a + b + c).toBe(stock);
      expect(
        [a, b, c].map((v, j) => (j === i ? v : Math.max(v, level))),
      ).toEqual(heights);
      shown.add(
        `빈칸은 ${["왼쪽", "가운데", "오른쪽"][i]}, 전체 $${stock + level * 2}$개`,
      );
    });
    expect(shown).toEqual(answers);
    expect(differentBlanks, q.content).toBe(true);
    expect(
      [...differentHeights].some((row) => !answers.has(row)),
      q.content,
    ).toBe(true);
    for (const i of span(0, 3))
      vary(emptyPlace, q, i, span(1, i === 0 ? 20 : 9));
    expect(() =>
      emptyPlace.solve(q.content.replace("같은 높이", "다른 높이")),
    ).toThrow();
    expect(() => emptyPlace.solve(change(q.content, 0, 2))).toThrow();
  },
);

it.each(uncovered.cases)(
  "모든 세 기둥을 층으로 나누어 남는 층과 양 끝 조건을 대조한다 %#",
  (q) => {
    const [value, tall, second] = nums(q.content);
    const relation = q.content.includes("합은") ? "합" : "차";
    expect(q.parameters).toEqual({ tall, second, relation, value });
    const answers = new Set<string>();
    const missing = [new Set<string>(), new Set<string>(), new Set<string>()];
    const valid = new Set<string>();
    const heights = span(1, tall + 1);
    for (const a of heights)
      for (const b of heights)
        for (const c of heights) {
          const rows = heights.map(
            (layer) => [a, b, c].filter((h) => h >= layer).length,
          );
          const holds = [
            (relation === "합" ? a + c : Math.abs(a - c)) === value,
            rows.filter(Boolean).length === tall,
            rows.filter((r) => r >= 2).length === second,
          ];
          const record = `가운데 $${b}$층, 전체 $${a + b + c}$개`;
          if (holds.every(Boolean)) {
            valid.add([a, b, c].join());
            answers.add(record);
          }
          if (holds.filter(Boolean).length === 2)
            missing[holds.indexOf(false)].add(record);
        }
    for (const variants of missing)
      expect(
        [...variants].some((s) => !answers.has(s)),
        q.content,
      ).toBe(true);
    expect(new Set(q.answer.split(" / "))).toEqual(answers);
    const shown = q.steps
      .filter((s) => s.startsWith("앞에서부터 "))
      .map((s) => nums(s).slice(0, 3));
    expect(shown.every((triple) => valid.has(triple.join()))).toBe(true);
    expect(shown.flatMap(([a, b, c]) => [b, a + b + c])).toEqual(
      nums(q.answer),
    );
    for (const i of span(0, 2)) vary(uncovered, q, i, span(1, 16));
    expect(() => uncovered.solve(change(q.content, 2, tall + 1))).toThrow();
    expect(() =>
      uncovered.solve(q.content.replace("그때 보인", "새로 보인")),
    ).toThrow();
  },
);

it.each(misprint.cases)(
  "틀릴 수 있는 기록을 하나씩 고치고 모든 예를 실제 세 기둥과 맞춘다 %#",
  (q) => {
    const v = nums(q.content);
    expect(q.parameters).toEqual({
      fromFront: v.slice(0, 2),
      fromRight: v.slice(2),
    });
    const labels = [
      "앞에서 본 왼쪽",
      "앞에서 본 오른쪽",
      "오른쪽에서 본 앞줄",
      "오른쪽에서 본 뒷줄",
    ];
    const fixes = labels.map(() => [] as number[]);
    function realizable([l, r, f, b]: number[]) {
      return span(1, Math.min(l, f)).some(
        (h) => Math.max(h, b) === l && Math.max(h, r) === f,
      );
    }
    expect(realizable(v)).toBe(false);
    for (const i of span(0, 3)) {
      for (const n of span(1, 9)) {
        if (realizable(v.map((x, j) => (j === i ? n : x)))) fixes[i].push(n);
      }
      vary(misprint, q, i, span(1, 9));
    }
    const expected = fixes.flatMap((heights, i) =>
      heights.length
        ? [`${labels[i]}은 ${heights.map((h) => `$${h}$층`).join(", ")}`]
        : [],
    );
    expect(q.answer.split(" / ")).toEqual(expected);
    const examples = Array.from(
      q.steps
        .join(" ")
        .matchAll(
          /\$(\d+)\$층으로 고칠 때 세 기둥을 \$(\d+)\$층, \$(\d+)\$층, \$(\d+)\$층/g,
        ),
    );
    const proved = labels.map(() => [] as number[]);
    for (const sample of examples) {
      const [correction, x, y, z] = sample.slice(1).map(Number);
      const readings = [Math.max(x, z), y, Math.max(x, y), z];
      const diff = readings.flatMap((n, i) => (n === v[i] ? [] : [i]));
      expect(diff).toHaveLength(1);
      expect(readings[diff[0]]).toBe(correction);
      proved[diff[0]].push(correction);
    }
    expect(proved).toEqual(fixes);
    expect(() =>
      misprint.solve(q.content.replace("오른쪽 뒤", "왼쪽 뒤")),
    ).toThrow();
    expect(() =>
      misprint.solve(
        change(change(change(change(q.content, 0, 1), 1, 5), 2, 2), 3, 6),
      ),
    ).toThrow();
  },
);

// A second check in the horizontal layers, without the production row search.
// Keep every cheapest prefix ending at a given footprint, including all
// different heights of the front right corner at that cost.
it.each(steady.cases)(
  "각 층의 모든 자리에서 한 칸을 지운 투영을 확인하고 층을 겹친다 %#",
  (q) => {
    const [right, near, high] = nums(q.content);
    const keepTop = q.content.includes("위에서 본 모양은 그대로");
    expect(q.parameters).toEqual({ high, right, near, keepTop });
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
    ];
    const target = [near, high, high, high, high, right];
    const full = 511;
    type State = { cost: number; heights: Set<number> };
    let prev = new Map<number, State>([
      [full, { cost: 0, heights: new Set([0]) }],
    ]);
    for (let layer = 1; layer <= high; layer++) {
      const next = new Map<number, State>();
      for (
        let mask = layer === 1 || (keepTop && layer === 2) ? full : 0;
        mask <= full;
        mask++
      ) {
        const occupied = span(0, 8).filter((i) => mask & (1 << i));
        if (
          ![-1, ...occupied].every((remove) =>
            lines.every(
              (cells, j) =>
                cells.some((i) => i !== remove && Boolean(mask & (1 << i))) ===
                target[j] >= layer,
            ),
          )
        )
          continue;
        for (const [below, prefix] of prev) {
          if ((mask & below) !== mask) continue;
          const cost = prefix.cost + occupied.length;
          const best = next.get(mask);
          if (best && best.cost < cost) continue;
          const heights =
            best?.cost === cost ? best.heights : new Set<number>();
          for (const h of prefix.heights)
            heights.add(occupied.includes(2) ? layer : h);
          next.set(mask, { cost, heights });
        }
      }
      prev = next;
    }
    const best = Math.min(...[...prev.values()].map((s) => s.cost));
    const supported = new Set(
      [...prev.values()]
        .filter((s) => s.cost === best)
        .flatMap((s) => [...s.heights]),
    );
    expect(nums(q.answer)).toEqual([
      best,
      ...[...supported].sort((a, b) => a - b),
    ]);
    const examples = q.steps.filter((s) => s.startsWith("오른쪽 앞 끝을 "));
    expect(new Set(examples.map((s) => nums(s)[0]))).toEqual(supported);
    for (const example of examples) {
      const [corner, a, b, end, start, d, e] = nums(example);
      expect([end, start]).toEqual([corner, corner]);
      const stacks = [a, b, corner, high, high, d, high, high, e];
      expect(stacks.reduce((s, n) => s + n, 0)).toBe(best);
      for (const removed of span(0, 8)) {
        const left = stacks.map((n, i) => (i === removed ? n - 1 : n));
        if (keepTop) expect(Math.min(...left)).toBeGreaterThan(0);
        expect(
          lines.map((line) => Math.max(...line.map((i) => left[i]))),
        ).toEqual(target);
      }
    }
    for (const i of span(0, 2)) vary(steady, q, i, span(1, 9));
    witness(steady, q, [
      q.content.replace(
        keepTop
          ? "위에서 본 모양은 그대로여야 한다"
          : "위에서 본 모양은 바뀌어도 된다",
        keepTop
          ? "위에서 본 모양은 바뀌어도 된다"
          : "위에서 본 모양은 그대로여야 한다",
      ),
    ]);
    expect(() =>
      steady.solve(q.content.replace("어느 기둥", "맨 앞 기둥")),
    ).toThrow();
    expect(() => steady.solve(change(q.content, 2, 1))).toThrow();
  },
);

it.each(gap.cases)(
  "둘째 층의 모든 모양을 두 묶음으로 나누고 양쪽 받침을 따로 뺀다 %#",
  (q) => {
    const [width, first, second, short, long, one, two] = nums(q.content);
    expect([first, second]).toEqual([1, 2]);
    expect(q.parameters).toEqual({
      width,
      lengths: [short, long],
      supports: [one, two],
    });
    const arrangements: number[][] = [];
    for (let mask = 0; mask < 2 ** width; mask++) {
      const s = mask.toString(2).padStart(width, "0");
      const found = /^0*(1+)0(1+)0*$/.exec(s);
      if (!found) continue;
      if (
        [found[1].length, found[2].length].sort((a, b) => a - b).join() !==
        [short, long].join()
      )
        continue;
      arrangements.push([
        found[1].length,
        s.indexOf("1") + found[1].length + 1,
        +s[one - 1],
        +s[two - 1],
      ]);
    }
    expect(arrangements.some(([, , p, r]) => p && !r)).toBe(true);
    expect(arrangements.some(([, , p, r]) => !p && r)).toBe(true);
    const accepted = arrangements.filter(([, , p, r]) => p && r);
    const answers = [short, long].flatMap((len) => {
      const gaps = accepted
        .filter((a) => a[0] === len)
        .map((a) => a[1])
        .sort((a, b) => a - b);
      return gaps.length ? [len, ...gaps] : [];
    });
    expect(nums(q.answer)).toEqual(answers);
    const shown = q.steps
      .filter((s) => s.startsWith("왼쪽에 "))
      .flatMap((s) =>
        [...s.matchAll(/빈칸은 \$\d+\+(\d+)=(\d+)\$번이다\. 끝은/g)].map((m) =>
          [+m[1], +m[2]].join(),
        ),
      );
    expect(shown.sort()).toEqual(
      accepted.map(([len, g]) => [len, g].join()).sort(),
    );
    vary(gap, q, 0, [width + 1]);
    for (const i of [3, 4, 5, 6]) vary(gap, q, i, span(1, width));
    expect(() =>
      gap.solve(q.content.replace("한 칸 비웠다", "두 칸 비웠다")),
    ).toThrow();
    expect(() => gap.solve(change(q.content, 0, short + long))).toThrow();
  },
);

it.each(inverted.cases)(
  "위아래의 층을 한 장씩 맞대어 어떤 칸도 뜨거나 겹치지 않는지 확인한다 %#",
  (q) => {
    const [a, b, c, k] = nums(q.content);
    const middlePresent = q.content.includes("왼쪽과 가운데 두 칸");
    expect(q.parameters).toEqual({ front: [a, b, c], level: k, middlePresent });
    const fits = [new Set<number>(), new Set<number>()];
    const assemblies = [new Set<string>(), new Set<string>()];
    // The front right must meet either the front left or the absent rear
    // position, so these two independent limits suffice.
    const cap = c + Math.max(a, k - 1);
    for (let left = k; left < cap; left++)
      for (let middle = 1; middle < cap; middle++)
        for (let right = 1; right < k; right++) {
          if (middle >= k !== middlePresent) continue;
          const columns = [a, b, c, left, middle, right];
          const count = columns.reduce((s, v) => s + v, 0);
          if (count % 3) continue;
          const h = count / 3;
          if (Math.max(...columns) >= h) continue;
          const layers = span(1, h).map((level) =>
            columns.map((col) => col >= level),
          );
          for (const flip of [0, 1]) {
            const fitsEveryLayer = layers.every((layer, i) => {
              const top = layers[h - i - 1];
              const rows = [top.slice(0, 3), top.slice(3)];
              const turned =
                flip === 0
                  ? rows.reverse().flat()
                  : rows.flatMap((row) => row.reverse());
              return layer.every((occupied, j) => occupied !== turned[j]);
            });
            if (fitsEveryLayer) {
              fits[flip].add(h);
              assemblies[flip].add([h, left, middle, right].join());
            }
          }
        }
    const expected = ["앞뒤", "좌우"].flatMap((direction, i) => {
      const valid = [...fits[i]].sort((x, y) => x - y);
      return valid.length
        ? [`${direction}를 바꾸면 ${valid.map((h) => `$${h}$층`).join(", ")}`]
        : [];
    });
    expect(q.answer.split(" / ")).toEqual(expected);
    const examples = q.steps.filter((s) => s.startsWith("완성된 높이가 "));
    expect(new Set(examples.map((s) => nums(s)[0]))).toEqual(fits[0]);
    for (const example of examples) {
      const n = nums(example);
      expect(assemblies[0].has([n[0], n[3], n[6], n[9]].join())).toBe(true);
    }
    const side = q.steps
      .join(" ")
      .match(/뒷줄 왼쪽을 \$(\d+)-1=(\d+)\$층, 오른쪽을 \$(\d+)\$층/);
    expect(Boolean(side)).toBe(fits[1].size > 0);
    if (side)
      expect(assemblies[1].has([+side[1], +side[2], b, +side[3]].join())).toBe(
        true,
      );
    for (const i of span(0, 3)) vary(inverted, q, i, span(1, 9));
    witness(inverted, q, [
      q.content.replace(
        middlePresent ? "왼쪽과 가운데 두 칸" : "왼쪽 한 칸",
        middlePresent ? "왼쪽 한 칸" : "왼쪽과 가운데 두 칸",
      ),
    ]);
    expect(() =>
      inverted.solve(
        q.content.replace("앞뒤만 또는 좌우만", "앞뒤와 좌우 모두"),
      ),
    ).toThrow();
    expect(() => inverted.solve(change(q.content, 3, 1))).toThrow();
  },
);

// Whole-cube occupancy under quarter turns. Include all 24 physical
// orientations and translations, but never a mirror reflection.
type Block = [number, number, number];
function rotationKey(shape: Block[]) {
  const queue = [shape],
    seen = new Set<string>();
  for (const cubes of queue) {
    const min = [0, 1, 2].map((i) => Math.min(...cubes.map((c) => c[i])));
    const key = cubes
      .map((c) => c.map((v, i) => v - min[i]).join("."))
      .sort()
      .join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push(
      cubes.map<Block>(([a, b, c]) => [b, -a, c]),
      cubes.map<Block>(([a, b, c]) => [a, c, -b]),
    );
  }
  return [...seen].sort()[0];
}
it.each(branches.cases)(
  "모든 공간 회전으로 붙인 모양을 실제로 포갠다 %#",
  (q) => {
    const [total, post, limit] = nums(q.content);
    expect(q.parameters).toEqual({ total, post, limit });
    const n = total - 3;
    const shapes = new Map<string, number[][]>();
    for (let i = 1; i <= limit; i++)
      for (const side of [1, -1]) {
        const cubes: Block[] = span(1, n).map<Block>((v) => [v, 0, 0]);
        cubes.push([post, 0, 1], [post, 0, 2], [i, side, 0]);
        const key = rotationKey(cubes);
        shapes.set(key, [...(shapes.get(key) ?? []), [side, i]]);
      }
    const groups = [...shapes.values()];
    expect(groups.every((g) => g.length <= 2)).toBe(true);
    const paired = groups
      .filter((g) => g.length === 2)
      .map((g) => {
        expect(new Set(g.map((a) => a[0]))).toEqual(new Set([1, -1]));
        return [g.find((a) => a[0] === 1)![1], g.find((a) => a[0] === -1)![1]];
      })
      .sort(([a], [b]) => a - b);
    expect(nums(q.answer)).toEqual([shapes.size, ...paired.flat()]);
    for (const i of span(0, 2)) vary(branches, q, i, span(1, 22));
    expect(() => branches.solve(change(q.content, 1, n + 1))).toThrow();
    expect(() => branches.solve(change(q.content, 2, n + 1))).toThrow();
    expect(() => branches.solve(q.content.replace("뒷면", "아랫면"))).toThrow();
  },
);

it.each(wall.cases)(
  "세워 둘 모든 막대 위치를 고른 뒤 두 층에 남은 자리를 각각 덮는다 %#",
  (q) => {
    const [rods, upright, place] = nums(q.content);
    expect(q.parameters).toEqual({ rods, place, upright });
    const width = rods + 1,
      positions = [new Set<number>(), new Set<number>()];
    for (let mask = 0; mask < 2 ** width; mask++) {
      const columns = mask.toString(2).padStart(width, "0");
      if (
        columns[place - 1] === "1" ||
        columns.replaceAll("0", "").length !== upright
      )
        continue;
      for (const layer of [0, 1])
        for (const p of span(1, width)) {
          if (columns[p - 1] === "1" || (!layer && p === place)) continue;
          const rows = [columns.split(""), columns.split("")];
          rows[0][place - 1] = "1";
          rows[layer][p - 1] = "1";
          if (
            rows.every((row) =>
              row
                .join("")
                .split("1")
                .every((segment) => segment.length % 2 === 0),
            )
          )
            positions[layer].add(p);
        }
    }
    const hits = positions.flatMap((p, i) => (p.size ? [i] : []));
    expect(hits).toHaveLength(1);
    expect(q.answer.startsWith(hits[0] ? "위층" : "아래층")).toBe(true);
    expect(nums(q.answer)).toEqual(
      [...positions[hits[0]]].sort((a, b) => a - b),
    );
    const shown = new Set<number>();
    for (const step of q.steps.filter((s) => s.startsWith("차이가 "))) {
      for (const example of step.split(/(?=\$\d+\$번째라면 바깥에)/).slice(1)) {
        const slot = nums(example)[0];
        const valid = positions[hits[0]].has(slot);
        expect(example.includes("불가능하다")).toBe(!valid);
        if (!valid) continue;
        shown.add(slot);
        const placed = example.match(
          /왼쪽에 \$(\d+)\$쌍, 오른쪽에 \$\d+-\d+=(\d+)\$쌍/,
        );
        const [l, r] = placed ? placed.slice(1).map(Number) : [0, 0];
        expect(2 * l).toBeLessThanOrEqual(Math.min(place, slot) - 1);
        expect(2 * r).toBeLessThanOrEqual(width - Math.max(place, slot));
        expect(2 * (l + r) + Math.abs(slot - place) + upright).toBe(rods);
      }
    }
    expect(shown).toEqual(positions[hits[0]]);
    for (const i of span(0, 2)) vary(wall, q, i, span(i === 1 ? 0 : 1, 11));
    expect(() => wall.solve(change(q.content, 1, rods + 1))).toThrow();
    expect(() => wall.solve(change(q.content, 2, width + 1))).toThrow();
    expect(() => wall.solve(q.content.replace("좌우로", "앞뒤로"))).toThrow();
  },
);

const triple = "가로를 삼등분하여 양쪽을 가운데로 접어 포갰다";
const quarter =
  "오른쪽 반을 왼쪽 반에 포개고 다시 오른쪽 반을 왼쪽 반에 포갰다";
it.each(crease.cases)(
  "백분의 일 센티미터 눈금마다 종이를 접은 위치를 찾고 원통을 한 바퀴 돈다 %#",
  (q) => {
    const [diameter, offset, pi] = nums(q.content);
    const thirds = q.content.includes(triple);
    expect(q.parameters).toEqual({ diameter, offset, thirds });
    expect(pi).toBe(3.14);
    const size = diameter * 314;
    const marks: number[] = [];
    for (let i = 0; i < size; i++) {
      const half = Math.min(i, size - i);
      const folded = thirds
        ? i < size / 3
          ? size / 3 - i
          : i < (2 * size) / 3
            ? i - size / 3
            : size - i
        : Math.min(half, size / 2 - half);
      if (folded === Math.round(offset * 100)) marks.push(i);
    }
    expect(marks).toHaveLength(thirds ? 3 : 4);
    const edges = new Set(marks);
    const widths: number[] = [];
    let seam = 0,
      run = 0,
      contains = false;
    for (let d = 1; d <= size; d++) {
      const p = (marks[0] + d) % size;
      if (p === 0) contains = true;
      run++;
      if (!edges.has(p)) continue;
      widths.push(run);
      if (contains) seam = run;
      run = 0;
      contains = false;
    }
    expect(nums(q.answer).map((v) => Math.round(v * 100))).toEqual([
      ...widths.sort((a, b) => a - b),
      seam,
    ]);
    expect(q.content).toContain(thirds ? triple : quarter);
    witness(crease, q, [
      q.content.replace(thirds ? triple : quarter, thirds ? quarter : triple),
    ]);
    vary(crease, q, 0, [diameter + 6]);
    vary(crease, q, 1, [1.25, 1.8, 2]);
    expect(() => crease.solve(change(q.content, 1, 99))).toThrow();
    expect(() => crease.solve(change(q.content, 2, 3.1))).toThrow();
    expect(() =>
      crease.solve(q.content.replace("왼쪽 끝에서", "오른쪽 끝에서")),
    ).toThrow();
  },
);

// A row transfer independent of the skyline solver. States are the occupied
// sites in the next two rows. Fill to the end of this row, then forget it.
function tileCounts(w: number, h: number) {
  const stride = Math.min(w, h),
    rows = Math.max(w, h),
    base = 2 ** stride;
  let states = new Map<number, Set<number>>([[0, new Set([0])]]);
  for (let i = 0; i < rows; i++) {
    const next = new Map<number, Set<number>>();
    function visit(
      now: number,
      after: number,
      last: number,
      added: number,
      counts: Set<number>,
    ) {
      if (now === base - 1) {
        const key = after * base + last;
        const hits = next.get(key) ?? new Set<number>();
        for (const n of counts) hits.add(n + added);
        next.set(key, hits);
        return;
      }
      const start = ~now & (now + 1);
      for (const [width, height] of [
        [2, 3],
        [3, 2],
      ]) {
        const bits = start * ((1 << width) - 1);
        if (
          i + height > rows ||
          bits >= base ||
          now & bits ||
          after & bits ||
          (height === 3 && last & bits)
        )
          continue;
        visit(
          now | bits,
          after | bits,
          height === 3 ? last | bits : last,
          added + Number(w > h ? width === 3 : height === 3),
          counts,
        );
      }
    }
    for (const [mask, options] of states)
      visit(Math.floor(mask / base), mask % base, 0, 0, options);
    states = next;
  }
  return [...(states.get(0) ?? [])].sort((a, b) => a - b);
}
it.each(cover.cases)(
  "전개도를 모눈 한 줄씩 채워 모든 방향별 장수와 바뀐 둘레·높이를 비교한다 %#",
  (q) => {
    const [rim, height, unit] = nums(q.content);
    expect(q.parameters).toEqual({ rim, height });
    expect(unit).toBe(1);
    const counts = tileCounts(rim, height);
    // Without the grid size, half-centimetre squares also work. Even the
    // layout with no vertical pieces then needs a different sheet count.
    const allAcross = ((2 * rim) / 3) * ((2 * height) / 2);
    expect(Number.isInteger(allAcross)).toBe(true);
    expect(nums(q.answer)[1]).not.toBe(allAcross);
    expect(counts.length).toBeGreaterThan(1);
    expect(nums(q.answer)).toEqual(
      counts.flatMap((v) => [v, (rim * height) / 6 - v]),
    );
    const corners = q.steps
      .join(" ")
      .match(/정사각형을 가로 \$(\d+)\$개, 세로 \$(\d+)\$개로 나누면/)!;
    const [across, down] = corners.slice(1).map(Number);
    expect(across * 6).toBeLessThanOrEqual(rim);
    expect(down * 6).toBeLessThanOrEqual(height);
    const turned = q.steps
      .filter((s) => s.startsWith("정사각형 "))
      .map((s) => nums(s)[0]);
    expect(turned).toEqual(span(1, across * down));
    expect(turned.map((n) => n * 6)).toEqual(counts.slice(1));
    for (const [idx, other] of [
      [0, 3],
      [1, 2],
    ]) {
      const altered = vary(cover, q, idx, [other]);
      const [w, h] = nums(altered);
      expect(nums(cover.solve(altered))).toEqual(
        tileCounts(w, h).flatMap((n) => [n, (w * h) / 6 - n]),
      );
    }
    expect(() => cover.solve(change(q.content, 0, 1))).toThrow();
    expect(() => cover.solve(change(q.content, 2, 2))).toThrow();
    expect(() =>
      cover.solve(
        q.content.replace("높이 방향이면 세로", "높이 방향이면 가로"),
      ),
    ).toThrow();
  },
);
