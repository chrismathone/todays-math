// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { displayWidth } from "@/lib/math/displayWidth";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";
import {
  assessSeat,
  estimateSolutionPx,
  OVERFLOW_WIDTH_LIMIT,
} from "@/lib/printOverflow";
import {
  bareNumbers,
  conceptsUsed,
  josaFaults,
  negativeSigns,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  g3MeasureAnchors as anchors,
  g3MeasureFamilies as families,
} from "@/lib/examStudy/families/reasoning/g3Measure";
import { g3BridgeFamilies } from "@/lib/examStudy/families/reasoning/g3Bridge";
import { g3DepthFamilies } from "@/lib/examStudy/families/reasoning/g3Depth";
import { g3MediumFamilies } from "@/lib/examStudy/families/reasoning/g3Medium";
import { g3ReachFamilies } from "@/lib/examStudy/families/reasoning/g3Reach";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";
import {
  REASONING_REQUIREMENT_ID,
  type ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

const earlier = [
  ...g3BridgeFamilies,
  ...g3DepthFamilies,
  ...g3MediumFamilies,
  ...g3ReachFamilies,
  ...lowerFamilies.filter((f) => f.grade === "초3"),
];
const author = (name: string) =>
  families.find((f) => f.id === "reasoning-g3-measure-" + name)!;
const digits = (s: string) =>
  Array.from(s.matchAll(/\d+/g), (m) => Number(m[0]));
const spans = (s: string) => s.match(/\$[^$\n]+\$/g) ?? [];
const distinct = (xs: readonly unknown[]) =>
  expect(new Set(xs.map((x) => JSON.stringify(x))).size).toBe(xs.length);
const unit = (x: number, u: string) => `$${x}\\,\\mathrm{${u}}$`;
const mm = (x: number) => unit(x, "mm");
const m = (x: number) => unit(x, "m");
function mixed(x: number, base: number, big: string, small: string) {
  if (x < base) return unit(x, small);
  const head = unit(Math.floor(x / base), big);
  return x % base
    ? head.slice(0, -1) + "\\ " + unit(x % base, small).slice(1)
    : head;
}
const tick = (x: number) => mixed(x, 10, "cm", "mm");
const road = (x: number) => mixed(x, 1000, "km", "m");
function lengths(content: string) {
  return spans(content).map((s) => {
    const [big, small = 0] = digits(s);
    return (
      big * (s.includes("{cm}") ? 10 : s.includes("{km}") ? 1000 : 1) + small
    );
  });
}
function unseen(f: ReasoningFamily, s: string, answer: string) {
  expect(f.cases.some((q) => q.content === s)).toBe(false);
  expect(f.solve(s)).toBe(answer);
}
const terms: Record<string, string> = {
  "e3-2-5-5-c4": "킬로그램과 그램",
  "e3-2-5-4-c2": "양팔저울로 비교",
  "e3-2-5-4-c3": "같은 물건으로 무게 비교",
  "e3-1-5-5-c1": "시간끼리 더하기",
  "e3-1-5-5-c2": "초에서 분으로 올림",
  "e3-2-5-2-c3": "리터와 밀리리터",
  "e3-2-5-2-c4": "들이의 단위를 맞추어 비교",
  "e3-1-5-3-c2": "기준 길이로 어림하기",
  "e3-1-5-3-c3": "어림과 측정 비교",
  "e3-1-5-4-c1": "초",
  "e3-1-5-4-c2": "초침의 움직임",
  "e3-1-5-4-c3": "분과 초로 바꾸기",
  "e3-1-5-1-c2": "센티미터와 밀리미터",
  "e3-1-5-1-c3": "자의 시작 눈금",
  "e3-1-5-2-c1": "킬로미터",
  "e3-1-5-2-c2":
    "몇 $\\mathrm{km}$ 몇 $\\mathrm{m}$를 $\\mathrm{m}$로만 나타내기",
};

it("links both strategies in each lesson to the same real textbook concept", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e3.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e3.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    conceptIds: string[];
    dialogue: { markdown: string }[];
  }[];
  const all = [...families, ...earlier];
  distinct(all.map((f) => f.id));
  distinct(all.map((f) => f.title));
  distinct(all.map((f) => f.insight));
  distinct(all.flatMap((f) => f.cases.map((q) => q.content)));
  distinct(families.flatMap((f) => f.cases.map((q) => q.answer)));
  distinct(families.map((f) => f.cases[0].content.replace(/\$[^$]+\$/g, "#")));
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  expect(new Set(Object.values(anchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  const expected = [
    "1-5-1",
    "1-5-2",
    "1-5-3",
    "1-5-4",
    "1-5-5",
    "2-5-2",
    "2-5-4",
    "2-5-5",
  ];
  for (const level of ["심화중", "심화상"]) {
    const selected = families.filter((f) => f.difficulty === level);
    expect(selected.map((f) => f.section.split(" ")[0]).sort()).toEqual(
      expected,
    );
  }
  for (const family of families) {
    expect(family.grade).toBe("초3");
    expect(family.id).toMatch(/^reasoning-g3-measure-[a-z]+(?:-[a-z]+)*$/);
    expect(earlier.some((f) => f.section === family.section)).toBe(false);
    const ids = anchors[family.id];
    expect([1, 2]).toContain(ids.length);
    distinct(ids);
    const other = families.find(
      (o) => o.difficulty !== family.difficulty && o.section === family.section,
    )!;
    expect(ids.some((id) => anchors[other.id].includes(id))).toBe(true);
    for (const id of ids) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::").at(-1)).toBe(family.section);
      const lesson = lessons.find((s) => s.sectionKey === concept.section)!;
      expect(lesson.title).toBe(family.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some((d) =>
          d.markdown.includes("**" + concept.term + "**"),
        ),
      ).toBe(true);
    }
  }
});

it("keeps normalized prompts and solutions separate across strategies, including Reach", () => {
  const skeleton = (s: string) =>
    s
      .replace(/\$[^$\n]+\$/g, "#")
      .replace(/\d+/g, "#")
      .replace(/[^가-힣#]/g, "");
  for (const kind of ["content", "steps"] as const) {
    const forms = (f: ReasoningFamily) =>
      new Set(
        f.cases.map((q) =>
          skeleton(kind === "content" ? q.content : q.steps.join(" ")),
        ),
      );
    const used = new Set(earlier.flatMap((f) => [...forms(f)]));
    for (const family of families)
      for (const form of forms(family)) {
        expect(used.has(form), family.id + " " + kind).toBe(false);
        used.add(form);
      }
  }
});

for (const family of families)
  describe(family.id, () => {
    it("keeps branch and answer shares at most one half and varies the evidence", () => {
      const cases = family.cases;
      expect(cases).toHaveLength(16);
      for (const key of [
        "parameters",
        "content",
        "answer",
        "methods",
        "steps",
      ] as const)
        distinct(cases.map((q) => q[key]));
      const counts = new Map<string, number>();
      for (const q of cases)
        counts.set(q.branch, (counts.get(q.branch) ?? 0) + 1);
      expect(Math.max(...counts.values())).toBeLessThanOrEqual(
        cases.length / 2,
      );
    });
    it.each(family.cases)(
      "prints and independently solves the original and corrected text %#",
      (q) => {
        expect(family.solve(q.content)).toBe(q.answer);
        const { corrected, changes, insight, numericLinks } =
          proofreadReasoningCase(family, q);
        expect(family.solve(corrected.content)).toBe(corrected.answer);
        expect(changes).toEqual([]);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(numericLinks).toBeGreaterThanOrEqual(3);
        expect(numericLinks).toBe(q.steps.join(" ").match(/[=<>]/g)?.length);
        // Count the digits in every label and tuple instead of budgeting
        // an entire mixed-unit label as a single placeholder.
        const plain = q.content
          .replace(/\$|\\,/g, "")
          .replace(/\\ /g, " ")
          .replace(/\\mathrm\{([a-zA-Z]+)\}/g, (_, unit) => unit);
        expect(plain.length).toBeLessThanOrEqual(210);
        expect(assessSeat(q, JASEUP_MEASURED_PX.firstPageSlot).risky).toBe(
          false,
        );
        expect(displayWidth(q.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect(estimateSolutionPx(q.steps.join("\n"))).toBeLessThan(
          JASEUP_MEASURED_PX.answerSolutionsFull,
        );
        for (const step of q.steps) {
          expect(step).toMatch(/다\.$/);
          expect(step).not.toMatch(
            /[?？①-⑳]|단계|하자|해 ?보|봅시다|합니다|습니다|하세요|^\s*\$?\d+\$?[).]/,
          );
        }
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of q.methods) {
          distinct(Object.values(mark));
          for (const text of Object.values(mark))
            expect(text.length).toBeGreaterThan(12);
        }
        const printed = [
          q.content,
          q.answer,
          insight,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(printed).not.toMatch(
          /절댓값|음수|확률|합동|공배수|약수|방정식|좌표|최솟값|최댓값|이상|이하|미만|NaN|undefined|Infinity/,
        );
        expect(printed.replace(/\$[^$\n]+\$/g, "")).not.toMatch(
          /[$\\=<>]|[a-zA-Z]/,
        );
        expect(bareNumbers(printed)).toEqual([]);
        expect(negativeSigns(printed)).toEqual([]);
        expect(conceptsUsed(printed)).toEqual([]);
        expect(josaFaults(printed)).toEqual([]);
      },
    );
    it("rejects added figures, altered instructions, missing data and malformed measures", () => {
      for (const { content } of family.cases) {
        expect(() => family.solve(content, { version: 1 })).toThrow();
        const malformed = [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 하나만 쓰세요.",
        ];
        const sentences = content.slice(0, -1).split(". ");
        sentences.forEach((_, i) =>
          malformed.push(sentences.filter((_, j) => i !== j).join(". ") + "."),
        );
        for (const match of content.matchAll(/\$[^$\n]+\$/g)) {
          const left = content.slice(0, match.index),
            right = content.slice(match.index + match[0].length);
          for (const bad of [
            "",
            "□",
            "$-1$",
            "$000$",
            "$999999999$",
            match[0].replace(/\d+/, "999999999"),
            "$1\\,\\mathrm{oz}$",
          ])
            if (bad !== match[0]) malformed.push(left + bad + right);
        }
        for (const text of malformed)
          expect(() => family.solve(text), text).toThrow();
      }
    });
    it("verifies a full practice cycle and rejects tampering with conditions, evidence or answer", () => {
      const engine = createReasoningFamily(family);
      const cycle = family.cases.map((_, i) => {
        const draft = engine.generate(0, i);
        expect(engine.verify(draft)).toMatchObject({ valid: true, errors: [] });
        const q = family.cases.find((item) => item.content === draft.content)!;
        const rubric = structuredClone(draft.rubric);
        if (rubric?.revision !== 2) throw Error("서술형 채점표가 없습니다.");
        expect(rubric.totalPoints).toBe(q.methods.length * 2 + 1);
        // The full-width written format reserves answer rows per criterion.
        // Use the actual generated rubric, including its conclusion mark.
        expect(new Set(rubric.criteria.map((c) => c.requirementId))).toEqual(
          new Set([REASONING_REQUIREMENT_ID]),
        );
        const nativeDescriptive = {
          modelAnswer: draft.solution,
          rubric,
          requirements: [
            {
              requirementId: REASONING_REQUIREMENT_ID,
              text: draft.content,
              criterionIds: rubric.criteria.map((c) => c.criterionId),
            },
          ],
        };
        const seat = assessSeat(
          { content: draft.content, nativeDescriptive },
          JASEUP_MEASURED_PX.firstPageSlot,
        );
        expect(seat.risky).toBe(false);
        q.methods.forEach((mark, k) => {
          expect(rubric.criteria[k]).toMatchObject({
            expected: mark.full,
            alternatives: [mark.alternative],
            errors: [mark.error],
            scoring: { partial: [{ points: 1, condition: mark.partial }] },
          });
        });
        rubric.criteria[0].expected = "다른 근거";
        for (const change of [
          { content: draft.content.slice(1) },
          { figureSpec: { version: 1 } },
          { answer: draft.answer + "." },
          { parameters: {} },
          { solution: draft.solution.slice(1) },
          { rubric },
          { difficultyBasis: [] },
        ])
          expect(engine.verify({ ...draft, ...change }).valid).toBe(false);
        return q;
      });
      distinct(cycle.map((q) => q.content));
      cycle.forEach((q, i) => {
        const next = cycle[(i + 1) % cycle.length];
        expect(next.branch).not.toBe(q.branch);
        expect(next.answer).not.toBe(q.answer);
      });
    });
  });

// Substitute by printed position, even when two equal numbers occur.
function swap(content: string, index: number, value: string) {
  let position = 0;
  return content.replace(/\$[^$\n]+\$/g, (token) =>
    position++ === index ? value : token,
  );
}
const ascending = (a: number, b: number) => a - b;
const faded = author("faded");
it.each(faded.cases)(
  "checks every possible erasure and needs every marked tick %#",
  (q) => {
    const marks = lengths(q.content);
    expect(q.parameters).toEqual({ marks });
    function guaranteed(data: number[]) {
      const pairs = new Map<number, Set<number>>();
      for (const a of data)
        for (const b of data)
          if (a < b) {
            const essential = pairs.get(b - a) ?? new Set(data);
            for (const p of essential)
              if (p !== a && p !== b) essential.delete(p);
            pairs.set(b - a, essential);
          }
      return [...pairs.keys()]
        .filter((d) => !pairs.get(d)!.size)
        .sort(ascending);
    }
    const answers = guaranteed(marks);
    expect(answers.map(mm).join(", ")).toBe(q.answer);
    for (const t of marks)
      expect(guaranteed(marks.filter((x) => x !== t))).not.toEqual(answers);
    // With a freely chosen erasure even the largest difference is feasible.
    expect(answers).not.toContain(marks.at(-1)! - marks[0]);
    const other =
      marks.length === 5
        ? [17, 27, 37, 57, 67].map((x) => 2 * x + 1)
        : [22, 31, 69, 78];
    const unseenText = q.content.replace(
      spans(q.content).join(", "),
      other.map(tick).join(", "),
    );
    unseen(faded, unseenText, guaranteed(other).map(mm).join(", "));
    expect(() => faded.solve(swap(q.content, 0, tick(marks[1])))).toThrow();
  },
);

const pin = author("pin");
it.each(pin.cases)(
  "needs both starts, hole reading, displacement and one crossing %#",
  (q) => {
    const values = lengths(q.content);
    const [red, hole, blue, shift, line] = values;
    expect(q.parameters).toEqual({ red, hole, blue, shift, line });
    function rods([a, b, c, d, l]: number[], oneCrossing = true) {
      const answers: string[] = [];
      for (let redPart = 1; redPart < 100; redPart++) {
        if (a + redPart !== b) continue;
        for (let bluePart = 1; bluePart < 100; bluePart++) {
          const second = c + bluePart;
          if (Math.abs(b - second) !== d) continue;
          const whole = redPart + bluePart;
          if (oneCrossing && a + whole > l === c + whole > l) continue;
          answers.push(
            `막대 길이 ${mm(whole)}, 두 번째에 구멍이 온 곳은 ${mm(second)} 눈금`,
          );
        }
      }
      return answers;
    }
    expect(rods(values)).toEqual([q.answer]);
    expect(rods(values, false)).toHaveLength(2);
    for (let i = 0; i < values.length; i++) {
      const candidates =
        i === 4
          ? [
              Math.min(red, blue) + hole - red + hole - shift - blue,
              Math.max(red, blue) + hole - red + hole + shift - blue - 1,
            ]
          : [values[i] - 1, values[i] + 1, values[i] - 2, values[i] + 2];
      const found = candidates.some((n) => {
        const changed = values.slice();
        changed[i] = n;
        const answers = rods(changed);
        if (answers.length !== 1 || answers[0] === q.answer) return false;
        unseen(pin, swap(q.content, i, i < 3 ? tick(n) : mm(n)), answers[0]);
        return true;
      });
      expect(found, `reading ${i}`).toBe(true);
    }
    expect(() => pin.solve(swap(q.content, 1, tick(red)))).toThrow();
    expect(() =>
      pin.solve(swap(q.content, 4, mm(Math.max(red, blue) + hole * 2))),
    ).toThrow();
  },
);

const forks = author("forks");
it.each(forks.cases)(
  "reconstructs both possible bridge assignments before using the comparison %#",
  (q) => {
    const values = lengths(q.content);
    const [shorter, longer, field] = values;
    const fieldLonger = q.content.includes("더 깁니다");
    expect(q.parameters).toEqual({ shorter, longer, field, fieldLonger });
    function reconstruct([small, big, known]: number[], long: boolean) {
      // Exhibit real positive lengths for every input, using the same two
      // bridges for both walks. The actual bridge lengths are not unique.
      const [a, b] = long ? [small, big] : [big, small];
      const bridge = Math.min(a, known) - 100;
      const pine = a - bridge,
        fieldRoad = known - bridge,
        otherBridge = b - pine;
      expect(Math.min(bridge, pine, fieldRoad, otherBridge)).toBeGreaterThan(0);
      expect(fieldRoad > pine).toBe(long);
      return `두 길의 차 ${m(Math.abs(pine - fieldRoad))}, 나머지 코스 ${m(fieldRoad + otherBridge)}`;
    }
    expect(reconstruct(values, fieldLonger)).toBe(q.answer);
    const reversed = reconstruct(values, !fieldLonger);
    expect(reversed).not.toBe(q.answer);
    unseen(
      forks,
      q.content.replace(
        fieldLonger ? "깁니다" : "짧습니다",
        fieldLonger ? "짧습니다" : "깁니다",
      ),
      reversed,
    );
    for (const i of [0, 1, 2]) {
      const changed = values.slice();
      changed[i]++;
      const expected = reconstruct(changed, fieldLonger);
      expect(expected).not.toBe(q.answer);
      unseen(
        forks,
        swap(q.content, i, i === 2 ? m(changed[i]) : road(changed[i])),
        expected,
      );
    }
    expect(() => forks.solve(swap(q.content, 1, road(shorter)))).toThrow();
    expect(() =>
      forks.solve(
        swap(q.content, 2, m(fieldLonger ? shorter - 1 : longer + 1)),
      ),
    ).toThrow();
  },
);

const trail = author("trail");
it.each(trail.cases)(
  "rebuilds both walks and uses all three signs and the order %#",
  (q) => {
    const values = lengths(q.content);
    const [loop, pines, pond, flowers] = values;
    expect(q.parameters).toEqual({ loop, pines, pond, flowers });
    const possibilities = ([total, a, b, c]: number[], ordered = true) => {
      const options = new Set<string>();
      for (let flag = 0; flag < 8; flag++) {
        const [x, y, z] = [a, b, c].map((p, i) =>
          flag & (1 << i) ? total - p : p,
        );
        if (ordered && (y <= x || z <= y)) continue;
        const d1 = y > x ? y - x : total - x + y;
        const d2 = z > y ? z - y : total - y + z;
        if (ordered)
          expect([x, x + d1, x + d1 + d2, total - z]).toEqual([a, y, z, c]);
        options.add(
          `${d1 > d2 ? "솔숲에서 연못까지" : "연못에서 꽃밭까지"}가 ${m(Math.abs(d1 - d2))} 더 긴 경우`,
        );
      }
      return [...options];
    };
    expect(possibilities(values)).toHaveLength(2);
    expect(possibilities(values).join(" 또는 ")).toBe(q.answer);
    expect(possibilities(values, false).length).toBeGreaterThan(2);
    for (const i of [0, 1, 2, 3]) {
      const changed = values.slice();
      changed[i]++;
      const expected = possibilities(changed).join(" 또는 ");
      expect(expected).not.toBe(q.answer);
      unseen(
        trail,
        swap(q.content, i, i % 2 === 0 ? road(changed[i]) : m(changed[i])),
        expected,
      );
    }
    expect(() => trail.solve(swap(q.content, 2, road(loop)))).toThrow();
  },
);

const cm = (n: number) => unit(n, "cm");
const number = (n: number) => `$${n}$`;
const seq = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const around = (x: number, d = 6) => seq(1, d).flatMap((j) => [x - j, x + j]);

// Exhibit a *valid* different answer for every free datum, holding all
// other givens fixed. A syntax error alone would not prove indispensability.
function witnesses(
  f: ReasoningFamily,
  q: { content: string; answer: string },
  values: number[],
  oracle: (xs: number[]) => string,
  alternatives: (i: number, v: number) => number[],
  replace: (i: number, v: number) => string,
) {
  expect(oracle(values)).toBe(q.answer);
  for (const [index, given] of values.entries()) {
    const found = alternatives(index, given).some((n) => {
      if (n === given) return false;
      const changed = values.slice();
      changed[index] = n;
      const answer = oracle(changed);
      if (!answer || answer === q.answer) return false;
      const other = replace(index, n);
      if (f.cases.some((c) => c.content === other)) return false;
      unseen(f, other, answer);
      return true;
    });
    expect(found, `${f.id} condition ${index} in ${values.join()}`).toBe(true);
  }
}

const hands = author("hands");
it.each(hands.cases)(
  "can change any hand span, count or unsigned note and obtain a different valid pair %#",
  (q) => {
    const data = digits(q.content);
    const [sua, suaCount, jun, junCount, small, large] = data;
    expect(q.parameters).toEqual({
      sua,
      suaCount,
      jun,
      junCount,
      small,
      large,
    });
    function options([a, i, b, j, x, y]: number[]) {
      if (x === y || a === b) return "";
      const outcomes = new Map<number, string>();
      for (const [p, r] of [
        [x, y],
        [y, x],
      ]) {
        for (const s of [-1, 1])
          for (const t of [-1, 1]) {
            const first = a * i + s * p,
              second = b * j + t * r;
            if (first > 0 && first === second)
              outcomes.set(first, p < r ? "수아" : "준우");
          }
      }
      return [...outcomes.keys()]
        .sort(ascending)
        .map((l) => `${cm(l)}일 때 ${outcomes.get(l)}`)
        .join(", ");
    }
    witnesses(
      hands,
      q,
      data,
      options,
      (i) => (i >= 4 ? seq(1, 50) : i % 2 ? seq(1, 9) : seq(10, 24)),
      (i, n) => swap(q.content, i, i === 1 || i === 3 ? number(n) : cm(n)),
    );
    expect(spans(q.answer)).toHaveLength(2);
    expect(() => hands.solve(swap(q.content, 4, cm(large)))).toThrow();
    expect(() => hands.solve(swap(q.content, 5, cm(90)))).toThrow();
  },
);

const stars = author("stars");
it.each(stars.cases)(
  "collects the exact three-star lengths including both boundary awards %#",
  (q) => {
    const [a, b, c, step, two, one] = digits(q.content);
    expect(step).toBe(1);
    expect(q.parameters).toEqual({ a, b, c, two, one });
    function possible([x, y, z, p, r]: number[], target = 3) {
      if (x >= y || y >= z || p < 1 || p >= r) return "";
      const counts = new Map<number, number>();
      for (const value of [x, y, z])
        for (const radius of [p, r]) {
          for (let at = value - radius; at <= value + radius; at++)
            counts.set(at, (counts.get(at) ?? 0) + 1);
        }
      return [...counts.keys()]
        .filter((l) => counts.get(l) === target)
        .sort(ascending)
        .map(cm)
        .join(", ");
    }
    const data = [a, b, c, two, one];
    witnesses(
      stars,
      q,
      data,
      possible,
      (_, x) => around(x),
      (i, n) => swap(q.content, i >= 3 ? i + 1 : i, cm(n)),
    );
    expect(possible(data, 2)).not.toBe(q.answer);
    expect(possible(data, 4)).not.toBe(q.answer);
    expect(() => stars.solve(swap(q.content, 4, cm(one)))).toThrow();
    expect(() => stars.solve(swap(q.content, 3, cm(2)))).toThrow();
    expect(() =>
      stars.solve(q.content.replace("세 개라면", "네 개라면")),
    ).toThrow();
    // Without the whole-centimetre rule there are additional half-centimetre solutions.
    expect(
      seq(2 * (a - one), 2 * (c + one)).some(
        (half) =>
          half % 2 === 1 &&
          [a, b, c].reduce((sum, n) => {
            const diff = Math.abs(n * 2 - half);
            return sum + (diff <= 2 * two ? 2 : diff <= 2 * one ? 1 : 0);
          }, 0) === 3,
      ),
    ).toBe(true);
  },
);

const lights = author("lights");
it.each(lights.cases)(
  "needs both colors, counts, starting position and the exact stopping convention %#",
  (q) => {
    const [zero, blue, start, redFlashes, blueFlashes] = digits(q.content);
    expect(zero).toBe(0);
    expect(q.parameters).toEqual({ start, blue, redFlashes, blueFlashes });
    const format = (t: number) =>
      `${number(Math.floor(t / 60))}분 ${number(t % 60)}초`;
    const possible = (
      [spot, origin, r, b]: number[],
      red = 0,
      include = true,
    ) => {
      if (
        spot === origin ||
        spot === red ||
        origin === red ||
        Math.min(spot, origin, r, b) <= 0 ||
        Math.max(spot, origin) >= 60
      )
        return "";
      const times = seq(1, 60 * (r + b + 1)).filter((t) => {
        const final = origin + t - Number(!include);
        const count = (where: number) =>
          Math.floor((final - where) / 60) - Math.floor((origin - where) / 60);
        return count(red) === r && count(spot) === b;
      });
      return times.length
        ? `가장 짧을 때 ${format(times[0])}, 가장 길 때 ${format(times.at(-1)!)}`
        : "";
    };
    const data = [blue, start, redFlashes, blueFlashes];
    witnesses(
      lights,
      q,
      data,
      possible,
      (_, x) => around(x, 2),
      (i, n) => swap(q.content, i + 1, number(n)),
    );
    expect(possible(data, 1)).not.toBe(q.answer);
    expect(possible(data, 0, false)).not.toBe(q.answer);
    expect(() => lights.solve(swap(q.content, 1, number(60)))).toThrow();
    expect(() => lights.solve(swap(q.content, 4, number(9)))).toThrow();
  },
);

const bells = author("bells");
it.each(bells.cases)(
  "needs both observed marks, equal spacing, comparison and the one-minute limit %#",
  (q) => {
    const [minute, first, fourth] = digits(q.content);
    const secondBigger = q.content.includes("큽니다");
    expect(minute).toBe(1);
    expect(q.parameters).toEqual({ first, fourth, secondBigger });
    const options = ([a, b, larger]: number[], limit = 60) => {
      if (a < 0 || a > 59 || b < 0 || b > 59 || a === b) return "";
      const result: string[] = [];
      // Count back from each possible final unwrapped mark.
      for (let end = b; end < a + 3 * limit; end += 60) {
        if (end <= a || (end - a) % 3) continue;
        const gap = (end - a) / 3;
        const third = (end - gap) % 60,
          second = (end - gap * 2) % 60;
        if (Number(second > third) === larger)
          result.push(
            `간격 ${number(gap)}초일 때 둘째 ${number(second)}초, 셋째 ${number(third)}초`,
          );
      }
      return result.join(" 또는 ");
    };
    const data = [first, fourth, Number(secondBigger)];
    witnesses(
      bells,
      q,
      data,
      options,
      (i, x) => (i === 2 ? [1 - x] : around(x, 9)),
      (i, n) =>
        i === 2
          ? q.content.replace(/큽니다|작습니다/, n ? "큽니다" : "작습니다")
          : swap(q.content, i + 1, number(n)),
    );
    expect(options(data, 120).split(" 또는 ")).toHaveLength(
      q.answer.split(" 또는 ").length * 2,
    );
    const [gap, second, third] = digits(q.answer);
    // Moving only the second chime keeps the outer readings while breaking equal spacing.
    expect(
      seq(1, 59).some((g) => {
        const secondAlt = (first + g) % 60,
          after = (third + 60 - secondAlt) % 60;
        return (
          secondAlt !== second &&
          after > 0 &&
          secondAlt > third === secondBigger &&
          (third + gap) % 60 === fourth
        );
      }),
    ).toBe(true);
    expect(() =>
      bells.solve(swap(q.content, 2, number((fourth + 1) % 60))),
    ).toThrow();
    expect(() => bells.solve(swap(q.content, 1, number(60)))).toThrow();
  },
);

const pair = (values: number[]) => `$(${values.join(", ")})$`;
const duration = (seconds: number) =>
  `${number(Math.floor(seconds / 60))}분 ${number(seconds % 60)}초`;
const printing = author("printing");
it.each(printing.cases)(
  "counts shared printer time once and lets both painters work at once %#",
  (q) => {
    const times = Array.from(
      q.content.matchAll(/\$(\d+)\$분 \$(\d+)\$초/g),
      (m) => Number(m[1]) * 60 + Number(m[2]),
    );
    const [yunaPrint, yunaPaint, siuPrint, siuPaint] = times;
    expect(q.parameters).toEqual({ yunaPrint, yunaPaint, siuPrint, siuPaint });
    function schedule([a, x, b, y]: number[]) {
      const first = a + Math.max(x, b + y);
      const second = b + Math.max(y, a + x);
      return `유나가 먼저일 때 ${duration(first)}, 시우가 먼저일 때 ${duration(second)}`;
    }
    witnesses(
      printing,
      q,
      times,
      schedule,
      (_, t) => [t + 1, t + 60, t + 120, t + 180],
      (i, t) =>
        swap(
          swap(q.content, 2 * i, number(Math.floor(t / 60))),
          2 * i + 1,
          number(t % 60),
        ),
    );
    const serial = times.reduce((n, t) => n + t, 0);
    expect(q.answer).not.toContain(duration(serial));
    expect(() =>
      printing.solve(q.content.replace("프린터 한 대", "프린터 두 대")),
    ).toThrow();
    expect(() => printing.solve(swap(q.content, 3, number(60)))).toThrow();
  },
);

const reading = author("reading");
it.each(reading.cases)(
  "checks separate minute changes and the combined record independently %#",
  (q) => {
    const values = digits(q.content).slice(0, 6);
    const [minseo, daon, totalMinutes, totalSeconds, extraM, extraD] = values;
    const bothRise = q.content.includes("커졌습니다");
    expect(q.parameters).toEqual({
      minseo,
      daon,
      totalMinutes,
      totalSeconds,
      extraM,
      extraD,
      bothRise,
    });
    function fits(
      [m, d, minutes, s, a, b]: number[],
      checkA = true,
      checkB = true,
      rise = bothRise,
    ) {
      if (Math.min(m, d, minutes, a, b) < 1 || s < 0 || Math.max(s, a, b) > 59)
        return "";
      const answers: string[] = [];
      for (let x = 0; x <= 59; x++) {
        const y = (s + 60 - x) % 60;
        if (m + d + Number(x + y >= 60) !== minutes) continue;
        if (checkA && x >= 60 - a !== rise) continue;
        if (checkB && y >= 60 - b !== rise) continue;
        answers.push(pair([x, y]));
      }
      return answers.join(", ");
    }
    witnesses(
      reading,
      q,
      values,
      fits,
      (_, x) => [x - 1, x + 1],
      (i, x) => swap(q.content, i, number(x)),
    );
    for (const [a, b] of [
      [true, false],
      [false, true],
    ]) {
      expect(spans(fits(values, a, b)).length).toBeGreaterThan(
        spans(q.answer).length,
      );
    }
    expect(fits(values, true, true, !bothRise)).toBe("");
    // Without whole seconds, moving half a second between two consecutive
    // valid answers preserves the sum and both minute fields.
    const [x, y] = digits(q.answer);
    expect(q.answer).toContain(pair([x + 1, y - 1]));
    expect(x + 0.5 + extraM >= 60).toBe(bothRise);
    expect(y - 0.5 + extraD >= 60).toBe(bothRise);
    expect(60 * (minseo + daon) + (x + 0.5) + (y - 0.5)).toBe(
      totalMinutes * 60 + totalSeconds,
    );
    expect(() =>
      reading.solve(
        q.content.replace("초 단위로 딱 떨어집니다.", "어림한 값입니다."),
      ),
    ).toThrow();
    expect(() =>
      reading.solve(swap(q.content, 2, number(totalMinutes + 2))),
    ).toThrow();
    expect(() =>
      reading.solve(
        q.content.replace(
          bothRise ? "각각 $1$씩 커졌습니다" : "둘 다 그대로였습니다",
          bothRise ? "둘 다 그대로였습니다" : "각각 $1$씩 커졌습니다",
        ),
      ),
    ).toThrow();
  },
);

const ml = (n: number) => unit(n, "mL");
const bottle = (n: number) => mixed(n, 1000, "L", "mL");
function quantities(content: string) {
  return spans(content)
    .filter((s) => /\d/.test(s))
    .map((text) => {
      const [whole, rest = 0] = digits(text);
      return /\{(?:L|kg|t)\}/.test(text) ? 1000 * whole + rest : whole;
    });
}
const jugs = author("jugs");
it.each(jugs.cases)(
  "checks each assignment, including exactly full and not overflowing %#",
  (q) => {
    const values = quantities(q.content);
    const [small, middle, big, first, second] = values;
    expect(q.parameters).toEqual({ small, middle, big, first, second });
    const assignments = (
      [x, y, z, s, t]: number[],
      trial1 = true,
      trial2 = true,
      strict = true,
    ) => {
      const labels = [x, y, z].sort(ascending);
      if (new Set(labels).size !== 3) return "";
      const both = (u: number, v: number, d: number) =>
        strict
          ? Math.min(u, v) < d && d <= Math.max(u, v)
          : Math.min(u, v) <= d && d < Math.max(u, v);
      const possible: string[] = [];
      for (const a of labels)
        for (const b of labels.filter((n) => n !== a)) {
          const c = x + y + z - a - b;
          if ((!trial1 || both(a, b, s)) && (!trial2 || both(b, c, t)))
            possible.push(pair([a, b, c]));
        }
      return possible.join(", ");
    };
    witnesses(
      jugs,
      q,
      values,
      assignments,
      (i, n) => (i < 3 ? [n - 1, n + 1] : [middle, middle + 1]),
      (i, n) => swap(q.content, i, i === 1 || i === 3 ? ml(n) : bottle(n)),
    );
    for (const [a, b] of [
      [true, false],
      [false, true],
    ])
      expect(spans(assignments(values, a, b)).length).toBeGreaterThan(
        spans(q.answer).length,
      );
    if ([middle, big].some((x) => first === x || second === x))
      expect(assignments(values, true, true, false)).not.toBe(q.answer);
    expect(() => jugs.solve(swap(q.content, 0, ml(middle)))).toThrow();
    expect(() => jugs.solve(swap(q.content, 3, ml(small)))).toThrow();
  },
);

const orders = author("orders");
it("includes orders where the left or right group needs a third size", () => {
  expect(new Set(orders.cases.map((q) => digits(q.answer)[0]))).toEqual(
    new Set([2, 3]),
  );
  const separate = orders.cases.filter((q) => digits(q.answer)[0] === 3);
  expect(separate.length).toBeGreaterThan(1);
  expect(new Set(separate.map((q) => q.branch)).size).toBe(2);
});
it.each(orders.cases)(
  "checks every set of sizes, every endpoint and the order increment %#",
  (q) => {
    const data = quantities(q.content);
    const [step, ...requested] = data;
    function bands(xs: number[]) {
      return seq(0, xs.length / 2 - 1).map((i) => [xs[2 * i], xs[2 * i + 1]]);
    }
    const teams = bands(requested);
    expect(q.parameters).toEqual({ step, teams });
    expect(
      spans(q.answer).filter((s) => s.includes("(")).length,
    ).toBeLessThanOrEqual(8);
    function options([pitch, ...limits]: number[]) {
      const groups = bands(limits);
      const catalogue = seq(1, Math.floor(Math.max(...limits) / pitch)).map(
        (i) => pitch * i,
      );
      const matches = (set: number[]) =>
        groups.every(([lo, hi]) => set.some((n) => lo <= n && n <= hi));
      const valid: string[] = [];
      // Enumerate subsets of the shop catalogue in size order, without
      // making any assumption about which teams share a size.
      function choose(start: number, count: number, chosen: number[]) {
        if (count === 0) {
          if (matches(chosen)) valid.push(pair(chosen));
          return;
        }
        for (let i = start; i <= catalogue.length - count; i++)
          choose(i + 1, count - 1, [...chosen, catalogue[i]]);
      }
      for (let k = 1; k <= groups.length; k++) {
        choose(0, k, []);
        if (valid.length)
          return `${number(k)}종류, 들이는 $\\mathrm{mL}$ 단위로 ${valid.join(", ")}`;
      }
      return "";
    }
    witnesses(
      orders,
      q,
      data,
      options,
      (i, x) => (i === 0 ? [50, 100, 200] : [x + step, x - step]),
      (i, x) => swap(q.content, i, i === 0 || i % 2 ? ml(x) : bottle(x)),
    );
    for (let i = 0; i < teams.length; i++) {
      const fewer = teams.filter((_, j) => i !== j);
      expect(options([step, ...fewer.flat()])).not.toBe(q.answer);
    }
    const withoutEnds = [
      step,
      ...teams.flatMap(([lo, hi]) => [lo + step, hi - step]),
    ];
    expect(options(withoutEnds)).not.toBe(q.answer);
    expect(() =>
      orders.solve(swap(q.content, 1, bottle(teams[0][1] + step))),
    ).toThrow();
    expect(() =>
      orders.solve(
        q.content.replace("양 끝도 고를 수 있습니다.", "양 끝은 안 됩니다."),
      ),
    ).toThrow();
  },
);

const bags = author("bags");
function readBagEvidence(content: string) {
  const fields = spans(content);
  if (fields.length !== 7)
    throw Error("구슬 수 세 가지와 두 번의 양팔저울 기록이 필요합니다.");
  const [usual, more, less] = fields.slice(0, 3).map((field, i) => {
    const count = field.match(/^\$([1-9]\d?)\$$/)?.[1];
    if (!count || (i > 0 && count.length !== 1))
      throw Error("구슬 수가 올바르지 않습니다.");
    return Number(count);
  });
  const pans = fields.slice(3).map(digits);
  const outcome = content.match(
    /일 때 (수평|왼쪽|오른쪽)이 (되었습니다|내려갔습니다)\./,
  );
  const result = outcome?.[1];
  if (
    !result ||
    outcome?.[2] !== (result === "수평" ? "되었습니다" : "내려갔습니다")
  )
    throw Error("두 번째 저울 결과가 올바르지 않습니다.");
  return { usual, more, less, pans, result };
}

it("rejects missing counts and malformed balance outcomes before replaying bag evidence", () => {
  const text = bags.cases[0].content;
  expect(() => readBagEvidence(swap(text, 0, ""))).toThrow(/구슬 수/);
  expect(() => readBagEvidence(swap(text, 1, "$0$"))).toThrow(/구슬 수/);
  expect(() => readBagEvidence(swap(text, 2, "$10$"))).toThrow(/구슬 수/);
  for (const invalid of ["", "수평이 내려갔습니다.", "왼쪽이 되었습니다."]) {
    const broken = text.replace(
      /(?:수평이 되었습니다|(?:왼쪽|오른쪽)이 내려갔습니다)\./,
      invalid,
    );
    expect(() => readBagEvidence(broken)).toThrow(/저울 결과/);
  }
});

it.each(bags.cases)(
  "checks every bag, loading change and outcome independently %#",
  (q) => {
    const { usual, more, less, pans, result } = readBagEvidence(q.content);
    const [firstLeft, firstRight, nextLeft, nextRight] = pans;
    expect(q.parameters).toEqual({
      usual,
      more,
      less,
      firstLeft,
      firstRight,
      nextLeft,
      nextRight,
      result,
    });
    // A bag's location predicts an ordered pair of possible outcomes:
    // one after removing beads and the other after adding them.
    function options(
      [n, add, take]: number[],
      rows = pans,
      first = true,
      second = true,
      final = result,
    ) {
      if (n < take || Math.min(n, add, take) <= 0) return "";
      const pairs: string[] = [];
      for (const id of seq(1, 9)) {
        const signals = (i: number) =>
          rows[i].includes(id)
            ? ["오른쪽", "왼쪽"]
            : rows[i + 1].includes(id)
              ? ["왼쪽", "오른쪽"]
              : ["수평", "수평"];
        [n - take, n + add].forEach((count, k) => {
          if (first && signals(0)[k] !== "왼쪽") return;
          if (second && signals(2)[k] !== final) return;
          pairs.push(pair([id, count]));
        });
      }
      return pairs.join(", ");
    }
    const base = [usual, more, less];
    witnesses(
      bags,
      q,
      base,
      options,
      (_, x) => [x + 1, x - 1],
      (i, n) => swap(q.content, i, number(n)),
    );
    for (const [p, r] of [
      [true, false],
      [false, true],
    ])
      expect(spans(options(base, pans, p, r)).length).toBeGreaterThan(
        spans(q.answer).length,
      );
    expect(digits(q.answer).filter((_, i) => i % 2 === 1)).toContain(
      usual + more,
    );
    expect(digits(q.answer).filter((_, i) => i % 2 === 1)).toContain(
      usual - less,
    );
    for (const [i, row] of pans.entries()) {
      const used = [...row, ...pans[i % 2 === 0 ? i + 1 : i - 1]];
      for (const id of row) {
        const canChange = seq(1, 9)
          .filter((x) => !used.includes(x))
          .some((x) => {
            const changed = pans.slice();
            changed[i] = row.map((y) => (y === id ? x : y)).sort(ascending);
            const answer = options(base, changed);
            if (!answer || answer === q.answer) return false;
            unseen(bags, swap(q.content, 3 + i, pair(changed[i])), answer);
            return true;
          });
        expect(canChange, `${i}에서 ${id}번 주머니`).toBe(true);
      }
    }
    for (const side of ["왼쪽", "오른쪽", "수평"].filter((x) => x !== result)) {
      const changed = q.content.replace(
        /일 때 (?:수평이 되었습니다|(?:왼쪽|오른쪽)이 내려갔습니다)\./,
        "일 때 " +
          (side === "수평" ? "수평이 되었습니다." : side + "이 내려갔습니다."),
      );
      const answer = options(base, pans, true, true, side);
      expect(answer).not.toBe(q.answer);
      if (!answer) expect(() => bags.solve(changed)).toThrow();
      else unseen(bags, changed, answer);
    }
    expect(() => bags.solve(swap(q.content, 3, pair(firstRight)))).toThrow();
    expect(() => bags.solve(swap(q.content, 5, pair([2, 2])))).toThrow();
    expect(() =>
      bags.solve(swap(swap(q.content, 0, number(1)), 2, number(2))),
    ).toThrow();
  },
);

const stones = author("stones");
it.each(stones.cases)(
  "proves a sharp bead count by every attainable offset and every target %#",
  (q) => {
    const values = digits(q.content);
    const [small, big] = values;
    expect(q.parameters).toEqual({ small, big });
    function least([a, b]: number[], split = true, both = true, cap = a + b) {
      if (a < 1 || a >= b || a + b > 50) return "";
      const marked = [0, a, b, a + b, ...(split ? [b - a] : [])];
      const costs = seq(1, cap).map((x) =>
        Math.min(
          ...marked.filter((y) => both || y <= x).map((y) => Math.abs(y - x)),
        ),
      );
      const max = Math.max(...costs);
      const hard = costs.flatMap((v, i) =>
        v === max ? [number(i + 1) + "개"] : [],
      );
      return `필요한 구슬 ${number(max)}개, 다 써야 하는 무게는 구슬 ${hard.join(", ")}의 무게`;
    }
    witnesses(
      stones,
      q,
      values,
      least,
      (_, x) => around(x, 8),
      (i, x) => swap(q.content, i, number(x)),
    );
    expect(least(values, false)).not.toBe(q.answer);
    expect(least(values, true, false)).not.toBe(q.answer);
    const [need, first] = digits(q.answer);
    expect(need).toBeGreaterThanOrEqual(2);
    expect(least(values, true, true, first - 1)).not.toBe(q.answer);
    expect(() => stones.solve(swap(q.content, 0, number(big)))).toThrow();
    expect(() =>
      stones.solve(q.content.replace("어느 쪽에나", "맞은편에만")),
    ).toThrow();
  },
);

const g = (v: number) => unit(v, "g");
const weight = (v: number) => mixed(v, 1000, "kg", "g");
const parcel = author("parcel");
it.each(parcel.cases)(
  "rebuilds gross weights by possible empty cartons and needs the one-kilogram scale %#",
  (q) => {
    const [bound, packet, ...data] = quantities(q.content);
    const [sugar, ga, na] = data;
    expect([bound, packet]).toEqual([1000, 1000]);
    expect(q.parameters).toEqual({ ga, na, sugar });
    function cartons([s, a, b]: number[], limit = bound, flour = packet) {
      const answers: string[] = [];
      for (const side of ["가", "나"]) {
        for (let box = 1; box < limit; box++) {
          const left = (a - box - (side === "가" ? s : 0)) / flour;
          const right = (b - box - (side === "나" ? s : 0)) / flour;
          if (![left, right].every((x) => x > 0 && Number.isInteger(x)))
            continue;
          answers.push(
            `빈 상자 ${g(box)}, 설탕은 ${side} 상자, 밀가루는 가 상자 ${number(left)}봉지와 나 상자 ${number(right)}봉지`,
          );
        }
      }
      return answers.join(" 또는 ");
    }
    witnesses(
      parcel,
      q,
      data,
      cartons,
      (i, x) => (i === 0 ? [1000 - x, x + 1000] : [x + 1000]),
      (i, x) => swap(q.content, i + 2, i === 2 ? weight(x) : g(x)),
    );
    expect(q.answer.split(" 또는 ")).toHaveLength(sugar === 500 ? 2 : 1);
    expect(cartons(data, 2000).split(" 또는 ").length).toBeGreaterThan(
      q.answer.split(" 또는 ").length,
    );
    expect(cartons(data, 1000, 500)).not.toBe(q.answer);
    expect(cartons([0, ga, na])).toBe("");
    // A one-gram discrepancy is possible only if empty weights need not
    // agree: the flour plus exactly one packet of sugar still fits.
    const shifted = [sugar, ga + 1, na];
    expect(cartons(shifted)).toBe("");
    const [box, aa, bb] = digits(q.answer.split(" 또는 ")[0]);
    const sugarInGa = q.answer.includes("설탕은 가");
    expect(box + 1).toBeLessThan(bound);
    expect(box + 1 + aa * packet + (sugarInGa ? sugar : 0)).toBe(ga + 1);
    expect(box + bb * packet + (sugarInGa ? 0 : sugar)).toBe(na);
    expect(() => parcel.solve(swap(q.content, 3, g(ga + 1)))).toThrow();
    expect(() => parcel.solve(swap(q.content, 0, weight(2000)))).toThrow();
    expect(() => parcel.solve(swap(q.content, 1, g(500)))).toThrow();
    expect(() => parcel.solve(swap(q.content, 2, unit(sugar, "mL")))).toThrow();
  },
);

// Form every set partition by inserting labels one at a time. This also
// gives a direct counterfactual for removing the two-item limit.
function partitions(size: number) {
  let rows: number[][][] = [[]];
  for (let i = 0; i < size; i++)
    rows = rows.flatMap((row) => [
      [...row, [i]],
      ...row.map((_, k) =>
        row.map((group, m) => (m === k ? [...group, i] : group)),
      ),
    ]);
  return rows;
}
const plans = partitions(5);
const post = author("post");
it.each(post.cases)(
  "checks postage over every partition, with and without the size limit %#",
  (q) => {
    const data = quantities(q.content);
    const masses = data.slice(0, 5);
    expect(data[5]).toBe(1000);
    expect(q.parameters).toEqual({ masses });
    expect(plans).toHaveLength(52);
    function postage(xs: number[], cap = 2, step = 1000, strict = false) {
      if (Math.min(...xs) <= 0 || new Set(xs).size !== xs.length) return "";
      const available = plans.filter((r) =>
        r.every((group) => group.length <= cap),
      );
      const costs = available.map((row) =>
        row.reduce((cost, group) => {
          const mass = group.reduce((t, i) => t + xs[i], 0);
          return cost + Math.floor((mass - (strict ? 0 : 1)) / step) + 1;
        }, 0),
      );
      const best = Math.min(...costs);
      const singles = available.flatMap((row, i) =>
        costs[i] === best
          ? row.filter((group) => group.length === 1).map(([j]) => xs[j])
          : [],
      );
      const possible = [...new Set(singles)].sort(ascending);
      return `우표 ${number(best)}장, 한 개만 담긴 소포의 무게는 ${possible.map(g).join(", ")}`;
    }
    witnesses(
      post,
      q,
      masses,
      postage,
      (_, x) => {
        const start = x - (x % 1000);
        return [x - 1, x + 1, start + 1, start + 999, start + 500, x + 1000];
      },
      (i, x) => swap(q.content, i, i === 4 ? g(x) : weight(x)),
    );
    expect(postage(masses, 1)).not.toBe(q.answer);
    expect(postage(masses, 5)).not.toBe(q.answer);
    expect(postage(masses, 2, 2000)).not.toBe(q.answer);
    if (
      masses.some((x) => masses.some((y) => x !== y && (x + y) % 1000 === 0))
    ) {
      expect(postage(masses, 2, 1000, true)).not.toBe(q.answer);
    }
    const reversed = spans(q.content).slice(0, 5);
    unseen(
      post,
      q.content.replace(
        reversed.join(", "),
        reversed.slice().reverse().join(", "),
      ),
      q.answer,
    );
    expect(() => post.solve(swap(q.content, 5, weight(2000)))).toThrow();
    expect(() =>
      post.solve(q.content.replace("한 개나 두 개씩", "두 개나 세 개씩")),
    ).toThrow();
    expect(() =>
      post.solve(swap(q.content, 4, unit(masses[4], "mL"))),
    ).toThrow();
  },
);

// Ignore superficial distinctions where the story permits them. Each key
// is built from the printed observations, not the author's branch names.
it("does not count rescaling, translations or mere relabeling as new observations", () => {
  function inspect(
    f: ReasoningFamily,
    sign: (q: ReasoningFamily["cases"][number]) => unknown,
  ) {
    const keys = f.cases.map((q) => JSON.stringify(sign(q)));
    expect(new Set(keys).size, f.id).toBe(f.cases.length);
  }

  const gcd = (a: number, b: number): number =>
    b === 0 ? Math.abs(a) : gcd(b, a % b);
  const primitive = (values: number[]) => {
    const common = values.reduce(gcd);
    return values.map((v) => v / common);
  };
  const reflected = (line: number[]) => {
    const gaps = primitive(line.slice(1).map((x, i) => x - line[i]));
    return [gaps, [...gaps].reverse()].sort()[0];
  };
  inspect(faded, (q) => reflected(lengths(q.content)));
  inspect(pin, (q) => {
    const [red, hole, blue, shift, end] = lengths(q.content);
    return primitive([hole - red, blue - red, shift, end - red]);
  });
  inspect(forks, (q) => {
    const [x, y, z] = lengths(q.content);
    return primitive([z - x, y - z].sort(ascending));
  });
  inspect(trail, (q) => {
    const [loop, a, b, c] = lengths(q.content);
    return primitive([loop, b, ...[a, c].sort(ascending)]);
  });
  inspect(hands, (q) => {
    const [x, n, y, m, a, b] = digits(q.content);
    return primitive([Math.abs(x * n - y * m), a, b]);
  });
  inspect(stars, (q) => {
    const [a, b, c, , min, max] = digits(q.content);
    return primitive([...[b - a, c - b].sort(ascending), min, max]);
  });
  inspect(lights, (q) => {
    const [, p, s, r, b] = digits(q.content);
    return [
      [60 - s, r],
      [(p - s + 60) % 60, b],
    ].sort();
  });
  inspect(bells, (q) => {
    const [, first, end] = digits(q.content);
    return (end - first + 60) % 60;
  });
  inspect(printing, (q) => {
    const times = quantities(q.content);
    const [a, b, c, d, e, f, g, h] = times;
    return primitive(
      [
        [60 * a + b, 60 * c + d],
        [60 * e + f, 60 * g + h],
      ]
        .sort()
        .flat(),
    );
  });
  inspect(reading, (q) => {
    const [a, b, s, t, u, v] = digits(q.content);
    return [60 * (s - a - b) + t, ...[u, v].sort(ascending)];
  });
  inspect(jugs, (q) => {
    const [a, b, c, x, y] = quantities(q.content);
    return primitive([b - a, c - a, ...[x - a, y - a].sort(ascending)]);
  });
  inspect(orders, (q) => {
    const [step, ...limits] = quantities(q.content);
    const line = limits.map((v) => (v - limits[0]) / step);
    return [line, line.map((n) => line.at(-1)! - n).reverse()].sort()[0];
  });
  inspect(bags, (q) => {
    const [, x, y, ...groups] = spans(q.content);
    const [left, right, retestA, retestB] = groups.map(digits);
    const same = q.content.includes("수평");
    const [down, up] = q.content.includes("오른쪽이 내려갔습니다")
      ? [retestB, retestA]
      : [retestA, retestB];
    const roles = (pan: number[]) => [
      pan.length,
      pan.filter((p) => down.includes(p)).length,
      pan.filter((p) => up.includes(p)).length,
    ];
    return [
      primitive([digits(x)[0], digits(y)[0]]),
      same,
      down.length,
      roles(left),
      roles(right),
    ];
  });
  inspect(stones, (q) => primitive(digits(q.content)));
  inspect(parcel, (q) => {
    const [, , s, x, y] = quantities(q.content);
    return [s, ...[x % 1000, y % 1000].sort(ascending)];
  });
  inspect(post, (q) =>
    quantities(q.content)
      .slice(0, 5)
      .map((x) => x % 1000)
      .sort(ascending),
  );
});
