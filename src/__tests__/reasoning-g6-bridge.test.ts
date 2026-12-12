import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { g6DepthFamilies } from "@/lib/examStudy/families/reasoning/g6Depth";
import { g6MediumFamilies } from "@/lib/examStudy/families/reasoning/g6Medium";
import {
  g6BridgeAnchors,
  g6BridgeFamilies,
} from "@/lib/examStudy/families/reasoning/g6Bridge";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

const [rosters, race, resize, planters] = g6BridgeFamilies;
const terms: Record<string, string> = {
  "e6-1-4-3-c4": "비율을 구하는 식",
  "e6-1-4-3-c5": "기준량이 바뀔 때",
  "e6-1-6-2-c4": "직육면체의 부피",
};
const wording = (s: string) => s.replace(/\d+(?:\.\d+)?/g, "#");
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
    [...g6MediumFamilies, ...g6DepthFamilies].flatMap((f) =>
      f.cases.map((q) => wording(q.content)),
    ),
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
