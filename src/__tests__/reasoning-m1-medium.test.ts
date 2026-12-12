import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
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
  "m1-01-05-c2": "최대공약수의 활용",
  "m1-07-04-c2": "기둥의 부피",
  "m1-07-04-c3": "기둥의 겉넓이",
  "m1-06-01-c4": "대각선",
  "m1-06-01-c8": "꼭짓점 하나에서 긋는 대각선의 개수",
  "m1-05-07-c3": "합동을 기호로 쓰는 순서",
  "m1-05-07-c7": "$\\mathrm{SAS}$ 합동",
  "m1-05-06-c6": "삼각형의 세 변의 길이 사이의 관계",
  "m1-05-06-c7": "삼각형의 작도",
  "m1-05-01-c12": "삼등분점",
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
    expect(ids.length).toBeGreaterThanOrEqual(11);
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
      it("조건·발문·정답·채점이 모두 다르고 같은 갈래가 순환 경계에서도 이어지지 않는다", () => {
        expect(cases.length).toBeGreaterThanOrEqual(12);
        for (const key of [
          "parameters",
          "content",
          "answer",
          "methods",
        ] as const)
          expect(
            new Set(cases.map((c) => JSON.stringify(c[key]))).size,
            key,
          ).toBe(cases.length);
        const compiled = createReasoningFamily(family);
        const cycle = cases.map((_, i) => {
          const draft = compiled.generate(0, i);
          const row = cases.find((c) => c.content === draft.content)!;
          expect(draft.parameters).toEqual(row.parameters);
          expect(verifyDraft(compiled, draft), draft.content).toMatchObject({
            valid: true,
            errors: [],
            checks: ["independent-solution", "native-rubric"],
          });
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
          expect(all).not.toMatch(
            /\\(?:triangle|angle)\s*(?!\s*\\mathrm\{[A-Z]+\})[A-Z]|\\overline\{[A-Z]|  +|\$\s+\$[0-9]/,
          );
          if (family.geometryPoints) {
            expect(
              all.replace(
                /\\(?:triangle|angle)\s*\\mathrm\{[A-Z]{3}\}|\\overline\{\\mathrm\{[A-Z]{2}\}\}|\\mathrm\{[A-Z]\}/g,
                "",
              ),
            ).not.toMatch(/[A-Z]/);
          }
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

describe("삼등분점과 처음 위치에 대한 독립성", () => {
  const family = byId("moving-thirds");
  it("서로 다른 처음 길이에서 삼등분점을 다시 잡아 관측과 간격을 검산한다", () => {
    const structures = new Set<string>();
    for (const { content, parameters, answer } of family.cases) {
      const [mNear, nNear] = [
        ...content.matchAll(/\\mathrm\{([APB])\}\$에 가까운 점/g),
      ].map((m) => m[1]);
      const [, observed, toward] = content.match(
        /점 \$\\mathrm\{([MN])\}\$이 \$\\mathrm\{([AB])\}\$ 쪽으로/,
      )!;
      const [distance] = numbers(content);
      expect(parameters).toEqual({ mNear, nNear, observed, toward, distance });
      structures.add([mNear, nNear, observed, toward].join());
      const [travel, other, difference = 0] = numbers(answer);
      expect(answer).toContain(
        `점 $\\mathrm{${observed === "M" ? "N" : "M"}}$이`,
      );
      expect(answer).toContain(`$\\mathrm{${toward}}$ 쪽으로`);
      for (const [ap, pb] of [
        [travel + 6, travel + 33],
        [travel + 51, travel + 3],
        [travel + 12, travel + 12],
      ]) {
        const am = (v: number) => (v / 3) * (mNear === "A" ? 1 : 2);
        const bn = (v: number) => (v / 3) * (nNear === "B" ? 1 : 2);
        const step = toward === "A" ? -travel : travel;
        const dm = am(ap + step) - am(ap),
          dn = bn(pb) - bn(pb - step);
        expect([dm, dn].map(Math.sign)).toEqual([
          Math.sign(step),
          Math.sign(step),
        ]);
        expect((observed === "M" ? [dm, dn] : [dn, dm]).map(Math.abs)).toEqual([
          distance,
          other,
        ]);
        const old = ap - am(ap) + pb - bn(pb);
        const next = ap + pb - am(ap + step) - bn(pb - step);
        expect(Math.abs(next - old)).toBe(difference);
        expect(
          answer.endsWith(
            next === old
              ? "변하지 않는다"
              : next < old
                ? "줄어든다"
                : "늘어난다",
          ),
        ).toBe(true);
      }
      for (const [mark, name, alternative] of [
        ["M", mNear, mNear === "A" ? "P" : "A"],
        ["N", nNear, nNear === "B" ? "P" : "B"],
      ]) {
        const changed = content.replace(
          `\\mathrm{${name}}$에 가까운 점을 $\\mathrm{${mark}}`,
          `\\mathrm{${alternative}}$에 가까운 점을 $\\mathrm{${mark}}`,
        );
        expect(family.solve(changed)).not.toBe(answer);
      }
      expect(changesAnswer(family, content, 0)).toBe(true);
      expect(
        family.solve(
          content.replace(
            `\\mathrm{${toward}}$ 쪽`,
            `\\mathrm{${toward === "A" ? "B" : "A"}}$ 쪽`,
          ),
        ),
      ).not.toBe(answer);
    }
    expect(structures.size).toBe(family.cases.length);
  });
  it("관찰값이 홀수이면 분수인 이동 거리도 정확하게 계산한다", () => {
    const text = family.cases[2].content;
    const answer = family.solve(replaceNumbers(text, [5]));
    expect(answer).toContain("$\\frac{15}{2}$ cm");
    expect(answer).toContain("변하지 않는다");
    expect(() =>
      family.solve(text.replace("점 $\\mathrm{N}$이", "점 $\\mathrm{M}$이")),
    ).toThrow();
  });
});

describe("한 밑변에서 따로 하는 두 작도", () => {
  const f = byId("shared-base");
  it("전체 자연수 후보를 세 변의 길이로 검사하고 안팎에서 한 점만 만나는 두 경계를 제외한다", () => {
    const structures = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [ac, bc, ad, bd] = numbers(content);
      const condition = content.includes("모두 작도")
        ? "모두"
        : content.includes("정확히")
          ? "하나"
          : content.includes("(가)는 작도할 수 있고")
            ? "가"
            : "나";
      expect(parameters).toEqual({ ac, bc, ad, bd, condition });
      const accepted: number[] = [];
      const statuses = [];
      for (let base = 1; base <= 2 * Math.max(ac, bc, ad, bd); base++) {
        const test = (p: number, q: number) => {
          const sides = [p, q, base].sort((a, b) => a - b);
          const possible = sides[0] + sides[1] > sides[2];
          if (base === Math.abs(p - q) || base === p + q)
            expect(possible).toBe(false);
          return possible;
        };
        const left = test(ac, bc),
          right = test(ad, bd);
        statuses.push(Number(left) + 2 * Number(right));
        if (
          {
            모두: left && right,
            하나: left !== right,
            가: left && !right,
            나: right && !left,
          }[condition]
        )
          accepted.push(base);
      }
      expect(numbers(answer)).toEqual(accepted);
      expect(statuses).toContain(3);
      expect(statuses.some((s) => s === 1 || s === 2)).toBe(true);
      structures.add(
        condition +
          "/" +
          statuses.slice(0, statuses.lastIndexOf(3) + 1).join() +
          "/" +
          statuses.filter((s) => s === 1 || s === 2).length,
      );
      for (const i of [0, 1, 2, 3])
        expect(changesAnswer(f, content, i), content + " / " + i).toBe(true);
    }
    expect(structures.size).toBe(f.cases.length);
  });
  it("두 원이 한 점에서만 만나면 거부하고 같은 반지름도 처리한다", () => {
    const text = f.cases[0].content;
    expect(numbers(f.solve(replaceNumbers(text, [2, 2, 3, 5])))).toEqual([3]);
    expect(() => f.solve(replaceNumbers(text, [2, 3, 2, 7]))).toThrow();
    expect(() =>
      f.solve(text.replace("\\mathrm{AD}", "\\mathrm{CD}")),
    ).toThrow();
  });
});

describe("두 쌍의 변과 끼인각에서 합동식 고르기", () => {
  const f = byId("congruence-order");
  it("대응 가능한 두 순서 중 전체 길이 조건이 정확히 한쪽만 남긴다", () => {
    const profiles = new Set<string>();
    for (const { content, answer, parameters } of f.cases) {
      const [oa, ob, limit] = numbers(content);
      const [, sentence, bound] = content.match(
        /만들되 (.+?) \$\d+\$ cm (이상|초과|이하|미만)이어야/,
      )!;
      const subject = sentence.includes("모두")
        ? "모두"
        : sentence.includes("하나")
          ? "하나 이상"
          : sentence.includes("AC")
            ? "AC"
            : "BD";
      expect(parameters).toEqual({ oa, ob, subject, limit, bound });
      profiles.add(`${subject}/${bound}`);
      const assignments = [
        { order: "COD", ac: 2 * oa, bd: 2 * ob },
        { order: "DOC", ac: oa + ob, bd: oa + ob },
      ];
      expect(oa).not.toBe(ob);
      const possible = assignments.filter(({ ac, bd }) => {
        const lower = bound === "이상" || bound === "초과";
        const stricter = bound === "초과" || bound === "미만";
        const length =
          subject === "AC"
            ? ac
            : subject === "BD"
              ? bd
              : (subject === "모두") === lower
                ? Math.min(ac, bd)
                : Math.max(ac, bd);
        const excess = lower ? length - limit : limit - length;
        return stricter ? excess > 0 : excess >= 0;
      });
      expect(possible).toHaveLength(1);
      const [{ order, ac, bd }] = possible;
      expect(answer).toContain(`\\equiv\\triangle \\mathrm{${order}}`);
      expect(numbers(answer)).toEqual([ac, bd]);
      expect([ac - oa, bd - ob]).toEqual(order === "COD" ? [oa, ob] : [ob, oa]);
      for (const i of [0, 1])
        expect(changesAnswer(f, content, i), content + " / " + i).toBe(true);
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("선분의 조건을 바꿔 새로 판단하며 두 식이 모두 맞거나 모두 틀리면 거절한다", () => {
    const text = f.cases[0].content;
    expect(numbers(f.solve(replaceNumbers(text, [2, 8, 8])))).toEqual([10, 10]);
    expect(() => f.solve(replaceNumbers(text, [2, 8, 4]))).toThrow();
    expect(() => f.solve(replaceNumbers(text, [2, 8, 11]))).toThrow();
    expect(() =>
      f.solve(text.replace("\\mathrm{DOC}", "\\mathrm{COD}")),
    ).toThrow();
    expect(() => f.solve(text.replace("한 직선", "두 직선"))).toThrow();
  });
});

describe("둘레에 칠한 색과 대각선의 수", () => {
  const f = byId("painted-diagonals");
  it("서로 다른 색의 모든 짝에서 변을 빼고 시작점과 순회 방향을 모두 바꾸어 확인한다", () => {
    const structures = new Set<string>();
    let needsClosingEdge = false;
    for (const { content, answer, parameters } of f.cases) {
      const line = content.split("\n")[1];
      const sequence = line.split(", ");
      const request = content.includes("한 개만") ? "한 개만" : "한 개 이상";
      expect(parameters).toEqual({
        colors: sequence.map((c) => c[0]).join(""),
        request,
      });
      const n = sequence.length;
      const black = sequence.filter((c) => c === "검정").length,
        white = n - black;
      const transitions = sequence.filter(
        (color, i) => color !== sequence[(i + 1) % n],
      ).length;
      const unlike = black * white - transitions;
      const same = (black * (black - 1)) / 2 - (black - transitions / 2);
      const total = unlike + (request === "한 개만" ? 0 : same);
      expect(same).toBeGreaterThan(0);
      expect(answer).toBe(
        `식 $${request === "한 개만" ? "p-2q" : "p-q"}$, 대각선 $${total}$개`,
      );
      structures.add([n, black, transitions].join());
      if (sequence[0] === "검정" && sequence.at(-1) === "검정")
        needsClosingEdge = true;
      for (let i = 0; i < n; i++) {
        const shifted = sequence.slice(i).concat(sequence.slice(0, i));
        expect(f.solve(content.replace(line, shifted.join(", ")))).toBe(answer);
        expect(
          f.solve(content.replace(line, shifted.reverse().join(", "))),
        ).toBe(answer);
      }
      expect(
        f.solve(
          content.replace(
            request === "한 개만" ? "한 개만" : "한 개 이상이",
            request === "한 개만" ? "한 개 이상이" : "한 개만",
          ),
        ),
      ).not.toBe(answer);
      const another = sequence.map((_, j) => (j < black ? "검정" : "흰색"));
      if (transitions === 2)
        [another[1], another[black]] = [another[black], another[1]] as const;
      expect(f.solve(content.replace(line, another.join(", ")))).not.toBe(
        answer,
      );
    }
    expect(structures.size).toBe(f.cases.length);
    expect(needsClosingEdge).toBe(true);
  });
  it("같은 식의 값이 겹치는 배열과 색을 빼먹은 배열은 허용하지 않는다", () => {
    const text = f.cases[0].content;
    const colors = text.split("\n")[1];
    expect(() =>
      f.solve(text.replace(colors, "검정, 검정, 흰색, 흰색, 흰색")),
    ).toThrow();
    expect(() => f.solve(text.replace("검정, 검정", "검정, , 검정"))).toThrow();
    expect(f.solve(text.replace(colors, "검정, 흰색, 검정, 흰색, 흰색"))).toBe(
      "식 $p-2q$, 대각선 $2$개",
    );
  });
});

describe("빨간 대각선으로 나눈 두 다각형", () => {
  const f = byId("crossing-cut");
  it("원래 대각선에서 절단선과 각 조각 내부의 대각선을 빼며 두 단서를 따로 제거한다", () => {
    const total = (n: number) => (n * (n - 3)) / 2;
    const structures = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [crossings, observed] = numbers(content);
      const condition = content.includes("원래 다각형의 한")
        ? "한 꼭짓점"
        : content.includes("공유")
          ? "끝점 공유"
          : "조각의 차";
      expect(parameters).toEqual({ crossings, condition, observed });
      const exact: number[][] = [],
        onlyCross: number[][] = [],
        onlyOther: number[][] = [];
      for (let n = 4; n <= 2 * crossings + 4; n++)
        for (let left = 3; left <= n + 2 - left; left++) {
          const right = n + 2 - left;
          const value = total(n) - total(left) - total(right) - 1;
          const measurement =
            condition === "한 꼭짓점"
              ? n - 3
              : condition === "끝점 공유"
                ? 2 * (n - 4)
                : right - left;
          const triple = [n, left, right];
          if (value === crossings) onlyCross.push(triple);
          if (measurement === observed) onlyOther.push(triple);
          if (value === crossings && measurement === observed)
            exact.push(triple);
        }
      expect(exact).toEqual([numbers(answer)]);
      expect(onlyCross.length).toBeGreaterThan(1);
      expect(onlyOther.length).toBeGreaterThan(1);
      structures.add(exact[0].join());
      for (const i of [0, 1])
        expect(changesAnswer(f, content, i, 32), content).toBe(true);
    }
    expect(structures.size).toBe(f.cases.length);
  });
  it("새로운 꼭짓점 수와 불가능한 교차 수를 구분한다", () => {
    const text = f.cases[0].content;
    expect(numbers(f.solve(replaceNumbers(text, [18, 8])))).toEqual([11, 5, 8]);
    expect(() => f.solve(replaceNumbers(text, [11, 4]))).toThrow();
    expect(() => f.solve(replaceNumbers(f.cases[4].content, [6, 9]))).toThrow();
  });
});

// Count actual unit cubes and all six exposed faces, including the underside.
// Do this in two outer boxes to rule out a hidden dependence on the footprint.
function countBlocks(
  width: number,
  depth: number,
  h: number,
  x: number,
  y: number,
  notch: boolean,
) {
  const inside = (a: number, b: number, k: number) =>
    a >= 0 && a < width && b >= 0 && b < depth && k >= 0 && k < h;
  const start = notch ? 0 : 1;
  const block = (a: number, b: number, k: number) =>
    inside(a, b, k) && !(a >= 1 && a < 1 + x && b >= start && b < start + y);
  let surface = 0,
    removed = 0;
  for (let i = 0; i < width; i++)
    for (let j = 0; j < depth; j++)
      for (let k = 0; k < h; k++) {
        if (!block(i, j, k)) {
          removed++;
          continue;
        }
        for (const step of [-1, 1]) {
          if (!block(i + step, j, k)) surface++;
          if (!block(i, j + step, k)) surface++;
          if (!block(i, j, k + step)) surface++;
        }
      }
  return { surface, removed };
}

describe("구멍과 홈을 낸 두 직육면체", () => {
  const f = byId("equal-cuts");
  it("도려낸 부피와 모든 노출면을 단위 정육면체로 검증하고 네 길이의 빈칸과 세 대소 관계를 대조한다", () => {
    const profiles = new Set<string>();
    for (const { content, answer, parameters } of f.cases) {
      const [h] = numbers(content);
      const raw = [...content.matchAll(/\$(\d+|\\square)\$ cm/g)]
        .slice(1)
        .map((m) => (m[1] === "\\square" ? null : Number(m[1])));
      expect(parameters).toEqual({
        height: h,
        inside: raw.slice(0, 2),
        edge: raw.slice(2),
      });
      const [missing, volume] = numbers(answer);
      const [x, y, w, z] = raw.map((v) => v ?? missing);
      for (const padding of [2, 5]) {
        const width = Math.max(x, w) + padding,
          depth = Math.max(y, z) + padding + 1;
        const a = countBlocks(width, depth, h, x, y, false),
          b = countBlocks(width, depth, h, w, z, true);
        expect([a.removed, b.removed]).toEqual([volume, volume]);
        const diff = a.surface - b.surface;
        profiles.add(`${raw.indexOf(null)}/${Math.sign(diff)}`);
        const result =
          diff === 0
            ? "두 입체의 겉넓이는 같다"
            : `겉넓이는 ${diff > 0 ? "(가)" : "(나)"}가 $${Math.abs(diff)}\\,\\mathrm{cm}^2$ 더 크다`;
        expect(answer).toBe(
          `빈칸 $${missing}$ cm, 각각 도려낸 부피 $${volume}\\,\\mathrm{cm}^3$, ${result}`,
        );
        expect(countBlocks(width, depth, h, w, z, false).surface).not.toBe(
          b.surface,
        );
      }
      for (let i = 0; i < 4; i++)
        expect(changesAnswer(f, content, i), content + " / " + i).toBe(true);
    }
    expect(profiles.size).toBe(12);
  });
  it("새 조건에서 길이와 넓이의 분수를 보존하고 빈칸이나 위치 조건을 잃으면 거부한다", () => {
    const text = f.cases[0].content;
    const revised = f.solve(replaceNumbers(text, [6, 4, 6, 5]));
    expect(revised).toContain("$\\frac{24}{5}$ cm");
    expect(revised).toContain("$\\frac{312}{5}\\,\\mathrm{cm}^2$");
    expect(() => f.solve(text.replace("\\square", "8"))).toThrow();
    expect(() => f.solve(text.replace("$4$", "$\\square$"))).toThrow();
    expect(() => f.solve(text.replace("가로 한 변", "세로 한 변"))).toThrow();
  });
});

/** Only the four integer operations occur in printed numerical work.
 * Keep this check separate from the authors and the problem solvers. */
function arithmetic(expr: string): number {
  if (expr.includes("(")) {
    const flat = expr.replace(/\(([^()]+)\)/g, (_, part: string) =>
      String(arithmetic(part)),
    );
    if (flat === expr) throw Error(expr);
    return arithmetic(flat);
  }
  for (const signs of ["+-", "*/"]) {
    for (let i = expr.length - 1; i > 0; i--) {
      if (!signs.includes(expr[i])) continue;
      const a = arithmetic(expr.slice(0, i)),
        b = arithmetic(expr.slice(i + 1));
      switch (expr[i]) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          return a / b;
      }
    }
  }
  if (!/^-?\d+$/.test(expr)) throw Error(expr);
  return Number(expr);
}

it("해설과 채점의 수치 등식·부등식을 중간 등호마다 검산한다", () => {
  let checks = 0;
  for (const family of m1MediumFamilies)
    for (const task of family.cases) {
      const lines = [
        ...task.steps,
        ...task.methods.flatMap((m) => [m.full, m.partial, m.alternative]),
      ];
      for (const line of lines)
        for (const [, tex] of line.matchAll(/\$([^$\n]+)\$/g)) {
          const pieces = tex
            .replace(/\\,\\mathrm\{cm\}\^[23]$/, "")
            .replaceAll("\\times", "*")
            .replaceAll("\\div", "/")
            .replaceAll(" ", "")
            .split(/([=<>])/);
          for (let i = 1; i < pieces.length; i += 2) {
            const lhs = pieces[i - 1],
              rhs = pieces[i + 1];
            if (![lhs, rhs].every((s) => /^[0-9()+*/-]+$/.test(s))) continue;
            const a = arithmetic(lhs),
              b = arithmetic(rhs);
            const expected =
              pieces[i] === "=" ? a === b : pieces[i] === ">" ? a > b : a < b;
            expect(
              Number.isFinite(a) && Number.isFinite(b) && expected,
              tex,
            ).toBe(true);
            checks++;
          }
        }
    }
  expect(checks).toBeGreaterThan(1000);
});

describe("한 표시만 옮기는 눈금", () => {
  const f = byId("scale-marks");

  // Start with all final placements, regardless of grid. The greatest
  // possible spacing at each placement divides the three pieces it creates.
  function placements(length: number, red: number, blue: number) {
    const result = [];
    for (let x = 1; x < length; x++)
      for (let y = 1; y < length; y++) {
        if (x === y) continue;
        const first = Math.min(x, y),
          last = Math.max(x, y);
        const d = gcd(gcd(first, last - first), length - last);
        const distance = Math.max(Math.abs(x - red), Math.abs(y - blue));
        const moves = Number(x !== red) + Number(y !== blue);
        result.push({ x, y, d, distance, moves });
      }
    return result;
  }
  function bestMoves(
    length: number,
    red: number,
    blue: number,
    direction = "양쪽",
  ) {
    const all = placements(length, red, blue).filter(
      ({ x, y }) =>
        direction === "양쪽" ||
        (direction === "왼쪽"
          ? Math.max(x - red, y - blue) <= 0
          : Math.min(x - red, y - blue) >= 0),
    );
    const single = all.filter((p) => p.moves === 1);
    const d = Math.max(...single.map((p) => p.d));
    const widest = single.filter((p) => p.d === d);
    const distance = Math.min(...widest.map((p) => p.distance));
    const optimal = widest.filter((p) => p.distance === distance);
    const answer = [d, distance, ...optimal.flatMap((p) => [p.x, p.y])];
    return { all, single, widest, optimal, answer };
  }
  it("옮긴 뒤 두 위치를 전수 대조하고 표시 수와 두 가지 우선 조건을 하나씩 풀어 본다", () => {
    const profiles = new Set<string>();
    for (const { content, answer, parameters, branch } of f.cases) {
      const [length, red, blue] = numbers(content);
      const direction = content.includes("왼쪽으로")
        ? "왼쪽"
        : content.includes("오른쪽으로")
          ? "오른쪽"
          : "양쪽";
      expect(parameters).toEqual({ length, red, blue, direction });
      const data = bestMoves(length, red, blue, direction);
      expect(numbers(answer)).toEqual(data.answer);
      const { d, distance, x } = data.optimal[0];
      expect(data.all.some((p) => p.moves === 2 && p.d > d)).toBe(true);
      expect(data.single.some((p) => p.distance < distance)).toBe(true);
      expect(data.widest.some((p) => p.distance > distance)).toBe(true);
      const fixed = x === red ? red : blue;
      const start = x === red ? blue : red;
      const free = bestMoves(length, red, blue);
      if (direction !== "양쪽") {
        expect(free.answer).not.toEqual(data.answer);
        expect(
          numbers(f.solve(content.replace(`${direction}으로 `, ""))),
        ).toEqual(free.answer);
      }
      const reason =
        direction !== "양쪽"
          ? free.optimal.length === 2
            ? `거리가 같은 두 곳 중 ${direction} 선택`
            : `더 가까운 눈금을 제외하고 ${direction}으로 이동`
          : gcd(fixed, length) > d
            ? "안쪽 눈금이 하나인 간격 제외"
            : Math.abs(fixed - start) < distance
              ? "다른 표시가 차지한 눈금 제외"
              : Math.min(start, length - start) < distance
                ? "가장 가까운 끝 눈금 제외"
                : data.optimal.length === 2
                  ? "거리가 같은 두 눈금"
                  : "";
      expect(branch).toBe(reason);
      profiles.add(`${reason} / ${fixed === red ? "빨강" : "파랑"}`);
      for (const i of [0, 1, 2])
        expect(changesAnswer(f, content, i), content + " / " + i).toBe(true);
    }
    expect(profiles.size).toBe(12);
  });
  it("원래 두 표시가 이미 눈금과 맞는 경우와 해가 없는 경우까지 작은 길이를 모두 다시 푼다", () => {
    const original = f.cases[0].content;
    for (let length = 3; length <= 16; length++)
      for (let red = 1; red < length; red++)
        for (let blue = 1; blue < length; blue++)
          for (const direction of ["양쪽", "왼쪽", "오른쪽"]) {
            const text =
              direction === "양쪽"
                ? original
                : original.replace(
                    "하나만 옮겨",
                    `하나만 ${direction}으로 옮겨`,
                  );
            const page = replaceNumbers(text, [length, red, blue]);
            const { optimal, answer } = bestMoves(length, red, blue, direction);
            if (red === blue || optimal.length === 0)
              expect(() => f.solve(page)).toThrow();
            else expect(numbers(f.solve(page)), page).toEqual(answer);
          }
    expect(numbers(f.solve(replaceNumbers(original, [30, 6, 25])))).toEqual([
      6, 1, 6, 24,
    ]);
    expect(() =>
      f.solve(original.replace("표시 하나만", "두 표시를 모두")),
    ).toThrow();
    expect(() =>
      f.solve(original.replace("서로 다른 안쪽", "서로 다른")),
    ).toThrow();
  });
});
