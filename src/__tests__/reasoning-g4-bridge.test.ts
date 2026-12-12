import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  conceptsUsed,
  negativeSigns,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g4BridgeFamilies,
  g4BridgeAnchors,
} from "@/lib/examStudy/families/reasoning/g4Bridge";
import { g4DepthFamilies } from "@/lib/examStudy/families/reasoning/g4Depth";
import { g4MediumFamilies } from "@/lib/examStudy/families/reasoning/g4Medium";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";

const familyOf = (key: string) =>
  g4BridgeFamilies.find((f) => f.id === `reasoning-g4-bridge-${key}`)!;
const series = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const digits = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const shape = (s: string) =>
  s
    .replace(/\d+(?:\.\d+)?/g, "#")
    .replace(/\$(?:으로|로|은|는|이|가|와|과|을|를)(?![가-힣])/g, "$");
const terms: Record<string, string> = {
  "e4-2-5-2-c2": "변화량 비교하기",
  "e4-2-4-7-c2": "직사각형의 성질",
  "e4-2-4-7-c3": "정사각형의 성질",
  "e4-1-6-2-c1": "반복 묶음",
  "e4-1-2-6-c1": "사각형의 네 각의 크기의 합",
  "e4-1-2-6-c2": "사각형 각의 합이 되는 까닭",
  "e4-1-3-6-c1": "나머지",
  "e4-1-3-6-c2": "나머지의 범위",
  "e4-1-5-3-c1": "막대그래프로 비교하기",
  "e4-1-5-3-c2": "그래프에서 차이 읽기",
  "e4-2-2-2-c2": "이등변삼각형의 성질",
  "e4-2-2-2-c3": "같은 두 각 구하기",
};

it("교재의 두 출처에 실린 같은 차시의 핵심 개념만 연결한다", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e4.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e4.json", "utf8"),
  ) as {
    sectionKey: string;
    grade: string;
    title: string;
    conceptIds: string[];
  }[];
  expect(Object.keys(g4BridgeAnchors).sort()).toEqual(
    g4BridgeFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(g4BridgeAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  const old = [
    ...g4MediumFamilies,
    ...g4DepthFamilies,
    ...lowerFamilies.filter((f) => f.grade === "초4"),
  ];
  const seen = new Set(
    old.flatMap((f) => f.cases.map((c) => shape(c.content))),
  );
  for (const f of g4BridgeFamilies) {
    expect(f.id).toMatch(/^reasoning-g4-bridge-[a-z]+(-[a-z]+)*$/);
    expect(f.grade).toBe("초4");
    expect(f.section).not.toContain("1-3-2");
    const ids = g4BridgeAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const entry = concepts.find((c) => c.id === id)!;
      expect(entry.term).toBe(terms[id]);
      expect(entry.section.split("::").at(-1)).toBe(f.section);
      const lesson = lessons.find((l) => l.sectionKey === entry.section)!;
      expect(lesson.grade).toBe(f.grade);
      expect(lesson.title).toBe(f.section);
      expect(lesson.conceptIds).toContain(id);
    }
    for (const c of f.cases) {
      const pattern = shape(c.content);
      expect(seen.has(pattern), c.content).toBe(false);
      seen.add(pattern);
    }
  }
});

const rendered = new Set<string>();
function checkMath(s: string) {
  if (rendered.has(s)) return;
  katex.renderToString(s, {
    strict: "error",
    throwOnError: true,
    trust: false,
  });
  expect(s.replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(/[A-Z]/);
  const formula = s.replaceAll("^\\circ", "");
  if (/[=<>]/.test(formula)) {
    const sides = formula.split(/([=<>])/);
    const evaluate = (value: string) => {
      expect(value, s).toMatch(
        /^\d+(?:\.\d+)?(?:(?:[+-]|\\times|\\div)\d+(?:\.\d+)?)*$/,
      );
      return value.split(/(?=[+-])/).reduce((sum, term) => {
        const [head, ...ops] = term.split(/(\\times|\\div)/);
        let n = Number(head);
        for (let i = 0; i < ops.length; i += 2)
          n =
            ops[i] === "\\times"
              ? n * Number(ops[i + 1])
              : n / Number(ops[i + 1]);
        return sum + n;
      }, 0);
    };
    for (let j = 1; j < sides.length; j += 2) {
      const x = evaluate(sides[j - 1]),
        y = evaluate(sides[j + 1]);
      expect(
        sides[j] === "=" ? x === y : sides[j] === "<" ? x < y : x > y,
        s,
      ).toBe(true);
    }
  }
  rendered.add(s);
}

for (const family of g4BridgeFamilies) {
  describe(family.id, () => {
    const cases = family.cases;
    it("조건·풀이 갈래·정답을 구분하고 순환 경계까지 섞는다", () => {
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["parameters", "methods", "steps"] as const)
        expect(new Set(cases.map((c) => stableStringify(c[key]))).size).toBe(
          cases.length,
        );
      for (const key of ["branch", "answer"] as const)
        for (const c of cases)
          expect(
            cases.filter((k) => k[key] === c[key]).length,
          ).toBeLessThanOrEqual(cases.length / 2);
      const adapter = createReasoningFamily(family);
      const cycle = cases.map((_, i) => adapter.generate(-11, i));
      const order = cycle.map((d) =>
        cases.find((c) => c.content === d.content)!,
      );
      expect(new Set(order).size).toBe(cases.length);
      for (const [i, draft] of cycle.entries()) {
        const next = (i + 1) % cases.length;
        expect(order[i].branch).not.toBe(order[next].branch);
        expect(order[i].answer).not.toBe(order[next].answer);
        expect(verifyDraft(adapter, draft).errors).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("서술형 부분점수 없음");
        rubric.criteria[0].scoring.partial[0].condition = "답만 맞으면 된다.";
        for (const damage of [
          { content: cycle[next].content },
          { parameters: cycle[next].parameters },
          { answer: cycle[next].answer },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { figureSpec: { version: 1 } },
          { rubric },
        ])
          expect(adapter.verify({ ...draft, ...damage }).valid).toBe(false);
      }
    });
    it.each(cases)("발문·독립 검산·조사·전 수식·훼손 검사 %#", (c) => {
      expect(family.solve(c.content)).toBe(c.answer);
      expect(c.figureSpec).toBeUndefined();
      expect(c.branch).toMatch(/^[가-힣 ]+$/);
      expect(Object.keys(c.parameters).join(" ")).not.toMatch(
        /answer|steps?|result|seed|solution|branch|case|index|method/i,
      );
      expect(proofreadReasoningCase(family, c).changes).toEqual([]);
      expect(c.methods.length).toBeGreaterThanOrEqual(
        family.difficulty === "심화상" ? 3 : 2,
      );
      for (const method of c.methods) {
        expect(new Set(Object.values(method)).size).toBe(4);
        expect(
          Math.min(...Object.values(method).map((v) => v.length)),
        ).toBeGreaterThan(10);
      }
      expect(c.steps.length).toBeGreaterThanOrEqual(6);
      expect(c.steps.at(-1)).toContain(c.answer);
      for (const step of c.steps) {
        expect(step).toMatch(/다\.$/);
        expect(step).not.toMatch(
          /[?？]|하자|해보자|보자|봅시다|하세요|세요|[습입]니다|까요|(?:^|\n)\s*(?:\d+[.)]|\(\d+\)|[①-⑳])|\d+\s*단계/,
        );
      }
      const all = [
        c.content,
        c.answer,
        ...c.steps,
        ...c.methods.flatMap((m) => Object.values(m)),
      ].join("\n");
      for (const check of [
        bareNumbers,
        josaFaults,
        conceptsUsed,
        negativeSigns,
        runawayDecimals,
      ])
        expect(check(all)).toEqual([]);
      expect(all).not.toMatch(
        /NaN|undefined|Infinity|\$\$|방정식|미지수|음수|좌표|평균|최댓값|최솟값|약수|공배수|기울기|통분|약분|\\sqrt|\\le|\\ge/,
      );
      const pieces = all.split("$");
      expect(pieces.length % 2).toBe(1);
      for (let i = 1; i < pieces.length; i += 2) checkMath(pieces[i]);
      const q = c.content;
      for (const damaged of [
        q.slice(1),
        q.slice(0, -1),
        q.split("\n\n")[0],
        q + "\n",
        q + " 다른 조건이 있다.",
        q.replace(/\d+/, "-1"),
        q.replace(/\d+/, "000"),
        q.replace(/\d+/, "98765432109876"),
        q.replace(/\$[^$]+\$/, "□"),
      ])
        expect(() => family.solve(damaged), damaged).toThrow();
      expect(() => family.solve(q, { version: 2 })).toThrow();
    });
  });
}

const point = familyOf("move-point");
const days = ["월요일", "화요일", "수요일", "목요일", "금요일"];
// The set of all feasible changes at the first successful cap includes
// both ends of the graph. No assumption about where the largest jump is.
function pointAnswer(unit: number, monday: number, moves: readonly number[]) {
  const row = [monday];
  for (const x of moves) row.push(row.at(-1)! + unit * x);
  if (row.some((v) => v < 0)) return null;
  for (let cap = 0; cap <= Math.max(...row) + unit; cap += unit) {
    const found: string[] = [];
    for (let d = 0; d < 5; d++) {
      const neighbours = [row[d - 1], row[d + 1]].filter(
        (n) => n !== undefined,
      );
      if (
        moves.some((v, i) => d !== i && d !== i + 1 && Math.abs(v * unit) > cap)
      )
        continue;
      for (
        let v = Math.max(0, Math.max(...neighbours) - cap);
        v <= Math.min(...neighbours) + cap;
        v += unit
      ) {
        if (v !== row[d]) found.push(`${days[d]} $${v}$명`);
      }
    }
    if (found.length)
      return `가장 큰 차는 $${cap}$명이고, 가능한 변경은 ${found.join(", ")}`;
  }
  throw Error("이동할 수 있는 점이 없다.");
}

it.each(point.cases)(
  "한 점을 옮기는 최선의 방법 전체와 각 눈금·방향 단서의 필요성 %#",
  (q) => {
    const { unit, monday, moves } = q.parameters as {
      unit: number;
      monday: number;
      moves: number[];
    };
    expect(pointAnswer(unit, monday, moves)).toBe(q.answer);
    expect(pointAnswer(1, monday, moves)).not.toBe(q.answer);
    expect(pointAnswer(unit, monday + unit, moves)).not.toBe(q.answer);
    for (let i = 0; i < 4; i++) {
      expect(
        series(-9, 9).some((d) => {
          const changed = moves.slice();
          changed[i] = d;
          const answer = pointAnswer(unit, monday, changed);
          return answer !== null && answer !== q.answer;
        }),
      ).toBe(true);
    }
    const next = q.content.replace(
      `$${monday}$명이고`,
      `$${monday + unit}$명이고`,
    );
    expect(point.cases.some((c) => c.content === next)).toBe(false);
    expect(point.solve(next)).toBe(pointAnswer(unit, monday + unit, moves));
    expect(() =>
      point.solve(q.content.replace("하루의 점만", "이틀의 점만")),
    ).toThrow();
  },
);

const two = familyOf("two-days");
it.each(two.cases)(
  "이틀 기록 셋과 비교 둘을 하나씩 뺀 반례, 같을 때의 경계까지 검산 %#",
  (q) => {
    const {
      tueWed: p,
      wedThu: r,
      thuFri: s,
      more,
      less,
      allowMoreTie: left,
      allowLessTie: right,
    } = q.parameters as {
      tueWed: number;
      wedThu: number;
      thuFri: number;
      more: string;
      less: string;
      allowMoreTie: boolean;
      allowLessTie: boolean;
    };
    const counter = new Set<number>();
    const legal: string[] = [];
    const ties = new Set<number>();
    // All gains in a valid record are bounded by one of the given totals.
    // Search the same box for a witness violating exactly one clue.
    const values = series(0, Math.max(p, r, s));
    const [i, j, k, l] = [...(more + less)].map((day) =>
      "화수목금".indexOf(day),
    );
    for (const a of values)
      for (const b of values)
        for (const c of values)
          for (const d of values) {
            if (a + b !== p && b + c !== r) continue;
            const v = [a, b, c, d];
            const test = [
              a + b === p,
              b + c === r,
              c + d === s,
              v[i] > v[j] || (left && v[i] === v[j]),
              v[k] < v[l] || (right && v[k] === v[l]),
            ];
            if (test.every(Boolean)) legal.push(`$(${v.join(", ")})$`);
            else if (test.filter((x) => !x).length === 1)
              counter.add(test.indexOf(false));
            if (test[0] && test[1] && test[2]) {
              if (test[4] && v[i] === v[j]) ties.add(3);
              if (test[3] && v[k] === v[l]) ties.add(4);
            }
          }
    expect(counter).toEqual(new Set([0, 1, 2, 3, 4]));
    expect(ties).toEqual(new Set([3, 4]));
    expect(legal.length).toBeGreaterThanOrEqual(2);
    expect(legal.join(", ")).toBe(q.answer);
    expect(() => two.solve(q.content.replace("전날", "이틀 전"))).toThrow();
    const next = q.content.replace(
      /\$(\d+)\$개/g,
      (_, n) => `$${Number(n) + 2}$개`,
    );
    expect(two.cases.some((c) => c.content === next)).toBe(false);
    expect(two.solve(next)).toBe(
      q.answer.replace(/\d+/g, (n) => String(Number(n) + 1)),
    );
  },
);

const grids = familyOf("grid-squares");
it.each(grids.cases)(
  "칸의 네 경계를 전수 선택해 정사각형과 안쪽의 선을 대조한다 %#",
  (q) => {
    const { widths, heights, rule } = q.parameters as {
      widths: number[];
      heights: number[];
      rule: string;
    };
    const allowed: Record<string, (x: number, y: number) => boolean> = {
      "가로선이 세로선보다 많다": (x, y) => x < y,
      "세로선이 가로선보다 많다": (x, y) => x > y,
      "가로선과 세로선의 수가 같다": (x, y) => x === y,
      "한 방향의 선만 있다": (x, y) =>
        Math.min(x, y) === 1 && Math.max(x, y) > 1,
      "두 방향의 선이 모두 있다": (x, y) => x > 1 && y > 1,
      "두 방향의 선을 합쳐 두 줄이다": (x, y) => x + y === 4,
      "두 방향의 선을 합쳐 세 줄이다": (x, y) => x + y === 5,
    };
    const sum = (u: number[]) => u.reduce((a, b) => a + b, 0);
    function count(w: number[], h: number[], restricted = true) {
      const tally = new Map<number, number>();
      for (let x = 0; x < w.length; x++)
        for (let X = x + 1; X <= w.length; X++)
          for (let y = 0; y < h.length; y++)
            for (let Y = y + 1; Y <= h.length; Y++) {
              if (restricted && !allowed[rule](X - x, Y - y)) continue;
              const a = sum(w.slice(x, X)),
                b = sum(h.slice(y, Y));
              if (a === b) tally.set(a, (tally.get(a) ?? 0) + 1);
            }
      return [...tally.keys()]
        .sort((a, b) => a - b)
        .flatMap((n) => [n, tally.get(n)!]);
    }
    expect(count(widths, heights)).toEqual(digits(q.answer));
    expect(count(widths, heights, false)).not.toEqual(digits(q.answer));
    for (const side of [widths, heights])
      for (let i = 0; i < side.length; i++) {
        const replacement = side.slice();
        replacement[i] = 30;
        expect(
          side === widths
            ? count(replacement, heights)
            : count(widths, replacement),
        ).not.toEqual(digits(q.answer));
      }
    const next = q.content.replace(
      /(\d+)\\,/g,
      (_, v) => `${2 * Number(v)}\\,`,
    );
    expect(grids.solve(next)).toBe(
      q.answer.replace(/(\d+)\\,/g, (_, v) => `${2 * Number(v)}\\,`),
    );
    expect(() => grids.solve(q.content.replace("안쪽", "바깥쪽"))).toThrow();
  },
);

const patterns = familyOf("patterns");
it.each(patterns.cases)(
  "두 출발점에서 직접 붙인 무늬와 방향·묶음을 바꾼 반례를 대조한다 %#",
  (q) => {
    const { size, top, bottom } = q.parameters as {
      size: number;
      top: string;
      bottom: string;
    };
    const solve = (n: number, a: string, b: string, backward = true) => {
      const up = a.repeat(n).slice(0, n),
        down = [...b.repeat(n).slice(0, n)];
      if (backward) down.reverse();
      const matches = series(1, n).filter((t) => up[t - 1] === down[t - 1]);
      return [matches.length, matches.at(-1)];
    };
    const expected = digits(q.answer);
    expect(solve(size, top, bottom)).toEqual(expected);
    expect(solve(size, top, bottom, false)).not.toEqual(expected);
    expect(solve(size, top + top[0], bottom)).not.toEqual(expected);
    expect(
      ["○", "△", "□"].some(
        (k) =>
          stableStringify(solve(size, top, bottom + k)) !==
          stableStringify(expected),
      ),
    ).toBe(true);
    const n = size + 10;
    expect(
      digits(patterns.solve(q.content.replace(`$${size}$칸`, `$${n}$칸`))),
    ).toEqual(solve(n, top, bottom));
    expect(() =>
      patterns.solve(q.content.replace("오른쪽 끝부터", "왼쪽 끝부터")),
    ).toThrow();
  },
);

const angles = familyOf("angle-pairs");
it.each(angles.cases)(
  "사각형을 만드는 두 삼각형과 네 단서 각각의 반례 %#",
  (q) => {
    const { ab, bc, relation, value, clue } = q.parameters as {
      ab: number;
      bc: number;
      relation: string;
      value: number;
      clue: string;
    };
    const answers: number[][] = [];
    const missing = new Set<number>();
    // A and D are tried directly. Integral angles suffice for these cases:
    // their sum is fixed and the difference or the ratio divides it exactly.
    if (relation === "차") expect((360 - bc - value) % 2).toBe(0);
    else expect((360 - bc) % (value + 1)).toBe(0);
    for (let a = 1; a < 180; a++)
      for (let d = 1; d < 180; d++) {
        const pair = 360 - a - d;
        const relationOK =
          relation === "차"
            ? Math.abs(a - d) === value
            : a === value * d || d === value * a;
        if (pair !== bc && !relationOK) continue;
        for (let b = 1; b < 180; b++) {
          const c = pair - b;
          if (c < 1 || c >= 180) continue;
          const row = [a, b, c, d];
          const target = clue.includes("ABC") ? b : c;
          const property = clue.includes("직각")
            ? row.includes(90)
            : clue.includes("세 각")
              ? row.filter((n) => (clue.includes("예각") ? n < 90 : n > 90))
                  .length === 3
              : clue.includes("보다")
                ? clue.includes("크다")
                  ? b > c
                  : b < c
                : clue.includes("예각")
                  ? target < 90
                  : target > 90;
          const checks = [a + b === ab, b + c === bc, relationOK, property];
          if (checks.every(Boolean)) answers.push(row);
          if (checks.filter(Boolean).length === 3)
            missing.add(checks.indexOf(false));
        }
      }
    expect(answers).toEqual([digits(q.answer)]);
    expect(missing).toEqual(new Set([0, 1, 2, 3]));
    const [A, B, C, D] = answers[0];
    const [u, v] = digits(q.steps.at(-2)!);
    expect(Math.min(u, v, A - u, C - v)).toBeGreaterThan(0);
    expect(u + v + B).toBe(180);
    expect(A - u + C - v + D).toBe(180);
    expect(q.steps.at(-2)).toContain("\\overline{\\mathrm{AC}}");
    expect(() => angles.solve(q.content.replace("DAB", "DBA"))).toThrow();
    expect(() =>
      angles.solve(q.content.replace("\\mathrm", "\\mathit")),
    ).toThrow();
  },
);

const printFamily = familyOf("prints");
it.each(printFamily.cases)(
  "여덟 묶음까지의 모든 원본 수를 인화하고 한 단서씩 바꾼 주문도 검산한다 %#",
  (q) => {
    const {
      bundle: d,
      copies: t,
      before: p,
      after: z,
      record,
      amount,
    } = q.parameters as {
      bundle: number;
      copies: number;
      before: number;
      after: number;
      record: string;
      amount: number;
    };
    const goal = record === "남음" ? amount : d - amount;
    const result = new Set<number>(),
      witnesses = new Set<string>();
    for (let n = 1; n <= 8 * d; n++) {
      const output = (n + p) * t + z;
      const legal = n + p > 0 && output >= 0;
      if (legal && output % d === goal) result.add(n % d);
      if (digits(q.answer).includes(n % d)) continue;
      if (legal) witnesses.add("amount");
      for (let k = 1; k < d; k++) {
        if (legal && (n + p) * k + z > 0 && ((n + p) * k + z) % d === goal)
          witnesses.add("copies");
        const chosen = n + Math.sign(p) * k;
        if (chosen > 0 && (chosen * t + z) % d === goal)
          witnesses.add("before");
        if (n + p > 0 && ((n + p) * t + Math.sign(z) * k) % d === goal)
          witnesses.add("after");
      }
    }
    expect([...result].sort((a, b) => a - b)).toEqual(digits(q.answer));
    expect(result.size).toBeGreaterThan(1);
    expect(witnesses).toContain("amount");
    expect(witnesses).toContain("copies");
    if (p) expect(witnesses).toContain("before");
    if (z) expect(witnesses).toContain("after");
    expect(() =>
      printFamily.solve(q.content.replace(`$${amount}$장이`, `$${d}$장이`)),
    ).toThrow();
    expect(() =>
      printFamily.solve(
        q.content.replace("처음 고른 사진을 $", "처음 고른 사진을 $9"),
      ),
    ).toThrow();
  },
);

const market = familyOf("market");
it.each(market.cases)(
  "일요일 이름 여섯 배치의 합계 순위, 동점과 두 비교의 반례 %#",
  (q) => {
    const { sat, sun, gap, rule } = q.parameters as {
      sat: number[];
      sun: number[];
      gap: number;
      rule: string;
    };
    const ranks = (u: number, v: number, w: number) => {
      const [low, mid, high] = [u, v, w].sort((a, b) => a - b);
      const rank: Record<string, boolean> = {
        "다의 막대는 가보다 길다": w > u,
        "다의 막대는 나보다 짧다": w < v,
        "다의 막대는 가보다 짧지 않다": w >= u,
        "다의 막대는 나보다 길지 않다": w <= v,
        "다의 막대만 가장 길다": high === w && mid < high,
        "다의 막대만 가장 짧다": low === w && low < mid,
        "다의 막대는 한 막대보다 길고 나머지 막대보다 짧다":
          mid === w && low < mid && mid < high,
        "다와 길이가 같은 막대가 있다": w === u || w === v,
        "다보다 긴 막대는 없다": high === w,
        "다보다 짧은 막대는 없다": low === w,
        "다의 막대는 가와 나 중 긴 것보다 길지 않고 짧은 것보다 짧지 않다":
          mid === w,
        "다의 막대는 가와 나보다 모두 길거나 모두 짧다":
          (w > v && w > u) || (w < u && w < v),
      };
      return rank[rule];
    };
    const good: number[][] = [];
    const wrong = new Set<string>();
    for (const x of sun) {
      const others = sun.filter((v) => v !== x);
      for (const rest of [others, [...others].reverse()]) {
        const order = [x, ...rest];
        const [a, b, c] = sat.map((n, i) => n + order[i]);
        const sameGap = Math.abs(a - b) === gap;
        const fits = ranks(a, b, c);
        if (sameGap && fits) good.push(order);
        if (sameGap && !fits) wrong.add("rank");
        if (fits && !sameGap) wrong.add("gap");
      }
    }
    expect(wrong).toEqual(new Set(["rank", "gap"]));
    expect(good.flat()).toEqual(digits(q.answer));
    const shifted = q.content.replace(
      /일요일은 짧은 막대부터 [^,]+, [^,]+, [^,]+?개인데/,
      (s) => s.replace(/\d+/g, (x) => String(+x + 1)),
    );
    expect(market.cases.some((c) => c.content === shifted)).toBe(false);
    expect(digits(market.solve(shifted))).toEqual(
      good.flat().map((n) => n + 1),
    );
    expect(() =>
      market.solve(q.content.replace("짧은 막대부터", "긴 막대부터")),
    ).toThrow();
    expect(() =>
      market.solve(q.content.replace(`$${gap}$개 차이`, "$99$개 차이")),
    ).toThrow();
  },
);

const fans = familyOf("fans");
it.each(fans.cases)(
  "각 조각에서 세 꼭짓점을 직접 골라 원을 채우고 다섯 조건의 필요성을 확인한다 %#",
  (q) => {
    const {
      red,
      blue,
      redApex: a,
      clue,
      measure,
      space,
    } = q.parameters as {
      red: number;
      blue: number;
      redApex: number;
      clue: string;
      measure: number;
      space: string;
    };
    const possible = series(1, 89).filter((t) => {
      const apex = 180 - t - t;
      if (clue === "꼭지각") return apex === measure;
      if (clue === "밑각") return t === measure;
      return clue === "크다" ? apex - t === measure : t - apex === measure;
    });
    expect(possible).toHaveLength(1);
    const b = 180 - 2 * possible[0];
    const missing = (vertex: number) =>
      space === "없음" ? 0 : space === "꼭지각" ? vertex : (180 - vertex) / 2;
    const pieces = Array.from({ length: red + blue }, (_, i) => {
      const x = i < red ? a : b;
      return [x, (180 - x) / 2, (180 - x) / 2];
    });
    const pairs = new Set<string>();
    let canLeaveSpace = false;
    function put(i: number, total: number, r: number, s: number) {
      if (i === pieces.length) {
        if (total === 360 - missing(a)) pairs.add(`$(${r}, ${s})$`);
        else if (total <= 360) canLeaveSpace = true;
        return;
      }
      for (const [which, angle] of pieces[i].entries()) {
        expectPositiveAngle(angle);
        put(
          i + 1,
          total + angle,
          r + Number(i < red && !which),
          s + Number(i >= red && !which),
        );
      }
    }
    function expectPositiveAngle(n: number) {
      if (n <= 0 || n >= 180) throw Error("실제로 만들 수 없는 각");
    }
    put(0, 0, 0, 0);
    expect([...pairs].sort().join(", ")).toBe(q.answer);
    expect(pairs.size).toBeGreaterThanOrEqual(2);
    expect(canLeaveSpace).toBe(true);
    // Vary each count and each angular measurement separately. Even when
    // changing a difference keep the given larger/smaller direction.
    function other(m: number, n: number, A: number, B: number) {
      for (let r = 0; r <= m; r++)
        for (let s = 0; s <= n; s++) {
          const redSum = A * r + ((m - r) * (180 - A)) / 2,
            blueSum = B * s + ((n - s) * (180 - B)) / 2;
          if (
            redSum + blueSum + missing(A) === 360 &&
            !pairs.has(`$(${r}, ${s})$`)
          )
            return true;
        }
      return false;
    }
    const choices = series(1, 9);
    expect(choices.some((n) => other(n, blue, a, b))).toBe(true);
    expect(choices.some((n) => other(red, n, a, b))).toBe(true);
    const angles = series(1, 89)
      .map((n) => 2 * n)
      .filter((n) => n !== 60);
    expect(angles.some((n) => other(red, blue, n, b))).toBe(true);
    expect(
      angles.some((n) => n > 60 === b > 60 && other(red, blue, a, n)),
    ).toBe(true);
    expect(() =>
      fans.solve(q.content.replace(`$${a}^\\circ$`, "$180^\\circ$")),
    ).toThrow();
    expect(() =>
      fans.solve(q.content.replace("겹치지 않게", "겹치게")),
    ).toThrow();
  },
);
