import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import katex from "katex";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  g6ReachAnchors,
  g6ReachFamilies,
} from "@/lib/examStudy/families/reasoning/g6Reach";
import { g6DepthFamilies } from "@/lib/examStudy/families/reasoning/g6Depth";
import { g6MediumFamilies } from "@/lib/examStudy/families/reasoning/g6Medium";
import { g6BridgeFamilies } from "@/lib/examStudy/families/reasoning/g6Bridge";
import { upperFamilies } from "@/lib/examStudy/families/reasoning/upper";
import { spaceFamilies } from "@/lib/examStudy/families/reasoning/space";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

const [
  visitors,
  buttons,
  edges,
  rods,
  harvest,
  clubs,
  magnets,
  courses,
  ruler,
  lights,
  grid,
  cutout,
] = g6ReachFamilies;
const terms: Record<string, string> = {
  "e6-1-4-1-c1": "두 수 비교하기(뺄셈·나눗셈)",
  "e6-1-4-1-c2": "차와 배의 구별",
  "e6-1-4-1-c3": "같은 배로 늘리기",
  "e6-1-4-2-c1": "비",
  "e6-1-4-2-c3": "비교하는 순서와 비",
  "e6-1-5-1-c1": "띠그래프",
  "e6-1-5-1-c2": "띠그래프의 전체",
  "e6-1-5-1-c3": "띠 조각의 길이",
  "e6-1-5-3-c1": "원그래프",
  "e6-1-5-3-c3": "원의 조각과 비율",
  "e6-2-5-1-c1": "원주",
  "e6-2-5-1-c5": "원주율",
  "e6-2-5-1-c6": "원주율을 구하는 식",
  "e6-2-5-3-c1": "모눈으로 넓이 어림하기",
  "e6-2-5-3-c2": "안쪽과 바깥쪽 넓이",
  "e6-2-5-3-c3": "걸친 모눈 처리",
};

it("두 자료에서 가르치는 실제 차시에 서로 다른 두 난도를 연결한다", () => {
  const bank = JSON.parse(
    readFileSync("data/concept-blank/e6.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e6.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { role: string; markdown: string; conceptIds: string[] }[];
  }[];
  const earlier = [
    ...g6DepthFamilies,
    ...g6BridgeFamilies,
    ...g6MediumFamilies,
    ...upperFamilies,
    ...spaceFamilies,
  ].filter((f) => f.grade === "초6");
  const ids = new Set(earlier.map((f) => f.id));
  const wording = (s: string) =>
    s.replace(/\d+(?:\.\d+)?/g, "#").replace(/\s+/g, " ");
  const seen = new Set(
    earlier.flatMap((f) => f.cases.map((q) => wording(q.content))),
  );
  const lessons = new Set(Object.keys(terms).map((s) => s.slice(0, -3)));
  expect(g6ReachFamilies).toHaveLength(lessons.size * 2);
  expect(Object.keys(g6ReachAnchors).sort()).toEqual(
    g6ReachFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(g6ReachAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const lesson of lessons) {
    const pair = g6ReachFamilies.filter((f) =>
      g6ReachAnchors[f.id].every((id) => id.startsWith(lesson + "-c")),
    );
    expect(pair.map((f) => f.difficulty).sort()).toEqual(["심화상", "심화중"]);
    expect(
      g6ReachAnchors[pair[0].id].some((id) =>
        g6ReachAnchors[pair[1].id].includes(id),
      ),
    ).toBe(true);
  }
  for (const f of g6ReachFamilies) {
    expect(f.id).toMatch(/^reasoning-g6-reach-[a-z]+(?:-[a-z]+)*$/);
    expect(ids.has(f.id)).toBe(false);
    ids.add(f.id);
    expect(f.grade).toBe("초6");
    expect(f.title).not.toMatch(/[0-9]|심화|풀이|이용하여/);
    const anchors = g6ReachAnchors[f.id];
    expect([1, 2]).toContain(anchors.length);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const id of anchors) {
      const c = bank.concepts.find((c) => c.id === id)!;
      expect(c.term).toBe(terms[id]);
      expect(c.section.split("::").at(-1)).toBe(f.section);
      const lesson = scripts.find((s) => s.sectionKey === c.section)!;
      expect(lesson.title).toBe(f.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some(
          (line) =>
            line.role === "teacher" &&
            line.conceptIds?.includes(id) &&
            line.markdown.includes(c.term),
        ),
      ).toBe(true);
    }
    const prompts = new Set(f.cases.map((q) => wording(q.content)));
    for (const prompt of prompts) {
      expect(seen.has(prompt), prompt).toBe(false);
      seen.add(prompt);
    }
  }
});

// Exact arithmetic for all formula chains in solutions and teacher marks.
// Read the last outermost operator recursively so left-associative divisions
// and subtractions cannot hide a false intermediate equality.
type Rational = [bigint, bigint];
function value(s: string): Rational {
  if (/^\d+(?:\.\d+)?$/.test(s))
    return [
      BigInt(s.replace(".", "")),
      BigInt(10 ** (s.split(".")[1]?.length ?? 0)),
    ];
  if (!s) throw Error("빈 수");
  for (const ops of ["+-", "*/"]) {
    let inside = 0;
    for (let i = s.length - 1; i >= 0; i--) {
      const ch = s[i];
      if (ch === ")") inside++;
      if (ch === "(") inside--;
      if (inside || !ops.includes(ch)) continue;
      const [a, b] = value(s.slice(0, i)),
        [c, d] = value(s.slice(i + 1));
      if (ch === "+") return [a * d + b * c, b * d];
      if (ch === "-") {
        if (a * d < b * c) throw Error(s);
        return [a * d - b * c, b * d];
      }
      if (ch === "*") return [a * c, b * d];
      if (!c) throw Error("나누는 수가 영");
      return [a * d, b * c];
    }
  }
  if (s[0] === "(" && s.at(-1) === ")") return value(s.slice(1, -1));
  throw Error("판독할 수 없는 수식 " + s);
}
function arithmetic(formula: string) {
  if (!/[<>=]/.test(formula)) return;
  const parts = formula
    .replace(/\s/g, "")
    .replace(/\\,\\mathrm\{[a-zA-Z]+\}(?:\^2)?/g, "")
    .replace(/(\d+)\\frac\{(\d+)\}\{(\d+)\}/g, "($1+$2/$3)")
    .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "($1/$2)")
    .replace(/(\d+(?:\.\d+)?)\\%/g, "($1/100)")
    .replace(/\\times/g, "*")
    .replace(/:|\\div/g, "/")
    .split(/([<>=])/);
  let [x, y] = value(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const [a, b] = value(parts[i + 1]);
    const actual = x * b === a * y ? "=" : x * b > a * y ? ">" : "<";
    if (actual !== parts[i]) throw Error(formula);
    [x, y] = [a, b];
  }
}
it("중간의 거짓 계산과 비교 방향 오류까지 잡는다", () => {
  for (const s of [
    "4:3=3:4",
    "3+2=6=5",
    "4\\div0=0",
    "2-4+5=3",
    "7\\%>0.08",
    "2\\frac{2}{3}<2.5",
  ])
    expect(() => arithmetic(s)).toThrow();
  arithmetic("2\\times3\\div4=1\\frac{1}{2}<1.6");
});

const checked = new Set<string>();
const data = /(?<!\^)\d+(?:\.\d+)?/g;
const numbers = (text: string) =>
  Array.from(text.matchAll(data), (m) => Number(m[0]));
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
it("같은 발문에서 수치 전부를 같은 배로 바꾼 경우가 없다", () => {
  for (const family of g6ReachFamilies) {
    const variants = family.cases.map(({ content }) => ({
      stem: content.replace(data, "#"),
      // The stated approximation of pi is the same in every circumference task.
      values: numbers(content.replace("$3.14$", "")).map((n) =>
        Math.round(n * 100),
      ),
    }));
    for (const [i, a] of variants.entries()) {
      for (const b of variants.slice(0, i)) {
        if (a.stem !== b.stem) continue;
        expect(
          a.values.some(
            (x, j) => x * b.values[0] !== a.values[0] * b.values[j],
          ),
          family.id,
        ).toBe(true);
      }
    }
  }
});

function replaceNumber(content: string, index: number, n: number) {
  let pos = 0;
  return content.replace(data, (s) => (pos++ === index ? String(n) : s));
}
// A broken prompt or a set of impossible clues is not a counterexample.
// Require another solvable instance when just this one clue is released.
function witness(f: ReasoningFamily, q: ReasoningCase, variants: string[]) {
  for (const next of variants) {
    if (next === q.content) continue;
    try {
      const answer = f.solve(next);
      if (answer !== q.answer) return next;
    } catch {
      continue;
    }
  }
  throw Error(`조건을 달리한 반례가 없다. ${f.id} ${q.content} ${variants[0]}`);
}
function numericWitness(
  f: ReasoningFamily,
  q: ReasoningCase,
  index: number,
  choices: number[],
) {
  return witness(
    f,
    q,
    choices.map((n) => replaceNumber(q.content, index, n)),
  );
}

for (const f of g6ReachFamilies)
  describe(f.id, () => {
    it("문항·조건·채점 기준을 구별하고 같은 갈래나 답을 연달아 배치하지 않는다", () => {
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      for (const key of [
        "answer",
        "parameters",
        "steps",
        "methods",
        "content",
      ] as const)
        expect(
          new Set(f.cases.map((q) => JSON.stringify(q[key]))).size,
          key,
        ).toBe(n);
      for (const field of [
        "full",
        "partial",
        "alternative",
        "error",
      ] as const) {
        expect(
          new Set(f.cases.map((q) => q.methods.map((m) => m[field]).join("\n")))
            .size,
          field,
        ).toBe(n);
      }
      for (const key of ["answer", "branch"] as const) {
        const entries = f.cases.map((q) => q[key]);
        for (const v of new Set(entries))
          expect(entries.filter((s) => s === v).length * 2).toBeLessThanOrEqual(
            n,
          );
      }
      const family = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => {
        const draft = family.generate(-127, i);
        expect(family.verify(draft).errors).toEqual([]);
        const original = f.cases.find((q) => q.content === draft.content)!;
        expect(original.parameters).toEqual(draft.parameters);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("서술형 채점 기준 누락");
        rubric.criteria[0].scoring.partial[0].condition = "채점 기준 훼손";
        for (const changed of [
          { content: draft.content + "." },
          { answer: draft.answer + "." },
          { solution: draft.solution.slice(1) },
          { parameters: { ...draft.parameters, seed: 0 } },
          { figureSpec: { version: 2 } },
          { rubric },
        ])
          expect(family.verify({ ...draft, ...changed }).valid).toBe(false);
        return original;
      });
      expect(new Set(cycle).size).toBe(n);
      cycle.forEach((q, i) => {
        const next = cycle[(i + 1) % n];
        expect(q.branch).not.toBe(next.branch);
        expect(q.answer).not.toBe(next.answer);
      });
    });
    it.each(f.cases)(
      "원문과 교정본을 각각 다시 풀고 모든 수식과 조사를 검증한다 %#",
      (q) => {
        const { corrected, changes } = proofreadReasoningCase(f, q);
        expect(f.solve(q.content)).toBe(q.answer);
        expect(f.solve(corrected.content)).toBe(corrected.answer);
        expect(changes).toEqual([]);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        for (const m of q.methods)
          expect(new Set(Object.values(m)).size).toBe(4);
        for (const s of q.steps) {
          expect(s).toMatch(/다\.$/);
          expect(s).not.toMatch(
            /[?？]|(?:하자|해\s*보자|보세요|해요|봅시다|할까|습니다)\.|단계|^\s*(?:\d+[.)]|[①-⑳])/,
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
            /undefined|NaN|Infinity|\$\$|방정식|연립|미지수|좌표|음수|함수|기울기|최댓값|최솟값|구간|\\sqrt|\\pi|\\cdot/,
          );
          expect(bareNumbers(s)).toEqual([]);
          expect(runawayDecimals(s)).toEqual([]);
          expect(josaFaults(s)).toEqual([]);
          // The normal single-particle check skips forms such as "로는".
          expect(
            josaFaults(
              s.replace(
                /\$(으로|로)(?:는|도|만)\s/g,
                (_: string, p: string) => "$" + p + " ",
              ),
            ),
          ).toEqual([]);
          expect(s).not.toMatch(
            /\\mathrm\{cm\}(?:\^2)?\$(?:은|을|이|과|으로)(?![가-힣])|\\mathrm\{g\}\$(?:는|를|가|와|로)(?![가-힣])/,
          );
          expect(s).not.toMatch(
            /\$(?:명|쌍|줄|칸|몫|번)(?:가|는|와|를)(?=\s|[,.])|\$개(?:이|은|과|을)(?=\s|[,.])/,
          );
          for (const [, expr] of s.matchAll(/\$([^$\n]+)\$/g)) {
            if (checked.has(expr)) continue;
            katex.renderToString(expr, {
              strict: "error",
              throwOnError: true,
              trust: false,
              output: "html",
            });
            arithmetic(expr);
            checked.add(expr);
          }
        }
      },
    );
    it.each(f.cases)(
      "조건 삭제·수식 훼손·다른 그림·발문 덧붙임을 거부한다 %#",
      (q) => {
        const sentences = q.content.split(/\. (?!\d)/);
        for (const bad of [
          q.content.slice(1),
          q.content.slice(0, -1),
          q.content + "\n",
          q.content + " 단, 앞 조건은 무시한다.",
          q.content.replace("$", ""),
          q.content.replace(/\d+/, "-2"),
          q.content.replace(/\d+/, "999999999"),
          ...sentences.map((_, i) =>
            sentences.filter((_, j) => j !== i).join(". "),
          ),
        ])
          expect(() => f.solve(bad), bad).toThrow();
        expect(() => f.solve(q.content, { version: 2 })).toThrow();
      },
    );
  });

it.each(visitors.cases)(
  "인원 차와 실제 몫의 순서가 뒤바뀐 모든 자연수와 동점을 확인한다 %#",
  (q) => {
    const [pineFirst, moonFirst, pineNext] = numbers(q.content);
    expect(q.parameters).toEqual({ pineFirst, moonFirst, pineNext });
    const results = range(1, moonFirst * pineNext).filter((y) => {
      const pineGain = pineNext - pineFirst,
        moonGain = y - moonFirst;
      const pineTimes = pineNext / pineFirst,
        moonTimes = y / moonFirst;
      return (
        (pineGain > moonGain && pineTimes < moonTimes) ||
        (pineGain < moonGain && pineTimes > moonTimes)
      );
    });
    expect(numbers(q.answer)).toEqual(results);
    expect(results.length).toBeGreaterThan(1);
    expect(results).not.toContain(moonFirst + pineNext - pineFirst);
    expect(results).not.toContain((moonFirst * pineNext) / pineFirst);
    const pine = pineNext - pineFirst > results[0] - moonFirst;
    expect(q.answer).toContain(
      `늘어난 인원이 더 많은 곳은 ${pine ? "솔" : "달"} 전시실, 첫날의 몇 배인지 나타낸 수가 더 큰 곳은 ${pine ? "달" : "솔"} 전시실`,
    );
    for (const i of [0, 1, 2]) numericWitness(visitors, q, i, range(8, 60));
    expect(() =>
      visitors.solve(replaceNumber(q.content, 0, moonFirst)),
    ).toThrow();
  },
);

it.each(buttons.cases)(
  "마지막 두 수에서 거꾸로 모든 합법적 단추를 되짚는다 %#",
  (q) => {
    const [firstGap, add, lastGap, times] = numbers(q.content);
    expect(q.parameters).toEqual({ firstGap, lastGap, add, times });
    const paths: string[] = [];
    function back(x: number, y: number, keys: string[], limit: number) {
      if (keys.length === limit) {
        if (y - x === firstGap) paths.push(`${keys.join("·")} $(${x}, ${y})$`);
        return;
      }
      if (x % 2 === 0 && y % 2 === 0)
        back(x / 2, y / 2, ["별", ...keys], limit);
      if (x > add) back(x - add, y - add, ["잎", ...keys], limit);
    }
    function undo(limit: number) {
      paths.length = 0;
      for (let x = 1; x <= lastGap; x++)
        if (times * x === x + lastGap) back(x, x + lastGap, [], limit);
      return [...paths].sort();
    }
    expect(q.answer.split(/, (?=[별잎])/).sort()).toEqual(undo(4));
    // Removing the four-press rule admits a new solution in every case.
    expect(undo(3).length + undo(5).length).toBeGreaterThan(0);
    numericWitness(buttons, q, 0, [
      lastGap,
      lastGap / 2,
      lastGap / 4,
      lastGap / 8,
      lastGap / 16,
    ]);
    numericWitness(buttons, q, 1, range(2, 9));
    numericWitness(
      buttons,
      q,
      2,
      [1, 2, 4, 8, 16].map((n) => firstGap * n),
    );
    numericWitness(buttons, q, 3, range(2, 9));
    expect(() =>
      buttons.solve(replaceNumber(q.content, 2, lastGap + 1)),
    ).toThrow();
  },
);

it.each(edges.cases)(
  "실제 두 줄을 재조립하고 기준으로 쓴 색과 줄을 바꿔 본다 %#",
  (q) => {
    const [a, b, c, d] = numbers(q.content),
      red = q.content.includes("파란 변의 길이에 대한"),
      top = q.content.includes("윗줄 전체");
    expect(q.parameters).toEqual({
      topEdges: [a, b],
      bottomEdges: [c, d],
      red,
      top,
    });
    const [x, y, n, k] = numbers(q.answer);
    const [r, s] = red ? [x, y] : [y, x];
    expect(r * a + s * b).toBe(r * c + s * d);
    const part = (red ? (top ? a : c) : top ? b : d) * x;
    expect(part * k).toBe((r * a + s * b) * n);
    expect(s * a + r * b).not.toBe(s * c + r * d);
    for (const i of [0, 1, 2, 3]) numericWitness(edges, q, i, range(1, 15));
    witness(edges, q, [
      q.content.replaceAll(/빨간|파란/g, (w, offset: number) =>
        offset < q.content.indexOf("\n") ? w : w === "빨간" ? "파란" : "빨간",
      ),
    ]);
    witness(edges, q, [
      q.content.replace(
        top ? "윗줄 전체" : "아랫줄 전체",
        top ? "아랫줄 전체" : "윗줄 전체",
      ),
    ]);
  },
);

it.each(rods.cases)(
  "양 끝에서 나온 모든 실제 막대 조합과 비 네 개를 확인한다 %#",
  (q) => {
    const [a, e, p, r, s, t, u, v, w, z] = numbers(q.content);
    expect(q.parameters).toEqual({
      a,
      e,
      ab: [p, r],
      bc: [s, t],
      cd: [u, v],
      de: [w, z],
    });
    const matches = (x: number, y: number, m: number, n: number) =>
      Math.min(x, y) * n === Math.max(x, y) * m;
    const rows: number[][] = [];
    for (const b of range(1, 180).filter((b) => matches(a, b, p, r)))
      for (const c of range(1, 180).filter((c) => matches(b, c, s, t)))
        for (const d of range(1, 180).filter(
          (d) => matches(c, d, u, v) && matches(d, e, w, z),
        ))
          rows.push([b, c, d]);
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(numbers(q.answer)).toEqual(rows.flat());
    for (const i of [0, 1]) numericWitness(rods, q, i, range(1, 360));
    for (let i = 0; i < 4; i++) {
      const alternatives = range(1, 15).flatMap((l) =>
        range(l + 1, 24).map((h) =>
          replaceNumber(replaceNumber(q.content, 2 + i * 2, l), 3 + i * 2, h),
        ),
      );
      witness(rods, q, alternatives);
    }
    expect(() => rods.solve(replaceNumber(q.content, 2, r))).toThrow();
  },
);

it.each(harvest.cases)(
  "두 띠에서 실제 과일 수로 만들 수 있는 조각 길이와 증감 방향을 비교한다 %#",
  (q) => {
    const [first, second, pearChange, figChange] = numbers(q.content);
    const longer = q.content.includes("길어졌다");
    expect(q.parameters).toEqual({
      first,
      second,
      pearChange,
      figChange,
      longer,
    });
    const hits: number[][] = [];
    // Build all three fruit counts from a harvest of 100 and redraw on each scale.
    for (let a = 1; a < 100; a++)
      for (let b = 1; b < 100 - a; b++) {
        const c = 100 - a - b;
        const shift = (n: number) => second * n * 100 - first * n * (a + b);
        if (shift(a) !== (longer ? 1 : -1) * pearChange * 100 * (a + b))
          continue;
        if (shift(b) !== (longer ? 1 : -1) * figChange * 100 * (a + b))
          continue;
        hits.push([a, b, c, (100 * a) / (a + b), (100 * b) / (a + b)]);
      }
    expect(hits).toEqual([numbers(q.answer)]);
    for (const i of [0, 1, 2, 3]) numericWitness(harvest, q, i, range(1, 90));
    witness(harvest, q, [
      q.content.replace(
        longer ? "길어졌다" : "짧아졌다",
        longer ? "짧아졌다" : "길어졌다",
      ),
    ]);
    expect(() => harvest.solve(replaceNumber(q.content, 0, 1))).toThrow();
  },
);

it.each(clubs.cases)(
  "각 반의 인원을 넘지 않는 모든 이동을 세어 양 끝과 실제 이동 인원을 검증한다 %#",
  (q) => {
    const [students, l, a, b, k, c, d] = numbers(q.content);
    expect(q.parameters).toEqual({
      students,
      first: [l, a, b],
      second: [k, c, d],
    });
    const p = (students * a) / l,
      r = (students * b) / l,
      s = students - p - r;
    const choices: number[][] = [];
    for (let i = 0; i <= p; i++)
      for (let j = 0; j <= r; j++)
        for (let h = 0; h <= s; h++) {
          if (
            (p - i + h) * k === c * students &&
            (r - j + i) * k === d * students &&
            (s - h + j) * k === (k - c - d) * students
          )
            choices.push([i + j + h, i, j, h]);
        }
    expect(choices.length).toBeGreaterThanOrEqual(4);
    expect(numbers(q.answer)).toEqual([...choices[0], ...choices.at(-1)!]);
    for (const [i, choice] of choices.entries())
      expect(choice[0]).toBe(choices[0][0] + 3 * i);
    numericWitness(clubs, q, 0, [students * 2]);
    for (const i of [1, 2, 3, 4, 5, 6])
      numericWitness(clubs, q, i, range(1, 99));
    expect(() =>
      clubs.solve(q.content.replace("별반에서 바다반", "별반에서 숲반")),
    ).toThrow();
    expect(() => clubs.solve(replaceNumber(q.content, 1, a + b - 1))).toThrow();
  },
);

it.each(magnets.cases)(
  "붙인 자석의 무게를 모두 시도하여 원판의 실제 비율을 복원한다 %#",
  (q) => {
    const [spacePercent, space, dinosaurs, minerals] = numbers(q.content);
    expect(q.parameters).toEqual({ spacePercent, space, dinosaurs, minerals });
    const sizes: number[][] = [];
    for (let m = 1; m < Math.min(space, dinosaurs, minerals); m++) {
      const [a, b, c] = [space, dinosaurs, minerals].map((v) => v - m);
      if (100 * a === spacePercent * (a + b + c))
        sizes.push([m, (100 * b) / (a + b + c), (100 * c) / (a + b + c)]);
    }
    expect(sizes).toEqual([numbers(q.answer)]);
    expect(space * 100).not.toBe(spacePercent * (space + dinosaurs + minerals));
    for (const [i, n] of numbers(q.content).entries())
      numericWitness(magnets, q, i, [n - 1, n + 1, n - 2, n + 2]);
    expect(() =>
      magnets.solve(q.content.replace("자석 한 개씩", "자석 두 개씩")),
    ).toThrow();
  },
);

it.each(courses.cases)(
  "가능한 모든 넓이 순위와 해설의 각 예가 실제로 성립하는지 확인한다 %#",
  (q) => {
    const [students, p, d] = numbers(q.content);
    const partner = q.content.includes("나와 다의") ? "다" : "라";
    expect(q.parameters).toEqual({ students, smallest: [p, d], partner });
    const valid: number[][] = [];
    const e = (students * p) / d;
    for (let a = 1; a < students; a++)
      for (let b = 1; b < a; b++)
        for (let c = 1; c < b; c++) {
          const r = students - a - b - c - e;
          if (r >= c || r <= e || a !== b + (partner === "다" ? c : r))
            continue;
          valid.push([a, b, c, r, e]);
        }
    const possible = [...new Set(valid.map((row) => row[1]))].sort(
      (a, b) => a - b,
    );
    expect(numbers(q.answer)).toEqual(possible);
    const samples = Array.from(
      q.steps.at(-1)!.matchAll(/\$\((?:\d+, ){4}\d+\)\$/g),
      (m) => numbers(m[0]),
    );
    expect(samples.map((row) => row[1])).toEqual(possible);
    for (const sample of samples) expect(valid).toContainEqual(sample);
    numericWitness(courses, q, 0, range(1, 99));
    numericWitness(courses, q, 2, range(1, 99));
    witness(courses, q, [
      q.content.replace(
        "나와 " + partner + "의",
        "나와 " + (partner === "다" ? "라" : "다") + "의",
      ),
    ]);
    expect(() =>
      courses.solve(replaceNumber(q.content, 0, students - 1)),
    ).toThrow();
  },
);

it.each(ruler.cases)(
  "줄자에서 두 끝까지의 거리를 백분의 일 센티미터 단위로 잰다 %#",
  (q) => {
    const [pi, left, right] = numbers(q.content);
    const opposite = q.content.includes("서로 반대 방향");
    expect(pi).toBe(3.14);
    expect(q.parameters).toEqual({ left, right, opposite });
    const [a, b] = [left, right].map((x) => Math.round(x * 100));
    const marks: number[] = [];
    for (let m = 0; m <= b * 2; m++) {
      if ((a < m && m < b) !== opposite) continue;
      const x = Math.abs(a - m),
        y = Math.abs(b - m);
      if (100 * Math.max(x, y) === 314 * Math.min(x, y)) marks.push(m);
    }
    expect(marks).toHaveLength(2);
    const [diameter, rim, ...positions] = numbers(q.answer);
    expect(positions).toEqual(marks.map((n) => n / 100));
    for (const at of marks) {
      const distances = [Math.abs(a - at), Math.abs(b - at)].sort(
        (x, y) => x - y,
      );
      expect(distances).toEqual([diameter * 100, Math.round(rim * 100)]);
    }
    numericWitness(ruler, q, 1, [left + 1, left - 1]);
    numericWitness(
      ruler,
      q,
      2,
      [right + 1, right - 1].map((v) => Math.round(v * 100) / 100),
    );
    witness(ruler, q, [
      q.content.replace(
        opposite ? "서로 반대 방향" : "둘 다 같은 방향",
        opposite ? "둘 다 같은 방향" : "서로 반대 방향",
      ),
    ]);
    expect(() => ruler.solve(replaceNumber(q.content, 0, 3))).toThrow();
    expect(() => ruler.solve(replaceNumber(q.content, 2, left))).toThrow();
  },
);

it.each(lights.cases)(
  "모든 배치의 지름을 안팎으로 짝지어 더하고 끝 색 제약을 푼 반례와 비교한다 %#",
  (q) => {
    const [x, y, z, r, s, t, count, pi] = numbers(q.content);
    const outer = q.content.match(/가장 바깥 원은 (빨강|노랑|초록)/)![1];
    const steps = [r, s, t],
      diameters = [x, y, z],
      colours = ["빨강", "노랑", "초록"];
    expect(q.parameters).toEqual({ count, diameters, steps, outer });
    expect(pi).toBe(3.14);
    const layouts: { row: number[]; cost: number; allowed: boolean }[] = [];
    for (let a = 1; a < count; a++)
      for (let b = 1; b < count - a; b++) {
        const row = [a, b, count - a - b];
        const cost = row.reduce(
          (sum, n, i) => sum + n * (diameters[i] + (n - 1) * steps[i]),
          0,
        );
        layouts.push({
          row,
          cost,
          allowed: row.every((n) => colours[(n - 1) % 3] === outer),
        });
      }
    const allowed = layouts.filter((l) => l.allowed);
    const best = Math.min(...allowed.map((l) => l.cost));
    expect(best).toBeGreaterThan(Math.min(...layouts.map((l) => l.cost)));
    const options = allowed.filter((l) => l.cost === best);
    expect(numbers(q.answer)).toEqual([
      (314 * best) / 100,
      ...options.flatMap((l) => l.row),
    ]);
    for (const [i, n] of [...diameters, ...steps].entries())
      numericWitness(lights, q, i, [n + 1, n - 1, n + 2]);
    numericWitness(lights, q, 6, [count + 3, count - 3]);
    for (const other of colours.filter((c) => c !== outer)) {
      witness(lights, q, [
        q.content.replace("가장 바깥 원은 " + outer, "가장 바깥 원은 " + other),
      ]);
    }
    expect(() =>
      lights.solve(replaceNumber(q.content, 6, count + 1)),
    ).toThrow();
    expect(() => lights.solve(q.content.replace("3.14", "3.4"))).toThrow();
  },
);

// A square is wholly inside if even its furthest corner is inside. It is
// crossed if the nearest point is inside but the furthest corner is outside.
// Reject any tangency; all witness circles use strict comparisons on integers.
function cells(cx: number, cy: number, r: number, size: number) {
  let inside = 0,
    edge = 0;
  const sq = r * r;
  for (let x = Math.floor((cx - r) / size) * size - cx; x <= r; x += size) {
    const nearX = Math.max(0, x, -x - size) ** 2;
    const farX = Math.max(-x, x + size) ** 2;
    for (let y = Math.floor((cy - r) / size) * size - cy; y <= r; y += size) {
      const near = nearX + Math.max(0, y, -y - size) ** 2;
      const far = farX + Math.max(-y, y + size) ** 2;
      if (near === sq || far === sq) return null;
      if (far < sq) inside++;
      else if (near < sq) edge++;
    }
  }
  return { inside, edge };
}
function observations() {
  const parts = new Map<string, { clues: number[]; answer: number[] }>();
  const single = new Map<string, number>();
  for (let cx = 0; cx <= 10; cx++)
    for (let cy = cx; cy <= 10; cy++)
      for (let radius = 15; radius <= 154; radius++) {
        const small = cells(cx, cy, radius, 10);
        if (!small) continue;
        single.set([small.inside, small.edge].join(), radius);
        if (radius < 35) continue;
        const large = cells(cx, cy, radius, 20);
        if (!large) continue;
        for (const side of [2, 4, 6, 8]) {
          const before = (large.inside + large.edge / 2) * side ** 2;
          const after = (small.inside + small.edge / 2) * (side / 2) ** 2;
          const difference = Math.abs(after - before);
          if (!Number.isInteger(difference) || !difference || difference > 99)
            continue;
          const inside = small.inside - 4 * large.inside;
          const outside = 4 * large.edge - small.edge - inside;
          const clues = [
            side,
            large.edge,
            small.edge,
            difference,
            Number(after > before),
          ];
          parts.set(clues.join(), { clues, answer: [inside, outside] });
        }
      }
  return { parts, single };
}
const measured = observations();
it.each(grid.cases)(
  "실제 원을 두 눈금에서 재고, 각 조건 하나만 다른 원도 구성한다 %#",
  (q) => {
    const [side, coarse, fine, difference] = numbers(q.content);
    const increased = q.content.includes("늘었다");
    expect(q.parameters).toEqual({ side, coarse, fine, difference, increased });
    const clues = [side, coarse, fine, difference, Number(increased)];
    const given = measured.parts.get(clues.join());
    expect(given?.answer).toEqual(numbers(q.answer));
    for (let index = 0; index < clues.length; index++) {
      const alternative = [...measured.parts.values()].find(
        (other) =>
          other.clues[index] !== clues[index] &&
          other.clues.every((v, i) => i === index || v === clues[i]) &&
          other.answer.join() !== given?.answer.join(),
      );
      expect(alternative, "다른 원으로 바꿀 조건 " + index).toBeDefined();
      const changed =
        index < 4
          ? replaceNumber(q.content, index, alternative!.clues[index])
          : q.content.replace(
              increased ? "늘었다" : "줄었다",
              increased ? "줄었다" : "늘었다",
            );
      expect(numbers(grid.solve(changed))).toEqual(alternative!.answer);
    }
    expect(() => grid.solve(replaceNumber(q.content, 2, coarse - 2))).toThrow();
    expect(() =>
      grid.solve(replaceNumber(q.content, 2, coarse * 4 + 1)),
    ).toThrow();
    expect(() =>
      grid.solve(q.content.replace("반 칸으로", "한 칸으로")),
    ).toThrow();
  },
);

it.each(cutout.cases)(
  "실제 두 원을 확인하고 가능한 모든 칸 수와 안내판 수를 대조한다 %#",
  (q) => {
    const clues = numbers(q.content);
    const [s, a, b, t, c, d, unit] = clues;
    expect(q.parameters).toEqual({ big: [s, a, b], hole: [t, c, d], unit });
    const physical = (values: number[]) => {
      const [l, m, n, k, u, v] = values;
      const big = measured.single.get([m, n].join());
      const small = measured.single.get([u, v].join());
      return big && small && big * l > small * k && m * l * l > (u + v) * k * k;
    };
    expect(physical(clues)).toBe(true);
    const costs = range(1, 1 + Math.ceil(((a + b) * s * s) / unit)).map((k) => {
      const shown = k * unit;
      let worst = 0;
      for (let outer = a; outer <= a + b; outer++)
        for (let hole = c; hole <= c + d; hole++) {
          const area = outer * s * s - hole * t * t;
          worst = Math.max(worst, Math.abs(area - shown));
        }
      return { shown, worst };
    });
    const best = Math.min(...costs.map((x) => x.worst));
    expect(numbers(q.answer)).toEqual([
      ...costs.filter((x) => x.worst === best).map((x) => x.shown),
      best,
    ]);
    for (const i of range(0, 6)) {
      const real = range(1, [6, 180, 90, 6, 110, 90, 99][i]).filter((v) =>
        physical(clues.map((n, j) => (i === j ? v : n))),
      );
      numericWitness(cutout, q, i, real);
    }
    expect(() =>
      cutout.solve(q.content.replace("양 끝을 포함한", "양 끝을 제외한")),
    ).toThrow();
  },
);
