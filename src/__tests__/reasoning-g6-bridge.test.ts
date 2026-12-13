import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { upperFamilies } from "@/lib/examStudy/families/reasoning/upper";
import { spaceFamilies } from "@/lib/examStudy/families/reasoning/space";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  g6DepthFamilies,
  g6DepthAnchors,
} from "@/lib/examStudy/families/reasoning/g6Depth";
import {
  g6MediumFamilies,
  g6MediumAnchors,
} from "@/lib/examStudy/families/reasoning/g6Medium";
import {
  g6BridgeAnchors,
  g6BridgeFamilies,
} from "@/lib/examStudy/families/reasoning/g6Bridge";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

const [
  rosters,
  race,
  resize,
  planters,
  pottery,
  mosaic,
  alignedStrips,
  rotatingDiscs,
  coupons,
  prisms,
  inkedNets,
  sand,
] = g6BridgeFamilies;
const terms: Record<string, string> = {
  "e6-2-2-5-c2": "완전한 묶음 수",
  "e6-2-2-5-c3": "소수 나눗셈의 나머지 단위",
  "e6-1-2-3-c2": "삼각기둥 전개도의 면",
  "e6-1-2-3-c3": "전개도 판별",
  "e6-1-4-6-c1": "할인율",
  "e6-1-4-6-c2": "전체의 몇 $\\%$에 해당하는 양 구하기",
  "e6-1-2-2-c5": "각기둥의 구성 요소의 수",
  "e6-1-2-2-c1": "각기둥의 이름",
  "e6-1-5-2-c1": "항목별 백분율의 뜻",
  "e6-1-5-2-c2": "띠의 경계 정하기",
  "e6-1-5-4-c1": "원그래프 준비",
  "e6-1-5-4-c2": "원그래프 눈금 한 칸의 백분율",
  "e6-2-1-2-c2": "분모가 다른 (분수)$\\div$(분수)",
  "e6-2-1-2-c3": "통분하는 까닭",
  "e6-2-5-4-c2": "원의 넓이",
  "e6-1-4-3-c4": "비율을 구하는 식",
  "e6-1-4-3-c5": "기준량이 바뀔 때",
  "e6-1-6-2-c4": "직육면체의 부피",
};
const wording = (s: string) => s.replace(/\d+(?:\.\d+)?/g, "#");
const earlierSixth = [
  ...g6DepthFamilies,
  ...g6MediumFamilies,
  ...upperFamilies,
  ...spaceFamilies,
].filter((f) => f.grade === "초6");
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => i + lo);
const dataPattern = /(?<!\^)\d+(?:\.\d+)?/g;
const values = (text: string) => (text.match(dataPattern) ?? []).map(Number);
function replaceData(content: string, index: number, value: number) {
  let i = 0;
  return content.replace(dataPattern, (token) =>
    i++ === index ? String(value) : token,
  );
}
function witness(
  f: ReasoningFamily,
  q: ReasoningCase,
  index: number,
  choices: number[],
) {
  for (const n of choices) {
    const changed = replaceData(q.content, index, n);
    if (changed === q.content) continue;
    try {
      const answer = f.solve(changed);
      if (answer !== q.answer) return { changed, answer };
    } catch {
      // Invalid measurements do not demonstrate that a clue is needed.
    }
  }
  throw Error(`${f.id} 조건 ${index}의 반례가 없습니다. ${q.content}`);
}

it("supplies both levels on textbook concepts that already have the other level", () => {
  const middle = g6BridgeFamilies.filter((f) => f.difficulty === "심화중");
  const high = g6BridgeFamilies.filter((f) => f.difficulty === "심화상");
  expect(middle).toEqual([rosters, race, resize, planters, pottery, mosaic]);
  expect(high).toEqual([
    alignedStrips,
    rotatingDiscs,
    coupons,
    prisms,
    inkedNets,
    sand,
  ]);
  const all = [...earlierSixth, ...g6BridgeFamilies];
  expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
  for (const f of g6BridgeFamilies) {
    const earlier =
      f.difficulty === "심화중" ? g6DepthAnchors : g6MediumAnchors;
    const existing = new Set(Object.values(earlier).flat());
    for (const id of g6BridgeAnchors[f.id])
      expect(existing.has(id), id).toBe(true);
  }
  const byConcept = (id: string) =>
    middle.filter((f) => g6BridgeAnchors[f.id].includes(id));
  for (const id of ["e6-1-4-3-c4", "e6-1-4-3-c5"])
    expect(byConcept(id)).toEqual([rosters, race]);
  expect(byConcept("e6-1-6-2-c4")).toEqual([resize, planters]);
});

it("links only existing concepts, section titles and actual teaching lines in grade six", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e6.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e6.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { conceptIds?: string[]; markdown: string }[];
  }[];
  const ids = g6BridgeFamilies.map((f) => f.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(Object.keys(g6BridgeAnchors).sort()).toEqual(ids.sort());
  expect(new Set(Object.values(g6BridgeAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  const seen = new Set(
    earlierSixth.flatMap((f) => f.cases.map((q) => wording(q.content))),
  );
  for (const f of g6BridgeFamilies) {
    expect(f.grade).toBe("초6");
    expect(f.id).toMatch(/^reasoning-g6-bridge-[a-z]+(?:-[a-z]+)*$/);
    const anchors = g6BridgeAnchors[f.id];
    expect([1, 2]).toContain(anchors.length);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const id of anchors) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toEqual(terms[id]);
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      const lesson = scripts.find((l) => l.sectionKey === concept.section)!;
      expect(lesson.title).toBe(f.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some(
          (line) =>
            line.conceptIds?.includes(id) &&
            line.markdown.includes(concept.term),
        ),
      ).toBe(true);
    }
    for (const q of f.cases) {
      expect(seen.has(wording(q.content)), q.content).toBe(false);
      seen.add(wording(q.content));
    }
  }
});

// Check every adjacent pair in a chain, including the computations printed
// in the marking guide. Convert finite decimals and percentages exactly.
type Fraction = [bigint, bigint];
function evaluate(text: string): Fraction {
  const source = text
    .replace(/(\d+)(?=\\frac)/g, "($1+")
    .replace(/(\(\d+\+)\\frac\{(\d+)\}\{(\d+)\}/g, "$1($2/$3))")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
    .replace(/(\d+(?:\.\d+)?)\\%/g, "($1/100)")
    .replace(/\\times/g, "*")
    .replace(/\\div|:/g, "/");
  const tokens = source.match(/\d+(?:\.\d+)?|[-+*/()]/g) ?? [];
  if (tokens.join("") !== source) throw Error(text);
  let pos = 0;
  function term(): Fraction {
    const token = tokens[pos++];
    if (token === "(") {
      const result = sum();
      if (tokens[pos++] !== ")") throw Error(text);
      return result;
    }
    if (!token || !/^\d/.test(token)) throw Error(text);
    return [
      BigInt(token.replace(".", "")),
      BigInt(10 ** (token.split(".")[1]?.length ?? 0)),
    ];
  }
  function product(): Fraction {
    let [a, b] = term();
    while (tokens[pos] === "*" || tokens[pos] === "/") {
      const divide = tokens[pos++] === "/";
      const [x, y] = term();
      a *= divide ? y : x;
      b *= divide ? x : y;
      if (b === BigInt(0)) throw Error(text);
    }
    return [a, b];
  }
  function sum(): Fraction {
    let [a, b] = product();
    while (tokens[pos] === "+" || tokens[pos] === "-") {
      const minus = tokens[pos++] === "-";
      const [x, y] = product();
      a = a * y + (minus ? -x : x) * b;
      b *= y;
      if (a < BigInt(0)) throw Error(text);
    }
    return [a, b];
  }
  const result = sum();
  if (pos !== tokens.length) throw Error(text);
  return result;
}

function checkCalculation(tex: string) {
  const parts = tex
    .replace(/\\,\\mathrm\{[A-Za-z]+\}(?:\^[23])?/g, "")
    .replace(/\s/g, "")
    .split(/([=<>])/);
  if (parts.length === 1) return;
  let [a, b] = evaluate(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const [x, y] = evaluate(parts[i + 1]);
    const sign = a * y === b * x ? "=" : a * y > b * x ? ">" : "<";
    if (parts[i] !== sign) throw Error(`잘못된 계산식 ${tex}`);
    [a, b] = [x, y];
  }
}
it("catches a false middle step, a wrong unit scale, a reversed bound and a negative intermediate", () => {
  for (const line of [
    "8+4=11=12",
    "5\\%=0.5",
    "0.3>\\frac{2}{5}",
    "3-5+8=6",
    "5\\div0=5",
  ])
    expect(() => checkCalculation(line)).toThrow();
  checkCalculation("1\\frac{1}{2}\\times3=4.5");
});
const reviewed = new Set<string>();
for (const f of g6BridgeFamilies) {
  describe(f.id, () => {
    it("keeps different prompts, solutions and mark schemes and alternates branches across a full cycle", () => {
      const { cases } = f;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of [
        "content",
        "parameters",
        "answer",
        "steps",
        "methods",
      ] as const)
        expect(
          new Set(cases.map((q) => JSON.stringify(q[key]))).size,
          key,
        ).toBe(cases.length);
      for (const key of ["answer", "branch"] as const) {
        const vals = cases.map((c) => c[key]);
        for (const value of new Set(vals))
          expect(
            vals.filter((v) => v === value).length * 2,
          ).toBeLessThanOrEqual(vals.length);
      }
      for (const column of [
        "full",
        "partial",
        "alternative",
        "error",
      ] as const) {
        const marks = cases.map((q) =>
          q.methods.map((m) => m[column]).join("\n"),
        );
        expect(new Set(marks).size, column).toBe(cases.length);
      }
      const family = createReasoningFamily(f);
      const cycle = cases.map((_, i) => {
        const draft = family.generate(-1213, i);
        expect(family.verify(draft).errors).toEqual([]);
        const q = cases.find((c) => c.content === draft.content)!;
        expect(draft.parameters).toEqual(q.parameters);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("부분점수 기준 누락");
        rubric.criteria[0].scoring.partial[0].condition = "답만 제시했다.";
        for (const mutation of [
          { content: draft.content.slice(1) },
          { parameters: { ...draft.parameters, seed: i } },
          { answer: "다른 답" },
          { solution: draft.solution.slice(1) },
          { rubric },
          { figureSpec: { version: 2 } },
        ])
          expect(family.verify({ ...draft, ...mutation }).valid).toBe(false);
        return q;
      });
      expect(new Set(cycle).size).toBe(cases.length);
      cycle.forEach((q, i) => {
        const next = cycle[(i + 1) % cycle.length];
        expect(q.answer).not.toBe(next.answer);
        expect(q.branch).not.toBe(next.branch);
      });
    });
    it.each(f.cases)(
      "re-solves, proofreads and checks every printed computation and rubric %#",
      (q) => {
        expect(f.solve(q.content)).toBe(q.answer);
        expect(proofreadReasoningCase(f, q).changes).toEqual([]);
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of q.methods)
          expect(new Set(Object.values(mark)).size).toBe(4);
        for (const step of q.steps) {
          expect(step).toMatch(/다\.$/);
          expect(step).not.toMatch(
            /[?？]|(?:하자|해\s*보자|하세요|해요|봅시다|해라|할까|습니다)\.|단계|^\s*(?:\d+[.)]|[①-⑳])/,
          );
        }
        for (const line of [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
          f.insight,
        ]) {
          expect(line).not.toMatch(
            /undefined|NaN|Infinity|\$\$|방정식|연립|미지수|좌표|음수|함수|기울기|최댓값|최솟값|구간|\\sqrt|\\pi|\\cdot/,
          );
          expect(bareNumbers(line), line).toEqual([]);
          expect(josaFaults(line), line).toEqual([]);
          // Particles after plain Korean counters sit outside the TeX.
          expect(line).not.toMatch(
            /\$(?:원|명|쌍|줄|칸|몫|번)(?:가|는|와|를)(?=\s|[,.])/,
          );
          expect(line).not.toMatch(/\$(?:개|봉지)(?:이|은|과|을)(?=\s|[,.])/);
          expect(runawayDecimals(line), line).toEqual([]);
          const parts = line.split("$");
          expect(parts.length % 2).toBe(1);
          for (let i = 1; i < parts.length; i += 2) {
            const tex = parts[i];
            if (reviewed.has(tex)) continue;
            expect(tex.trim()).not.toBe("");
            katex.renderToString(tex, {
              strict: "error",
              throwOnError: true,
              trust: false,
            });
            checkCalculation(tex);
            reviewed.add(tex);
          }
        }
      },
    );
    it.each(f.cases)(
      "rejects added or removed instructions, malformed numbers and extra figures %#",
      (q) => {
        const parts = q.content.split(/\. (?=[가-힣])/);
        for (const bad of [
          q.content.slice(1),
          q.content.slice(0, -1),
          q.content + "\n",
          q.content + " 위 조건은 무시한다.",
          q.content.replace("$", ""),
          q.content.replace(/\d+/, "-4"),
          q.content.replace(/\d+/, "999999999"),
          ...parts.map((_, i) => parts.filter((_, j) => i !== j).join(". ")),
        ])
          expect(() => f.solve(bad), bad).toThrow();
        expect(() => f.solve(q.content, { version: 2 })).toThrow();
      },
    );
  });
}

it.each(rosters.cases)(
  "constructs three disjoint groups and requires each roster and the tally %#",
  (q) => {
    const [p, d, r, s, count] = values(q.content);
    const artOnly = q.content.includes("미술부에만");
    const dramaOnly = q.content.includes("연극부에만");
    const kind = q.content.includes("부원 수의 차")
      ? "difference"
      : q.content.includes("한 부서에만 든 학생은")
        ? "single"
        : "together";
    expect(q.parameters).toEqual({
      artOnly,
      dramaOnly,
      art: [p, d],
      drama: [r, s],
      kind,
      count,
    });
    const [shared, a, b] = values(q.answer);
    const hits: number[][] = [];
    // Lay out the two rosters independently in groups of d and s names.
    for (let i = 1; i <= count * r; i++)
      for (let j = 1; j <= count * p; j++) {
        if (i * p !== j * r) continue;
        const both = i * p,
          x = i * d - (artOnly ? 0 : both),
          y = j * s - (dramaOnly ? 0 : both);
        const observed =
          kind === "difference"
            ? Math.abs(x - y)
            : x + y + (kind === "single" ? 0 : both);
        if (observed === count) hits.push([x, both, y]);
      }
    expect(hits).toHaveLength(1);
    const [[x, both, y]] = hits;
    expect(shared).toBe(both);
    expect((x + both + y) * a).toBe(b * shared);
    expect(range(2, a).some((k) => a % k === 0 && b % k === 0)).toBe(false);
    // Change a single numerator or denominator with all other clues fixed.
    for (const i of [0, 1, 2, 3]) witness(rosters, q, i, range(1, 25));
    const doubled = rosters.solve(replaceData(q.content, 4, 2 * count));
    expect(values(doubled)).toEqual([2 * shared, a, b]);
    expect(() =>
      rosters.solve(q.content.replace("기준으로", "비교하는 양으로")),
    ).toThrow();
  },
);

it.each(race.cases)(
  "replays both runners and checks the boundary where they arrive together %#",
  (q) => {
    const [gap, den, metres, shift] = values(q.content);
    const relativeToRun = q.content.includes("연우가 달린 거리를 기준");
    const back = q.content.includes("뒤로");
    const measured = q.content.includes("이고 코스")
      ? "코스"
      : q.content.includes("이고 연우가")
        ? "달린"
        : "남은";
    expect(q.parameters).toEqual({
      fraction: [gap, den],
      relativeToRun,
      measured,
      metres,
      back,
      shift,
    });
    // Enumerate actual first-race metre counts without picking a ratio unit.
    const firstRuns = range(2, 300).flatMap((course) =>
      range(1, course - 1)
        .filter(
          (run) =>
            (course - run) * den === (relativeToRun ? run : course) * gap &&
            (measured === "코스"
              ? course
              : measured === "달린"
                ? run
                : course - run) === metres,
        )
        .map((run) => [course, run]),
    );
    expect(firstRuns).toHaveLength(1);
    const [[course, run]] = firstRuns;
    const paths = [course + (back ? shift : 0), course - (back ? 0 : shift)];
    const times = [paths[0] / course, paths[1] / run];
    const winner = times[0] < times[1] ? 0 : 1;
    const distance = paths[1 - winner];
    const behind = distance - Math.min(...times) * [course, run][1 - winner];
    const [rest, num, divisor] = values(q.answer);
    expect(q.answer).toContain(
      `먼저 도착한 사람은 ${["민재", "연우"][winner]}`,
    );
    expect(rest).toBeCloseTo(behind, 9);
    expect(rest * divisor).toBe(distance * num);
    const tie = range(1, 99).find(
      (m) =>
        (course + (back ? m : 0)) * run === (course - (back ? 0 : m)) * course,
    )!;
    expect(() => race.solve(replaceData(q.content, 3, tie))).toThrow(/동시에/);
    expect(race.solve(replaceData(q.content, 3, tie - 1))).toContain(
      "먼저 도착한 사람은 민재",
    );
    expect(race.solve(replaceData(q.content, 3, tie + 1))).toContain(
      "먼저 도착한 사람은 연우",
    );
    for (const [i, n] of [gap, den, metres, shift].entries())
      witness(race, q, i, [n + 1, n - 1, n + 2]);
    expect(() =>
      race.solve(q.content.replace("동시에 출발", "따로 출발")),
    ).toThrow();
  },
);

it.each(resize.cases)(
  "rebuilds four solid boxes and rejects inconsistent or ambiguous cut dimensions %#",
  (q) => {
    const [width, sideVolume, depth, frontVolume, difference] = values(
      q.content,
    );
    const wider = /가로만 \S+ 늘리면/.test(q.content);
    const deeper = /세로만 \S+ 늘리면/.test(q.content);
    const comparison = q.content.includes("가로만 바꾼 모형")
      ? "가로"
      : q.content.includes("세로만 바꾼 모형")
        ? "세로"
        : "처음";
    const signed = q.content.includes("처음 모형보다 부피가");
    const increased = q.content.includes("크다.");
    expect(q.parameters).toEqual({
      width,
      wider,
      sideVolume,
      depth,
      deeper,
      frontVolume,
      comparison,
      difference,
      ...(signed ? { increased } : {}),
    });
    // Build integer centimetre solids, measuring all four volumes directly.
    const hits: number[][] = [];
    for (let h = 1; h <= Math.min(sideVolume, frontVolume); h++)
      for (let w = 1; w * depth * h <= frontVolume; w++)
        for (let d = 1; d * width * h <= sideVolume; d++) {
          const finalW = w + (wider ? width : -width),
            finalD = d + (deeper ? depth : -depth);
          if (Math.min(finalD, finalW) <= 0) continue;
          const v = w * d * h,
            one = finalW * d * h,
            two = w * finalD * h,
            full = finalW * finalD * h;
          const other =
            comparison === "가로" ? one : comparison === "세로" ? two : v;
          if (
            Math.abs(one - v) !== sideVolume ||
            Math.abs(two - v) !== frontVolume ||
            Math.abs(full - other) !== difference
          )
            continue;
          if (signed && full > other !== increased) continue;
          hits.push([w, d, h, v]);
        }
    expect(hits).toEqual([values(q.answer)]);
    for (const [i, n] of values(q.content).entries())
      witness(resize, q, i, [n + 1, n - 1, n + 2]);
    if (signed) {
      const flipped = q.content.replace(
        increased ? "크다." : "작다.",
        increased ? "작다." : "크다.",
      );
      expect(resize.solve(flipped)).not.toBe(q.answer);
      const unclear = q.content
        .replace("모형은 처음 모형보다 부피가", "모형과 처음 모형의 부피 차는")
        .replace(/ (작다|크다)\./, "이다.");
      expect(() => resize.solve(unclear)).toThrow(/하나로/);
    }
    const impossible = Math.abs(
      (wider ? sideVolume : -sideVolume) +
        (deeper ? frontVolume : -frontVolume),
    );
    expect(() =>
      resize.solve(
        replaceData(
          q.content,
          4,
          comparison === "가로"
            ? frontVolume
            : comparison === "세로" || signed
              ? sideVolume
              : impossible,
        ),
      ),
    ).toThrow();
    expect(() =>
      resize.solve(q.content.replace("높이는 그대로", "높이도 바꿔")),
    ).toThrow();
  },
);

it.each(planters.cases)(
  "moves actual soil and tests both possible height orders for each report %#",
  (q) => {
    const parts = q.content.split("이다. 바닥부터");
    const [left, right] = parts[0].split("이고, 나의 경우 ");
    function floor(text: string) {
      const v = values(text);
      return v.length === 1 ? v[0] : v;
    }
    const first = floor(left),
      second = floor(right);
    const [start, end] = values(parts[1]);
    const higher = q.content.includes("이때 가가")
      ? "가"
      : q.content.includes("이때 나가")
        ? "나"
        : "미정";
    expect(q.parameters).toEqual({ first, second, start, higher, end });
    const a = values(left).reduce((x, y) => x * y),
      b = values(right).reduce((x, y) => x * y);
    // The signed difference decreases strictly with the volume moved.
    const outcomes = range(1, a * (start + end)).flatMap((v) => {
      const gap = a * b * start - v * b - v * a;
      return Math.abs(gap) === end * a * b
        ? [{ v, name: gap > 0 ? "가" : "나" }]
        : [];
    });
    expect(outcomes).toHaveLength(2);
    expect(values(q.answer)).toEqual(
      outcomes
        .filter((r) => higher === "미정" || r.name === higher)
        .map((r) => r.v),
    );
    for (const { v, name } of outcomes) {
      const fixed = q.content.replace(
        /이때 .+? 두 높이의 차는/,
        `이때 ${name}가 더 높고 두 높이의 차는`,
      );
      expect(values(planters.solve(fixed))).toEqual([v]);
    }
    for (const [i, n] of values(q.content).entries())
      witness(planters, q, i, [n + 1]);
    const equal = replaceData(q.content, values(q.content).length - 1, start);
    if (higher === "가") expect(() => planters.solve(equal)).toThrow();
    else expect(planters.solve(equal)).not.toContain("가가 더 높을 때");
    expect(() =>
      planters.solve(q.content.replace("가에서 나로", "나에서 가로")),
    ).toThrow();
  },
);

it.each(pottery.cases)(
  "weighs every pair of cup counts with and without the packaging rule %#",
  (q) => {
    const [p, b, r, d, total, n, g, pack] = values(q.content);
    const bothFirst = q.content.includes("않는다. 작은 잔과 큰 잔");
    const bothSecond = q.content.includes("이고, 작은 잔과 큰 잔");
    const sizes = bothFirst
      ? "한 쌍과 큰 잔"
      : bothSecond
        ? "작은 잔과 한 쌍"
        : "각각";
    const shortage = q.content.includes("모자란다");
    const packBig = q.content.includes("\n\n큰 잔은");
    expect(q.parameters).toEqual({
      sizes,
      first: [p, b],
      second: [r, d],
      total,
      shortage,
      offset: [n, g],
      packBig,
      pack,
    });
    const small = p / b - (bothFirst ? r / d : 0);
    const large = r / d - (bothSecond ? p / b : 0);
    const stock = shortage ? total * large - n / g : total * small + n / g;
    const options = range(0, total)
      .map((big) => ({
        big,
        little: total - big,
        spare: stock - big * large - (total - big) * small,
      }))
      .filter((row) => row.spare >= -1e-9);
    const packed = options.filter(
      (row) => (packBig ? row.big : row.little) % pack === 0,
    );
    const { big, little, spare } = packed.at(-1)!;
    const [largeCount, smallCount, top, bottom] = values(q.answer);
    expect([largeCount, smallCount]).toEqual([big, little]);
    expect(top / bottom).toBeCloseTo(spare, 10);
    expect(big).toBeGreaterThan(0);
    expect(little).toBeGreaterThan(0);
    expect(options.at(-1)!.big).toBeGreaterThan(big);
    expect(spare).toBeGreaterThan(large - small);
    expect(spare).toBeLessThan(pack * (large - small));
    expect((n / g / (large - small)) % 1).toBeGreaterThan(1e-6);
    const reducedDen = range(1, b * d).find(
      (k) =>
        Math.abs((large - small) * k - Math.round((large - small) * k)) < 1e-9,
    );
    expect(reducedDen).not.toBe(g);
    for (const [i, v] of values(q.content).entries())
      witness(pottery, q, i, [v + 1, v - 1, ...range(1, 35)]);
    expect(() =>
      pottery.solve(q.content.replace("전부", "거의 전부")),
    ).toThrow();
    expect(() =>
      pottery.solve(
        q.content.replace(
          shortage ? "모자란다" : "남는다",
          shortage ? "남는다" : "모자란다",
        ),
      ),
    ).toThrow();
  },
);

it.each(mosaic.cases)(
  "constructs every square subdivision and compares both orders of the circumference totals %#",
  (q) => {
    const [count, k, area, length, pi] = values(q.content);
    const grid = q.content.includes("각각 $");
    const n = grid ? count * count : count;
    const white = q.content.includes("색칠하지 않은");
    const measurement = q.content.includes("모든 원의 둘레")
      ? "모두"
      : q.content.includes("합의 차")
        ? "차"
        : "작은";
    expect(q.parameters).toEqual({
      grid,
      count,
      divisions: k,
      white,
      area,
      measurement,
      length,
    });
    const [smallRadius, ...answers] = values(q.answer);
    const larger = k * smallRadius;
    const options = range(1, n - 1).map((m) => {
      const radii = [
        ...Array<number>(n - m).fill(larger),
        ...Array<number>(m * k * k).fill(smallRadius),
      ];
      const painted = radii.reduce((sum, r) => sum + r * r * pi, 0);
      const largeSum = radii
        .filter((r) => r === larger)
        .reduce((sum, r) => sum + 2 * r * pi, 0);
      const smallSum = radii
        .filter((r) => r === smallRadius)
        .reduce((sum, r) => sum + 2 * r * pi, 0);
      return {
        m,
        painted,
        total: radii.length,
        reading:
          measurement === "모두"
            ? largeSum + smallSum
            : measurement === "차"
              ? Math.abs(largeSum - smallSum)
              : smallSum,
        order: Math.sign(largeSum - smallSum),
      };
    });
    for (const row of options)
      expect(
        white ? 4 * larger * larger * n - row.painted : row.painted,
      ).toBeCloseTo(area, 8);
    const hits = options.filter((row) => Math.abs(row.reading - length) < 1e-9);
    expect(answers).toEqual(hits.flatMap((row) => [row.m, row.total]));
    expect(hits).toHaveLength(measurement === "차" ? 2 : 1);
    if (measurement === "차")
      expect(hits.map((row) => row.order)).toEqual([1, -1]);
    witness(mosaic, q, 0, range(2, 80));
    witness(mosaic, q, 1, range(2, 9));
    // Keep the perimeter fixed, but change the radius and subdivision count.
    witness(
      mosaic,
      q,
      2,
      range(1, 15).map((r) => Math.round(n * r * r * (white ? 86 : 314)) / 100),
    );
    witness(
      mosaic,
      q,
      3,
      options.map((r) => Math.round(r.reading * 100) / 100),
    );
    expect(() =>
      mosaic.solve(q.content.replace("3.14$로", "3.15$로")),
    ).toThrow();
    expect(() =>
      mosaic.solve(q.content.replace("네 변에", "두 변에")),
    ).toThrow();
  },
);

it.each(alignedStrips.cases)(
  "places all four pieces in every order and needs every boundary and the position rule %#",
  (q) => {
    const [p, s, t, total, spring, summer, autumn] = values(q.content);
    const counts = [spring, summer, autumn];
    const fromRight = q.content.includes("오른쪽 끝에서");
    const first = q.content.includes("놓되 봄") ? "봄" : "여름";
    const other = first === "봄" ? "가을" : "겨울";
    const rule = q.content.includes("보다 왼쪽")
      ? "앞"
      : q.content.includes("붙여")
        ? "이웃"
        : "따로";
    expect(q.parameters).toEqual({
      fromRight,
      ticks: [p, s, t],
      total,
      counts,
      first,
      other,
      rule,
    });
    const targets = [p, s, t].map((n) => (fromRight ? 100 - n : n) * total);
    const names = ["봄", "여름", "가을", "겨울"];
    const widths = [...counts, total - spring - summer - autumn];
    // Pick the two ends and then the second piece. The final unused season
    // is forced, so these four by three by two layouts are all distinct.
    const options: { order: string; hits: number[]; legal: boolean }[] = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++) {
          if (new Set([i, j, k]).size !== 3) continue;
          const order = [i, k, 6 - i - j - k, j].map((v) => names[v]);
          const at = [widths[i], widths[i] + widths[k], total - widths[j]].map(
            (n) => n * 100,
          );
          const hits = targets.filter((x) => at.includes(x));
          const x = order.indexOf(first),
            y = order.indexOf(other);
          const legal =
            rule === "앞"
              ? x < y
              : (Math.abs(x - y) === 1) === (rule === "이웃");
          options.push({ order: order.join("·"), hits, legal });
        }
    expect(options).toHaveLength(24);
    expect(options.some((row) => row.hits.length === 3)).toBe(false);
    const best = options.filter((row) => row.hits.length === 2);
    expect(best.some((row) => !row.legal)).toBe(true);
    const winners = best.filter((row) => row.legal);
    expect(new Set(winners.flatMap((row) => row.hits))).toEqual(
      new Set(targets),
    );
    expect(q.answer).toMatch(/^최대 \$2\$곳, 순서는 /);
    expect(q.answer.split("순서는 ")[1].split(", ").sort()).toEqual(
      winners.map((row) => row.order).sort(),
    );
    const checked = q.steps.filter((s) => s.includes("순서의 경계는"));
    expect(checked).toHaveLength(winners.length);
    for (const { order, hits } of winners) {
      const example = checked.find((line) => line.startsWith(order))!;
      const printed = values(example)
        .slice(-2)
        .map((n) => n * total);
      expect(printed).toEqual(hits.slice().sort((a, b) => a - b));
    }
    for (const [i, v] of values(q.content).entries())
      witness(alignedStrips, q, i, [v - 1, v + 1]);
    const reverse = q.content.replace(
      fromRight ? "오른쪽 끝에서" : "왼쪽 끝에서",
      fromRight ? "왼쪽 끝에서" : "오른쪽 끝에서",
    );
    expect(alignedStrips.solve(reverse)).not.toBe(q.answer);
    expect(() =>
      alignedStrips.solve(replaceData(q.content, 3, spring + summer + autumn)),
    ).toThrow();
    expect(() =>
      alignedStrips.solve(q.content.replace("한 조각씩", "두 조각씩")),
    ).toThrow();
  },
);

it.each(rotatingDiscs.cases)(
  "checks all rotations cell by cell, including the wrap-around and the opposite direction %#",
  (q) => {
    const [cells, a, firstShown, b, secondShown, overlap] = values(q.content);
    const reverse = q.content.includes("나 반은 관찰, 제작");
    const anticlockwise = q.content.includes("시계 반대 방향");
    const combined = q.content.split("나 반은")[0].includes("합하면")
      ? "가"
      : q.content.includes("합하면")
        ? "나"
        : "각각";
    const most = q.content.includes("가장 많을");
    expect(q.parameters).toEqual({
      cells,
      a,
      firstShown,
      b,
      secondShown,
      combined,
      reverse,
      anticlockwise,
      overlap,
      most,
    });
    const m = firstShown + (combined === "가" ? 0 : a),
      n = secondShown + (combined === "나" ? 0 : b);
    const all = range(1, cells - 1).map((shift) => {
      const counts = [0, 0, 0];
      const lower: number[][] = [[], [], []],
        upper: number[][] = [[], [], []];
      for (let pos = 0; pos < cells; pos++) {
        const orig = (pos + (anticlockwise ? shift : cells - shift)) % cells;
        const top =
          orig * 100 < b * cells
            ? 0
            : orig * 100 < n * cells
              ? reverse
                ? 2
                : 1
              : reverse
                ? 1
                : 2;
        const bottom =
          pos * 100 < a * cells ? 0 : pos * 100 < m * cells ? 1 : 2;
        lower[bottom].push(pos + 1);
        upper[top].push(pos + 1);
        if (top === bottom) counts[top]++;
      }
      return {
        lower,
        upper,
        counts,
        shift,
        total: counts.reduce((x, y) => x + y),
      };
    });
    const feasible = all.filter((row) => row.counts[0] === overlap);
    expect(feasible).toHaveLength(2);
    const [first, second] = feasible.sort((x, y) =>
      most ? y.total - x.total : x.total - y.total,
    );
    expect(first.total).not.toBe(second.total);
    expect(first.counts[1]).not.toBe(second.counts[1]);
    expect(first.counts[2]).not.toBe(second.counts[2]);
    expect(values(q.answer)).toEqual([first.total, first.shift]);
    // The model solution must name the correct cells, even for a
    // losing placement and even if a different shift gives the same count.
    const spans = (s: string) =>
      [...s.matchAll(/\$(\d+)\$번째(?:부터 \$(\d+)\$번째)?/g)]
        .flatMap(([, v, w]) => (w ? range(+v, +w) : [+v]))
        .sort((a, b) => a - b);
    const summaries = q.steps.filter((s) => s.startsWith("따라서 시계"));
    expect(summaries).toHaveLength(2);
    for (const line of summaries) {
      const row = feasible.find((r) => r.shift === values(line)[0])!;
      const end = q.steps.indexOf(line);
      const clockwise = anticlockwise ? cells - row.shift : row.shift;
      expect(q.steps[end - 4]).toContain(
        `$${clockwise}+1=${clockwise + 1}$번째`,
      );
      if (anticlockwise) {
        const work = q.steps[end - 5];
        expect(
          work.includes(`$${cells}-${clockwise}=${row.shift}$`) ||
            work.includes(`$${cells}-${row.shift}=${clockwise}$`),
        ).toBe(true);
      }
      q.steps.slice(end - 3, end).forEach((s, i) => {
        const [top, bottom, shared] = s.split(/, 나 반에서 | 칸이다\. /);
        expect(spans(top)).toEqual(row.lower[i]);
        expect(spans(bottom)).toEqual(row.upper[i]);
        expect(spans(shared)).toEqual(
          row.lower[i].filter((x) => row.upper[i].includes(x)),
        );
      });
    }
    for (const i of [0, 1, 2, 3, 4, 5])
      witness(rotatingDiscs, q, i, range(i === 0 ? 10 : 1, 100));
    const flipped = q.content.replace(
      anticlockwise ? "만 시계 반대 방향" : "만 시계 방향",
      anticlockwise ? "만 시계 방향" : "만 시계 반대 방향",
    );
    expect(values(rotatingDiscs.solve(flipped))).toEqual([
      first.total,
      cells - first.shift,
    ]);
    expect(first.shift).not.toBe(cells - first.shift);
    const other = q.content.replace(
      most ? "가장 많을" : "가장 적을",
      most ? "가장 적을" : "가장 많을",
    );
    expect(values(rotatingDiscs.solve(other))).toEqual([
      second.total,
      second.shift,
    ]);
    const reordered = q.content.replace(/나 반은 관찰, .+?\./, (s) =>
      s.replace(/제작|실험/g, (v) => (v === "제작" ? "실험" : "제작")),
    );
    expect(rotatingDiscs.solve(reordered)).not.toBe(q.answer);
    expect(() =>
      rotatingDiscs.solve(replaceData(q.content, 5, cells)),
    ).toThrow();
    expect(() =>
      rotatingDiscs.solve(q.content.replace("한 바퀴 미만", "두 바퀴까지")),
    ).toThrow();
  },
);

it.each(coupons.cases)(
  "separates sums that fit the receipt from triples with three different partners %#",
  (q) => {
    const [lowest, step, red, blue, value] = values(q.content);
    const dearer = q.content.includes("더 비싼 물건");
    const blueIsPrice = q.content.includes("만 낸다");
    const record = q.content.includes("전체 할인율")
      ? "전체"
      : q.content.includes("실제로 낸 돈")
        ? "결제"
        : "할인";
    expect(q.parameters).toEqual({
      lowest,
      step,
      dearer,
      blueIsPrice,
      red,
      blue,
      record,
      value,
    });
    const goods = range(0, 5).map((i) => lowest + i * step);
    const total = goods.reduce((s, x) => s + x);
    const accepted: number[][] = [];
    const unpaired: number[][] = [];
    const alternatives: number[] = [];
    // Choose a red item, an unordered blue pair, then test all assignments
    // of the three other goods as their partners.
    for (const a of goods)
      for (const b of goods)
        for (const c of goods) {
          if (a === b || a === c || b >= c) continue;
          const saved = a * red + (b + c) * (blueIsPrice ? 100 - blue : blue);
          const receipt =
            record === "전체"
              ? saved / total
              : record === "할인"
                ? saved / 100
                : total - saved / 100;
          const rest = goods.filter((x) => x !== a && x !== b && x !== c);
          const ok = (x: number, y: number) => (dearer ? x > y : x < y);
          const pairs = rest.some(
            (x, i) =>
              ok(a, x) &&
              rest.some(
                (y, j) => i !== j && ok(b, y) && ok(c, rest[3 - i - j]),
              ),
          );
          if (pairs && Number.isInteger(receipt)) alternatives.push(receipt);
          if (receipt !== value) continue;
          (pairs ? accepted : unpaired).push([a, b, c]);
        }
    expect(q.answer.split(" 또는 ").map(values)).toEqual(accepted);
    const examples = q.steps.filter((line) => line.includes("세 묶음은"));
    expect(examples).toHaveLength(accepted.length);
    examples.forEach((line, i) => {
      expect(values(line).slice(0, 3)).toEqual(accepted[i]);
      const printedPairs = [...line.matchAll(/\((\d+), (\d+)\)/g)].map(
        ([, a, b]) => [+a, +b],
      );
      expect(printedPairs.flat().sort((a, b) => a - b)).toEqual(goods);
      expect(printedPairs.every(([a, b]) => (dearer ? a > b : a < b))).toBe(
        true,
      );
      expect(new Set(printedPairs.map(([a]) => a))).toEqual(
        new Set(accepted[i]),
      );
    });
    const ranked = dearer ? [...goods].reverse() : goods;
    expect(
      unpaired.some((row) => [0, 3, 4].every((i) => row.includes(ranked[i]))),
    ).toBe(true);
    expect(q.methods.at(-1)?.error).toContain(`$${ranked[4]}$원`);
    witness(
      coupons,
      q,
      0,
      range(10, 350).map((i) => 50 * i),
    );
    witness(
      coupons,
      q,
      1,
      range(4, 700).map((i) => 5 * i),
    );
    for (const i of [2, 3]) witness(coupons, q, i, range(1, 99));
    witness(coupons, q, 4, alternatives);
    const wrongUnit = q.content.replace(
      /(\$[\d]+)(?:\\%)?\$(?:원)?이다\. 할인권/,
      "$1\\%$원이다. 할인권",
    );
    expect(() => coupons.solve(wrongUnit)).toThrow();
    expect(() =>
      coupons.solve(q.content.replace("두 개씩", "세 개씩")),
    ).toThrow();
  },
);

const solids = [
  "",
  "",
  "",
  "삼",
  "사",
  "오",
  "육",
  "칠",
  "팔",
  "구",
  "십",
  "십일",
  "십이",
];
const patterns = range(3, 12).flatMap((n) =>
  range(1, 2 ** n - 2).map((mask) => {
    const ring = mask.toString(2).padStart(n, "0");
    const painted = ring.replaceAll("0", "").length;
    const maxRun = (ones: boolean) =>
      Math.max(
        ...[...ring.repeat(2).matchAll(ones ? /1+/g : /0+/g)].map(
          (m) => m[0].length,
        ),
      );
    const double = [0, 0];
    for (let i = 0; i < n; i++)
      if (ring[i] === ring[(i + 1) % n]) double[Number(ring[i])]++;
    return {
      ring,
      n,
      painted,
      double,
      black: maxRun(true),
      white: maxRun(false),
    };
  }),
);
it.each(prisms.cases)(
  "checks every colouring of triangular through dodecagonal prisms, closing the ring %#",
  (q) => {
    const [painted, doubleEdges, blank] = values(q.content);
    const allFaces = q.content.includes("합해 칠한 면");
    const clue = q.content.includes("수의 합은")
      ? "합"
      : q.content.includes("꼭짓점은")
        ? "꼭짓점"
        : "모서리";
    const paintedRun = q.content.includes("둘러볼 때 칠한");
    expect(q.parameters).toEqual({
      allFaces,
      painted,
      doubleEdges,
      clue,
      blank,
      paintedRun,
    });
    const results: string[] = [];
    let spread = false;
    const printedRings = q.steps
      .filter((line) => line.includes("(칠한 옆면 수, 칠하지 않은 옆면 수)"))
      .map((line) =>
        [...line.matchAll(/\((\d+),(\d+)\)/g)]
          .map(([, x, y]) => "1".repeat(+x) + "0".repeat(+y))
          .join(""),
      );
    for (const caps of [0, 1, 2]) {
      for (const n of range(3, 12)) {
        const arrangements = patterns.filter((row) => {
          if (row.n !== n || row.painted + (allFaces ? caps : 0) !== painted)
            return false;
          if (row.double[1] + caps * row.painted !== doubleEdges) return false;
          const corners = row.double[0] * (2 - caps);
          const edges = row.double[0] + (2 - caps) * (n - row.painted);
          return (
            (clue === "합"
              ? edges + corners
              : clue === "꼭짓점"
                ? corners
                : edges) === blank
          );
        });
        const runs = arrangements.map((row) =>
          paintedRun ? row.black : row.white,
        );
        if (!runs.length) continue;
        const shortest = Math.min(...runs);
        expect(
          arrangements.some(
            (row, i) =>
              runs[i] === shortest && row.ring === printedRings[results.length],
          ),
        ).toBe(true);
        if (Math.max(...runs) > shortest) spread = true;
        results.push(
          `${solids[n]}각기둥, 칠한 밑면 $${caps}$개, 가장 긴 줄 $${shortest}$개`,
        );
      }
    }
    expect(results).toEqual(q.answer.split(" 또는 "));
    expect(printedRings).toHaveLength(results.length);
    expect(spread).toBe(true);
    witness(prisms, q, 0, range(3, 9));
    witness(prisms, q, 1, range(1, 18));
    witness(prisms, q, 2, range(1, 29));
    const opposite = q.content.replace(
      /둘러볼 때 (칠한|칠하지 않은)/,
      paintedRun ? "둘러볼 때 칠하지 않은" : "둘러볼 때 칠한",
    );
    expect(prisms.solve(opposite)).not.toBe(q.answer);
    expect(() => prisms.solve(replaceData(q.content, 1, 99))).toThrow();
    expect(() =>
      prisms.solve(q.content.replace("양쪽 면을 모두 칠한", "한쪽 면만 칠한")),
    ).toThrow();
  },
);

// Read a flat mark from the ten paper edges, then glue the matching
// pieces by hand. Multiplicities at the five cut edges are independent
// of the chosen lengths, so enumerate all 1023 nonempty colourings once.
const paper = range(1, 1023).map((mask) => {
  const marked = range(0, 9).map((i) => Number(!!(mask & (1 << i))));
  const changes = marked.filter((v, i) => v !== marked[(i + 1) % 10]).length;
  const marks = [
    marked[0] + marked[3],
    marked[6] + marked[9],
    marked[1] + marked[2],
    marked[4] + marked[5],
    marked[7] + marked[8],
  ];
  return { marks, run: changes === 2, n: marked.reduce((s, x) => s + x) };
});
it.each(inkedNets.cases)(
  "folds all ten-edge markings and checks that dropping adjacency or stroke length adds answers %#",
  (q) => {
    const [a, b, c, ink, reading] = values(q.content);
    const perimeter = q.content.includes("둘레가") ? a : null;
    const sides = perimeter ? [b, c] : [a, b, c];
    const widths = perimeter ? [b, c, a - b - c] : sides;
    const count = q.content.includes("다섯 변")
      ? 5
      : q.content.includes("여섯 변")
        ? 6
        : 7;
    const onlyOnce = q.content.includes("한 번만 칠한 모서리");
    expect(q.parameters).toEqual({
      sides,
      perimeter,
      count,
      ink,
      reading,
      onlyOnce,
    });
    const answers = q.answer.split(" 또는 ").map(values);
    const grouped = q.steps
      .filter((s) => s.startsWith("포개지는 짝은"))
      .flatMap((s) =>
        s
          .split("이다.")[0]
          .split(/(?=\$\d+\$번에서 시작할 때 )/)
          .slice(1),
      );
    expect(grouped.map((s) => values(s)[0]).sort((a, b) => a - b)).toEqual(
      range(1, 10),
    );
    for (const group of grouped) {
      const start = values(group)[0];
      const walk = range(0, count - 1).map((i) => ((i + start - 1) % 10) + 1);
      const pairs = [
        [1, 4],
        [7, 10],
        [2, 3],
        [5, 6],
        [8, 9],
      ].filter(([x, y]) => walk.includes(x) && walk.includes(y));
      expect(values(group).slice(1)).toEqual(pairs.flat());
    }
    const outcomes = new Set<string>();
    const freeStroke = new Set<string>(),
      freeCount = new Set<string>();
    for (const hinge of widths) {
      const [x, y] = widths.filter((w) => w !== hinge);
      // All possible flat lengths contain zero to two copies of each
      // free horizontal edge and at most six vertical segments. Work in
      // sixtieths to represent all fractions of one through six exactly.
      const heights = new Set<number>();
      for (const p of [0, 1, 2])
        for (const t of [0, 1, 2])
          for (let j = 1; j <= 6; j++) {
            const h = ((ink - x * p - y * t) * 60) / j;
            if (h > 0) heights.add(h);
          }
      for (const h of heights) {
        const lengths = [x * 60, y * 60, h, h, h];
        for (const { marks, n, run } of paper) {
          if (!run && n !== count) continue;
          let drawn = 0,
            folded = 0;
          for (let i = 0; i < 5; i++) {
            drawn += marks[i] * lengths[i];
            if (marks[i] === 1 || (marks[i] === 2 && !onlyOnce))
              folded += lengths[i];
          }
          if (drawn !== ink * 60 || folded !== reading * 60) continue;
          const result = [h / 60, hinge].join();
          if (run && n === count) outcomes.add(result);
          else if (run) freeCount.add(result);
          else freeStroke.add(result);
        }
      }
    }
    expect(answers.length).toBeGreaterThanOrEqual(2);
    expect(outcomes).toEqual(new Set(answers.map((r) => r.join())));
    for (const widened of [freeStroke, freeCount])
      expect([...widened].some((row) => !outcomes.has(row))).toBe(true);
    // Verify every proposed construction, with the actual first edge
    // and the direction chosen in its printed explanation.
    const samples = q.steps.filter((line) => line.startsWith("높이 "));
    expect(samples).toHaveLength(answers.length);
    samples.forEach((line, i) => {
      const [height, hinge, x, y, start] = values(line);
      expect([height, hinge]).toEqual(answers[i]);
      expect(new Set([x, y, hinge])).toEqual(new Set(widths));
      const edges = [0, 1, 1, 0, 2, 2, 3, 4, 4, 3];
      const chosen = edges.concat(edges).slice(start - 1, start - 1 + count);
      const lengths = [x, height, height, y, height];
      expect(chosen.reduce((s, j) => s + lengths[j], 0)).toBe(ink);
      const ids = [...new Set(chosen)].filter(
        (j) => !onlyOnce || chosen.indexOf(j) === chosen.lastIndexOf(j),
      );
      expect(ids.reduce((s, j) => s + lengths[j], 0)).toBe(reading);
    });
    for (const i of [0, 1, 2, 3, 4]) witness(inkedNets, q, i, range(1, 90));
    expect(() => inkedNets.solve(replaceData(q.content, 0, 99))).toThrow();
    expect(() =>
      inkedNets.solve(q.content.replace("잇달아 있는", "서로 떨어진")),
    ).toThrow();
  },
);

it.each(sand.cases)(
  "packs every possible final split and changes the shipment even when only remainders change %#",
  (q) => {
    const total = q.content.includes("모래는 모두");
    const greatest = q.content.includes("양이 가장 많은");
    const rule = q.content.includes("가 작업실에서")
      ? "가"
      : q.content.includes("다 작업실에서")
        ? "다"
        : "나";
    const names = ["가", "나", "다"];
    const toUnits = (v: number) => Math.round(v * 100);
    const data = values(q.content).map(toUnits);
    const [first, second, third, perClock, bag] = data;
    const [a, b, reading] = total
      ? [second, third, first]
      : [first, second, third];
    const amounts = (args: number[]) =>
      total
        ? [args[1], args[2], args[0] - args[1] - args[2]]
        : args.slice(0, 3);
    const stock = amounts(data);
    expect(q.parameters).toEqual({
      a: a / 100,
      b: b / 100,
      reading: reading / 100,
      total,
      perClock: perClock / 100,
      bag: bag / 100,
      rule,
      greatest,
    });
    const pack = (n: number) => {
      let made = 0;
      while (n >= perClock) {
        n -= perClock;
        made++;
      }
      return { made, left: n };
    };
    const count = (list: number[]) => list.map((n) => pack(n).made);
    const sum = (numbers: number[]) => numbers.reduce((s, n) => s + n);
    const before = count(stock);
    const rows: {
      weight: number;
      from: number;
      to: number;
      allowed: boolean;
      bagged: boolean;
      clocks: number;
      remaining: number[];
    }[] = [];
    for (let untouched = 0; untouched < 3; untouched++) {
      const i = (untouched + 1) % 3,
        j = (untouched + 2) % 3,
        combined = stock[i] + stock[j];
      for (let v = 0; v <= combined; v++) {
        const weight = Math.abs(v - stock[i]);
        if (!weight) continue;
        const [from, to] = v < stock[i] ? [i, j] : [j, i];
        const after = stock.slice();
        after[i] = v;
        after[j] = combined - v;
        const allowed =
          rule === "가"
            ? from === 0
            : rule === "다"
              ? to === 2
              : untouched !== 1;
        rows.push({
          weight,
          from,
          to,
          allowed,
          bagged: weight % bag === 0,
          clocks: sum(count(after)),
          remaining: after.map((n) => pack(n).left / 100),
        });
      }
    }
    const allowed = rows.filter((r) => r.allowed && r.bagged);
    const best = Math.max(...allowed.map((r) => r.clocks));
    expect(best).toBe(sum(before) + 1);
    expect(best).toBe(pack(sum(stock)).made - 1);
    const ordered = (list: typeof rows) =>
      list
        .filter((r) => r.clocks === best)
        .sort(
          (x, y) =>
            (greatest ? y.weight - x.weight : x.weight - y.weight) ||
            x.from - y.from ||
            x.to - y.to,
        );
    const choices = ordered(allowed);
    const sent = choices[0].weight;
    const methods = choices.filter((row) => row.weight === sent);
    expect(sent).toBeGreaterThan(perClock);
    expect(
      Math.abs(
        sent - (greatest ? Math.max(...allowed.map((row) => row.weight)) : bag),
      ),
    ).toBeGreaterThanOrEqual(2 * bag);
    expect(values(q.answer)).toEqual([
      best,
      sent / 100,
      ...methods.flatMap((m) => m.remaining),
    ]);
    expect(
      q.answer
        .split(" 또는 ")
        .map((s) => s.match(/[가나다]에서 [가나다]로/)?.[0]),
    ).toEqual(methods.map((m) => `${names[m.from]}에서 ${names[m.to]}로`));
    const other = sand.solve(
      q.content.replace(
        greatest ? "가장 많은" : "가장 적은",
        greatest ? "가장 적은" : "가장 많은",
      ),
    );
    expect(toUnits(values(other)[1])).toBe(choices.at(-1)?.weight);
    expect(toUnits(values(other)[1])).not.toBe(sent);
    // Without the direction or the whole-bag condition a different
    // amount can be sent for the same maximum count.
    for (const wider of [
      rows.filter((r) => r.bagged),
      rows.filter((r) => r.allowed),
    ]) {
      expect(ordered(wider)[0].weight).not.toBe(sent);
    }
    // Using two distinct permitted routes can actually attain the
    // higher count suggested by pooling all of the material.
    const hub = names.indexOf(rule),
      i = (hub + 1) % 3,
      j = (hub + 2) % 3;
    const steps = Math.floor(sum(stock) / bag);
    const loads = range(-steps, steps).filter(
      (v) => v !== 0 && (rule === "가" ? v > 0 : rule === "다" ? v < 0 : true),
    );
    expect(
      loads.some((x) =>
        loads.some((y) => {
          const trial = [
            stock[hub] - (x + y) * bag,
            stock[i] + x * bag,
            stock[j] + y * bag,
          ];
          return Math.min(...trial) >= 0 && sum(count(trial)) === best + 1;
        }),
      ),
    ).toBe(true);
    for (const i of [0, 1, 2, 3, 4]) {
      const changed = range(1, perClock * 2)
        .flatMap((d) => [data[i] + d, data[i] - d])
        .some((v) => {
          if (v <= 0) return false;
          const trial = data.slice();
          trial[i] = v;
          const state = amounts(trial);
          if (Math.min(...state) <= 0 || Math.max(...state) >= 1000)
            return false;
          if (i < 3 && count(state).some((n, i) => n !== before[i]))
            return false;
          const solved = sand.solve(replaceData(q.content, i, v / 100));
          return toUnits(values(solved)[1]) !== sent;
        });
      expect(changed, `${i}번 수치${q.content}`).toBe(true);
    }
    expect(() => sand.solve(replaceData(q.content, 3, 0))).toThrow();
    expect(() => sand.solve(replaceData(q.content, 4, 0.001))).toThrow();
    expect(() => sand.solve(q.content.replace("딱 한 번", "두 번"))).toThrow();
  },
);
