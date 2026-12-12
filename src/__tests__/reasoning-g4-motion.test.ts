import { readFileSync } from "node:fs";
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
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  g4MotionFamilies as families,
  g4MotionAnchors as anchors,
} from "@/lib/examStudy/families/reasoning/g4Motion";
import { g4MediumFamilies } from "@/lib/examStudy/families/reasoning/g4Medium";
import { g4DepthFamilies } from "@/lib/examStudy/families/reasoning/g4Depth";
import { g4BridgeFamilies } from "@/lib/examStudy/families/reasoning/g4Bridge";
import { g4ReachFamilies } from "@/lib/examStudy/families/reasoning/g4Reach";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";

const family = (key: string) =>
  families.find((f) => f.id === "reasoning-g4-motion-" + key)!;
const numbers = (line: string) => (line.match(/\d+/g) ?? []).map(Number);
const numeric = (a: number, b: number) => a - b;
const shape = (s: string) =>
  s
    .replace(/\d+/g, "#")
    .replace(/\$(?:을|를|이|가|은|는|과|와|으로|로)(?![가-힣])/g, "$");
const terms: Record<string, string> = {
  "e4-1-2-1-c2": "각 겹쳐 비교하기",
  "e4-1-2-2-c3": "각도기의 눈금 읽기",
  "e4-1-2-3-c3": "각 분류의 경계",
  "e4-1-2-4-c2": "붙어 있는 두 각",
};
const previous = [
  ...g4MediumFamilies,
  ...g4DepthFamilies,
  ...g4BridgeFamilies,
  ...g4ReachFamilies,
  ...lowerFamilies.filter((f) => f.grade === "초4"),
];

it("교재 두 곳에서 실제 개념과 차시 및 난도 쌍을 확인하고 기존 유형과 비교한다", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e4.json", "utf8"),
  ) as { concepts: { id: string; term: string; section: string }[] };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e4.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    grade: string;
  }[];
  expect(families.length).toBe(8);
  expect(new Set(families.map((f) => f.section)).size).toBe(4);
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect(new Set(Object.values(anchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  const oldShapes = new Set(
    previous.flatMap((f) => f.cases.map((q) => shape(q.content))),
  );
  for (const f of families) {
    expect(f.id).toMatch(/^reasoning-g4-motion-[a-z]+(?:-[a-z]+)*$/);
    expect(f.grade).toBe("초4");
    expect(
      previous.some(
        (old) =>
          old.section === f.section ||
          old.title === f.title ||
          old.insight === f.insight,
      ),
    ).toBe(false);
    const ids = anchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    const pair = families.filter((g) => g.section === f.section);
    expect(pair.map((g) => g.difficulty).sort()).toEqual(["심화상", "심화중"]);
    expect(
      ids.some((id) => pair.every((g) => anchors[g.id].includes(id))),
    ).toBe(true);
    for (const id of ids) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      const script = lessons.find((s) => s.sectionKey === concept.section)!;
      expect(script.title).toBe(f.section);
      expect(script.grade).toBe("초4");
      expect(script.conceptIds).toContain(id);
    }
    for (const q of f.cases)
      expect(oldShapes.has(shape(q.content)), q.content).toBe(false);
    f.cases.forEach((q) => oldShapes.add(shape(q.content)));
  }
});

for (const f of families)
  describe(f.id, () => {
    const cases = f.cases;
    it("조건·지면·개별 채점의 다양성과 갈래 및 정답의 분산", () => {
      expect(cases.length).toBeGreaterThanOrEqual(12);
      expect(
        new Set(
          cases.map((q) =>
            stableStringify([shape(q.content), q.figureSpec ?? null]),
          ),
        ).size,
      ).toBe(cases.length);
      expect(
        new Set(
          cases.map((q) => stableStringify([q.content, q.figureSpec ?? null])),
        ).size,
      ).toBe(cases.length);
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
      for (const key of ["answer", "branch"] as const)
        for (const q of cases)
          expect(
            cases.filter((r) => r[key] === q[key]).length,
            q[key],
          ).toBeLessThanOrEqual(cases.length / 2);
    });
    it.each(cases)(
      "원문·교정본 독립 검산과 수식·조사·문체 및 변조 확인 %#",
      (q) => {
        const { corrected, changes, insight } = proofreadReasoningCase(f, q);
        expect(changes).toEqual([]);
        for (const row of [q, corrected])
          expect(f.solve(row.content, row.figureSpec)).toBe(row.answer);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        for (const s of q.steps) {
          expect(s).toMatch(/다\.$/);
          expect(s).not.toMatch(
            /[?？]|하자|보자|봅시다|세요|[습입]니다|까요|단계|[①-⑳]/,
          );
        }
        expect(Object.keys(q.parameters).join(" ")).not.toMatch(
          /answer|result|seed|solution|branch|case|index|method/i,
        );
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        expect(q.methods.length).toBeGreaterThanOrEqual(
          f.difficulty === "심화상" ? 3 : 2,
        );
        for (const m of q.methods)
          expect(new Set(Object.values(m)).size).toBe(4);
        const text = [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
          f.title,
          insight,
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|\$\$|좌표|기울기|방정식|미지수|음수|평균|최댓값|최솟값|정수|구간|약수|공배수|통분|약분|비례|평행선|공식|\\(?:frac|sqrt|leq?|geq?|cdot)\b/,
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
        const body = q.content;
        const damaged = [
          body.slice(1),
          body.slice(0, -1),
          body + "\n",
          body + " 다른 조건이 있다.",
          body.split("\n\n")[0],
          body.replace(/\$[^$]+\$/, "□"),
        ];
        for (const m of body.matchAll(/\d+/g))
          damaged.push(
            body.slice(0, m.index) + "000" + body.slice(m.index! + m[0].length),
          );
        for (const s of body.split(/(?<=\.) /))
          damaged.push(body.replace(s, ""));
        for (const bad of new Set(damaged))
          if (bad !== body)
            expect(() => f.solve(bad, q.figureSpec), bad).toThrow();
        expect(() => f.solve(body, { version: 1 })).toThrow();
      },
    );
    it("공통 어댑터에서 순환 경계와 정답·풀이·채점·조건 훼손을 검사한다", () => {
      const adapter = createReasoningFamily(f);
      const cycle = cases.map((_, i) => adapter.generate(-19, i));
      const rows = cycle.map((d) =>
        cases.find(
          (q) =>
            stableStringify(q.parameters) === stableStringify(d.parameters),
        )!,
      );
      expect(new Set(rows).size).toBe(cases.length);
      for (const [i, draft] of cycle.entries()) {
        const next = (i + 1) % cycle.length;
        expect(rows[i].branch).not.toBe(rows[next].branch);
        expect(draft.answer).not.toBe(cycle[next].answer);
        expect(verifyDraft(adapter, draft).errors).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("부분점수 없음");
        rubric.criteria[0].scoring.partial[0].condition = "결론만 썼다.";
        for (const change of [
          { rubric },
          { parameters: cycle[next].parameters },
          { content: draft.content + "." },
          { answer: cycle[next].answer },
          { figureSpec: { version: 1 } },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { difficulty: "응용" as const },
        ])
          expect(adapter.verify({ ...draft, ...change }).valid).toBe(false);
      }
    });
  });

function orders(text: string): string[] {
  if (!text) return [""];
  return [...text].flatMap((v) =>
    orders(text.replace(v, "")).map((rest) => v + rest),
  );
}
const layouts = (line: string) => line.replaceAll("·", "").split(", ").sort();

it("포갠 두 기록을 서로 바꾸거나 방향을 모두 뒤집는 것만으로 문항을 늘리지 않았다", () => {
  const keys = family("overlays").cases.map(({ parameters: { near, far } }) => {
    const common = [...String(near)].find((c) => String(far).includes(c))!;
    const [a, c] = String(near)
        .split(common)
        .map((v) => v.length),
      [d, b] = String(far)
        .split(common)
        .map((v) => v.length);
    return [
      [a, b, c, d],
      [b, a, d, c],
      [c, d, a, b],
      [d, c, b, a],
    ]
      .map((s) => s.join(""))
      .sort()[0];
  });
  expect(new Set(keys).size).toBe(keys.length);
});
it.each(family("overlays").cases)(
  "모든 순서에서 각 이웃 비교를 하나씩 뺀 반례 %#",
  (q) => {
    const { near, far } = q.parameters as { near: string; far: string };
    const edges = [near, [...far].reverse().join("")].flatMap((s) =>
      [...s.slice(1)].map((v, i) => s[i] + v),
    );
    const fits: string[] = [],
      miss = new Set<string>();
    for (const row of orders([...new Set(near + far)].join(""))) {
      const failures = edges.filter(
        ([a, b]) => row.indexOf(a) > row.indexOf(b),
      );
      if (!failures.length) fits.push(row);
      if (failures.length === 1) miss.add(failures[0]);
    }
    expect(miss).toEqual(new Set(edges));
    expect(fits.sort()).toEqual(layouts(q.answer));
    expect(fits.length).toBeGreaterThan(2);
  },
);
it.each(family("stencils").cases)(
  "본 중복, 틀 바깥, 꼭 맞는 틀 수를 한 조건씩 풀어 모든 배치를 비교한다 %#",
  (q) => {
    const { groups, touches } = q.parameters as {
      groups: string[];
      touches: number;
    };
    const names = groups.join("").match(/[가나다라마]/g)!;
    const frames = ["빨강", "노랑", "파랑", "초록"].filter((c) =>
      groups.join("").includes(c),
    );
    const position = (name: string) =>
      groups.findIndex((g) => g.split("·").includes(name));
    const hits: string[] = [],
      relaxed = [false, false, false];
    for (let n = 0; n < names.length ** frames.length; n++) {
      const row = frames.map(
        (_, i) => names[Math.floor(n / names.length ** i) % names.length],
      );
      const limits = frames.map((f, i) => position(f) - position(row[i]));
      const tests = [
        new Set(row).size === row.length,
        limits.every((d) => d >= 0),
        limits.filter((d) => d === 0).length === touches,
      ];
      if (tests.every(Boolean)) hits.push(row.join(""));
      if (tests.filter((x) => !x).length === 1)
        relaxed[tests.indexOf(false)] = true;
    }
    expect(hits.sort()).toEqual(layouts(q.answer));
    expect(relaxed).toEqual([true, true, true]);
    expect(new Set(hits.join(""))).toEqual(new Set(names));
  },
);

it.each(family("ticks").cases)(
  "두 눈금, 사이에 든 금 수, 이동과 기준 끝을 바꾸어 각 단서를 확인한다 %#",
  (q) => {
    const { red, blue, between, from, toward, steps, zero } = q.parameters as {
      red: number;
      blue: number;
      between: number;
      from: string;
      toward: boolean;
      steps: number;
      zero: string;
    };
    const [wanted] = numbers(q.answer);
    const misses = [false, false, false, false, false, false, false];
    const readings = new Set<number>();
    for (let d = 1; d < 180; d++)
      if (180 % d === 0)
        for (let r = d; r < 180; r += d)
          for (let b = d; b < 180; b += d) {
            if (r === b) continue;
            const tests = [
              r === red,
              180 - b === blue,
              Math.abs(r - b) === d * (between + 1),
            ];
            if (tests.filter(Boolean).length < 2) continue;
            const start =
              from === "빨간"
                ? r
                : from === "파란"
                  ? b
                  : from === "왼쪽"
                    ? Math.min(r, b)
                    : Math.max(r, b);
            const turn = (start === Math.min(r, b)) === toward ? 1 : -1;
            const project = (v: number) => (zero === "왼쪽" ? v : 180 - v);
            const valid = (v: number) => v > 0 && v < 180 && v !== r && v !== b;
            const green = start + turn * d * steps;
            if (!valid(green)) continue;
            if (!tests.every(Boolean)) {
              if (project(green) !== wanted)
                misses[tests.indexOf(false)] = true;
              continue;
            }
            readings.add(project(green));
            const other = r + b - start;
            const changed = [
              other - turn * d * steps,
              start - turn * d * steps,
              green + turn * d,
            ];
            changed.forEach((v, i) => {
              if (valid(v) && project(v) !== wanted) misses[i + 3] = true;
            });
            misses[6] = 180 - project(green) !== wanted;
          }
    expect(readings).toEqual(new Set([wanted]));
    expect(misses, q.content).toEqual(Array(7).fill(true));
  },
);

function bestDots(angles: number[], side: string, count?: number) {
  // Search available spots instead of assignments. Each requested angle has
  // zero, one or two usable starting ends for this particular subset.
  const positions = [...new Set(angles.flatMap((a) => [a, 180 - a]))];
  const options: number[][] = [];
  let best = Infinity;
  for (let mask = 0; mask < 2 ** positions.length; mask++) {
    const marks = positions.filter((_, i) => mask & (1 << i));
    if (marks.length > best) continue;
    let must = 0,
      can = 0,
      ok = true;
    for (const a of angles) {
      const self = side === "왼쪽" ? a : 180 - a;
      const yes = marks.includes(self),
        no = marks.includes(180 - self);
      if (!yes && !no) {
        ok = false;
        break;
      }
      if (!no) must++;
      if (yes) can++;
    }
    if (!ok || (count !== undefined && (must > count || can < count))) continue;
    if (marks.length < best) options.length = 0;
    options.push(marks);
    best = marks.length;
  }
  return [
    best,
    ...positions
      .filter((v) => options.every((list) => list.includes(v)))
      .sort(numeric),
  ];
}
it.each(family("dots").cases)(
  "각도기 표시의 모든 부분집합에서 개수와 반드시 찍을 자리를 찾고 각 조건을 뺀다 %#",
  (q) => {
    const { angles, side, count } = q.parameters as {
      angles: number[];
      side: string;
      count: number;
    };
    expect(bestDots(angles, side, count)).toEqual(numbers(q.answer));
    expect(bestDots(angles, side)).not.toEqual(numbers(q.answer));
    for (const removed of angles)
      expect(
        bestDots(
          angles.filter((a) => a !== removed),
          side,
          count,
        ),
      ).not.toEqual(numbers(q.answer));
  },
);

function changed(key: string, before: string, after: string) {
  const f = family(key);
  const first = f.cases[0];
  const content = first.content.replace(before, () => after);
  expect(f.cases.some((q) => q.content === content)).toBe(false);
  const result = f.solve(content, first.figureSpec);
  expect(result).not.toBe(first.answer);
  return result;
}
it("새로 인쇄한 비교·눈금 조건을 사례표 없이 다시 푼다", () => {
  expect(layouts(changed("overlays", "나·다", "다·나"))).toEqual([
    "다라나가마",
    "라다나가마",
  ]);
  expect(changed("stencils", "$1$개여야", "$2$개여야")).toBe("나·가·라");
  expect(numbers(changed("ticks", "$3$칸", "$2$칸"))).toEqual([60]);
  expect(numbers(changed("dots", "$73^\\circ$", "$74^\\circ$"))).toEqual([
    2, 106,
  ]);
});

it.each(family("shutters").cases)(
  "각도기에서 직각, 완전히 접히거나 펴진 때를 빼고 각 조건이 필요한지 확인한다 %#",
  (q) => {
    type Fan = [number, boolean, number, string];
    const { red, blue } = q.parameters as { red: Fan; blue: Fan };
    const trials = (fans: Fan[], skip = -1) => {
      const hits: number[] = [];
      for (let n = 1; n <= 180; n++) {
        if (
          fans.every(([start, grow, step, target], i) => {
            const x = grow ? start + step * n : start - step * n;
            if (i === skip) return x >= 0 && x <= 180;
            return target === "예각" ? x >= 1 && x <= 89 : x >= 91 && x <= 179;
          })
        )
          hits.push(n);
      }
      return hits;
    };
    const both = [red, blue],
      expected = numbers(q.answer);
    expect(trials(both)).toEqual(expected);
    for (let i = 0; i < 2; i++) {
      expect(trials(both, i).length).toBeGreaterThan(expected.length);
      for (const pos of [0, 1, 2]) {
        const edited = structuredClone(both);
        if (pos === 0) edited[i][0] = 90;
        if (pos === 1) edited[i][1] = !edited[i][1];
        if (pos === 2) edited[i][2] = 1;
        expect(trials(edited), q.content).not.toEqual(expected);
      }
    }
  },
);

// Independent subset audit. Bit s records whether a group of distinct
// acute and obtuse angles can add to s. Sweep from the end opposite
// the objective, then reconstruct every set at the first feasible edge.
function angularSets(
  acute: number,
  obtuse: number,
  total: number,
  lower: boolean,
) {
  const vals = Array.from({ length: 179 }, (_, i) => i + 1).filter(
    (a) => a !== 90,
  );
  if (!lower) vals.reverse();
  const unit = BigInt(1),
    zero = BigInt(0);
  const bit = unit << BigInt(total);
  const stride = obtuse + 1;
  const key = (a: number, b: number) => a * stride + b;
  const seed = Array<bigint>((acute + 1) * stride).fill(zero);
  seed[0] = unit;
  const states = [seed];
  for (const v of vals) {
    const prev = states.at(-1)!;
    const next = prev.slice();
    for (let a = 0; a <= acute; a++)
      for (let b = 0; b <= obtuse; b++) {
        if (v < 90 ? !a : !b) continue;
        next[key(a, b)] |=
          prev[v < 90 ? key(a - 1, b) : key(a, b - 1)] << BigInt(v);
      }
    states.push(next);
    if (next[key(acute, obtuse)] & bit) break;
  }
  const rows: number[][] = [];
  function obtain(i: number, a: number, b: number, sum: number, row: number[]) {
    if (
      a < 0 ||
      b < 0 ||
      sum < 0 ||
      !(states[i][key(a, b)] & (unit << BigInt(sum)))
    )
      return;
    if (!i) {
      rows.push(row.sort(numeric));
      return;
    }
    const v = vals[i - 1];
    obtain(i - 1, a, b, sum, row);
    obtain(i - 1, a - Number(v < 90), b - Number(v > 90), sum - v, [...row, v]);
  }
  obtain(states.length - 1, acute, obtuse, total, []);
  return { edge: vals[states.length - 2], rows };
}
const tuples = (s: string) =>
  Array.from(s.matchAll(/\$\(([^$]+)\)\$/g), (m) =>
    numbers(m[1]).join(","),
  ).sort();
it.each(family("limits").cases)(
  "경계에서 도달할 수 있는 모든 합으로 최선의 모음을 검산하고 서로 다름·합·각의 개수를 풀어 본다 %#",
  (q) => {
    const { acute, obtuse, total, lowerMaximum } = q.parameters as {
      acute: number;
      obtuse: number;
      total: number;
      lowerMaximum: boolean;
    };
    const { edge, rows } = angularSets(acute, obtuse, total, lowerMaximum);
    expect(edge).toBe(numbers(q.answer)[0]);
    expect(rows.map((r) => r.join(",")).sort()).toEqual(tuples(q.answer));
    expect(rows.length).toBeGreaterThan(1);
    const duplicate = rows.some((row) =>
      row.some((x, i) =>
        row.some((y, j) => {
          if (i === j) return false;
          const copy = row.slice();
          copy[i]++;
          copy[j]--;
          return (
            copy.every((v) => v > 0 && v < 180 && v !== 90) &&
            new Set(copy).size < copy.length &&
            copy.filter((v) => v < 90).length === acute &&
            (lowerMaximum
              ? Math.max(...copy) <= edge
              : Math.min(...copy) >= edge)
          );
        }),
      ),
    );
    expect(duplicate).toBe(true);
    const changedTotal = angularSets(
      acute,
      obtuse,
      total + (lowerMaximum ? -5 : 5),
      lowerMaximum,
    );
    expect(changedTotal.edge).not.toBe(edge);
    const delta = lowerMaximum ? 1 : -1;
    const changedKind = angularSets(
      acute - delta,
      obtuse + delta,
      total,
      lowerMaximum,
    );
    expect(changedKind.rows.length).toBeGreaterThan(0);
    expect(changedKind.edge).not.toBe(edge);
  },
);

it.each(family("folds").cases)(
  "한 겹과 두 겹의 크기를 따로 바꿔 보고 기록과 각 기록의 해석을 하나씩 뺀다 %#",
  (q) => {
    const { first, second, x, y } = q.parameters as {
      first: string[];
      second: string[];
      x: number;
      y: number;
    };
    const pairs: string[] = [],
      used = new Set<string>();
    let ignoreX = false,
      ignoreY = false;
    for (let e = 1; e < 180; e++)
      for (let d = 1; e + 2 * d < 180; d++) {
        const labels: Record<string, number> = {
          "한 겹인 부분": e,
          "두 겹인 부분": d,
          "접은 뒤 전체": e + d,
          "접기 전 전체": e + 2 * d,
        };
        const a = first.filter((k) => labels[k] === x),
          b = second.filter((k) => labels[k] === y);
        if (!a.length && b.length) ignoreX = true;
        if (!b.length && a.length) ignoreY = true;
        if (!a.length || !b.length) continue;
        pairs.push([e, d].join(","));
        if (a.length === 1) used.add(a[0]);
        if (b.length === 1) used.add(b[0]);
      }
    expect(used).toEqual(new Set([...first, ...second]));
    expect(pairs.sort()).toEqual(tuples(q.answer));
    expect(ignoreX && ignoreY).toBe(true);
  },
);

it.each(family("ribs").cases)(
  "이웃한 각의 순서를 전수 조사하고 전체와 두 기록 및 비교 조건별 반례를 확인한다 %#",
  (q) => {
    const {
      total,
      p,
      q: large,
      first,
      second,
      equal,
    } = q.parameters as {
      total: number;
      p: number;
      q: number;
      first: string;
      second: string;
      equal: boolean;
    };
    const names = ["왼쪽", "가운데", "오른쪽"],
      hits: string[] = [];
    const relaxed = [false, false, false, false];
    let tie = false;
    const tryWhole = (whole: number) => {
      for (let a = 1; a < whole; a++)
        for (let b = 1; a + b < whole; b++) {
          const c = whole - a - b,
            seen = [a, b, c, a + b, b + c],
            gaps = [a, b, c];
          const x = gaps[names.indexOf(first)],
            y = gaps[names.indexOf(second)];
          const tests = [
            total === whole,
            seen.includes(p),
            seen.includes(large),
            x < y || (equal && x === y),
          ];
          if (tests.every(Boolean)) {
            hits.push(gaps.join(","));
            if (x === y) tie = true;
          }
          if (tests.filter((ok) => !ok).length === 1)
            relaxed[tests.indexOf(false)] = true;
          if (whole !== total && relaxed[0]) return;
        }
    };
    tryWhole(total);
    for (let i = large + 1; i < 180 && !relaxed[0]; i++)
      if (i !== total) tryWhole(i);
    expect(hits.sort()).toEqual(tuples(q.answer));
    expect(relaxed).toEqual([true, true, true, true]);
    expect(tie).toBe(equal);
  },
);
it("각 분류와 붙은 각의 유효한 새 기록 및 잘못된 조건을 가린다", () => {
  expect(numbers(changed("shutters", "$82^\\circ$", "$84^\\circ$"))).toEqual([
    2,
  ]);
  const next = angularSets(1, 3, 453, true);
  expect(tuples(changed("limits", "$457^\\circ$", "$453^\\circ$"))).toEqual(
    next.rows.map((r) => r.join(",")).sort(),
  );
  expect(tuples(changed("folds", "$112^\\circ$", "$114^\\circ$"))).toEqual([
    "34,40",
    "74,20",
  ]);
  expect(() => changed("folds", "$112^\\circ$", "$113^\\circ$")).toThrow();
  expect(
    tuples(
      changed(
        "ribs",
        "왼쪽 각은 가운데 각보다 작다",
        "왼쪽 각은 가운데 각보다 크지 않다",
      ),
    ).length,
  ).toBeGreaterThan(2);
  expect(() => changed("ribs", "$36^\\circ$", "$12^\\circ$")).toThrow();
});
