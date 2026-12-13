import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { checkNumericProof } from "@/lib/examStudy/families/reasoning/numericProof";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import {
  g6RatiosFamilies,
  g6RatiosAnchors,
} from "@/lib/examStudy/families/reasoning/g6Ratios";
import type {
  ReasoningFamily,
  ReasoningCase,
} from "@/lib/examStudy/families/reasoning/types";

const [
  rehearsal,
  workshop,
  digits,
  pairs,
  notebook,
  duet,
  boxes,
  cards,
  entry,
  ordered,
] = g6RatiosFamilies;
const terms: Record<string, string> = {
  "e6-1-4-5-c1": "백분율",
  "e6-1-4-5-c3": "비율을 백분율로 바꾸기",
  "e6-1-4-5-c4": "$100\\%$를 넘는 비율",
  "e6-2-4-1-c3": "비의 성질",
  "e6-2-4-1-c5": "비율이 같은 비의 배 관계",
  "e6-2-4-1-c6": "공약수로 나누기",
  "e6-2-4-2-c1": "간단한 자연수의 비",
  "e6-2-4-2-c2": "소수의 비 고치기",
  "e6-2-4-2-c3": "분수의 비 고치기",
  "e6-2-4-3-c1": "비례식",
  "e6-2-4-3-c2": "비율",
  "e6-2-4-3-c6": "비례식 판별",
  "e6-2-4-4-c1": "양 끝의 곱과 가운데의 곱",
  "e6-2-4-4-c2": "비례식의 성질",
  "e6-2-4-4-c3": "비례식의 빈칸",
};
const numberPattern = /\d+(?:\.\d+)?/g;
const values = (source: string) =>
  Array.from(source.matchAll(numberPattern), (m) => Number(m[0]));
const integers = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const skeleton = (text: string) =>
  text.replace(numberPattern, "#").replace(/\s+/g, " ");

it("기본 개념과 대본이 같은 차시를 가리키고 한 차시의 두 전략이 실제 개념을 공유한다", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e6.json", "utf8"),
  ) as { concepts: { id: string; term: string; section: string }[] };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e6.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { role: string; markdown: string; conceptIds?: string[] }[];
  }[];
  expect(Object.keys(g6RatiosAnchors).sort()).toEqual(
    g6RatiosFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(g6RatiosAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  const lessons = new Set(Object.keys(terms).map((id) => id.split("-c")[0]));
  expect(g6RatiosFamilies).toHaveLength(lessons.size * 2);
  for (const lesson of lessons) {
    const families = g6RatiosFamilies.filter((f) =>
      g6RatiosAnchors[f.id].every((id) => id.startsWith(lesson + "-c")),
    );
    expect(families.map((f) => f.difficulty).sort()).toEqual([
      "심화상",
      "심화중",
    ]);
    const [mid, high] = families.map((f) => g6RatiosAnchors[f.id]);
    expect(mid.some((id) => high.includes(id))).toBe(true);
  }
  for (const f of g6RatiosFamilies) {
    expect(f.id).toMatch(/^reasoning-g6-ratios-[a-z]+(?:-[a-z]+)*$/);
    expect(f.grade).toBe("초6");
    expect(f.title).not.toMatch(/\d|심화|이용하여|풀이/);
    expect([1, 2]).toContain(g6RatiosAnchors[f.id].length);
    for (const id of g6RatiosAnchors[f.id]) {
      const c = concepts.find((v) => v.id === id)!;
      const script = scripts.find((s) => s.sectionKey === c.section)!;
      expect(c.term).toBe(terms[id]);
      expect(c.section.split("::").at(-1)).toBe(f.section);
      expect(script.title).toBe(f.section);
      expect(script.conceptIds).toContain(id);
      expect(
        script.dialogue.some(
          (line) =>
            line.role === "teacher" &&
            line.conceptIds?.includes(id) &&
            line.markdown.includes(c.term),
        ),
      ).toBe(true);
    }
  }
});

it("Reach를 포함한 전체 기존 심화 발문과 겹치거나 같은 수의 배로만 바뀐 경우를 막는다", () => {
  // Before and after registration, compare against all other authors.
  const prior = reasoningAuthors.filter((f) => !g6RatiosFamilies.includes(f));
  expect(prior.some((f) => f.id.startsWith("reasoning-g6-reach-"))).toBe(true);
  const ids = new Set(prior.map((f) => f.id));
  const stems = new Set(
    prior.flatMap((f) => f.cases.map((q) => skeleton(q.content))),
  );
  for (const f of g6RatiosFamilies) {
    expect(ids.has(f.id)).toBe(false);
    ids.add(f.id);
    const texts = f.cases.map((q) => q.content);
    for (const [i, a] of texts.entries()) {
      const stem = skeleton(a);
      expect(stems.has(stem), stem).toBe(false);
      const av = values(a).map((x) => Math.round(x * 1000));
      for (const b of texts.slice(0, i).filter((b) => skeleton(b) === stem)) {
        const bv = values(b).map((x) => Math.round(x * 1000));
        expect(
          av.some((x, k) => x * bv[0] !== bv[k] * av[0]),
          a + " / " + b,
        ).toBe(true);
      }
    }
    for (const s of texts) stems.add(skeleton(s));
  }
});

// The common proofreader deliberately leaves ratios and percents alone.
// Evaluate those, too, as rational divisions. Never silently ignore a link.
function verifyRelations(formula: string) {
  const normalized = formula
    .replace(/(\d+(?:\.\d+)?)\\%/g, "($1\\div100)")
    .replaceAll(":", "\\div");
  const links = normalized.match(/=|<|>|\\(?:le|ge|ne)q?/g)?.length ?? 0;
  if (links) expect(checkNumericProof(normalized), formula).toBe(links);
}

it("중간 계산과 비교, 비, 백분율을 한 연결도 건너뛰지 않는다", () => {
  for (const expr of [
    "4:3=3:4",
    "2+2=3=4",
    "0.5=5\\%",
    "2\\div0=0",
    "10<9",
    "8:4=2:0",
  ])
    expect(() => verifyRelations(expr)).toThrow();
  verifyRelations("25\\%=1:4=0.25<1");
});

for (const f of g6RatiosFamilies)
  describe(f.id, () => {
    it("조건, 발문, 풀이와 채점 기준의 다양성 및 전체 순환과 훼손 거부", () => {
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      for (const key of [
        "content",
        "parameters",
        "answer",
        "steps",
        "methods",
      ] as const) {
        expect(
          new Set(f.cases.map((q) => JSON.stringify(q[key]))).size,
          key,
        ).toBe(n);
      }
      for (const key of ["full", "partial", "alternative", "error"] as const) {
        expect(
          new Set(f.cases.map((q) => q.methods.map((m) => m[key]).join("\n")))
            .size,
          key,
        ).toBe(n);
      }
      for (const key of ["answer", "branch"] as const) {
        for (const choice of new Set(f.cases.map((q) => q[key])))
          expect(
            f.cases.filter((q) => q[key] === choice).length * 2,
          ).toBeLessThanOrEqual(n);
      }
      const family = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => {
        const draft = family.generate(-17, i);
        expect(family.verify(draft).errors).toEqual([]);
        const original = f.cases.find((v) => v.content === draft.content)!;
        expect(draft.parameters).toEqual(original.parameters);
        expect(draft.answer).toEqual(original.answer);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("부분점수 표 누락");
        rubric.criteria[0].scoring.partial[0].condition = "바뀐 부분점수";
        for (const change of [
          { content: draft.content.replace(/\d+/, "999") },
          { parameters: { ...draft.parameters, seed: 5 } },
          { answer: draft.answer + "." },
          { solution: draft.solution.slice(1) },
          { figureSpec: { version: 1 } },
          { rubric },
        ])
          expect(family.verify({ ...draft, ...change }).valid).toBe(false);
        return original;
      });
      expect(new Set(cycle).size).toBe(n);
      for (const [i, q] of cycle.entries()) {
        const next = cycle[(i + 1) % n];
        expect(q.branch).not.toBe(next.branch);
        expect(q.answer).not.toBe(next.answer);
      }
    });
    it.each(f.cases)(
      "원문과 교정본의 풀이, 수식, 조사, 학년 범위를 확인한다 %#",
      (q) => {
        const { corrected, changes, numericLinks } = proofreadReasoningCase(
          f,
          q,
        );
        expect(f.solve(q.content)).toEqual(q.answer);
        expect(f.solve(corrected.content)).toEqual(corrected.answer);
        expect(changes).toEqual([]);
        expect(numericLinks).toBeGreaterThanOrEqual(5);
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.content.length).toBeLessThanOrEqual(260);
        expect(q.figureSpec).toBeUndefined();
        for (const line of q.steps) {
          expect(line).toMatch(/다\.$/);
          expect(line).not.toMatch(
            /[?？]|하자|해\s*보자|보세요|해요|합시다|할까|습니다|단계|^\s*(?:\d+[.)]|[①-⑳])/,
          );
        }
        for (const m of q.methods)
          expect(new Set(Object.values(m)).size).toBe(4);
        for (const s of [
          f.insight,
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
        ]) {
          expect(s).not.toMatch(
            /undefined|NaN|Infinity|\$\$|방정식|연립|미지수|좌표|음수|경우의 수|함수|기울기|최댓값|최솟값|구간|\\sqrt|\\pi|\\cdot/,
          );
          expect(bareNumbers(s)).toEqual([]);
          expect(runawayDecimals(s)).toEqual([]);
          expect(josaFaults(s)).toEqual([]);
          for (const [, expr] of s.matchAll(/\$([^$\n]+)\$/g)) {
            expect(expr.replace(/\\[a-z]+/g, "")).not.toMatch(
              /[A-Za-z]|^-|\(-/,
            );
            if (s !== q.content && !q.methods.some((m) => s === m.error))
              verifyRelations(expr);
          }
        }
      },
    );
    it.each(f.cases)(
      "발문 원문과 다른 입력을 일부만 읽어 통과시키지 않는다 %#",
      (q) => {
        const sentences = q.content.split(/\. (?!\d)|\.\n\n/);
        const bad = [
          q.content.slice(1),
          q.content.slice(0, -1),
          q.content + "\n",
          q.content + " 조건을 무시한다.",
          q.content.replace("$", ""),
          ...sentences.map((line) => q.content.replace(line, "")),
        ];
        for (const [i] of values(q.content).entries()) {
          for (const x of ["999999", "-2", ""])
            bad.push(replaceNumber(q.content, i, x));
        }
        for (const s of bad) expect(() => f.solve(s), s).toThrow();
        expect(() => f.solve(q.content, { version: 2 })).toThrow();
      },
    );
  });

function replaceNumber(s: string, index: number, x: string | number) {
  let i = 0;
  return s.replace(numberPattern, (v) => (i++ === index ? String(x) : v));
}

// A missing clue must permit an actual different solution. An exception
// (e.g. a headcount becoming fractional) cannot stand in for a witness.
function witness(f: ReasoningFamily, q: ReasoningCase, edits: string[]) {
  for (const s of edits) {
    if (s === q.content) continue;
    try {
      const other = f.solve(s);
      if (other !== q.answer) return { s, other };
    } catch {
      continue;
    }
  }
  throw Error(
    `다른 답을 주는 적법한 조건이 없습니다. ${q.content} / ${edits[0]}`,
  );
}
function vary(
  f: ReasoningFamily,
  q: ReasoningCase,
  i: number,
  options: number[],
) {
  return witness(
    f,
    q,
    options.map((n) => replaceNumber(q.content, i, n)),
  );
}

it.each(rehearsal.cases)(
  "기준을 바꾸기 전후의 시간과 실제 어림 경계를 대조한다 %#",
  (q) => {
    const [actual, display] = values(q.content);
    const rule = q.content.includes("반올림")
      ? "반올림"
      : q.content.includes("올림")
        ? "올림"
        : "버림";
    expect(q.parameters).toEqual({ actual, display, rule });
    const rounded =
      rule === "올림" ? Math.ceil : rule === "버림" ? Math.floor : Math.round;
    const matches = (plan: number) =>
      rounded((actual * 10) / plan) * 10 === display;
    const plans = integers(1, actual * 10).filter(matches);
    expect(plans.length).toBeGreaterThanOrEqual(2);
    expect(plans.length).toBeLessThanOrEqual(4);
    expect(matches(plans[0] - 1)).toBe(false);
    expect(matches(plans.at(-1)! + 1)).toBe(false);
    expect(matches(plans[0] + 0.5)).toBe(true);
    const low = display - (rule === "올림" ? 10 : rule === "반올림" ? 5 : 0);
    expect(
      [low, low + 10].some((boundary) => (actual * 100) % boundary === 0),
    ).toBe(true);
    expect(values(q.answer)).toEqual(
      plans.flatMap((t) => [t, (Math.abs(actual - t) * 100) / actual]),
    );
    vary(rehearsal, q, 0, [25, 40, 50, 80]);
    vary(rehearsal, q, 1, [70, 90, 110, 120]);
    witness(
      rehearsal,
      q,
      ["올림", "버림", "반올림"].map((mode) => q.content.replace(rule, mode)),
    );
  },
);

it.each(workshop.cases)(
  "일곱 무리의 실제 배정을 모두 세고 전원 참여 단서를 풀어 본다 %#",
  (q) => {
    const [children, ...rates] = values(q.content);
    expect(q.parameters).toEqual({ children, rates });
    const [a, b, c] = rates.map((n) => (n * children) / 100);
    const valid: number[][] = [],
      relaxed: number[][] = [];
    for (let t = 0; t <= Math.min(a, b, c); t++) {
      for (let ab = 0; ab <= Math.min(a, b) - t; ab++) {
        for (let ac = 0; ac <= Math.min(a - t - ab, c - t); ac++) {
          for (let bc = 0; bc <= Math.min(b - ab, c - ac) - t; bc++) {
            const only = [a - t - ab - ac, b - t - ab - bc, c - t - ac - bc];
            const occupied = only[0] + only[1] + only[2] + t + ab + ac + bc;
            if (occupied === children) valid.push([t, ab + ac + bc]);
            if (occupied < children) relaxed.push([t, ab + ac + bc]);
          }
        }
      }
    }
    const [all, two] = values(q.answer);
    const best = valid.at(-1)!;
    expect([all, two]).toEqual(best);
    expect(
      valid.filter((row) => row[0] === all).every((row) => row[1] === two),
    ).toBe(true);
    expect(relaxed.some(([t, d]) => t > all || (t === all && d !== two))).toBe(
      true,
    );
    vary(workshop, q, 0, [20, 25, 30, 40, 50, 60, 80]);
    for (const index of [1, 2, 3])
      vary(
        workshop,
        q,
        index,
        integers(1, 19).map((v) => 5 * v),
      );
  },
);

it.each(digits.cases)(
  "고칠 자리와 한 자리 제한이 각각 새 답을 배제한다 %#",
  (q) => {
    const [first, second] = values(q.content);
    const place = q.content.includes("전항은 십") ? "십" : "일";
    expect(q.parameters).toEqual({ first, second, place });
    const valid: string[] = [],
      looseX: string[] = [],
      looseY: string[] = [];
    for (let after = 10; after <= 99; after++) {
      if (after === second || (first * after) % second) continue;
      const before = (first * after) / second;
      if (before < 10 || before > 99) continue;
      const correctX =
        place === "일"
          ? Math.floor(before / 10) === Math.floor(first / 10)
          : before % 10 === first % 10;
      const correctY =
        after % 10 === second % 10 ||
        Math.floor(after / 10) === Math.floor(second / 10);
      const result = `$${before}:${after}$`;
      if (correctX && correctY) valid.push(result);
      else if (correctY) looseX.push(result);
      else if (correctX) looseY.push(result);
    }
    expect(valid.join(", ")).toBe(q.answer);
    expect(looseX.length).toBeGreaterThan(0);
    expect(looseY.length).toBeGreaterThan(0);
    for (const index of [0, 1]) vary(digits, q, index, integers(10, 99));
    expect(() =>
      digits.solve(q.content.replace("한 자리의", "두 자리의")),
    ).toThrow();
  },
);

it.each(pairs.cases)(
  "같은 수를 겹쳐 쓰지 않는 모든 조합에서 최대 개수와 공통인 비를 찾는다 %#",
  (q) => {
    const [low, high, first, second] = values(q.content);
    expect(q.parameters).toEqual({ low, high, first, second });
    const options = integers(low, high)
      .map((x) => [x, (x * second) / first])
      .filter(([, y]) => Number.isInteger(y) && y <= high);
    const sets: string[][] = [];
    for (let mask = 1; mask < 1 << options.length; mask++) {
      const chosen = options.filter((_, i) => (mask & (1 << i)) !== 0);
      if (new Set(chosen.flat()).size === 2 * chosen.length)
        sets.push(chosen.map(([a, b]) => `$${a}:${b}$`));
    }
    const max = Math.max(...sets.map((s) => s.length));
    expect(max).toBeLessThan(options.length);
    const best = sets.filter((s) => s.length === max);
    expect(best.length).toBeGreaterThan(1);
    const mandatory = best[0].filter((value) =>
      best.every((s) => s.includes(value)),
    );
    expect(q.answer).toBe(
      `최대 $${max}$개, 반드시 쓰는 비 ${mandatory.join(", ")}`,
    );
    for (const index of [0, 1, 2, 3])
      vary(pairs, q, index, integers(1, index === 1 ? 90 : 24));
    expect(() =>
      pairs.solve(q.content.replace("쓸 수 없다", "쓸 수 있다")),
    ).toThrow();
  },
);

it.each(notebook.cases)(
  "약분 가능한 가짜 짝과 잘못된 두 배수를 구별한다 %#",
  (q) => {
    const [denominator, one, left, right] = values(q.content);
    expect(one).toBe(1);
    const kind = q.content.includes("진분수") ? "진분수" : "가분수";
    expect(q.parameters).toEqual({ denominator, kind, left, right });
    const coprime = (a: number, b: number) =>
      integers(2, Math.min(a, b)).every((i) => a % i !== 0 || b % i !== 0);
    const possible: number[][] = [];
    const unfiltered: number[] = [];
    for (let i = 1; i <= 9; i++) {
      const top = (i * left) / right;
      if (!Number.isInteger(top) || top < denominator !== (kind === "진분수"))
        continue;
      unfiltered.push(top);
      if (coprime(top, denominator)) possible.push([top, denominator, i / 10]);
    }
    expect(possible.length).toBeGreaterThan(1);
    expect(possible.length).toBeLessThan(unfiltered.length);
    const answer = values(q.answer);
    expect(answer.slice(0, -2)).toEqual(possible.flat());
    const [x, y] = answer.slice(-2);
    expect(coprime(x, y)).toBe(true);
    expect(x * right).not.toBe(y * left);
    for (const [n, d, decimal] of possible)
      expect(n * y * 10).toBe(x * d * Math.round(decimal * 10));
    // Without the bound of 1, the same digit in a decimal greater
    // than 1 fits the notebook but produces a different correct ratio.
    const [n, d, decimal] = possible[0];
    const digit = Math.round(decimal * 10);
    expect(n * right).toBe(digit * left);
    expect(n * y * 10).not.toBe(x * d * (10 + digit));
    witness(notebook, q, [
      q.content.replace(kind, kind === "진분수" ? "가분수" : "진분수"),
    ]);
    for (const i of [0, 2, 3])
      vary(notebook, q, i, integers(1, i === 0 ? 24 : 9));
    expect(() =>
      notebook.solve(
        q.content.replace("더 약분할 수 없다", "더 약분할 수 있다"),
      ),
    ).toThrow();
  },
);

it.each(duet.cases)(
  "시간순으로 각 종소리 구간 안의 북소리를 세어 최장 횟수와 지운 위치를 확인한다 %#",
  (q) => {
    const [bell, drum] = values(q.content);
    expect(q.parameters).toEqual({ bell, drum });
    const b = Math.round(100 * bell),
      d = Math.round(100 * drum);
    const last = integers(1, b * d).find((t) => t % b === 0 && t % d === 0)!;
    const bells = integers(1, last / b - 1).map((i) => i * b);
    const drums = integers(1, last / d - 1).map((i) => i * d);
    const best = [0, 0, 0];
    const indexes = new Set<number>();
    for (const [i, start] of bells.entries()) {
      for (const [j, end] of bells.entries()) {
        if (end < start) continue;
        const between = drums.filter((d) => start < d && d < end);
        if (between.length > 2) continue;
        const length = j - i + 1;
        if (between.length === 1 && length >= best[1]) {
          if (length > best[1]) indexes.clear();
          indexes.add(drums.indexOf(between[0]) + 1);
        }
        best[between.length] = Math.max(best[between.length], length);
      }
    }
    expect(best[0]).toBeLessThan(best[1]);
    expect(best[1]).toBeLessThan(best[2]);
    expect(indexes.size).toBeLessThan(drums.length);
    expect(values(q.answer)).toEqual([best[1], ...indexes]);
    for (const i of [0, 1]) vary(duet, q, i, [0.25, 0.3, 0.45, 0.6, 0.85, 0.9]);
    expect(() => duet.solve(q.content.replace("한 번만", "두 번만"))).toThrow();
  },
);

it.each(boxes.cases)(
  "두 상자의 모든 최종 상태에서 한 종류만 옮긴 경우를 따로 확인한다 %#",
  (q) => {
    const [a, b, c, d] = values(q.content);
    expect(q.parameters).toEqual({
      piecesA: a,
      diceA: b,
      piecesB: c,
      diceB: d,
    });
    const results: string[] = [];
    let both = 0;
    for (let x = 1; x < a + c; x++) {
      for (let y = 1; y < b + d; y++) {
        const z = a + c - x,
          w = b + d - y;
        if (x / y !== z / w) continue;
        if ((x - a) * (y - b) > 0) both++;
        if ((x === a) === (y === b)) continue;
        const direction = x + y < a + b ? "가에서 나로" : "나에서 가로";
        results.push(
          `${direction} ${x === a ? "주사위" : "말"} $${Math.abs(x + y - a - b)}$개, $${x}:${y}=${z}:${w}$`,
        );
      }
    }
    expect(both).toBeGreaterThan(0);
    expect(q.answer.split(" 또는 ").sort()).toEqual(results.sort());
    for (const i of [0, 1, 2, 3]) vary(boxes, q, i, integers(2, 50));
    expect(() =>
      boxes.solve(q.content.replace("한 종류만", "두 종류를")),
    ).toThrow();
  },
);

// Choose how many classes have each possible number of dots. Compare
// both the full deck and the visible cards to the requested observation.
it.each(cards.cases)(
  "점 개수별로 가능한 무리 수를 골라 가린 합을 다시 센다 %#",
  (q) => {
    const [groups, hidden, few, fewSeen, many, manySeen] = values(q.content);
    expect(q.parameters).toEqual({
      groups,
      hidden,
      few,
      fewSeen,
      many,
      manySeen,
    });
    const answers = new Set<number>();
    const total = hidden + fewSeen + manySeen;
    function byDots(dot: number, left: number, open: number, points: number) {
      if (left === 0 || open === 0) {
        if (left === 0 && open === 0 && dot > many) answers.add(points);
        return;
      }
      if ((dot + 1) * open > left) return;
      const shown = dot === few ? fewSeen : dot === many ? manySeen : 0;
      for (let count = 0; count <= open; count++) {
        const used = count * (dot + 1);
        if (used < shown || used > left) continue;
        byDots(
          dot + 1,
          left - used,
          open - count,
          points + (used - shown) * dot,
        );
      }
    }
    byDots(0, total, groups, 0);
    expect(answers.size).toBeGreaterThan(1);
    expect(values(q.answer)).toEqual([...answers].sort((x, y) => x - y));
    for (const i of [0, 1, 2, 3, 4, 5])
      vary(cards, q, i, integers(1, i === 1 ? 12 : 9));
    expect(() =>
      cards.solve(
        q.content.replace("비례식이 될 때마다", "비례식이 아닐 때마다"),
      ),
    ).toThrow();
  },
);

it.each(entry.cases)(
  "한 자리씩 자연수를 직접 넣어 성립하는 모든 식과 가장 작은 차를 찾는다 %#",
  (q) => {
    const terms = values(q.content);
    expect(q.parameters).toEqual({ terms });
    const [a, b, c, d] = terms;
    const largestProduct = Math.max(a * d, b * c);
    const solutions: { tuple: number[]; delta: number; index: number }[] = [];
    // Every other factor is a positive integer, so a replacement cannot
    // exceed the (unchanged) product on the other side.
    for (const [i, old] of terms.entries()) {
      for (let n = 1; n <= largestProduct; n++) {
        if (n === old) continue;
        const tuple = terms.with(i, n);
        const [x, y, z, w] = tuple;
        if (x / y === z / w)
          solutions.push({ tuple, delta: Math.abs(n - old), index: i });
      }
      vary(entry, q, i, integers(1, 50));
    }
    expect(solutions.length).toBeGreaterThan(1);
    expect(solutions.length).toBeLessThan(4);
    const least = Math.min(...solutions.map((t) => t.delta));
    const best = solutions.filter((t) => t.delta === least);
    expect(best).toHaveLength(1);
    expect(values(q.answer)).toEqual([
      ...solutions.flatMap((t) => t.tuple),
      ...best[0].tuple,
      least,
    ]);
    expect(q.branch.startsWith("가장 큰 수와")).toBe(
      terms[3 - best[0].index] === Math.max(...terms),
    );
    // Without the natural-number condition there is another exact repair.
    const omitted = terms.findIndex(
      (_, i) => !solutions.some((t) => t.index === i),
    );
    const otherProduct = omitted === 0 || omitted === 3 ? b * c : a * d;
    expect(otherProduct % terms[3 - omitted]).not.toBe(0);
    // Allowing two changes gives a different right pair with the same ratio.
    const scale = Math.max(c, d) + 1;
    expect(a / b).toBe((scale * a) / (scale * b));
    expect(scale * a).toBeGreaterThan(c);
    expect(scale * b).toBeGreaterThan(d);
    expect(() =>
      entry.solve(q.content.replace("한 수만", "두 수를")),
    ).toThrow();
  },
);

it.each(ordered.cases)(
  "첫째 수와 둘째 수를 직접 나열해 모든 비례식과 상한, 순서 조건을 확인한다 %#",
  (q) => {
    const [span, given] = values(q.content);
    const middle = q.content.includes("둘째 수와 셋째");
    const from = middle ? "둘째" : "첫째";
    expect(q.parameters).toEqual({ span, given, from });
    const solutions: number[][] = [];
    // a(d+a-b-c)=(b-a)(c-a)>0. Both factors on the right are
    // smaller than span, and d+a-b-c is at least 1, so a < span².
    for (let a = 1; a < span * span; a++) {
      const d = a + span;
      for (let b = a + 1; b < d - 1; b++) {
        const c = (middle ? b : a) + given;
        if (b < c && c < d && a * d === b * c) solutions.push([a, b, c, d]);
      }
    }
    expect(solutions.length).toBeGreaterThan(1);
    const max = Math.max(...solutions.map((t) => t[3]));
    expect(values(q.answer)).toEqual([...solutions.flat(), max]);
    for (const i of [0, 1]) vary(ordered, q, i, integers(1, 30));
    witness(ordered, q, [
      q.content.replace(
        `${from} 수와 셋째`,
        `${middle ? "첫째" : "둘째"} 수와 셋째`,
      ),
    ]);
    // If ordering is dropped, exchange the inner terms, or arrange
    // c=1, a=1+given, b=ad. The two absolute differences still hold.
    const [first, second, third, last] = solutions[0];
    const x = 1 + given;
    const [a, b, c, d] = middle
      ? [first, third, second, last]
      : [x, x * (x + span), 1, x + span];
    expect(new Set([a, b, c, d]).size).toBe(4);
    expect(b).toBeGreaterThan(c);
    expect(a * d).toBe(b * c);
    expect(Math.abs(a - d)).toBe(span);
    expect(Math.abs((middle ? b : a) - c)).toBe(given);
    expect(() =>
      ordered.solve(q.content.replace("커지게", "작아지게")),
    ).toThrow();
  },
);

it.each([
  "$$9:6=6:4$이 성립한다.",
  "차는 3이다.",
  "$\\missingcommand{3}$이다.",
  "$12\\div3=5$이다.",
])("해설을 훼손하면 통합 교정 검사에서 거부한다 · %s", (line) => {
  const original = entry.cases[0];
  const bad = { ...original, steps: [...original.steps, line] };
  expect(() => proofreadReasoningCase(entry, bad)).toThrow();
});

it("수식 뒤의 잘못된 조사를 고쳐도 지면 조건과 풀이 결과는 같다", () => {
  const original = entry.cases[0];
  const source = {
    ...original,
    steps: ["먼저 $3$를 확인한다.", ...original.steps],
  };
  const { corrected, changes } = proofreadReasoningCase(entry, source);
  expect(changes.map((c) => c.role)).toEqual(["particle"]);
  expect(corrected.steps[0]).toBe("먼저 $3$을 확인한다.");
  expect(entry.solve(source.content)).toBe(original.answer);
  expect(entry.solve(corrected.content)).toBe(original.answer);
});
