import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PaperProblemView } from "@/components/print/PaperProblemView";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { assessSeat, seatCapacities } from "@/lib/printOverflow";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";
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
import {
  contentDigest,
  logicalKey,
  stableStringify,
} from "@/lib/examStudy/identity";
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
  "e4-1-4-1-c1": "점의 이동",
  "e4-1-4-1-c2": "이동한 위치 찾기",
  "e4-1-4-2-c1": "밀기",
  "e4-1-4-2-c3": "밀기의 성질",
  "e4-1-4-3-c3": "뒤집기의 성질",
  "e4-1-4-4-c1": "돌리기",
  "e4-1-4-4-c2": "반 바퀴 돌리기의 각도와 방향",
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
  expect(families.length).toBe(16);
  expect(new Set(families.map((f) => f.section)).size).toBe(8);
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
      expect(pair.every((g) => anchors[g.id].includes(id))).toBe(true);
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
          /(?:번|칸|곳|점|줄|쪽)(?:가|는|를|와)(?![가-힣])|(?:번|칸|곳|점|쪽)로(?![가-힣])|줄으로|개(?:은|이|을|과|으로)(?![가-힣])/u,
        );
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|같므로|위으로|아래으로|쪽로 |부분가 |칸를|칸는|칸가 |칸와|칸로|쪽를 |곳를|점를|점가 |\$\$|좌표|기울기|방정식|미지수|음수|평균|최댓값|최솟값|정수|구간|약수|공배수|통분|약분|비례|평행선|공식|\\(?:frac|sqrt|leq?|geq?|cdot)\b/,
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
    const flipped = side === "왼쪽" ? "오른쪽" : "왼쪽";
    const other = bestDots(angles, flipped, count);
    expect(other).not.toEqual(numbers(q.answer));
    expect(
      numbers(
        family("dots").solve(
          q.content.replace(side + " $0$에서 시작", flipped + " $0$에서 시작"),
        ),
      ),
    ).toEqual(other);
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
  "두 부채에서 직각, 완전히 접히거나 펴진 때를 빼고 각 조건이 필요한지 확인한다 %#",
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

for (const f of families.filter((f) => f.cases.some((q) => q.figureSpec))) {
  it.each(f.cases)(
    `${f.id} · strict 모눈의 실제 잉크 위치, 그림 생략 및 훼손 %#`,
    async (q) => {
      const spec = q.figureSpec!;
      expect(() => f.solve(q.content)).toThrow();
      const rendered = await renderFigureSpec(spec, { strict: true });
      if (!rendered.ok) throw Error(rendered.error);
      const { svg } = rendered;
      expect(rendered.droppedDimensions ?? []).toEqual([]);
      expect(checkStudyGrid(spec, svg)).toBe(true);
      const dots = spec.dots as { c: number; r: number; label: string }[];
      expect(svg.match(/<circle\b/g)).toHaveLength(dots.length);
      expect(svg.match(/<line\b/g)).toHaveLength(
        Number(spec.cols) + Number(spec.rows) + 2,
      );
      for (const bad of [
        svg.replace(/<line\b[^>]+>/, ""),
        svg.replace(/<circle\b[^>]+>/, ""),
        svg.replace(/cx="[^"]+"/, 'cx="1"'),
        svg.replace(/<circle /, '<circle opacity="0" '),
        svg.replace(/viewBox="[^"]+"/, 'viewBox="0 0 34 34"'),
      ])
        expect(checkStudyGrid(spec, bad)).toBe(false);
      const first = dots[0];
      for (const patch of [
        { version: 2 },
        { extra: true },
        { rows: 0 },
        { cols: 11 },
        { dots: [] },
        { dots: [...dots, first] },
        { dots: [{ ...first, label: "?" }, ...dots.slice(1)] },
        { dots: [{ ...first, c: first.c + 0.25 }, ...dots.slice(1)] },
        { dots: [{ ...first, r: -0.5 }, ...dots.slice(1)] },
      ])
        expect(() => f.solve(q.content, { ...spec, ...patch })).toThrow();
    },
  );
}
function twoPositions(q: { figureSpec?: Record<string, unknown> }) {
  const { cols, rows, dots } = q.figureSpec as {
    cols: number;
    rows: number;
    dots: { c: number; r: number }[];
  };
  const [left, right] = dots
    .map((p) => ({ col: p.c + 0.5, row: p.r + 0.5 }))
    .sort((a, b) => a.col - b.col);
  return { cols, rows, left, right };
}
it.each(family("meeting").cases)(
  "각 칸에서 두 점까지의 최단 이동과 남은 횟수를 확인하고 양쪽 조건 및 지정한 줄을 푼다 %#",
  (q) => {
    const { cols, rows, left, right } = twoPositions(q);
    const { up, leftCount, rightCount } = q.parameters as {
      up: boolean;
      leftCount: number;
      rightCount: number;
    };
    const fits: number[] = [],
      counter = [false, false, false, false];
    const edge = up ? 1 : rows;
    for (let col = 1; col <= cols; col++)
      for (let row = 1; row <= rows; row++) {
        const remaining = (spot: typeof left, limit: number) =>
          limit - Math.abs(spot.row - row) - Math.abs(spot.col - col);
        const a = remaining(left, leftCount),
          b = remaining(right, rightCount);
        const reachA = a >= 0 && a % 2 === 0,
          reachB = b >= 0 && b % 2 === 0;
        if (row !== edge) {
          if (reachA && reachB) counter[0] = true;
          continue;
        }
        if (reachA && reachB) fits.push(col);
        if (!reachA && reachB) counter[1] = true;
        if (reachA && !reachB) counter[2] = true;
        if (a >= 0 && b >= 0 && (!reachA || !reachB)) counter[3] = true;
      }
    expect(fits).toEqual(numbers(q.answer));
    expect(counter).toEqual([true, true, true, true]);
    expect(fits.length).toBeGreaterThan(1);
    expect(() =>
      family("meeting").solve(q.content, {
        ...q.figureSpec,
        dots: (q.figureSpec!.dots as unknown[]).slice(1),
      }),
    ).toThrow();
  },
);
it.each(family("itinerary").cases)(
  "네 방향의 다섯 번 이동 전수와 모눈 밖·방향 생략·도착 조건 반례 %#",
  (q) => {
    const { cols, rows, left, right } = twoPositions(q);
    const moves = numbers(q.content),
      answers: string[] = [],
      counter = [false, false, false];
    expect(moves).toEqual(q.parameters.moves);
    for (let n = 0; n < 4 ** 5; n++) {
      const dirs = moves.map((_, i) => Math.floor(n / 4 ** i) % 4);
      let x = left.col,
        y = left.row,
        inside = true;
      for (const [i, d] of dirs.entries())
        for (let k = 0; k < moves[i]; k++) {
          x += [0, 0, 1, -1][d];
          y += [1, -1, 0, 0][d];
          if (x < 1 || x > cols || y < 1 || y > rows) inside = false;
        }
      const conditions = [
        inside,
        new Set(dirs).size === 4,
        x === right.col && y === right.row,
      ];
      if (conditions.every(Boolean))
        answers.push(
          dirs.map((d) => ["아래", "위", "오른쪽", "왼쪽"][d]).join("·"),
        );
      if (conditions.filter((ok) => ok).length === 2)
        counter[conditions.indexOf(false)] = true;
    }
    expect(counter).toEqual([true, true, true]);
    expect(answers.length).toBeGreaterThan(1);
    expect(answers.sort()).toEqual(q.answer.split(", ").sort());
  },
);

it.each([
  ["tracing", ["direction", "exact", "focus"], [2, 2, 3]],
  ["stamp", ["impression", "goal"], [4, 3]],
  ["bands", ["record", "goal"], [3, 4]],
  ["sweeps", ["vertical", "horizontal", "stage"], [2, 2, 3]],
  ["windows", ["direction", "plan", "view"], [2, 3, 2]],
] as const)(
  "%s · 그림과 숫자를 지워도 발문이 다르고 조건과 물음의 조합을 모두 다룬다",
  (id, keys, sizes) => {
    const { cases } = family(id);
    const prompts = cases.map((q) => shape(q.content).replace(/[\s$]/g, ""));
    expect(new Set(prompts).size).toBe(cases.length);
    const combinations = cases.map((q) => keys.map((key) => q.parameters[key]));
    expect(combinations.every((row) => row.every((v) => v !== undefined))).toBe(
      true,
    );
    expect(
      keys.map((_, i) => new Set(combinations.map((row) => row[i])).size),
    ).toEqual(sizes);
    expect(new Set(combinations.map(stableStringify)).size).toBe(12);
  },
);

type Pattern = { cols: number; lines: number[][] };
function printedGrid({ cols, lines }: Pattern) {
  return {
    version: "elem-1",
    kind: "pointGrid",
    cols,
    rows: lines.length,
    dots: lines.flatMap((line, row) =>
      line.map((col) => ({ c: col - 0.5, r: row + 0.5, label: "" })),
    ),
  };
}
it.each(family("tracing").cases)(
  "점의 짝으로 찾은 거리와 겹친 세로줄 및 점·줄·횟수·방향별 반례 %#",
  (q) => {
    const { cols, lines, exact, direction, focus } = q.parameters as Pattern & {
      exact: boolean;
      direction: string;
      focus: string;
    };
    const toLeft = direction === "왼쪽";
    const scope = (name: string) =>
      name === "전체" ? "모든 가로줄을 통틀어" : name + "에서";
    expect(q.content).toContain(scope(focus));
    expect(q.content).toContain(direction + "으로 한 칸씩");
    expect(q.figureSpec).toEqual(printedGrid({ cols, lines }));
    const meeting = (
      rows: number[][],
      one = exact,
      left = toLeft,
      which = focus,
    ) => {
      const pairs = rows.map((r) =>
        r.flatMap((a, i) =>
          r.slice(i + 1).map((b) => ({ gap: b - a, end: left ? a : b })),
        ),
      );
      const result: number[][] = [];
      for (let gap = 1; gap < cols; gap++) {
        const ends = pairs.map((row) =>
          row.filter((item) => item.gap === gap).map((item) => item.end),
        );
        if (ends.every((row) => (one ? row.length === 1 : row.length > 0)))
          result.push([
            gap,
            ...(which === "첫째 줄"
              ? ends[0]
              : which === "맨 아랫줄"
                ? ends.at(-1)!
                : [...new Set(ends.flat())].sort(numeric)),
          ]);
      }
      return result;
    };
    const answer = q.answer.split(", ").map(numbers);
    expect(answer.length).toBeGreaterThan(1);
    expect(meeting(lines)).toEqual(answer);
    expect(meeting(lines, !exact)).not.toEqual(answer);
    expect(meeting(lines, exact, !toLeft)).not.toEqual(answer);
    for (const which of ["첫째 줄", "맨 아랫줄", "전체"])
      for (const side of ["왼쪽", "오른쪽"]) {
        const revised = q.content
          .replace(scope(focus), scope(which))
          .replace(direction + "으로 한 칸씩", side + "으로 한 칸씩");
        const expected = meeting(lines, exact, side === "왼쪽", which);
        expect(
          family("tracing")
            .solve(revised, q.figureSpec)
            .split(", ")
            .map(numbers),
        ).toEqual(expected);
        if (side !== direction || which !== focus)
          expect(expected).not.toEqual(answer);
      }
    const distances = answer.map(([gap]) => gap);
    for (const [i, r] of lines.entries()) {
      expect(
        meeting(lines.filter((_, j) => i !== j)).map(([d]) => d),
      ).not.toEqual(distances);
      for (const x of r)
        expect(
          meeting(
            lines.map((line, j) =>
              j !== i ? line : line.filter((v) => v !== x),
            ),
          ).map(([d]) => d),
        ).not.toEqual(distances);
    }
    const revised = q.content.replace(
      exact ? "정확히 한 곳" : "한 곳 이상",
      exact ? "한 곳 이상" : "정확히 한 곳",
    );
    expect(
      family("tracing").solve(revised, q.figureSpec).split(", ").map(numbers),
    ).toEqual(meeting(lines, !exact));
  },
);

it.each(family("stamp").cases)(
  "도장 원본의 부분집합 전수, 세 자국의 겹침과 각 점·방향·최소 조건의 반례 %#",
  (q) => {
    const { cols, lines } = q.parameters as Pattern;
    const spec = printedGrid({ cols, lines });
    expect(q.figureSpec).toEqual(spec);
    const ink = lines.flatMap((line, r) => line.map((col) => col + r * cols));
    const vertical = ink.filter((p) => (p - 1) % cols === 0);
    expect(lines[0]).toHaveLength(2);
    expect(vertical).toHaveLength(2);
    // The top and left edges force the two steps before the subset search.
    const dx = lines[0][1] - lines[0][0],
      dy = vertical[1] - vertical[0];
    const sizes = new Map<number, string[]>();
    const hit = (points: number[], h = dx, v = dy) => {
      if (points.some((p) => ((p - 1) % cols) + h >= cols)) return false;
      const actual = new Set(points.flatMap((p) => [p, p + h, p + v]));
      return actual.size === ink.length && ink.every((x) => actual.has(x));
    };
    for (let mask = 1; mask < 2 ** ink.length; mask++) {
      const points = ink.filter((_, i) => mask & (1 << i));
      if (!hit(points)) continue;
      const count = points.length;
      sizes.set(count, [...(sizes.get(count) ?? []), points.join(",")]);
    }
    const min = Math.min(...sizes.keys());
    expect(numbers(q.answer)[0]).toBe(min);
    expect(sizes.size).toBeGreaterThan(1);
    expect(min * 3).toBeGreaterThan(ink.length);
    const answers = tuples(q.answer);
    expect(answers).toEqual(sizes.get(min)!.sort());
    const { impression, goal } = q.parameters as {
      impression: string;
      goal: string;
    };
    expect(q.content).toContain(`무늬마다 ${impression} 칸`);
    expect(q.content).toContain(`중 ${goal} 칸`);
    const selected = (s: string) => numbers(s.split("해당하는 칸은 ")[1]);
    expect(selected(q.answer).length).toBeGreaterThan(0);
    // For each minimum stamp, physically lay down three sets of dots.
    const prints = answers.map((set) => {
      const pts = numbers(set);
      return [0, dx, dy].map((m) => pts.map((p) => p + m));
    });
    for (const [i, what] of [
      "처음 찍은",
      "오른쪽으로 밀어 찍은",
      "아래로 밀어 찍은",
      "두 번 이상 찍힌",
    ].entries()) {
      const marked = prints.map((inked) =>
        i === 3
          ? ink.filter(
              (p) => inked.filter((layer) => layer.includes(p)).length >= 2,
            )
          : inked[i],
      );
      for (const [j, how] of [
        "모든 무늬에서 표시되는",
        "일부 무늬에서만 표시되는",
        "어느 무늬에서도 표시되지 않는",
      ].entries()) {
        const expected = ink.filter((p) => {
          const yes = marked.some((list) => list.includes(p));
          const no = marked.some((list) => !list.includes(p));
          return [!no, yes && no, !yes][j];
        });
        const text = q.content.replace(impression, what).replace(goal, how);
        const actual = family("stamp").solve(text, spec);
        expect(tuples(actual)).toEqual(answers);
        expect(selected(actual)).toEqual(expected);
        if (what === impression && how !== goal)
          expect(actual).not.toBe(q.answer);
      }
    }
    expect(answers.length).toBeGreaterThan(1);
    for (const set of answers) {
      const pts = numbers(set);
      expect(hit(pts, 0, dy)).toBe(false);
      expect(hit(pts, dx, 0)).toBe(false);
      for (const p of pts) expect(hit(pts.filter((x) => x !== p))).toBe(false);
    }
    for (const [i] of spec.dots.entries()) {
      const bad = { ...spec, dots: spec.dots.filter((_, j) => i !== j) };
      let revised: string | undefined;
      try {
        revised = family("stamp").solve(q.content, bad);
      } catch {
        revised = undefined;
      }
      expect(revised).not.toEqual(q.answer);
    }
  },
);

it("생성 목록에 없는 점 배치에서도 지면에서 읽은 조건으로 이동을 다시 푼다", () => {
  const reverse = (q: (typeof families)[number]["cases"][number]) => {
    const { cols, lines } = q.parameters as Pattern;
    return printedGrid({
      cols,
      lines: lines
        .slice()
        .reverse()
        .map((row) => [...row]),
    });
  };
  for (const id of ["meeting", "itinerary", "tracing", "stamp"]) {
    const f = family(id),
      q = f.cases[0];
    if (id === "stamp") {
      const alt = printedGrid({ cols: 5, lines: [[1, 2, 4, 5], [], [1, 4]] });
      expect(tuples(f.solve(q.content, alt))).toEqual(["1,4"]);
      expect(() =>
        f.solve(
          q.content,
          printedGrid({
            cols: 3,
            lines: [
              [1, 3],
              [1, 2],
            ],
          }),
        ),
      ).toThrow();
      continue;
    }
    const figure = reverse(q);
    expect(
      f.cases.some(
        (row) => stableStringify(row.figureSpec) === stableStringify(figure),
      ),
    ).toBe(false);
    if (id === "meeting")
      expect(
        f.solve(q.content.replace("맨 윗줄", "맨 아랫줄"), figure),
      ).toEqual(q.answer);
    if (id === "itinerary")
      expect(f.solve(q.content, figure).split(", ").sort()).toEqual(
        q.answer
          .replace(/위|아래/g, (d) => (d === "위" ? "아래" : "위"))
          .split(", ")
          .sort(),
      );
    if (id === "tracing")
      expect(f.solve(q.content, figure).split(", ").map(numbers)).toEqual([
        [2, 10],
        [6, 7],
      ]);
  }
});

it.each(family("bands").cases)(
  "띠의 부분을 모두 골라 양 끝의 짝을 검산하고 연속 조건을 버린 반례를 찾는다 %#",
  (q) => {
    const { cols, lines } = q.parameters as Pattern;
    const [before, lower] = lines;
    const { record, goal } = q.parameters as { record: string; goal: string };
    expect(q.content).toContain("아랫줄에는 " + record);
    expect(q.content).toContain(goal + "도 구하고");
    const after = Array.from({ length: cols }, (_, i) => i + 1).filter((c) => {
      const mark = lower.includes(
        record.includes("띠 전체") ? cols + 1 - c : c,
      );
      return record.includes("빈칸") ? !mark : mark;
    });
    const measurements = new Map<string, number[]>();
    const spec = printedGrid({ cols, lines });
    expect(q.figureSpec).toEqual(spec);
    const runs = new Set<string>(),
      gaps = new Set<string>();
    for (let mask = 1; mask < 2 ** cols; mask++) {
      const selected = Array.from({ length: cols }, (_, i) => i + 1).filter(
        (n) => mask & (1 << (n - 1)),
      );
      const final = before
        .map((n) => {
          const pos = selected.indexOf(n);
          return pos === -1 ? n : selected[selected.length - 1 - pos];
        })
        .sort(numeric);
      if (final.join() !== after.join()) continue;
      const a = selected[0],
        b = selected.at(-1)!;
      const key = `${a},${b}`;
      (selected.length === b - a + 1 ? runs : gaps).add(key);
      if (selected.length !== b - a + 1) continue;
      const travel = selected.flatMap((x, i) =>
        before.includes(x)
          ? [Math.abs(x - selected[selected.length - 1 - i])]
          : [],
      );
      measurements.set(key, [
        selected.filter((x) => before.includes(x) === after.includes(x)).length,
        selected.length - travel.length,
        travel.filter((x) => x > 0).length,
        travel.reduce((sum, v) => sum + v, 0),
      ]);
    }
    expect([...runs].sort()).toEqual(tuples(q.answer));
    expect(runs.size).toBeGreaterThan(1);
    for (const [i, question] of [
      "무늬가 바뀌지 않은 칸 수",
      "처음에 비어 있던 칸 수",
      "다른 칸으로 옮겨 간 점의 수",
      "각 점이 움직인 칸 수의 합계",
    ].entries()) {
      const solved = family("bands").solve(
        q.content.replace(goal, question),
        spec,
      );
      expect(tuples(solved)).toEqual([...runs].sort());
      const actual = solved.split(", ").map((s) => {
        const [a, b, v] = numbers(s);
        expect(v).toBe(measurements.get(`${a},${b}`)![i]);
        return v;
      });
      if (question === goal) expect(new Set(actual).size).toBeGreaterThan(1);
    }
    expect([...gaps].some((key) => !runs.has(key))).toBe(true);
    // A vertical flip of a single strip would leave every cell unchanged.
    expect(before).not.toEqual(after);
    for (const [i] of spec.dots.entries())
      expect(() =>
        family("bands").solve(q.content, {
          ...spec,
          dots: spec.dots.filter((_, j) => i !== j),
        }),
      ).toThrow();
  },
);

const exchanges = [
  [
    [1, 4],
    [2, 3],
  ],
  [
    [5, 8],
    [6, 7],
  ],
  [
    [9, 12],
    [10, 11],
  ],
  [
    [13, 16],
    [14, 15],
  ],
  [
    [1, 13],
    [5, 9],
  ],
  [
    [2, 14],
    [6, 10],
  ],
  [
    [3, 15],
    [7, 11],
  ],
  [
    [4, 16],
    [8, 12],
  ],
];
const stripNames = ["가로", "세로"].flatMap((d) =>
  ["첫째", "둘째", "셋째", "넷째"].map((t) => d + " " + t + " 줄"),
);
function flipCells(old: number[], swaps: number[][]) {
  const next = [...old];
  for (const [a, b] of swaps) {
    const i = next.indexOf(a),
      j = next.indexOf(b);
    if (i !== -1) next[i] = b;
    if (j !== -1) next[j] = a;
  }
  return next.sort(numeric);
}
const readNumbers = (lines: number[][]) =>
  lines.flatMap((row, i) => row.map((n) => i * 4 + n));
type Best = { count: number; first: Set<number>; sequences: number[][] };
it.each(family("sweeps").cases)(
  "뒤집기 순서 전수와 전체 줄·가로·세로·최소 조건별 반례 %#",
  (q) => {
    const { cols, lines } = q.parameters as Pattern;
    const spec = printedGrid({ cols, lines });
    expect(q.figureSpec).toEqual(spec);
    const original = readNumbers(lines);
    const { horizontal, vertical, stage } = q.parameters as {
      horizontal: string;
      vertical: string;
      stage: string;
    };
    expect(q.content).toContain(
      `맨 ${vertical} 두 가로줄의 ${horizontal} 두 칸씩`,
    );
    expect(q.content).toContain(`통틀어 ${stage} 뒤집을`);
    const correctRow = (x: number) => x <= 8 === (vertical === "위");
    const correctCol = (x: number) =>
      [1, 2, 5, 6, 9, 10, 13, 14].includes(x) === (horizontal === "왼쪽");
    const target = Array.from({ length: 16 }, (_, i) => i + 1).filter(
      (x) => correctRow(x) && correctCol(x),
    );
    const result: Best[] = Array.from({ length: 3 }, () => ({
      count: Infinity,
      first: new Set<number>(),
      sequences: [],
    }));
    function trial(dots: number[], sequence: number[]) {
      const n = sequence.length;
      const top = dots.every(correctRow),
        left = dots.every(correctCol);
      for (const [i, ok] of [top && left, top, left].entries()) {
        const item = result[i];
        if (!ok || n > item.count) continue;
        if (n < item.count) {
          item.count = n;
          item.first.clear();
          item.sequences.length = 0;
        }
        item.first.add(sequence[0]);
        item.sequences.push(sequence);
      }
      if (n === 4) return;
      for (const [i, swaps] of exchanges.entries())
        trial(flipCells(dots, swaps), [...sequence, i]);
    }
    trial(original, []);
    const report = ({ count, sequences }: Best, choice = stage) => {
      const moves = new Set(
        sequences.flatMap((path) =>
          choice === "처음"
            ? path.slice(0, 1)
            : choice === "마지막에"
              ? path.slice(-1)
              : path,
        ),
      );
      return [count, ...[...moves].sort(numeric).map((i) => stripNames[i])];
    };
    const [all, top, left] = result;
    expect(report(all)).toEqual([
      numbers(q.answer)[0],
      ...q.answer.split("줄은 ")[1].split(", "),
    ]);
    for (const choice of ["처음", "마지막에", "한 번이라도"]) {
      const altered = q.content.replace(`통틀어 ${stage}`, `통틀어 ${choice}`);
      const solved = family("sweeps").solve(altered, spec);
      expect(report(all, choice)).toEqual([
        numbers(solved)[0],
        ...solved.split("줄은 ")[1].split(", "),
      ]);
      if (stage !== choice) expect(solved).not.toBe(q.answer);
    }
    expect(report(top)).not.toEqual(report(all));
    expect(report(left)).not.toEqual(report(all));
    // Replay the actual published witnesses, including every intermediate
    // dot, rather than trusting that finding the right first move suffices.
    const start = q.steps.findIndex((s) => s.startsWith("다음은 실제로"));
    expect(start).toBeGreaterThan(0);
    const opening = new Set<number>();
    const replayed: string[] = [];
    for (const example of q.steps.slice(start + 1, -1)) {
      let before = original;
      const frames = [
        ...example.matchAll(
          /((?:가로|세로) [가-힣]+ 줄)을 뒤집으면 (.+?) 옮겨져 점은 (.+?)에 있다\./g,
        ),
      ];
      expect(frames).toHaveLength(all.count);
      replayed.push(
        frames.map(([, name]) => stripNames.indexOf(name)).join(","),
      );
      for (const [i, [, name, changes, after]] of frames.entries()) {
        const index = stripNames.indexOf(name);
        if (i === 0) opening.add(index);
        const next = flipCells(before, exchanges[index]);
        expect(numbers(after)).toEqual(next);
        const shifted = before.filter((n) => !next.includes(n));
        expect(changes.split(", ").map(numbers)).toEqual(
          shifted.map((n) => [n, ...flipCells([n], exchanges[index])]),
        );
        before = next;
      }
      expect(before).toEqual(target);
    }
    expect(opening).toEqual(all.first);
    expect(replayed.sort()).toEqual(
      all.sequences.map((seq) => seq.join(",")).sort(),
    );
    // Swapping only one pair of cells per turn cannot achieve the bound.
    const crossings =
      original.filter((v) => !correctRow(v)).length +
      original.filter((v) => !correctCol(v)).length;
    expect(crossings).toBeGreaterThan(all.count);
    // Without the minimum, two applications of any disallowed first move
    // give the original board from which an optimal sequence still works.
    const wrong = exchanges.find((_, i) => !all.first.has(i))!;
    expect(flipCells(flipCells(original, wrong), wrong)).toEqual(original);
    for (const [i] of spec.dots.entries())
      expect(() =>
        family("sweeps").solve(q.content, {
          ...spec,
          dots: spec.dots.filter((_, j) => i !== j),
        }),
      ).toThrow();
  },
);
it("띠의 좌우·앞뒤 교환 및 줄 짝의 단순 이름 바꾸기로 새 사례를 만들지 않는다", () => {
  const shapes = family("bands").cases.map((q) => {
    const { cols, lines } = q.parameters as Pattern;
    const variants: string[] = [];
    for (const reverse of [false, true])
      for (const invert of [false, true]) {
        const bits = lines.map((r) =>
          Array.from({ length: cols }, (_, i) =>
            Number(r.includes(reverse ? cols - i : i + 1) !== invert),
          ).join(""),
        );
        variants.push(bits.sort().join("/"));
      }
    return variants.sort()[0];
  });
  expect(new Set(shapes).size).toBe(shapes.length);
  const boards = family("sweeps").cases.map((q) => {
    const { lines } = q.parameters as Pattern;
    const variants: string[] = [];
    for (const transpose of [true, false])
      for (const horizontal of [0, 1])
        for (const vertical of [0, 1]) {
          const dots = readNumbers(lines).map((n) => {
            const r = Math.floor((n - 1) / 4) ^ vertical,
              c = ((n - 1) % 4) ^ horizontal;
            return transpose ? 4 * c + r : 4 * r + c;
          });
          variants.push(dots.sort(numeric).join(","));
        }
    return variants.sort()[0];
  });
  expect(new Set(boards).size).toBe(boards.length);
});
it("새 띠와 모눈에 대한 독립 풀이, 달성할 수 없는 무늬 거부", () => {
  const strip = family("bands"),
    square = family("sweeps");
  const band = (lines: number[][]) =>
    strip.solve(strip.cases[0].content, printedGrid({ cols: 7, lines }));
  expect(
    tuples(
      band([
        [2, 4],
        [4, 6],
      ]),
    ),
  ).toEqual(["1,7", "2,6"]);
  expect(() =>
    band([
      [1, 3],
      [2, 6],
    ]),
  ).toThrow();
  const flip = (lines: number[][]) =>
    square.solve(square.cases[0].content, printedGrid({ cols: 4, lines }));
  expect(flip([[3, 4], [1, 2], [], []])).toBe(
    "가장 적은 횟수는 $1$번, 처음 뒤집을 수 있는 줄은 가로 첫째 줄",
  );
  expect(() => flip([[1, 4], [2, 3], [], []])).toThrow();
});

const turns = [
  [1, 4, 16, 13],
  [2, 8, 15, 9],
  [3, 12, 14, 5],
  [6, 7, 11, 10],
];
function starRecords(
  holes: number[],
  plan: string,
  backward: boolean,
  hidden: boolean,
) {
  const schedule =
    plan === "quarter"
      ? [0, 1, 2, 3]
      : plan === "middle"
        ? [0, 1, 3, 2]
        : [0, 2, 3, 1];
  const views = schedule.map(
    (t) =>
      new Set(
        holes.map((n) => {
          const ring = turns.find((r) => r.includes(n))!;
          return ring[(ring.indexOf(n) + (backward ? 4 - t : t)) % 4];
        }),
      ),
  );
  const entries: { pair: string; counts: number[] }[] = [];
  for (let p = 1; p < 16; p++)
    for (let s = p + 1; s <= 16; s++)
      entries.push({
        pair: `${p},${s}`,
        counts: views.map(
          (v) => Number(v.has(p) !== hidden) + Number(v.has(s) !== hidden),
        ),
      });
  return entries;
}
const fitting = (
  options: ReturnType<typeof starRecords>,
  record: number[],
  omit?: number,
) =>
  options
    .filter((v) => v.counts.every((n, i) => i === omit || n === record[i]))
    .map((v) => v.pair)
    .sort();
it.each(family("windows").cases)(
  "별 위치 전수와 구멍 하나씩·회전 순서와 방향·보인 별과 가려진 별·네 관찰의 독립성 %#",
  (q) => {
    const { cols, lines, observations, plan, direction, view } =
      q.parameters as Pattern & {
        observations: number[];
        plan: string;
        direction: string;
        view: string;
      };
    const spec = printedGrid({ cols, lines });
    expect(q.figureSpec).toEqual(spec);
    expect(numbers(q.content)).toEqual([90, ...observations, 1]);
    const holes = readNumbers(lines),
      backward = direction === "시계 반대 방향",
      hidden = view === "가려진",
      all = starRecords(holes, plan, backward, hidden);
    expect(q.content).toContain(direction + "으로");
    expect(q.content).toContain(
      "돌리기 전과 한 번씩 돌린 직후에 " + view + " 별의 수는 차례로",
    );
    expect(q.content.match(/반 바퀴/g)?.length ?? 0).toBe(
      plan === "quarter" ? 0 : plan === "middle" ? 1 : 2,
    );
    const solutions = fitting(all, observations);
    expect(solutions).toEqual(tuples(q.answer));
    expect(solutions.length).toBeGreaterThan(1);
    const fixed = numbers(solutions[0]).filter((n) =>
      solutions.every((s) => numbers(s).includes(n)),
    );
    expect(numbers(q.answer.split("이다. ")[1])).toEqual(fixed);
    expect(
      fitting(starRecords(holes, plan, !backward, hidden), observations),
    ).not.toEqual(solutions);
    const f = family("windows");
    expect(
      fitting(starRecords(holes, plan, backward, !hidden), observations),
    ).not.toEqual(solutions);
    expect(
      ["quarter", "middle", "ends"].some(
        (other) =>
          fitting(
            starRecords(holes, other, backward, hidden),
            observations,
          ).join("/") !== solutions.join("/"),
      ),
    ).toBe(true);
    for (const [i] of observations.entries()) {
      const free = fitting(all, observations, i);
      expect(free.length).toBeGreaterThan(solutions.length);
      const alternative = all.find(
        (entry) => free.includes(entry.pair) && !solutions.includes(entry.pair),
      )!;
      let next = 0;
      const changed = q.content.replace(
        /\$[012]\$개/g,
        () => `$${alternative.counts[next++]}$개`,
      );
      expect(changed).not.toEqual(q.content);
      expect(tuples(f.solve(changed, spec))).toEqual(
        fitting(all, alternative.counts),
      );
    }
    for (const [i, p] of holes.entries()) {
      const revised = { ...spec, dots: spec.dots.filter((_, j) => i !== j) };
      const actual = fitting(
        starRecords(
          holes.filter((v) => v !== p),
          plan,
          backward,
          hidden,
        ),
        observations,
      );
      expect(actual).not.toEqual(solutions);
      if (!actual.length) expect(() => f.solve(q.content, revised)).toThrow();
      else expect(tuples(f.solve(q.content, revised))).toEqual(actual);
    }
  },
);
it("같은 궤도를 옮겨 놓거나 덮개를 돌려 놓은 경우를 구별하여 제외한다", () => {
  const layouts = family("windows").cases.map((q) => {
    const holes = readNumbers((q.parameters as Pattern).lines);
    return turns
      .map((r) => {
        const bit = r.map((n) => Number(holes.includes(n)));
        return bit
          .map((_, i) => [...bit.slice(i), ...bit.slice(0, i)].join(""))
          .sort()[0];
      })
      .sort()
      .join("-");
  });
  expect(new Set(layouts).size).toEqual(layouts.length);
});

const compass = ["위", "오른쪽", "아래", "왼쪽"];
const arrowState = (directions: string[]) =>
  directions.map((d) => compass.indexOf(d));
it.each(family("arrows").cases)(
  "매번 뺄 화살표의 순서 전수와 첫 방향·세 개씩·시계 방향·최소 조건의 반례 %#",
  (q) => {
    const { directions } = q.parameters as { directions: string[] };
    const initial = arrowState(directions);
    const [goal, ...rotations] = numbers(q.answer);
    const valid = new Set<string>();
    const counts = [0, 0, 0, 0];
    function play(rounds: number) {
      if (initial.every((d, i) => (d + counts[i]) % 4 === 0)) {
        valid.add([rounds, ...counts].join());
        return;
      }
      if (rounds === goal) return;
      for (let omit = 0; omit < 4; omit++) {
        for (let i = 0; i < 4; i++) if (i !== omit) counts[i]++;
        play(rounds + 1);
        for (let i = 0; i < 4; i++) if (i !== omit) counts[i]--;
      }
    }
    play(0);
    expect(valid).toEqual(new Set([[goal, ...rotations].join()]));
    const skip = q.steps
      .find((s) => s.includes("순서로 한 차례에 하나씩"))!
      .split("할 때 ")[1]
      .split(" 순서")[0]
      .split("·");
    expect(skip).toHaveLength(goal);
    expect(
      ["첫째", "둘째", "셋째", "넷째"].map(
        (name) => skip.filter((v) => v !== name).length,
      ),
    ).toEqual(rotations);
    const needed = initial.map((v) => (4 - v) % 4);
    // Removing the fixed sense of each arrow lets right turn back to up.
    // Even opposite arrows alone can then have one idle round of net
    // rotation by turning another arrow once each way.
    const relaxed = initial.map((v) => (v === 3 ? 1 : v));
    const turnsAll = relaxed.reduce((n, x) => n + x, 0);
    let possible = false;
    for (let n = 1; n < goal; n++) {
      const spare = n * 3 - turnsAll;
      const places = relaxed.reduce(
        (acc, k) => acc + Math.floor((n - k) / 2),
        0,
      );
      if (
        relaxed.every((x) => x <= n) &&
        spare >= 0 &&
        spare % 2 === 0 &&
        spare / 2 <= places
      )
        possible = true;
    }
    expect(possible).toBe(true);
    expect(Math.max(...needed)).toBeLessThan(goal);
    expect(rotations.reduce((n, x) => n + x, 0)).toEqual(goal * 3);
    // Four repetitions of the same legal triple keep the final directions,
    // but yield a different answer if the minimum is ignored.
    expect(
      initial.every((n, i) => (n + rotations[i] + (i === 0 ? 0 : 4)) % 4 === 0),
    ).toBe(true);
    for (let i = 0; i < 4; i++) {
      const altered = directions.map((d, k) =>
        k === i ? compass[(initial[i] + 1) % 4] : d,
      );
      const body = q.content.replace(directions.join(", "), altered.join(", "));
      expect(family("arrows").solve(body)).not.toEqual(q.answer);
    }
  },
);
it("왼쪽과 오른쪽 화살표의 위치만 바꿔 유형을 늘리지 않고 시작 방향 전체에서 횟수를 독립 검산한다", () => {
  const f = family("arrows");
  const bands = f.cases.map((q) =>
    (q.parameters.directions as string[]).slice().sort().join(),
  );
  expect(new Set(bands).size).toBe(bands.length);
  // Reverse enumeration: distribute the rounds not selected among four
  // arrows. This covers all schedules since exactly one rests per round.
  const answers = new Map<string, number[]>();
  for (let rounds = 0; rounds <= 12; rounds++)
    for (let a = 0; a <= rounds; a++)
      for (let b = 0; b <= rounds - a; b++)
        for (let c = 0; c <= rounds - a - b; c++) {
          const moves = [a, b, c, rounds - a - b - c].map((v) => rounds - v);
          const name = moves.map((n) => compass[(4 - (n % 4)) % 4]).join(", ");
          if (!answers.has(name)) answers.set(name, [rounds, ...moves]);
          else expect(answers.get(name)![0]).toBeLessThan(rounds);
        }
  expect(answers.size).toBe(4 ** 4);
  const template = f.cases[0],
    printed = (template.parameters.directions as string[]).join(", ");
  for (const [name, result] of answers) {
    expect(numbers(f.solve(template.content.replace(printed, name)))).toEqual(
      result,
    );
  }
});

// Check the production paper markup and the same first-page ruler as the
// worksheet picker. This is static rendering, not a browser height measurement.
it.each(families)(
  "$id · 인쇄 지면에서 발문과 그림을 다시 읽고 서술형 답안 칸까지 첫 장에 놓는다",
  async (f) => {
    const author = createReasoningFamily(f);
    const digests = new Set<string>();
    for (const [variant] of f.cases.entries()) {
      const seed = 17;
      const q = author.generate(seed, variant);
      const rendered = q.figureSpec
        ? await renderFigureSpec(q.figureSpec, { strict: true })
        : null;
      if (rendered && !rendered.ok) throw Error(rendered.error);
      const digest = contentDigest(q);
      digests.add(digest);
      const problem = studyProblem({
        ...q,
        id: f.id + "-" + variant,
        familyId: f.id,
        familyVersion: author.version,
        title: f.title,
        course: author.course,
        unitSections: author.unitSections,
        logicalKey: logicalKey(author, q.parameters),
        contentDigest: digest,
        seed,
        variant,
        requirements: [],
        figureSvg: rendered?.svg ?? null,
      });
      expect(problem.nativeDescriptive?.modelAnswer).toEqual(q.solution);
      expect(problem.nativeDescriptive?.rubric).toEqual(q.rubric);
      const seat = {
        content: problem.content,
        nativeDescriptive: problem.nativeDescriptive,
        figureSvg: problem.figureSvg,
      };
      const [slot] = seatCapacities([seat]);
      const measure = assessSeat(seat, slot);
      expect(measure.risky).toBe(false);
      expect(measure.figurePx > 0).toBe(Boolean(q.figureSpec));
      const html = renderToStaticMarkup(
        createElement(PaperProblemView, {
          content: seat.content,
          figureSvg: seat.figureSvg,
          framed: false,
          staticLayout: true,
        }),
      );
      const svgs = html.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/g) ?? [];
      if (q.figureSpec) {
        const [svg] = svgs;
        if (!svg) throw new Error("인쇄 지면에 모눈 그림이 없습니다.");
        expect(checkStudyGrid(q.figureSpec, svg)).toBe(true);
      }
      expect(svgs).toHaveLength(q.figureSpec ? 1 : 0);
      const view = document.createElement("div");
      view.innerHTML = html;
      expect(view.querySelector(".katex-error")).toBeNull();
      // Strip only display styling and non-breaking word joiners. Read the
      // actual TeX annotation, not the duplicate HTML and MathML text.
      for (const t of view.querySelectorAll(".katex")) {
        const tex = t
          .querySelector("annotation")
          ?.textContent?.replace(/^\\displaystyle /, "");
        if (!tex?.trim()) throw new Error("인쇄 지면에 수식 원문이 없습니다.");
        t.replaceWith("$" + tex + "$");
      }
      const body = [...view.querySelectorAll("p")]
        .map((e) => e.textContent)
        .join("\n\n")
        .replaceAll("\u2060", "");
      expect(body).toBe(q.content);
      expect(f.solve(body, q.figureSpec ?? undefined)).toBe(q.answer);
    }
    expect(digests.size).toBe(f.cases.length);
  },
);

it("점의 위치만 옮기거나 줄을 바꾸거나 도장의 가로와 세로를 바꿔 이동의 같은 조건을 반복하지 않는다", () => {
  const meetings = family("meeting").cases.map((q) => {
    const { rows, left, right } = twoPositions(q);
    const edge = q.parameters.up ? 1 : rows;
    const [a, b] = numbers(q.content);
    const allowances = [
      a - Math.abs(left.row - edge),
      b - Math.abs(right.row - edge),
    ].sort(numeric);
    return [right.col - left.col, ...allowances].join(",");
  });
  const routes = family("itinerary").cases.map((q) => {
    const moves = numbers(q.content);
    return [moves.join(","), moves.slice().reverse().join(",")].sort()[0];
  });
  const trace = family("tracing").cases.map((q) => {
    const { lines } = q.parameters as Pattern;
    return lines
      .map((line) =>
        line
          .flatMap((a, i) => line.slice(i + 1).map((b) => b - a))
          .sort(numeric)
          .join(","),
      )
      .sort()
      .join("/");
  });
  const prints = family("stamp").cases.map((q) => {
    const { cols, lines } = q.parameters as Pattern;
    const transpose = Array.from({ length: cols }, (_, i) =>
      lines.flatMap((r, k) => (r.includes(i + 1) ? [k + 1] : [])),
    );
    return [stableStringify(lines), stableStringify(transpose)].sort()[0];
  });
  for (const layouts of [meetings, routes, trace, prints])
    expect(new Set(layouts).size).toBe(layouts.length);
});
