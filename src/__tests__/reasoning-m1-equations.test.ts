import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m1EquationsAnchors as anchors,
  m1EquationsFamilies as families,
} from "@/lib/examStudy/families/reasoning/m1Equations";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

function family(suffix: string) {
  const match = families.find(
    (f) => f.id === `reasoning-m1-equations-${suffix}`,
  );
  if (!match) throw Error(suffix);
  return match;
}
const nums = (text: string) => (text.match(/-?\d+/g) ?? []).map(Number);
const groups = (text: string) =>
  [...text.matchAll(/\$\(([-\d,]+)\)\$/g)].map((m) => nums(m[1]));
function replaceNumbers(text: string, values: number[], pattern = /-?\d+/g) {
  let at = 0;
  const prompt = text.replace(pattern, () => String(values[at++]));
  expect(at).toBe(values.length);
  return prompt;
}

const concepts: Record<string, string> = {
  "m1-03-01-c4": "식의 값",
  "m1-03-01-c7": "음수의 대입",
  "m1-03-02-c4": "일차식",
  "m1-03-02-c8": "다항식의 차수",
  "m1-03-02-c10": "일차식이 아닌 경우",
  "m1-03-05-c1": "등식의 성질 (덧셈 · 뺄셈)",
  "m1-03-05-c3": "등식의 성질 (곱셈 · 나눗셈)",
  "m1-03-05-c5": "$0$으로 나눌 수 없는 까닭",
  "m1-03-06-c4": "일차방정식",
  "m1-03-06-c5": "일차방정식의 풀이 순서",
  "m1-03-06-c7": "계수가 분수인 일차방정식",
  "m1-03-07-c4": "해에 조건이 있는 방정식",
  "m1-03-07-c5": "$ax=b$에서 $a=0$일 때의 해",
  "m1-03-09-c1": "나이에 대한 문제",
  "m1-03-09-c2": "나이의 차",
  "m1-03-10-c3": "증가한 뒤의 양",
  "m1-03-10-c4": "감소한 뒤의 양",
  "m1-03-10-c5": "판매 가격과 이익",
  "m1-03-11-c1": "거리 · 속력 · 시간",
  "m1-03-11-c6": "둘레를 도는 문제",
};

describe("중1 방정식 단원의 교재 개념과 서술형 지면", () => {
  it("기존 전체 목록과 새 유형 간에 수식과 수치를 가린 발문이나 풀이 근거가 겹치지 않는다", async () => {
    const { reasoningAuthors } =
      await import("@/lib/examStudy/families/reasoning");
    const prior = reasoningAuthors.filter(
      (f) => !families.some((next) => next.id === f.id),
    );
    expect(prior.some((f) => f.id.startsWith("reasoning-m1-reach"))).toBe(true);
    const shape = (text: string) =>
      text.replace(/\$[^$\n]+\$|[\d\s,.\-()/]/g, "");
    const titles = new Set(prior.map((f) => f.title));
    const insights = new Set(prior.map((f) => shape(f.insight)));
    const prompts = new Set(
      prior.flatMap((f) => f.cases.map((row) => shape(row.content))),
    );
    for (const f of families) {
      expect(titles.has(f.title), f.id).toBe(false);
      expect(insights.has(shape(f.insight)), f.id).toBe(false);
      const newShapes = new Set(f.cases.map((row) => shape(row.content)));
      for (const key of newShapes) {
        expect(prompts.has(key), f.id).toBe(false);
        prompts.add(key);
      }
      titles.add(f.title);
      insights.add(shape(f.insight));
    }
  });
  it("차시별로 실제 교재 개념을 공유하는 두 난도의 유형이 있다", () => {
    const bank = JSON.parse(readFileSync("data/concept-blank/m1.json", "utf8"))
      .concepts as { id: string; term: string; section: string }[];
    const scripts = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m1.json", "utf8"),
    ) as { conceptIds: string[]; sectionKey: string }[];
    const ids = families.map((f) => f.id);
    expect(Object.keys(anchors).sort()).toEqual(ids.sort());
    expect(new Set(Object.values(anchors).flat())).toEqual(
      new Set(Object.keys(concepts)),
    );
    for (const f of families) {
      expect(f.id).toMatch(/^reasoning-m1-equations-[a-z-]+$/);
      expect(f.grade).toBe("중1");
      const keys = anchors[f.id];
      expect([1, 2]).toContain(keys.length);
      expect(new Set(keys).size).toBe(keys.length);
      for (const id of keys) {
        const lesson = scripts.find((row) => row.conceptIds.includes(id))!;
        expect(f.section).toBe(lesson.sectionKey.split("::").at(-1));
        expect(bank.find((c) => c.id === id)).toMatchObject({
          section: lesson.sectionKey,
          term: concepts[id],
        });
      }
      expect(
        families.some(
          (other) =>
            other.difficulty !== f.difficulty &&
            other.section === f.section &&
            anchors[other.id].some((id) => keys.includes(id)),
        ),
      ).toBe(true);
    }
    for (const unit of ["01", "02", "05", "06", "07", "09", "10", "11"]) {
      const pair = families.filter((f) =>
        anchors[f.id][0].startsWith(`m1-03-${unit}-`),
      );
      expect(pair.map((f) => f.difficulty).sort()).toEqual([
        "심화상",
        "심화중",
      ]);
      expect(pair[0].title).not.toBe(pair[1].title);
    }
  });

  for (const f of families)
    describe(f.title, () => {
      it("출제 조건, 갈래, 응답과 채점 근거가 고르게 달라진다", () => {
        expect(f.cases.length).toBeGreaterThanOrEqual(12);
        for (const key of ["content", "parameters", "steps"] as const)
          expect(
            new Set(f.cases.map((c) => JSON.stringify(c[key]))).size,
            key,
          ).toBe(f.cases.length);
        for (const key of ["answer", "branch"] as const) {
          const values = f.cases.map((c) => c[key]);
          for (const value of new Set(values))
            expect(
              values.filter((v) => v === value).length,
              value,
            ).toBeLessThanOrEqual(values.length / 2);
        }
        for (const key of ["full", "partial", "alternative", "error"] as const)
          expect(
            new Set(f.cases.map((c) => c.methods.map((m) => m[key]).join("\n")))
              .size,
            key,
          ).toBe(f.cases.length);
      });
      it("모든 원문과 통합 교정본의 수식·조사·풀이를 확인하고 변조된 지면을 거절한다", () => {
        const compiled = createReasoningFamily(f);
        const seen = new Set<string>();
        for (const [index, row] of f.cases.entries()) {
          const { corrected, changes } = proofreadReasoningCase(f, row);
          expect(changes, row.content).toEqual([]);
          for (const page of [row, corrected])
            expect(f.solve(page.content), page.content).toBe(page.answer);
          expect(row.content).toMatch(/설명하시오\.$/);
          expect(row.content.length).toBeLessThan(330);
          expect(row.steps.length).toBeGreaterThanOrEqual(5);
          expect(row.steps.every((s) => s.endsWith("다."))).toBe(true);
          expect(row.steps.at(-1)).toContain(row.answer);
          expect(row.steps.join("\n")).not.toMatch(
            /[?？]|하자|보자|하시오|입니다|해요|단계|^[①-⑳]/m,
          );
          expect(row.methods.length).toBeGreaterThanOrEqual(3);
          for (const mark of row.methods) {
            expect(new Set(Object.values(mark)).size).toBe(4);
            for (const text of Object.values(mark))
              expect(text.length).toBeGreaterThan(12);
          }
          const text = [
            f.title,
            f.insight,
            row.content,
            row.answer,
            ...row.steps,
            ...row.methods.flatMap((m) => Object.values(m)),
          ].join("\n");
          expect(bareNumbers(text)).toEqual([]);
          expect(josaFaults(text)).toEqual([]);
          const spoken = text.replace(
            /\$([^$\n]+)\$/g,
            (whole, formula: string) => {
              // A string of equal signs or a list ends in the spoken
              // name of its last variable. Keep powers and units intact.
              const letter = /(?:^|[=,+\-\d(])([a-z])\)*$/.exec(formula)?.[1];
              if (letter && !formula.includes("^"))
                return ["m", "n"].includes(letter) ? "$3$" : "$2$";
              const last = /(\d+)\)*$/.exec(formula);
              return last && !formula.includes("^") ? `$${last[1]}$` : whole;
            },
          );
          expect(josaFaults(spoken), row.content).toEqual([]);
          expect(text.replace(/\$[^$\n]+\$/g, "")).not.toMatch(/[a-zA-Z\d$]/);
          expect(text).not.toMatch(
            /\\mathrm\{(?!m\})|\$\$|undefined|NaN|Infinity|  +|부등식|연립방정식|함수|인수분해|근의 공식|이차방정식|좌표평면|\\sqrt/,
          );
          const draft = compiled.generate(0, index);
          const original = f.cases.find((c) => c.content === draft.content)!;
          const next = compiled.generate(0, index + 1);
          expect(next.answer).not.toBe(draft.answer);
          expect(
            f.cases.find((c) => c.content === next.content)!.branch,
          ).not.toBe(original.branch);
          seen.add(original.content);
          expect(draft.parameters).toEqual(original.parameters);
          expect(verifyDraft(compiled, draft)).toMatchObject({
            valid: true,
            checks: ["independent-solution", "native-rubric"],
            errors: [],
          });
          expect(draft.rubric?.totalPoints).toBe(
            2 * original.methods.length + 1,
          );
          for (const delta of [
            { parameters: { ...draft.parameters, answer: draft.answer } },
            { answer: draft.answer + "." },
            { content: draft.content.slice(0, -1) },
            { solution: original.steps.slice(1).join("\n") },
            { figureSpec: {} },
            { rubric: undefined },
          ])
            expect(compiled.verify({ ...draft, ...delta }).valid).toBe(false);
          expect(() => f.solve(row.content, {})).toThrow();
          for (const changed of [
            row.content + "\n",
            row.content.slice(0, -1),
            row.content.replace(/\d+/, "000000"),
            row.content.replace(/\$[^$]+\$/, ""),
          ])
            expect(() => f.solve(changed), changed).toThrow();
        }
        expect(seen.size).toBe(f.cases.length);
      });
      it("중간 계산의 숫자 등식도 다시 계산한다", () => {
        const faults: string[] = [];
        for (const row of f.cases) {
          let checked = 0;
          const work = [
            ...row.steps,
            ...row.methods.flatMap((m) => [m.full, m.partial, m.alternative]),
          ];
          for (const [, math] of work.join("\n").matchAll(/\$([^$\n]+)\$/g)) {
            const source = math
              .replace(/\\times/g, "*")
              .replace(/\\div/g, "/")
              .replace(/\\ne/g, "!")
              .replace(/\((-?\d+)\)\^2/g, (_, x) => String(Number(x) ** 2))
              .replace(/(\d+)\^\{?(\d+)\}?/g, (_, x, p) =>
                String(Number(x) ** Number(p)),
              )
              .replace(/\\frac\{([()\d-]+)\}\{([()\d-]+)\}/g, "(($1)/($2))")
              .replace(/\|([()\d+*\-/]+)\|/g, (_, v) =>
                String(Math.abs(evaluatePrintedExpression(v, {}))),
              );
            const parts = source.split(/([=<>!])/);
            // Mixed chains such as x=30-12=18 still contain a numerical
            // step that can be verified independently of the variable.
            const numeric = /^[\d()+*/.\-]+$/;
            for (let i = 1; i < parts.length; i += 2) {
              if (!numeric.test(parts[i - 1]) || !numeric.test(parts[i + 1]))
                continue;
              const x = evaluatePrintedExpression(parts[i - 1], {});
              const y = evaluatePrintedExpression(parts[i + 1], {});
              const op = parts[i];
              if (
                !(op === "="
                  ? Math.abs(x - y) < 1e-8
                  : op === ">"
                    ? x > y
                    : op === "<"
                      ? x < y
                      : x !== y)
              )
                faults.push(math);
              checked++;
            }
          }
          expect(checked, row.content).toBeGreaterThan(0);
        }
        expect(faults).toEqual([]);
      });
    });
});

describe("문자의 사용과 식의 값", () => {
  it("모든 순열에서 최대 정숫값과 동점을 찾고, 한 번씩 쓰는 조건과 정수 조건을 각각 뺀 반례를 확인한다", () => {
    const f = family("arrangements");
    const branches = new Set<string>();
    function check(cards: number[]) {
      const values = new Map<number, number[][]>();
      let unrestricted = -Infinity,
        repetition = -Infinity,
        total = 0;
      for (const c of cards)
        for (const d of cards) {
          if (c === d) continue;
          for (const b of cards)
            for (const a of cards) {
              const slots = [a, b, c, d];
              const value = a + b ** 2 / (c - d);
              if (Number.isInteger(value))
                repetition = Math.max(repetition, value);
              if (new Set(slots).size !== 4) continue;
              total++;
              unrestricted = Math.max(unrestricted, value);
              if (Number.isInteger(value))
                values.set(value, [...(values.get(value) ?? []), slots]);
            }
        }
      expect(total).toBe(24);
      const best = Math.max(...values.keys());
      const rows = values.get(best)!.sort(([a, b], [u, v]) => a - u || b - v);
      return { best, rows, unrestricted, repetition };
    }
    for (const row of f.cases) {
      const cards = nums(row.content).slice(0, 4);
      expect(row.parameters).toEqual({ cards });
      const { best, rows, unrestricted, repetition } = check(cards);
      expect(unrestricted).toBeGreaterThan(best);
      expect(repetition).toBeGreaterThan(best);
      expect(nums(row.answer)[0]).toBe(best);
      expect(groups(row.answer)).toEqual(rows);
      branches.add(row.branch);
      const enlarged = cards.map((n) => 10 * n);
      const different = check(enlarged);
      const changed = replaceNumbers(row.content, [...enlarged, 2]).replace(
        /\$를 한 번/,
        "$을 한 번",
      );
      const solved = f.solve(changed);
      expect(nums(solved)[0]).toBe(different.best);
      expect(groups(solved)).toEqual(different.rows);
      expect(() =>
        f.solve(replaceNumbers(row.content, [cards[1], ...cards.slice(1), 2])),
      ).toThrow();
      for (const phrase of ["한 번씩 ", "정수일 때, ", "최댓값과 "])
        expect(() => f.solve(row.content.replace(phrase, ""))).toThrow();
    }
    expect(branches.size).toBe(4);
  });
  it("입력 선택 전부를 따로 계산하여 순서 제한, 네 식, 각 대입 후보가 모두 필요함을 보인다", () => {
    const f = family("observations");
    const branches = new Set<string>();
    for (const row of f.cases) {
      const [text, inputs] = row.content.split("후보 ");
      const xs = nums(inputs);
      const lines = [...text.matchAll(/\$(-?)(\d*)x([+-]\d+)?\$/g)].map(
        ([, s, m, n]) => [(s ? -1 : 1) * Number(m || 1), Number(n ?? 0)],
      );
      expect(row.parameters).toEqual({ xs, lines });
      const functions = [
        (x: number) => x * x,
        ...lines.map(
          ([a, b]) =>
            (x: number) =>
              a * x + b,
        ),
      ];
      function select(
        available: number[],
        items: typeof functions,
        ordered = false,
      ) {
        const outputs: number[][] = [];
        function extend(prefix: number[], rest: number[]) {
          if (prefix.length) {
            const logs = items.map((calc) => {
              const result = prefix.map(calc);
              if (ordered) return result.join(",");
              const counts = new Map<number, number>();
              for (const n of result) counts.set(n, 1 + (counts.get(n) ?? 0));
              return JSON.stringify([...counts].sort(([x], [y]) => x - y));
            });
            if (new Set(logs).size === items.length) outputs.push(prefix);
          }
          rest.forEach((x, i) => extend([...prefix, x], rest.slice(i + 1)));
        }
        extend([], available);
        const size = Math.min(...outputs.map((o) => o.length));
        return outputs.filter((x) => x.length === size);
      }
      const chosen = select(xs, functions);
      expect(groups(row.answer)).toEqual(chosen);
      expect(nums(row.answer)[0]).toBe(chosen[0].length);
      expect(select(xs, functions, true)).not.toEqual(chosen);
      for (const calc of functions)
        expect(
          select(
            xs,
            functions.filter((g) => g !== calc),
          ),
        ).not.toEqual(chosen);
      for (const x of xs)
        expect(
          select(
            xs.filter((n) => n !== x),
            functions,
          ),
        ).not.toEqual(chosen);
      branches.add(row.branch);
      const duplicate = inputs.replace("$" + xs[0] + "$", "$" + xs[1] + "$");
      expect(() => f.solve(text + "후보 " + duplicate)).toThrow();
      expect(() =>
        f.solve(row.content.replace("작은 수부터", "대입한 순서대로")),
      ).toThrow();
      const next = [...xs.slice(0, -1), 10];
      const newChoice = select(next, functions);
      expect(newChoice).toEqual([[10]]);
      expect(f.solve(text + "후보 " + replaceNumbers(inputs, next))).toBe(
        "최소 $1$개, 가능한 선택은 $10$",
      );
    }
    expect(branches.size).toBe(3);
  });
});

describe("일차식의 뜻Ⅰ", () => {
  it("정수 대입으로 두 지수의 모든 후보와 남는 식까지 확인하고 각 수를 하나씩 바꾸어 다시 푼다", () => {
    const f = family("powers");
    function inspect([p, r, s, t]: number[]) {
      const linear: number[][] = [],
        constants: number[][] = [];
      // m or n greater than p would leave the first power alone at
      // highest degree. In this box a difference of degree at most 2p
      // vanishing at 2p+1 distinct integers is identically zero.
      for (let m = 1; m <= p; m++)
        for (let n = 1; n <= p; n++) {
          const value = (x: bigint) =>
            x ** BigInt(m + n) -
            x ** BigInt(p) +
            BigInt(m - r) * x ** BigInt(n) +
            BigInt(n - s) * x ** BigInt(m) +
            BigInt(m - t) * x +
            BigInt(n);
          const b = value(BigInt(0)),
            a = value(BigInt(1)) - b;
          let match = true;
          for (let x = 2; x <= 2 * p; x++)
            if (value(BigInt(x)) !== a * BigInt(x) + b) {
              match = false;
              break;
            }
          if (!match) continue;
          (Number(a) ? linear : constants).push([m, n, Number(a), Number(b)]);
        }
      return { linear, constants };
    }
    function parse(answer: string) {
      const actual = [
        ...answer.matchAll(/\$\((\d+),(\d+)\)\$일 때 \$(-?)(\d*)x\+(\d+)\$/g),
      ].map(([, m, n, sign, a, b]) => [
        Number(m),
        Number(n),
        (sign ? -1 : 1) * Number(a || 1),
        Number(b),
      ]);
      expect(actual).toHaveLength(groups(answer).length);
      return actual;
    }
    let excluded = 0;
    for (const row of f.cases) {
      const data = nums(row.content).map(Math.abs);
      const [p, r, s, t] = data;
      expect(row.parameters).toEqual({ p, r, s, t });
      const { linear, constants } = inspect(data);
      expect(parse(row.answer)).toEqual(linear);
      expect(linear.length + constants.length).toBe(2);
      if (constants.length) excluded++;
      for (let i = 0; i < data.length; i++) {
        const changed = data.map((v, j) => v + Number(i === j));
        const expected = inspect(changed).linear;
        expect(expected).not.toEqual(linear);
        const text = replaceNumbers(row.content, changed, /\d+/g);
        if (expected.length) expect(parse(f.solve(text))).toEqual(expected);
        else expect(() => f.solve(text)).toThrow();
      }
      expect(() => f.solve(row.content.replace("x^{m+n}", "x^m"))).toThrow();
      expect(() => f.solve(row.content.replace("자연수", "정수"))).toThrow();
    }
    expect(excluded).toBe(8);
  });
  it("합에서 역으로 얻은 새 수마다 모든 짝짓기를 검사하고 양쪽 순서와 일차항 조건의 반례를 검증한다", () => {
    const f = family("partners");
    function inspect(cards: number[], u: number, v: number, k: number) {
      const sum = cards.reduce((a, b) => a + b, 0);
      const accepted: number[][] = [],
        rejected: number[][] = [];
      for (const a of [...new Set([...cards, sum / 6])]) {
        if (!Number.isInteger(a)) continue;
        const z = 7 * a - sum;
        if (z <= 0 || cards.includes(z)) continue;
        const others = [...cards, z].filter((x) => x !== a);
        function pair(values: number[], bad: number[][]) {
          if (!values.length) {
            if (bad.length) {
              rejected.push([z, a, bad.length]);
            } else accepted.push([z, a]);
            return;
          }
          const [x, ...tail] = values;
          for (const y of tail) {
            if (x + y !== 2 * a) continue;
            const failed = [
              [x, y],
              [y, x],
            ].filter(([b, c]) => u * b + k === v * c);
            pair(
              tail.filter((q) => q !== y),
              [...bad, ...failed],
            );
          }
        }
        pair(others, []);
      }
      return { accepted: accepted.sort(([x], [y]) => x - y), rejected };
    }
    const branches = new Set<string>();
    for (const row of f.cases) {
      const cards = nums(row.content).slice(0, 6);
      const [term, first, second, last] = /\(([2-9]?)b-([2-9]?)c\+(\d+)\)/.exec(
        row.content,
      )!;
      const [u, v, k] = [Number(first || 1), Number(second || 1), Number(last)];
      expect(row.parameters).toEqual({ cards, u, v, k });
      const { accepted, rejected } = inspect(cards, u, v, k);
      expect(groups(row.answer)).toEqual(accepted);
      expect(rejected.length).toBeGreaterThan(0);
      for (const [z, a, count] of rejected) {
        expect(count).toBe(1);
        expect(row.steps.some((s) => s.includes(`$(z,a)=(${z},${a})$`))).toBe(
          true,
        );
      }
      branches.add(row.branch);
      for (const [i, j, h] of [
        [u + 1, v, k],
        [u, v + 1, k],
        [u, v, k + 1],
      ]) {
        const reference = inspect(cards, i, j, h).accepted;
        expect(reference).not.toEqual(accepted);
        const changed = row.content.replace(
          term,
          `(${i === 1 ? "" : i}b-${j === 1 ? "" : j}c+${h})`,
        );
        if (reference.length)
          expect(groups(f.solve(changed))).toEqual(reference);
        else expect(() => f.solve(changed)).toThrow();
      }
      for (const x of cards) {
        const changed = cards.map((y) => (y === x ? x + 50 : y));
        expect(inspect(changed, u, v, k).accepted).not.toEqual(accepted);
      }
      expect(() =>
        f.solve(row.content.replace(`$${cards[1]}$`, `$${cards[0]}$`)),
      ).toThrow();
      expect(() =>
        f.solve(row.content.replace("준호가 어느 수를 골라도 ", "")),
      ).toThrow();
      expect(() => f.solve(row.content.replace("x^2", "x"))).toThrow();
    }
    expect(branches.size).toBe(6);
  });
});

describe("등식의 성질", () => {
  it("절댓값의 두 부호를 모두 풀고 자연수, 최솟값, 동점 조건을 따로 검산한다", () => {
    const f = family("folds");
    for (const row of f.cases) {
      const [factor, offset, subtract, absolute] = nums(row.content).map(
        Math.abs,
      );
      expect(row.parameters).toEqual({ factor, offset, subtract, absolute });
      const both = [subtract + absolute, subtract - absolute];
      const all = both
        .flatMap((value) => [offset - value / factor, offset + value / factor])
        .sort((a, b) => a - b);
      expect(all.every(Number.isInteger)).toBe(true);
      expect(all[0]).toBeLessThanOrEqual(0);
      const [a, b, c] = all.slice(1);
      expect(nums(row.answer.split("차가")[0])).toEqual([a, b, c]);
      expect(groups(row.answer)).toEqual(
        [
          [a, b],
          [b, c],
        ].filter(([x, y]) => y - x === Math.min(b - a, c - b)),
      );
      for (const sign of [1, -1])
        expect(
          [a, b, c].some(
            (x) => factor * Math.abs(x - offset) - subtract === sign * absolute,
          ),
        ).toBe(true);
      // A larger outside multiplier invalidates the rightmost root,
      // even without assuming the new problem has three solutions.
      expect(Math.abs((factor + 1) * Math.abs(c - offset) - subtract)).not.toBe(
        absolute,
      );
      for (const changed of [
        [factor, offset + 1, subtract, absolute],
        [factor, offset, subtract + factor, absolute],
        [factor, offset, subtract, absolute + factor],
      ])
        expect(f.solve(replaceNumbers(row.content, changed, /\d+/g))).not.toBe(
          row.answer,
        );
      expect(() =>
        f.solve(replaceNumbers(row.content, [5, offset, 2, 1], /\d+/g)),
      ).toThrow();
    }
  });

  it("나눌 수 없는 모든 경우를 확인하고 어느 한 등식을 지워도 추가 조건의 목록이 바뀐다", () => {
    const f = family("links");
    for (const row of f.cases) {
      const letters = row.content.split("$")[3].split(",");
      const links = [
        ...row.content.matchAll(/([a-f])\(k-(\d)\)=([a-f])\(k-\d\)/g),
      ].map(([, a, k, b]) => [a, b, Number(k)] as const);
      expect(row.parameters).toEqual({ links });
      const printed = [...row.answer.matchAll(/\$([a-f])=([a-f])\$/g)].map(
        ([, a, b]) => a + b,
      );
      const tests = new Set([0, ...links.map(([, , k]) => k)]);
      function accepted(active: typeof links) {
        return letters
          .flatMap((x, i) => letters.slice(i + 1).map((y) => x + y))
          .filter(([x, y]) =>
            [...tests].every((k) => {
              const same = (a: string, b: string) =>
                a === b ||
                (a === x && b === y) ||
                (a === y && b === x) ||
                active.some(
                  ([p, q, t]) =>
                    k !== t && ((p === a && q === b) || (p === b && q === a)),
                );
              const linked = letters.map((a) => letters.map((b) => same(a, b)));
              for (let i = 0; i < letters.length; i++)
                for (const left of linked)
                  if (left[i])
                    for (let j = 0; j < letters.length; j++)
                      if (linked[i][j]) left[j] = true;
              return linked[0].every(Boolean);
            }),
          );
      }
      expect(accepted(links)).toEqual(printed);
      for (let i = 0; i < links.length; i++) {
        const omit = links.filter((_, j) => i !== j);
        expect(accepted(omit), row.content).not.toEqual(printed);
      }
      expect(() =>
        f.solve(row.content.replace(/=\w\(k-\d\)/, "=a(k-9)")),
      ).toThrow();
    }
  });
});

describe("일차방정식의 풀이", () => {
  it("각 분수식의 실제 값으로 평균에서의 일치와 유일성을 따로 확인한다", () => {
    const f = family("mean");
    const answers = new Set<string>();
    for (const row of f.cases) {
      const [p, a, q, b, r, c, s, d] = nums(row.content);
      expect(row.parameters).toEqual({ a, p, b, q, c, r, d, s });
      const root = (u: number, m: number, v: number, n: number) => {
        const hits = [];
        for (let x = -100; x <= 100; x++)
          if ((x + u) * n === (x + v) * m) hits.push(x);
        expect(hits).toHaveLength(1);
        return hits[0];
      };
      const middle = (root(p, a, q, b) + root(r, c, s, d)) / 2;
      const [average, k] = nums(row.answer);
      expect(average).toBe(middle);
      const all = row.answer.includes("모든 자연수");
      function delta(x: number, weight: number) {
        const lhs = (x + p) * b * c * d * weight + (x + r) * a * b * d;
        const rhs = (x + q) * a * c * d * weight + (x + s) * a * b * c;
        return lhs - rhs;
      }
      // Resolution at two inputs distinguishes an identity from a
      // linear equation, even when they coincide at the intended root.
      const got: number[] = [];
      const claimed: number[] = [];
      for (let n = 1; n <= 100; n++) {
        if (delta(middle, n) === 0 && delta(middle + 1, n) !== 0) got.push(n);
        if (all ? n !== k : n === k) claimed.push(n);
      }
      expect(got).toEqual(claimed);
      answers.add(row.branch);
      for (const change of [
        [p + 1, a, q, b, r, c, s, d],
        [p, a, q, b, r, c, s + 1, d],
      ])
        expect(f.solve(replaceNumbers(row.content, change))).not.toBe(
          row.answer,
        );
      expect(() =>
        f.solve(replaceNumbers(row.content, [p, a, q, a, r, c, s, d])),
      ).toThrow();
    }
    expect(answers.size).toBe(5);
  });

  it("세 간격에서 나올 수 있는 분자와 분모 전체를 순회하고 가운데 간격을 빼면 생기는 반례를 찾는다", () => {
    const f = family("gaps");
    for (const row of f.cases) {
      const head = row.content.split("에 같은 수")[0];
      const cards = [...head.matchAll(/\$(-?)(\d*)x([+-]\d+)?\$/g)].map(
        ([, s, m, n]) => [(s ? -1 : 1) * Number(m || 1), Number(n ?? 0)],
      );
      const k = Number(/\$1:(\d):1\$/.exec(row.content)![1]);
      expect(row.parameters).toEqual({ terms: cards, k });
      const gaps = (values: number[]) => {
        const [a, b, c, d] = values.sort((x, y) => x - y);
        return [b - a, c - b, d - c];
      };
      const [u, v, w] = gaps(cards.map(([m]) => m));
      expect(u === w && k * u === v).toBe(false);
      // At least one of (second gap) - k*(first gap) and (third gap)
      // - (first gap) has a nonzero slope. Each coefficient and constant
      // is bounded by 2*(k+1) times the largest printed magnitude.
      const size = (i: number) =>
        (2 * k + 2) * Math.max(...cards.map((c) => Math.abs(c[i])));
      const actual = new Set<string>();
      let counter = false;
      const top = size(1);
      for (let d = 1; d <= size(0); d++)
        for (let n = -top; n <= top; n++) {
          const [g, h, j] = gaps(cards.map(([m, r]) => m * n + r * d));
          if (!g || !h || j !== g) continue;
          if (h === k * g) actual.add(JSON.stringify([n / d, g / d]));
          else counter = true;
        }
      expect(
        groups(row.answer)
          .map((p) => JSON.stringify(p))
          .sort(),
      ).toEqual([...actual].sort());
      expect(counter).toBe(true);
      // Changing just one constant cannot preserve both the same x
      // and the same gap. Test every printed expression separately.
      for (const [x, g] of groups(row.answer))
        for (let i = 0; i < cards.length; i++) {
          const altered = cards.map(([m, n], j) => m * x + n + Number(i === j));
          expect(gaps(altered)).not.toEqual([g, k * g, g]);
        }
      expect(() =>
        f.solve(row.content.replace(/\$1:\d:1\$/, "$1:0:1$")),
      ).toThrow();
      // Translating the four inputs one unit shifts every answer without
      // changing its first gap, including when one sum identity remains.
      const shifted = head.replace(
        /\$(-?)(\d*)x([+-]\d+)?\$/g,
        (_, sign, m, n) => {
          const next = Number(n ?? 0) + (sign ? -1 : 1) * Number(m || 1);
          return `$${sign}${m}x${next > 0 ? "+" : ""}${next || ""}$`;
        },
      );
      expect(groups(f.solve(row.content.replace(head, () => shifted)))).toEqual(
        groups(row.answer).map(([x, d]) => [x - 1, d]),
      );
    }
  });
});

describe("해의 응용", () => {
  it("해에서 거꾸로 만든 모든 우변을 모아 기록한 개수와 합을 각각 뺀 경우를 대조한다", () => {
    const f = family("recorded-roots");
    for (const row of f.cases) {
      const [, last, m, count, sum] = nums(row.content);
      expect(row.parameters).toEqual({ m, last, count, sum });
      const right = new Map<number, number[]>();
      for (let a = 1; a <= last; a++)
        for (let x = 1; m * x <= m * sum + last - a; x++) {
          const b = m * x + a;
          right.set(b, [...(right.get(b) ?? []), x]);
        }
      const expected: number[] = [];
      let differentCount = false,
        differentSum = false;
      for (const [b, xs] of right) {
        const matchesSum = xs.reduce((x, y) => x + y) === sum;
        if (xs.length !== count) {
          if (matchesSum) differentCount = true;
        } else if (!matchesSum) differentSum = true;
        else expected.push(b);
      }
      expect([differentCount, differentSum]).toEqual([true, true]);
      expect(nums(row.answer)).toEqual(expected.sort((a, b) => a - b));
      const mutate = (q: number, s: number) =>
        replaceNumbers(row.content, [1, last, m, q, s]);
      expect(f.solve(mutate(count, sum + count))).not.toBe(row.answer);
      // In a full count*m range every residue has count representatives.
      // Each authored instance clips one end of this full list.
      const full = f.solve(
        replaceNumbers(row.content, [1, m * count, m, count, sum]),
      );
      expect(full).not.toBe(row.answer);
      expect(nums(full)).toHaveLength(m);
      expect(() => f.solve(mutate(count, 1))).toThrow();
    }
    expect(f.solve(replaceNumbers(f.cases[0].content, [1, 8, 4, 2, 13]))).toBe(
      "$29$, $30$, $31$, $32$",
    );
  });

  it("항등식이 되는 쌍마다 나머지 등식의 정수 해를 조사하고 한 식만 지워도 판정이 바뀐다", () => {
    const f = family("cover");
    for (const row of f.cases) {
      const [u, p, k, v, q, l, w, r] = nums(row.content);
      expect(row.parameters).toEqual({
        rules: [
          [u, p],
          [v, q],
          [w, r],
        ],
      });
      const rules = [
        [u, p, 1],
        [v, q, k],
        [w, r, l],
      ];
      function outcomes(equations: number[][]) {
        const found: string[] = [];
        for (const [a, n, h] of equations) {
          if (n % h) continue;
          const b = n / h;
          const roots = new Set<number>();
          let identities = 0;
          for (const [s, t, g] of equations) {
            if (a === s) {
              if (g * b === t) identities++;
            } else {
              const x = (t - g * b) / (a - s);
              if (Number.isInteger(x)) roots.add(x);
            }
          }
          if (identities !== 1 || [...roots].some((x) => x > 0)) continue;
          found.push(
            JSON.stringify([a, b, ...[...roots].sort((a, b) => a - b)]),
          );
        }
        return found.sort();
      }
      const expected = outcomes(rules);
      const answers = row.answer
        .split(/, (?=\$\()/)
        .map((part) => JSON.stringify(nums(part)))
        .sort();
      expect(answers).toEqual(expected);
      for (let i = 0; i < 3; i++)
        expect(
          outcomes(rules.filter((_, j) => j !== i)),
          row.content,
        ).not.toEqual(expected);
      expect(() =>
        f.solve(replaceNumbers(row.content, [4, 1, 2, 4, 2, 3, 4, 3])),
      ).toThrow();
    }
    const extra = replaceNumbers(f.cases[0].content, [4, 2, 2, 6, 12, 3, 8, 6]);
    // At (6,6) the third equality also holds at x=6, excluding that pair.
    expect(f.solve(extra)).toBe("$(4,2)$일 때 $x=-4,0$");
  });
});

describe("나이", () => {
  it("합을 기록한 해와 배수를 기록한 해를 구별하고 각 단서가 없는 반례를 확인한다", () => {
    const f = family("birthdays");
    for (const row of f.cases) {
      const [near, far, multiple, h] = nums(row.content);
      const offset = row.content.includes("많았다") ? h : -h;
      expect(row.parameters).toEqual({ near, far, multiple, offset });
      const expected: number[][] = [];
      let sumOnly = false,
        ratioOnly = false;
      for (let youngest = 0; youngest <= far + h; youngest++)
        for (let gap = 1; gap <= 4 * (2 * far + h); gap++) {
          const y = youngest + far,
            o = y + gap;
          for (const [a, b] of [
            [far, near],
            [near, far],
          ]) {
            const sum = o - a + y - a === o + offset;
            const ratio = o - b === multiple * (y - b);
            if (sum && ratio) expected.push([y, o]);
            if (sum && !ratio) sumOnly = true;
            if (!sum && ratio) ratioOnly = true;
          }
        }
      expect(groups(row.answer)).toEqual(expected);
      expect(sumOnly && ratioOnly).toBe(true);
      const twist = row.content.replace(
        /많았다|적었다/,
        offset > 0 ? "적었다" : "많았다",
      );
      expect(f.solve(twist)).not.toBe(row.answer);
      for (const changed of [
        [near - 1, far, multiple, h],
        [near, far + 1, multiple, h],
        [near, far, multiple + 1, h],
      ])
        expect(f.solve(replaceNumbers(row.content, changed))).not.toBe(
          row.answer,
        );
      expect(() =>
        f.solve(replaceNumbers(row.content, [near, near, multiple, h])),
      ).toThrow();
    }
  });
  it("겹친 나이의 위치를 가정하지 않고 사진을 복원한다. 다섯 종류, 배수, 경과 연수와 합이 각각 필요하다", () => {
    const f = family("album");
    for (const row of f.cases) {
      const [years, ratio, sum] = nums(row.content);
      expect(row.parameters).toEqual({ ratio, years, sum });
      const expected: number[][] = [];
      let otherCount = false,
        otherRatio = false,
        otherYears = false,
        otherSum = false;
      function photo(a: number, b: number, c: number, d: number) {
        const set = new Set([a, b, c, a + d, b + d, c + d]);
        const matches = [...set].reduce((p, n) => p + n) === sum;
        if (c !== a * ratio) {
          if (set.size === 5 && matches) otherRatio = true;
        } else if (d !== years) {
          if (set.size === 5 && matches) otherYears = true;
        } else if (set.size !== 5) {
          if (matches) otherCount = true;
        } else if (matches) expected.push([a, b, c]);
        else otherSum = true;
      }
      for (let a = 1; a * ratio < sum; a++)
        for (let b = a + 1; b < ratio * a && a + b + ratio * a <= sum; b++) {
          photo(a, b, a * ratio, years);
          for (let d = 1; !otherYears && d <= 30; d++)
            if (d !== years) photo(a, b, a * ratio, d);
        }
      for (let a = 1; !otherRatio && a < sum / 3; a++)
        for (let b = a + 1; !otherRatio && b < sum / 2; b++)
          for (let c = b + 1; !otherRatio && a + b + c <= sum; c++)
            if (c !== ratio * a) photo(a, b, c, years);
      expect(groups(row.answer)).toEqual(expected);
      expect(
        [otherCount, otherRatio, otherYears, otherSum],
        row.content,
      ).toEqual([true, true, true, true]);
      expect(() =>
        f.solve(replaceNumbers(row.content, [years, ratio, 10])),
      ).toThrow();
    }
  });
});

describe("증가와 감소, 판매 가격과 이익", () => {
  it("증가한 인원과 감소한 인원을 각각 복원해 올해의 정수 조건을 빠뜨린 반례도 찾는다", () => {
    const f = family("festivals");
    const kinds = new Set<string>();
    for (const row of f.cases) {
      const [total, up, down, factor] = nums(row.content);
      expect(row.parameters).toEqual({ total, up, down, factor });
      const expected: number[][] = [];
      let nonintegral = false;
      for (let a = 1; a < total; a++) {
        const b = total - a;
        const spring = (100 + up) * a,
          autumn = (100 - down) * b;
        if (Math.abs(spring - autumn) !== 100 * factor * Math.abs(a - b))
          continue;
        if (spring % 100 || autumn % 100) {
          nonintegral = true;
          continue;
        }
        expect(spring).toBeGreaterThan(autumn);
        expected.push([a, b]);
      }
      expect(groups(row.answer)).toEqual(expected);
      expect(row.steps.some((s) => s.includes("소수 부분"))).toBe(nonintegral);
      kinds.add(row.branch);
      // A different original total keeps the percentages and the gap ratio.
      expect(
        groups(
          f.solve(replaceNumbers(row.content, [total * 2, up, down, factor])),
        ),
      ).toEqual(
        expect.arrayContaining(expected.map(([x, y]) => [2 * x, 2 * y])),
      );
      // Vary only one printed condition. In each case there must be
      // another *valid* solution, with whole counts in both years.
      for (const index of [1, 2, 3]) {
        const data = [total, up, down, factor];
        let witness = false;
        for (let v = index === 3 ? 2 : 1; v <= (index === 3 ? 9 : 99); v++) {
          if (v === data[index]) continue;
          const changed = data.map((n, i) => (i === index ? v : n));
          const [, p, q, k] = changed;
          const choices: number[][] = [];
          for (let x = 1; x < total; x++) {
            const y = total - x;
            if ((x * p) % 100 || (y * q) % 100) continue;
            const first = x + (x * p) / 100,
              second = y - (y * q) / 100;
            if (Math.abs(first - second) === k * Math.abs(x - y))
              choices.push([x, y]);
          }
          if (!choices.length) continue;
          expect(choices).not.toEqual(expected);
          expect(groups(f.solve(replaceNumbers(row.content, changed)))).toEqual(
            choices,
          );
          witness = true;
          break;
        }
        expect(witness).toBe(true);
      }
      expect(() =>
        f.solve(replaceNumbers(row.content, [total, 1, 1, 9])),
      ).toThrow();
    }
    expect(kinds.size).toBe(4);
  });
  it("두 손님의 양의 구매량을 전수 조합해 최솟값과 합산 결제 단서가 없을 때의 반례를 확인한다", () => {
    const f = family("purchases");
    for (const row of f.cases) {
      const [cost, price, size, discount, profit] = nums(row.content);
      const cheaper = row.content.includes("줄어든다");
      expect(row.parameters).toEqual({
        cost,
        price,
        discount,
        size,
        profit,
        cheaper,
      });
      const gain = price - cost,
        cut = (price * discount) / 100,
        per = gain * size - cut;
      expect(per).toBeGreaterThan(0);
      // Per receipt, every full group earns per and every spare earns gain.
      const max = (Math.floor(profit / per) + 1) * size - 1;
      const results = [new Map<number, number>(), new Map<number, number>()];
      for (let i = 1; i <= max; i++)
        for (let j = i; j <= max; j++) {
          const paid =
            (i + j) * price -
            (Math.floor(i / size) + Math.floor(j / size)) * cut;
          if (paid - cost * (i + j) !== profit) continue;
          const merged = (i + j) * price - Math.floor((i + j) / size) * cut;
          const out = results[Number(merged < paid)];
          out.set(i + j, Math.min(j - i, out.get(i + j) ?? Infinity));
        }
      const actual = [...results[Number(cheaper)]].sort(([x], [y]) => x - y);
      const other = [...results[Number(!cheaper)]].sort(([x], [y]) => x - y);
      expect(groups(row.answer)).toEqual(actual);
      expect(actual.length).toBeGreaterThanOrEqual(2);
      expect(actual.some(([, d]) => d > 1)).toBe(true);
      const changed = row.content.replace(
        /줄어든다|그대로이다/,
        cheaper ? "그대로이다" : "줄어든다",
      );
      expect(groups(f.solve(changed))).toEqual(other);
      expect(other.length).toBeGreaterThan(0);
      expect(other).not.toEqual(actual);
      // Recover one altered input at a time from small pairs of
      // purchases with a total not in the original answer.
      const witnessed = new Set<number>();
      const original = [cost, price, size, discount, profit];
      for (let i = 1; i <= 30 && witnessed.size < 5; i++)
        for (let j = i; j <= 30; j++) {
          const n = i + j;
          if (actual.some(([total]) => total === n)) continue;
          for (const group of [3, 4, 5]) {
            const blocks = Math.floor(i / group) + Math.floor(j / group);
            if (Math.floor(n / group) > blocks !== cheaper) continue;
            const guesses = [
              price - (profit + cut * blocks) / n,
              (100 * (profit + cost * n)) / (100 * n - discount * blocks),
              group,
              blocks ? (100 * (n * gain - profit)) / (price * blocks) : 0,
              n * gain - cut * blocks,
            ];
            for (const [index, value] of guesses.entries()) {
              if (
                witnessed.has(index) ||
                value === original[index] ||
                !Number.isInteger(value)
              )
                continue;
              const data = original.map((q, k) => (k === index ? value : q));
              const [c, p, s, r, t] = data;
              if (
                s !== group ||
                c < 100 ||
                p <= c ||
                p > 9999 ||
                r < 1 ||
                r > 99 ||
                (p * r) % 100 ||
                t < 10 ||
                t > 9999
              )
                continue;
              const saved = (p * r) / 100;
              if (s * (p - c) <= saved || n * (p - c) - blocks * saved !== t)
                continue;
              const answers = groups(
                f.solve(replaceNumbers(row.content, data)),
              );
              expect(
                answers.some(([total, d]) => total === n && d <= j - i),
              ).toBe(true);
              witnessed.add(index);
            }
          }
        }
      expect(witnessed.size, row.content).toBe(5);
      expect(() =>
        f.solve(
          replaceNumbers(row.content, [price, price, size, discount, profit]),
        ),
      ).toThrow();
      expect(() =>
        f.solve(
          replaceNumbers(row.content, [
            cost,
            price,
            size,
            discount,
            profit + 1,
          ]),
        ),
      ).toThrow();
    }
  });
});

describe("거리와 시간", () => {
  it("방향을 바꾸는 순간을 한 번만 포함해 트랙의 만남 위치를 추적한다", () => {
    const f = family("track");
    const situations = new Set<string>();
    for (const row of f.cases) {
      const [lap, min, ji, turn] = nums(row.content);
      expect(row.parameters).toEqual({ lap, min, ji, turn });
      const [time, pos] = nums(row.answer);
      let p = 0,
        q = 0,
        meet = 0;
      const tick = (min + ji) * Math.abs(min - ji);
      for (let moment = 1; moment <= time * tick; moment++) {
        p = (p + min) % (lap * tick);
        q =
          (q + (moment <= turn * tick ? -ji : ji) + lap * tick) % (lap * tick);
        if (p === q) meet++;
      }
      expect([p, q, meet]).toEqual([pos * tick, pos * tick, 2]);
      situations.add(
        [Math.sign(min - ji), Math.sign((min + ji) * turn - lap)].join(","),
      );
      expect(time * (min + ji)).not.toBe(2 * lap);
      for (const changed of [
        [lap + 1, min, ji, turn],
        [lap, min + 1, ji, turn],
        [lap, min, ji + 1, turn],
        [lap, min, ji, turn + 1],
      ])
        expect(f.solve(replaceNumbers(row.content, changed))).not.toBe(
          row.answer,
        );
      expect(() =>
        f.solve(replaceNumbers(row.content, [lap, 50, 50, 1])),
      ).toThrow();
    }
    expect(situations.size).toBe(6);
  });
  it("두 사람의 구간별 위치를 직접 교차시켜 두 번째 만남과 휴식 경계를 확인한다", () => {
    const f = family("return");
    const branches = new Set<string>();
    for (const row of f.cases) {
      const [fast, slow, rest, interval] = nums(row.content);
      expect(row.parameters).toEqual({ fast, slow, rest, interval });
      const [length, place] = nums(row.answer);
      const arrive = length / fast,
        leave = arrive + rest,
        turn = length / slow;
      const points = [
        0,
        arrive,
        leave,
        turn,
        Math.min(2 * turn, leave + arrive),
      ].sort((a, b) => a - b);
      const a = (t: number) =>
        t <= arrive ? length - fast * t : t <= leave ? 0 : (t - leave) * fast;
      const b = (t: number) => (t <= turn ? slow * t : 2 * length - slow * t);
      const contacts = new Set<number>();
      for (const [i, end] of points.entries()) {
        if (!i || end > Math.min(2 * turn, leave + arrive)) continue;
        const start = points[i - 1],
          x = a(start) - b(start),
          y = a(end) - b(end);
        if (x * y > 0 || x === y) continue;
        contacts.add(
          Number((start + ((end - start) * x) / (x - y)).toFixed(8)),
        );
      }
      const [first, second] = [...contacts];
      expect(second - first).toBeCloseTo(interval);
      expect(a(second)).toBeCloseTo(place);
      expect(b(second)).toBeCloseTo(place);
      branches.add(row.branch);
      for (const changed of [
        [fast, slow, rest, interval + 1],
        [fast, slow + 1, rest, interval],
        [fast + 1, slow, rest, interval],
        [fast, slow, rest === 1 ? 12 : 1, interval],
      ])
        expect(
          f.solve(replaceNumbers(row.content, changed)),
          row.content,
        ).not.toBe(row.answer);
      expect(() =>
        f.solve(replaceNumbers(row.content, [slow, slow, rest, interval])),
      ).toThrow();
    }
    expect(branches.size).toBe(5);
  });
});
