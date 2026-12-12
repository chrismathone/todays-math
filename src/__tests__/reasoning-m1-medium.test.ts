import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m1MediumAnchors,
  m1MediumFamilies,
} from "@/lib/examStudy/families/reasoning/m1Medium";

function byId(name: string) {
  const family = m1MediumFamilies.find((f) => f.id === `reasoning-m1-${name}`);
  if (!family) throw Error(`유형 누락 ${name}`);
  return family;
}

const numbers = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
function replaceNumbers(text: string, values: readonly number[]) {
  let index = 0;
  const result = text.replace(/\d+/g, () => String(values[index++]));
  if (index !== values.length) throw Error("지면에 있는 수의 개수가 다릅니다.");
  return result;
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

const terms: Record<string, string> = {
  "m1-01-05-c3": "최소공배수의 활용",
  "m1-01-05-c6": "최대공약수 $G$로 두 수와 최소공배수 나타내기",
  "m1-08-03-c3": "도수",
  "m1-08-03-c6": "이상과 미만",
  "m1-08-03-c7": "도수분포표의 특징",
};

describe("중1 심화중의 교재 연결과 지면", () => {
  it("중1 개념 은행과 교재의 같은 소단원에 있는 핵심 개념만 연결한다", () => {
    const bank = JSON.parse(readFileSync("data/concept-blank/m1.json", "utf8"))
      .concepts as { id: string; section: string; term: string }[];
    const lessons = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m1.json", "utf8"),
    ) as { sectionKey: string; title: string; conceptIds: string[] }[];
    const ids = m1MediumFamilies.map((f) => f.id);
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(Object.keys(m1MediumAnchors).sort()).toEqual([...ids].sort());
    expect(new Set(Object.values(m1MediumAnchors).flat())).toEqual(
      new Set(Object.keys(terms)),
    );
    for (const f of m1MediumFamilies) {
      expect(f.id).toMatch(/^reasoning-m1-[a-z0-9-]+$/);
      expect(f).toMatchObject({ grade: "중1", difficulty: "심화중" });
      const references = m1MediumAnchors[f.id];
      expect(references.length).toBeGreaterThan(0);
      expect(references.length).toBeLessThanOrEqual(2);
      expect(new Set(references).size).toBe(references.length);
      const lesson = lessons.find((s) => s.title === f.section)!;
      for (const id of references) {
        expect(lesson.conceptIds).toContain(id);
        expect(bank.find((c) => c.id === id)).toMatchObject({
          section: lesson.sectionKey,
          term: terms[id],
        });
      }
    }
  });

  for (const family of m1MediumFamilies) {
    describe(family.title, () => {
      const { cases } = family;
      it("조건·발문·채점이 모두 다르고 같은 결론이나 갈래가 순환 경계에서도 이어지지 않는다", () => {
        expect(cases.length).toBeGreaterThanOrEqual(12);
        for (const key of ["parameters", "content", "methods"] as const)
          expect(
            new Set(cases.map((c) => JSON.stringify(c[key]))).size,
            key,
          ).toBe(cases.length);
        const compiled = createReasoningFamily(family);
        const cycle = cases.map((_, i) => {
          const draft = compiled.generate(0, i);
          const row = cases.find((c) => c.content === draft.content)!;
          expect(draft.parameters).toEqual(row.parameters);
          expect(compiled.verify(draft).errors, draft.content).toEqual([]);
          expect(draft.rubric?.totalPoints).toBe(2 * row.methods.length + 1);
          for (const change of [
            { answer: row.answer + "." },
            { content: draft.content.slice(0, -1) },
            { solution: draft.solution.replace(row.steps[1], "") },
            { parameters: { ...row.parameters, seed: i } },
            { rubric: undefined },
            { figureSpec: {} },
          ])
            expect(compiled.verify({ ...draft, ...change }).valid).toBe(false);
          return row;
        });
        for (const key of ["answer", "branch"] as const) {
          const frequencies = new Map<string, number>();
          for (const [i, row] of cycle.entries()) {
            expect(row[key]).not.toEqual(cycle[(i + 1) % cycle.length][key]);
            frequencies.set(row[key], (frequencies.get(row[key]) ?? 0) + 1);
          }
          expect(Math.max(...frequencies.values())).toBeLessThanOrEqual(
            cases.length / 2,
          );
        }
      });

      it("풀이, 다른 방법, 부분점수, 오답을 포함해 원문만으로 교정과 엄격한 KaTeX 검사를 통과한다", () => {
        const formulas = new Set<string>();
        for (const row of cases) {
          expect(family.solve(row.content), row.content).toBe(row.answer);
          expect(proofreadReasoningCase(family, row).changes).toEqual([]);
          expect(row.branch).toMatch(/[가-힣]/);
          expect(row.content).toMatch(/설명하시오\.$/);
          expect(row.steps.length).toBeGreaterThanOrEqual(5);
          expect(row.steps.at(-1)).toContain(row.answer);
          expect(row.steps.every((s) => s.endsWith("다."))).toBe(true);
          expect(row.steps.join("\n")).not.toMatch(
            /[?？]|하시오|봅시다|이에요|입니다|까요|보자\.|단계|^[①-⑳]/m,
          );
          expect(row.methods.length).toBeGreaterThanOrEqual(2);
          for (const mark of row.methods) {
            expect(new Set(Object.values(mark)).size).toBe(4);
            for (const line of Object.values(mark))
              expect(line.length).toBeGreaterThan(10);
          }
          const all = [
            family.insight,
            row.content,
            row.answer,
            ...row.steps,
            ...row.methods.flatMap((m) => Object.values(m)),
          ].join("\n");
          expect(all).not.toMatch(
            /\$\$|undefined|NaN|Infinity|좌표평면|피타고라스|이차함수|이차방정식|연립방정식|삼각비|벡터/,
          );
          expect(bareNumbers(all)).toEqual([]);
          expect(josaFaults(all)).toEqual([]);
          expect(
            all.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
              formulas.add(tex);
              return "";
            }),
          ).not.toContain("$");
        }
        for (const tex of formulas)
          katex.renderToString(tex, {
            strict: "error",
            throwOnError: true,
            trust: false,
          });
      });

      it("모든 글자를 하나씩 바꾼 발문, 빠진 조건, 다른 그림을 거절한다", () => {
        for (const { content } of cases) {
          for (let i = 0; i < content.length; i++) {
            const bad = content.slice(0, i) + "※" + content.slice(i + 1);
            try {
              family.solve(bad);
            } catch {
              continue;
            }
            throw Error(`훼손한 발문을 허용했습니다. ${bad}`);
          }
          for (const text of [
            content.slice(1),
            content + " 단, 한 가지만 구한다.",
            content + "\n",
            content.replace(/\d+/, "0007"),
            content.replace(/\d+/, "99999999999"),
          ])
            expect(() => family.solve(text)).toThrow();
          expect(() => family.solve(content, { version: 1 })).toThrow();
        }
      });
    });
  }
});

/** A parser failure is not a witness. Vary just one datum on the page and
 * demand a different, still solvable problem for every independent input. */
function changesAnswer(
  family: ReturnType<typeof byId>,
  text: string,
  index: number,
  max = 99,
) {
  const expected = family.solve(text);
  const raw = numbers(text);
  for (let v = 1; v <= max; v++) {
    if (v === raw[index]) continue;
    const changed = raw.slice();
    changed[index] = v;
    try {
      if (family.solve(replaceNumbers(text, changed)) !== expected) return true;
    } catch {
      continue;
    }
  }
  return false;
}

describe("두 줄의 끝과 이음매", () => {
  const f = byId("joint-pins");
  it("두 줄의 위치 집합으로 모든 가능한 길이를 세고 핀 사용 조건을 하나씩 바꾼다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [top, bottom, pins] = numbers(content);
      const rule = content.includes("어느 한 줄")
        ? "한 줄만"
        : content.includes("하나만 꽂는다")
          ? "한 곳에 하나"
          : content.includes("윗줄에 이음매")
            ? "윗줄만"
            : "줄마다";
      const bound = content.includes("정확히")
        ? "정확히"
        : content.includes("이하")
          ? "이하"
          : "이상";
      profiles.add(`${bound} ${rule}`);
      expect(parameters).toEqual({ top, bottom, pins, rule, bound });
      const [length, shared] = numbers(answer);
      const period = (top * bottom) / gcd(top, bottom);
      expect(length % period).toBe(0);
      const feasible: number[] = [];
      for (let len = period; len <= length + period; len += period) {
        const high = Array.from(
          { length: len / top - 1 },
          (_, i) => (i + 1) * top,
        );
        const low = Array.from(
          { length: len / bottom - 1 },
          (_, i) => (i + 1) * bottom,
        );
        const all = [...high, ...low];
        const both = high.filter((x) => low.includes(x));
        if (len === length) expect(both.length).toBe(shared);
        const used =
          rule === "한 줄만"
            ? all.filter((x) => !both.includes(x)).length
            : rule === "윗줄만"
              ? high.filter((x) => !both.includes(x)).length
              : rule === "줄마다"
                ? all.length
                : new Set(all).size;
        if (
          bound === "정확히"
            ? used === pins
            : bound === "이하"
              ? used <= pins
              : used >= pins
        )
          feasible.push(len);
        if (len === length && bound !== "정확히") expect(used).not.toBe(pins);
      }
      if (bound === "정확히") expect(feasible).toEqual([length]);
      else
        expect(bound === "이하" ? feasible.at(-1) : feasible[0]).toBe(length);
      for (const i of [0, 1, 2])
        expect(changesAnswer(f, content, i), content + " / " + i).toBe(true);
    }
    expect(profiles.size).toBe(12);
  });
  it("목록 밖의 정확한 핀 수를 다시 풀고 구간이 끝나지 못하는 수는 거절한다", () => {
    const text = f.cases[0].content;
    expect(numbers(f.solve(replaceNumbers(text, [6, 8, 20])))).toEqual([96, 3]);
    expect(() => f.solve(replaceNumbers(text, [6, 8, 21]))).toThrow();
    expect(() => f.solve(text.replace("양 끝을 제외하고 ", ""))).toThrow();
  });
});

describe("종이띠의 곱과 서로소 조건", () => {
  const f = byId("ribbon-lengths");
  it("자르기와 이어 붙이기를 전수 대조하고 각각을 빼면 더 좋은 짝 또는 다른 최적해가 있음을 보인다", () => {
    const ratios = new Set<number>();
    for (const { content, parameters, answer, branch } of f.cases) {
      const [piece, row] = numbers(content);
      const target = content.includes("합이 가장") ? "합" : "차";
      expect(parameters).toEqual({ piece, row, target });
      ratios.add(row / piece);
      const cost = (x: number, y: number) => (target === "합" ? x + y : y - x);
      const good: number[][] = [],
        bad: number[][] = [];
      let withoutCut = Infinity;
      for (let x = 1; x < row; x++)
        for (let y = x + 1; y <= row; y++) {
          const g = gcd(x, y),
            l = (x * y) / g;
          if (l === row) withoutCut = Math.min(withoutCut, cost(x, y));
          if (l === row && g === piece) good.push([x, y, cost(x, y)]);
          else if (!(x % piece) && !(y % piece) && x * y === piece * row)
            bad.push([x, y, cost(x, y)]);
        }
      good.sort((a, b) => a[2] - b[2]);
      expect(good.length).toBeGreaterThan(1);
      expect(bad.length).toBeGreaterThan(0);
      expect(numbers(answer)).toEqual(good[0]);
      expect(withoutCut).toBeLessThan(good[0][2]);
      expect(cost(piece, 2 * piece)).toBeLessThanOrEqual(good[0][2]);
      expect(good[0].slice(0, 2)).not.toEqual([piece, 2 * piece]);
      expect(bad.some((p) => p[2] < good[0][2])).toBe(branch.endsWith("제외"));
      for (const i of [0, 1])
        expect(changesAnswer(f, content, i, 216), content).toBe(true);
    }
    expect(ratios.size).toBe(f.cases.length);
  });
  it("새로운 곱을 처리하고 반례가 없거나 합과 차가 섞인 문제를 거부한다", () => {
    const text = f.cases[0].content;
    expect(numbers(f.solve(replaceNumbers(text, [4, 128])))).toEqual([
      4, 128, 124,
    ]);
    expect(() => f.solve(replaceNumbers(text, [4, 120]))).toThrow();
    expect(() => f.solve(replaceNumbers(text, [5, 81]))).toThrow();
    expect(() => f.solve(text.replace("그 차를", "그 합을"))).toThrow();
  });
});

describe("도수분포표의 주장과 실제 기록", () => {
  const f = byId("record-claims");
  it("계급별로 허용되는 인원 조합과 해설에 든 두 자료를 대조한다", () => {
    const judgments = new Set<string>();
    for (const { content, parameters, answer, steps } of f.cases) {
      const [a, b, x, , c, y, , d, z, known, amount, left, right, cutoff] =
        numbers(content);
      const [, from, to, relation] = content
        .match(
          /읽은 쪽수가 \$\d+\$쪽 (이상|초과) \$\d+\$쪽 (이하|미만)인 학생은 \$\d+\$명 (이상|이하|미만|초과)이다\./,
        )!
        .slice(0, 4);
      const edges = [a, b, c, d],
        counts = [x, y, z];
      expect(parameters).toEqual({
        edges,
        counts,
        known,
        amount,
        left,
        from,
        right,
        to,
        cutoff,
        relation,
      });
      const qualifies = (v: number) =>
        v >= left + Number(from === "초과") &&
        v <= right - Number(to === "미만");
      function achievable(reserve: number) {
        const options = counts.map((count, i) => {
          const pages = Array.from(
            { length: edges[i + 1] - edges[i] },
            (_, j) => edges[i] + j,
          );
          const fixed = pages.includes(known) ? reserve : 0;
          const free = count - fixed;
          return Array.from({ length: free + 1 }, (_, n) => n)
            .filter(
              (n) =>
                (n === 0 || pages.some(qualifies)) &&
                (n === free || pages.some((v) => !qualifies(v))),
            )
            .map((n) => n + (qualifies(known) ? fixed : 0));
        });
        return new Set(
          options[0].flatMap((p) =>
            options[1].flatMap((q) => options[2].map((r) => p + q + r)),
          ),
        );
      }
      const all = achievable(amount);
      const [low, high] = numbers(answer);
      expect([low, high]).toEqual([Math.min(...all), Math.max(...all)]);
      expect(achievable(0).size).toBeGreaterThan(all.size);
      const trueCount = [...all].filter(
        (n) =>
          ({
            이상: n >= cutoff,
            이하: n <= cutoff,
            미만: n < cutoff,
            초과: n > cutoff,
          })[relation as "이상" | "이하" | "미만" | "초과"],
      ).length;
      const choice = !trueCount
        ? "항상 틀리다"
        : trueCount === all.size
          ? "항상 맞다"
          : "자료에 따라 다르다";
      expect(answer).toContain(choice);
      judgments.add(`${relation} ${choice}`);
      for (const [i, expected] of [low, high].entries()) {
        const bins = [...steps[4 + i].matchAll(/\$(\d+)\$쪽 \$(\d+)\$명/g)];
        expect(bins).toHaveLength(3);
        const actual = [
          ...Array<number>(amount).fill(known),
          ...bins.flatMap(([, value, n]) =>
            Array<number>(Number(n)).fill(Number(value)),
          ),
        ];
        expect(actual.filter(qualifies).length).toBe(expected);
        expect(
          counts.map(
            (_, j) =>
              actual.filter((v) => edges[j] <= v && v < edges[j + 1]).length,
          ),
        ).toEqual(counts);
      }
      for (const i of [2, 5, 8, 9, 10, 11, 12, 13])
        expect(changesAnswer(f, content, i), content + " / " + i).toBe(true);
    }
    expect(judgments.size).toBe(12);
  });
  it("수정된 추가 기록을 반영하고 계급의 틈과 도수 초과는 거절한다", () => {
    const text = f.cases[0].content;
    expect(f.solve(text.replace("적어도 $2$명", "적어도 $3$명"))).toBe(
      "최소 $13$명, 최대 $15$명, ‘항상 맞다’",
    );
    expect(() =>
      f.solve(text.replace("적어도 $2$명", "적어도 $6$명")),
    ).toThrow();
    expect(() => f.solve(text.replace("$15$쪽 이상", "$16$쪽 이상"))).toThrow();
  });
});

describe("서로 다른 계급을 겹친 표", () => {
  const f = byId("shifted-tables");
  it("다섯 구간의 가능한 인원을 전수 탐색하고 도수를 하나씩 바꾸면 다른 답이 나온다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [a, c, x, , e, y, b, d, p, , h, q, lo, hi, n, l, r, s, t] =
        numbers(content);
      const cuts = [a, b, c, d, e, h];
      expect(parameters).toEqual({
        edges: [a, c, e],
        shifted: [b, d, h],
        first: [x, y],
        second: [p, q],
        given: [lo, hi, n],
        query: [l, r],
        other: [s, t],
      });
      profiles.add([lo, hi, l, r, s, t].map((v) => cuts.indexOf(v)).join());
      const possible: number[][] = [],
        relaxed: number[][] = [];
      for (let i = 0; i <= x; i++)
        for (let j = 0; j <= y; j++)
          for (let k = 0; k <= q; k++) {
            const bins = [i, x - i, j, y - j, k];
            if (bins[1] + j !== p || bins[3] + k !== q) continue;
            const sum = (from: number, to: number) =>
              bins.reduce(
                (total, count, index) =>
                  total + (cuts[index] >= from && cuts[index] < to ? count : 0),
                0,
              );
            const pair = [sum(l, r), sum(s, t)];
            relaxed.push(pair);
            if (sum(lo, hi) === n) possible.push(pair);
          }
      expect(possible).toEqual([numbers(answer)]);
      expect(new Set(relaxed.map((p) => p.join())).size).toBeGreaterThan(1);
      for (const i of [2, 5, 8, 11, 14])
        expect(changesAnswer(f, content, i), content + " / " + i).toBe(true);
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("기록이 하나 달라진 새 표를 풀고 음수 또는 불확정인 도수는 거절한다", () => {
    const text = f.cases[0].content;
    expect(numbers(f.solve(text.replace("$3$명이다.", "$4$명이다.")))).toEqual([
      4, 4,
    ]);
    expect(() => f.solve(text.replace("$3$명이다.", "$9$명이다."))).toThrow();
    expect(() =>
      f.solve(
        text
          .replace("$12$쪽 미만을", "$16$쪽 미만을")
          .replace("$3$명이다.", "$8$명이다."),
      ),
    ).toThrow();
  });
});
