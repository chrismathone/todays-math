import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g6MediumAnchors,
  g6MediumFamilies,
} from "@/lib/examStudy/families/reasoning/g6Medium";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

const [airtime, invitations, discounts, votes] = g6MediumFamilies;
const digits = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

it("uses only core terms in the actual grade-six bank and textbook lessons", () => {
  const bank = JSON.parse(readFileSync("data/concept-blank/e6.json", "utf8"))
    .concepts as { id: string; section: string; term: string }[];
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e6.json", "utf8"),
  ) as { sectionKey: string; title: string; conceptIds: string[] }[];
  const terms: Record<string, string> = {
    "e6-2-4-5-c1": "비례배분",
    "e6-2-4-5-c3": "전체를 몇 몫으로 보기",
    "e6-1-4-6-c1": "할인율",
    "e6-1-4-6-c2": "전체의 몇 $\\%$에 해당하는 양 구하기",
  };
  expect(Object.keys(g6MediumAnchors).sort()).toEqual(
    g6MediumFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(g6MediumAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const family of g6MediumFamilies) {
    expect(family.id).toMatch(/^reasoning-g6-[a-z]+(?:-[a-z]+)*$/);
    expect([family.grade, family.difficulty]).toEqual(["초6", "심화중"]);
    const ids = g6MediumAnchors[family.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = bank.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::")[2]).toBe(family.section);
      const lesson = lessons.find((l) => l.sectionKey === concept.section)!;
      expect(lesson.title).toBe(family.section);
      expect(lesson.conceptIds).toContain(id);
    }
  }
});

// Check the working as printed, including the intermediate arithmetic.
function checkArithmetic(tex: string) {
  const simple = tex.replace(/\\%|\\,\\mathrm\{[A-Za-z]+\}|\s/g, "");
  const binary = /^([\d.]+)(\\times|\\div|\+|-)([\d.]+)=([\d.]+)$/.exec(simple);
  if (binary) {
    const [, left, op, right, answer] = binary;
    const a = Number(left),
      b = Number(right);
    const actual =
      op === "+"
        ? a + b
        : op === "-"
          ? a - b
          : op === "\\times"
            ? a * b
            : a / b;
    expect(actual, tex).toBeCloseTo(Number(answer), 8);
  }
  if (/^\d+:\d+=\d+:\d+$/.test(simple)) {
    const [a, b, c, d] = digits(simple);
    expect(a * d, tex).toBe(b * c);
  }
}

for (const f of g6MediumFamilies) {
  describe(f.id, () => {
    it("cycles through distinct tasks without matching answers or branches across the seam", () => {
      const { cases } = f;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const field of ["content", "parameters", "methods"] as const) {
        expect(new Set(cases.map((q) => JSON.stringify(q[field]))).size).toBe(
          cases.length,
        );
      }
      for (const field of ["branch", "answer"] as const) {
        const values = cases.map((q) => q[field]);
        expect(new Set(values).size).toBeGreaterThanOrEqual(2);
        for (const v of new Set(values))
          expect(values.filter((x) => x === v).length * 2).toBeLessThanOrEqual(
            cases.length,
          );
      }
      const adapter = createReasoningFamily(f);
      const cycle = cases.map((_, i) => {
        const draft = adapter.generate(-17, i);
        expect(adapter.verify(draft).errors).toEqual([]);
        const source = cases.find((q) => q.content === draft.content)!;
        expect(draft.parameters).toEqual(source.parameters);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("개별 부분점수가 없습니다.");
        rubric.criteria[0].scoring.partial[0].condition = "답만 맞는 경우";
        for (const bad of [
          { parameters: { ...draft.parameters, seed: i } },
          { content: draft.content.slice(1) },
          { answer: draft.answer + " 또는 다른 답" },
          { solution: draft.solution.slice(3) },
          { rubric },
        ])
          expect(adapter.verify({ ...draft, ...bad }).valid).toBe(false);
        return source;
      });
      expect(new Set(cycle).size).toBe(cases.length);
      cycle.forEach((q, i) => {
        const next = cycle[(i + 1) % cycle.length];
        expect(next.branch).not.toBe(q.branch);
        expect(next.answer).not.toBe(q.answer);
      });
    });
    it.each(f.cases)(
      "reads the full question, checks solutions, rubric and strict math %#",
      (q) => {
        expect(f.solve(q.content)).toBe(q.answer);
        expect(proofreadReasoningCase(f, q).changes).toEqual([]);
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.steps.join("\n")).not.toMatch(
          /[?？]|(?:하세요|해요|봅시다|해라|할까|습니다)\.|단계/,
        );
        expect(q.steps.every((s) => s.endsWith("."))).toBe(true);
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of q.methods)
          expect(new Set(Object.values(mark)).size).toBe(4);
        for (const line of [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
          f.insight,
        ]) {
          expect(line).not.toMatch(
            /undefined|NaN|Infinity|방정식|연립|미지수|좌표|기울기|구간|최댓값|최솟값|\\sqrt|\$\$/,
          );
          expect(bareNumbers(line), line).toEqual([]);
          expect(josaFaults(line), line).toEqual([]);
          expect(runawayDecimals(line), line).toEqual([]);
          const parts = line.split("$");
          expect(parts.length % 2).toBe(1);
          for (let i = 1; i < parts.length; i += 2) {
            katex.renderToString(parts[i], {
              throwOnError: true,
              strict: "error",
              trust: false,
            });
            if (q.steps.includes(line)) checkArithmetic(parts[i]);
          }
        }
        for (const bad of [
          q.content + " 단, 마지막 조건은 무시한다.",
          q.content.slice(1),
          q.content.slice(0, -1),
          q.content.replace(/\d+/, "-1"),
          q.content.replace(/\d+/, "999999999999999"),
          q.content.replace(".", "라는 조건은 틀렸다."),
        ])
          expect(() => f.solve(bad)).toThrow();
        expect(() => f.solve(q.content, { version: 2 })).toThrow();
      },
    );
  });
}

it.each(airtime.cases)(
  "uses equal lengths, both ratios and the actual sum or difference %#",
  (q) => {
    const [a, b, c, d, m] = digits(q.content);
    const sum = q.content.includes("합은");
    expect(q.parameters).toEqual({
      first: [a, b],
      second: [c, d],
      relation: sum ? "합" : "차",
      minutes: m,
    });
    const hits: number[][] = [];
    let unequal = false,
      noFirst = false,
      noSecond = false,
      noClue = false;
    // Build each programme separately. Keeping the music times but changing
    // just one story duration witnesses the necessity of each ratio.
    for (let i = 1; i <= 150; i++)
      for (let j = 1; j <= 150; j++) {
        const x = i * a,
          y = j * c,
          t = x + i * b,
          u = y + j * d;
        if ((sum ? x + y : Math.abs(x - y)) !== m) {
          if (t === u) noClue = true;
        } else if (t === u) hits.push([t, x, y]);
        else {
          unequal = true;
          if (x < u) noFirst = true;
          if (y < t) noSecond = true;
        }
      }
    expect([unequal, noFirst, noSecond, noClue]).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(hits).toEqual([digits(q.answer)]);
    const [t, x, y] = hits[0];
    expect(airtime.solve(q.content.replace(`$${m}$분`, `$${2 * m}$분`))).toBe(
      `전체 $${2 * t}$분, 첫째 안의 음악 $${2 * x}$분, 둘째 안의 음악 $${2 * y}$분`,
    );
    expect(() =>
      airtime.solve(
        q.content.replace(
          /시간의 (합은|차는)/,
          sum ? "시간의 차는" : "시간의 합은",
        ),
      ),
    ).toThrow();
  },
);

it.each(invitations.cases)(
  "requires the ratio, the specified village and the right side of the stock %#",
  (q) => {
    const [stock, a, b, pack] = digits(q.content);
    const print = q.content.includes("한 장도 남기지");
    const town = q.content.includes("솔마을에 보낼") ? "솔" : "별";
    expect(q.parameters).toEqual({ stock, ratio: [a, b], town, pack, print });
    function closest(
      ratio: boolean,
      bag: boolean,
      up: boolean,
      recipient = town,
    ) {
      for (let i = 0; i <= stock; i++) {
        const total = stock + (up ? i : -i);
        for (let x = 1; x < total; x++) {
          const y = total - x;
          if (ratio && x * b !== y * a) continue;
          if (bag && (recipient === "솔" ? x : y) % pack) continue;
          return [x, y, i];
        }
      }
      throw Error("배분 불가");
    }
    const best = closest(true, true, print);
    expect(best).toEqual(digits(q.answer));
    expect(closest(false, true, print)[2]).toBe(0);
    expect(closest(true, false, print)[2]).toBeLessThan(best[2]);
    const other = town === "솔" ? "별" : "솔";
    const wrongTown = closest(true, true, print, other);
    expect(wrongTown[2]).toBeLessThan(best[2]);
    expect(
      digits(
        invitations.solve(
          q.content.replace(
            `${town}마을에 보낼 초대권만`,
            `${other}마을에 보낼 초대권만`,
          ),
        ),
      ),
    ).toEqual(wrongTown);
    expect(closest(true, true, !print)).not.toEqual(best);
    expect(() =>
      invitations.solve(q.content.replace("초대권만", "초대권도")),
    ).toThrow();
  },
);

it.each(discounts.cases)(
  "checks the reference price, the tempting wrong calculation and the actual conclusion %#",
  (q) => {
    const [price, a, b, c] = digits(q.content);
    expect(q.parameters).toEqual({ price, first: a, second: b, single: c });
    expect(a + b).toBeGreaterThan(c);
    const combined = a + b - (a * b) / 100;
    const sun = Math.round((price * (100 - combined)) / 100),
      moon = price - (price * c) / 100;
    expect(digits(q.answer)).toEqual([sun, moon]);
    expect(q.answer.includes("결론은 맞다")).toBe(sun < moon);
    expect(q.answer).toContain("근거");
    expect(q.answer).toContain("틀렸");
    expect(sun - (price * (100 - a - b)) / 100).toBe((price * a * b) / 10000);
    for (const omitted of [a, b])
      expect((price * (100 - omitted)) / 100).not.toBe(sun);
    expect(moon).not.toBe(price);
    expect(() =>
      discounts.solve(q.content.replace("그 가격에서", "정가에서")),
    ).toThrow();
  },
);

it.each(votes.cases)(
  "requires a growing total and distinguishes equality from exceeding the target %#",
  (q) => {
    const [total, yes, p] = digits(q.content);
    const strict = q.content.includes("넘어야");
    expect(q.parameters).toEqual({
      total,
      yes,
      percent: p,
      condition: strict ? "초과" : "이상",
    });
    function first(over: boolean, grows = true) {
      return range(0, 100).find((i) => {
        const baseline = (p * (grows ? total + i : total)) / 100;
        return over ? yes + i > baseline : yes + i >= baseline;
      })!;
    }
    const k = first(strict);
    expect(digits(q.answer)).toEqual([k, total + k, yes + k]);
    expect(first(true) - first(false)).toBe(1);
    expect(first(strict, false)).toBeLessThan(k);
    expect(
      votes.solve(
        q.content.replace(
          /를 넘어야| 이상이어야/,
          strict ? " 이상이어야" : "를 넘어야",
        ),
      ),
    ).not.toBe(q.answer);
    expect(() =>
      votes.solve(q.content.replace("찬성하는 회원만", "반대하는 회원만")),
    ).toThrow();
  },
);
