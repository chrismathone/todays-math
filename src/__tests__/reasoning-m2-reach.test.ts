import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m2ReachAnchors as allM2MappedAnchors,
  m2ReachFamilies,
} from "@/lib/examStudy/families/reasoning/m2Reach";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { stableStringify } from "@/lib/examStudy/identity";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";

const m2ReachAnchors = Object.fromEntries(
  Object.entries(allM2MappedAnchors).filter(([id]) =>
    id.startsWith("reasoning-m2-reach-"),
  ),
);

const terms: Record<string, string> = {
  "m2-02-01-c9": "부등식의 성질 — 음수를 곱하거나 나눌 때",
  "m2-02-01-c10": "식의 값의 범위 구하기",
  "m2-02-04-c2": "연속하는 수 놓기",
  "m2-02-04-c3": "평균",
  "m2-02-04-c5": "판매 가격과 이익",
  "m2-02-07-c1": "소금물의 농도",
  "m2-02-07-c4": "소금을 더 넣을 때",
  "m2-02-07-c5": "두 소금물을 섞을 때",
  "m2-03-03-c5": "$A=B=C$ 꼴의 방정식",
  "m2-03-03-c4": "양변에 수를 곱할 때",
  "m2-03-09-c3": "비율에 관한 문제",
  "m2-03-05-c2": "해가 무수히 많은 연립방정식",
  "m2-03-05-c3": "해가 없는 연립방정식",
  "m2-03-09-c2": "두 소금물을 섞는 문제",
  "m2-03-09-c5": "합금에 관한 문제",
};
const shape = (text: string) =>
  text.replace(/\s/g, "").replace(/\d+(?:\.\d+)?/g, "#");
const numbers = (text: string) =>
  Array.from(text.matchAll(/-?\d+(?:\.\d+)?/g), (m) => Number(m[0]));
function get(name: string) {
  const found = m2ReachFamilies.find(
    (f) => f.id === "reasoning-m2-reach-" + name,
  );
  if (!found) throw Error("누락된 유형 " + name);
  return found;
}

// Check literal computations in the solutions themselves independently
// of the model answers. Skip any link with an algebraic expression.
function arithmetic(text: string) {
  let checks = 0;
  for (const [, tex] of text.matchAll(/\$([^$\n]+)\$/g)) {
    const parts = tex.split(/(=|<|>|\\(?:le|ge|ne)(?![a-zA-Z]))/);
    let prev: number | undefined;
    for (let i = 0; i < parts.length; i += 2) {
      const side = parts[i]
        .trim()
        .replaceAll("\\,\\mathrm{g}", "")
        .replaceAll("\\times", "*")
        .replaceAll("\\div", "/")
        .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))");
      if (!/^[\d().+*/ -]+$/.test(side) || !/\d/.test(side)) {
        prev = undefined;
        continue;
      }
      const v = evaluatePrintedExpression(side, {});
      if (prev !== undefined) {
        const d = prev - v;
        const ok: Record<string, boolean> = {
          "=": Math.abs(d) < 1e-9,
          "<": d < 0,
          ">": d > 0,
          "\\le": d < 1e-9,
          "\\ge": d > -1e-9,
          "\\ne": Math.abs(d) > 1e-9,
        };
        expect(ok[parts[i - 1]], tex).toBe(true);
        checks++;
      }
      prev = v;
    }
  }
  return checks;
}

describe("중2 부등식과 연립방정식의 서술형", () => {
  it("각 차시의 두 난도가 실제 교재 개념을 공유하고 숫자를 지운 발문까지 서로 다르다", () => {
    const { concepts } = JSON.parse(
      readFileSync("data/concept-blank/m2.json", "utf8"),
    ) as { concepts: { id: string; term: string; section: string }[] };
    const scripts = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
    ) as { sectionKey: string; title: string; conceptIds: string[] }[];
    const old = reasoningAuthors.filter(
      (f) => f.grade === "중2" && !(f.id in m2ReachAnchors),
    );
    const seen = new Set(
      old.flatMap((f) => f.cases.map((c) => shape(c.content))),
    );
    expect(Object.keys(m2ReachAnchors).sort()).toEqual(
      m2ReachFamilies.map((f) => f.id).sort(),
    );
    expect(new Set(Object.values(m2ReachAnchors).flat())).toEqual(
      new Set(Object.keys(terms)),
    );
    expect(m2ReachFamilies.length).toBeGreaterThanOrEqual(12);
    for (const level of ["심화중", "심화상"])
      expect(
        m2ReachFamilies.filter((f) => f.difficulty === level).length,
      ).toBeGreaterThanOrEqual(6);
    for (const lesson of [
      "m2-02-01",
      "m2-02-04",
      "m2-02-07",
      "m2-03-03",
      "m2-03-05",
      "m2-03-09",
    ]) {
      const matching = m2ReachFamilies.filter((f) =>
        m2ReachAnchors[f.id].every((id) => id.startsWith(lesson + "-c")),
      );
      const anchors = (difficulty: string) =>
        matching
          .filter((f) => f.difficulty === difficulty)
          .flatMap((f) => m2ReachAnchors[f.id]);
      expect(
        anchors("심화중").some((id) => anchors("심화상").includes(id)),
        lesson,
      ).toBe(true);
    }
    for (const f of m2ReachFamilies) {
      expect(f.grade).toBe("중2");
      expect(f.id).toMatch(/^reasoning-m2-reach-[a-z]+(?:-[a-z]+)*$/);
      expect(f.insight.length).toBeGreaterThan(35);
      const ids = m2ReachAnchors[f.id];
      expect([1, 2]).toContain(ids.length);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        const c = concepts.find((e) => e.id === id)!;
        expect(c.term).toBe(terms[id]);
        expect(c.section.split("::").at(-1)).toBe(f.section);
        expect(
          scripts.find(
            (s) => s.sectionKey === c.section && s.title === f.section,
          )?.conceptIds,
        ).toContain(id);
      }
      for (const row of f.cases) {
        const pattern = shape(row.content);
        expect(seen.has(pattern), row.content).toBe(false);
        seen.add(pattern);
      }
    }
  });

  for (const f of m2ReachFamilies) {
    it(`${f.title} · 모든 원문과 교정본을 엄격한 수식 및 조사 검수 후 각각 재풀이한다`, () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      expect(
        new Set(f.cases.map((c) => stableStringify(c.parameters))).size,
      ).toBe(f.cases.length);
      for (const key of ["full", "partial", "alternative", "error"] as const)
        expect(
          new Set(
            f.cases.map((c) => JSON.stringify(c.methods.map((m) => m[key]))),
          ).size,
          key,
        ).toBe(f.cases.length);
      for (const row of f.cases) {
        const { corrected, changes } = proofreadReasoningCase(f, row);
        expect(changes, row.content).toEqual([]);
        expect(f.solve(row.content), row.content).toBe(row.answer);
        expect(f.solve(corrected.content), corrected.content).toBe(
          corrected.answer,
        );
        expect(row.branch).toMatch(/^[가-힣 ]+$/);
        for (const key of ["answer", "branch"] as const)
          expect(
            f.cases.filter((c) => c[key] === row[key]).length,
          ).toBeLessThanOrEqual(f.cases.length / 2);
        expect(Object.keys(row.parameters).join(",")).not.toMatch(
          /answer|seed|branch|solution|steps|index|found|best|hint|variant/i,
        );
        expect(row.content).toMatch(/설명하시오\.$/);
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
        for (const step of row.steps) {
          expect(step).toMatch(/다\.$/);
          expect(step).not.toMatch(
            /[?？]|단계|해\s*보자|하자|하시오|까요|랍니다|입니다|한다면요/,
          );
        }
        expect(
          arithmetic(row.steps.join("\n")),
          row.content,
        ).toBeGreaterThanOrEqual(3);
        for (const mark of row.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const field of Object.values(mark))
            expect(field.length).toBeGreaterThan(10);
        }
        const all = [
          f.insight,
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all)).toEqual([]);
        expect(all).not.toMatch(
          /undefined|NaN|Infinity|\$\$|\\\\[A-Za-z]|필요충분조건|행렬|미분|이차방정식|벡터/,
        );
        expect(all.replace(/\$[^$\n]*\$/g, "")).not.toMatch(
          /[$\\=<>]|[A-Za-z]/,
        );
        for (const [, unit] of all.matchAll(/\\mathrm\{([^}]+)\}/g))
          expect(unit).toBe("g");
      }
    });
    it(`${f.title} · 조건 누락, 지면 수정, 답과 채점 기준 훼손을 구별한다`, () => {
      const adapter = createReasoningFamily(f);
      const lookup = new Map(
        f.cases.map((c) => [stableStringify(c.parameters), c]),
      );
      const cycle = f.cases.map((_, i) => adapter.generate(-17, i));
      expect(new Set(cycle.map((c) => c.content)).size).toBe(f.cases.length);
      for (const [i, item] of cycle.entries()) {
        const row = lookup.get(stableStringify(item.parameters))!;
        const next = lookup.get(
          stableStringify(cycle[(i + 1) % cycle.length].parameters),
        )!;
        expect(row.branch).not.toBe(next.branch);
        expect(row.answer).not.toBe(next.answer);
        expect(() => f.solve(item.content, {})).toThrow();
        expect(() => f.solve(item.content + " ")).toThrow();
        expect(() =>
          f.solve(item.content.replace(/\d+/, "999999999")),
        ).toThrow();
        const sentences = item.content.slice(0, -1).split(". ");
        for (let j = 0; j < sentences.length; j++)
          expect(() =>
            f.solve(sentences.filter((_, i) => i !== j).join(". ") + "."),
          ).toThrow();
        expect(verifyDraft(adapter, item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        const rubric = structuredClone(item.rubric!);
        rubric.criteria[0].errors.splice(0);
        for (const edit of [
          { parameters: {} },
          {
            content: item.content.replace(/\d+/, (n) => String(Number(n) + 1)),
          },
          { solution: item.solution.slice(1) },
          { answer: "조건 없음" },
          { rubric },
          { figureSpec: {} },
        ])
          expect(adapter.verify({ ...item, ...edit }).valid).toBe(false);
      }
      const corrupt = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "조건 없음" })),
      });
      expect(corrupt.verify(corrupt.generate(0, 0)).valid).toBe(false);
    });
  }
});

describe("부등호의 방향과 경계", () => {
  it("계수 후보를 직접 대입해 열린 끝의 해를 빼고, 다른 대응도 가능한 경우를 놓치지 않는다", () => {
    const f = get("image-range");
    const outcomes = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [l, r, m, n] = numbers(content);
      const ends = (phrase: string) =>
        phrase.split(/\\le |</).length === 3
          ? [...phrase.matchAll(/\\le |</g)].map((m) =>
              m[0] === "<" ? "open" : "closed",
            )
          : [];
      const [from, to] = content.split(". ").map(ends);
      const bracket = (e: string[]) =>
        (e[0] === "open" ? "(" : "[") + (e[1] === "open" ? ")" : "]");
      expect(parameters).toEqual({
        l,
        r,
        m,
        n,
        from: bracket(from),
        to: bracket(to),
      });
      const possible: string[] = [];
      // Bounds suffice since the width fixes |a| and a single endpoint
      // fixes b. Both are integral in these printed problems.
      const max = (n - m) / (r - l);
      expect(Number.isInteger(max)).toBe(true);
      for (let a = max; a >= -max; a--)
        for (let b = -60; b <= 60; b++) {
          const values = [
            [a * l + b, from[0]],
            [a * r + b, from[1]],
          ].sort((a, b) => Number(a[0]) - Number(b[0]));
          if (
            values[0][0] !== m ||
            values[1][0] !== n ||
            values[0][1] !== to[0] ||
            values[1][1] !== to[1]
          )
            continue;
          const fixed = [];
          for (let x = l; x <= r; x++) {
            if (a * x + b !== x) continue;
            if (
              (x === l && from[0] === "open") ||
              (x === r && from[1] === "open")
            ) {
              outcomes.add("excluded");
              continue;
            }
            outcomes.add(x === l || x === r ? "included" : "interior");
            fixed.push(x);
          }
          expect(Number.isInteger(-b / (a - 1))).toBe(true);
          const root = -b / (a - 1);
          const inTarget =
            (root > m || (root === m && to[0] === "closed")) &&
            (root < n || (root === n && to[1] === "closed"));
          expect(inTarget).toBe(fixed.length === 1);
          expect(b).not.toBe(0);
          expect(a * -root + b).not.toBe(-root);
          possible.push(
            `$(a,b)=(${a},${b})$일 때 ${fixed.length ? `$x=${fixed[0]}$` : "해당하는 $x$ 없음"}`,
          );
        }
      expect(possible.join(", ")).toBe(answer);
    }
    expect(outcomes).toEqual(new Set(["included", "excluded", "interior"]));
    const p = f.cases[0].content;
    expect(f.solve(p.replace("-3\\le y<11", "-1\\le y<13"))).toBe(
      "$(a,b)=(2,5)$일 때 해당하는 $x$ 없음",
    );
    expect(() => f.solve(p.replace("-3\\le y<11", "-3<y<11"))).toThrow();
  });

  it("정수 사이의 반례와 열린 끝을 실제로 대조하고 어느 변수의 범위도 뺄 수 없다", () => {
    const f = get("universal");
    for (const { content, parameters, answer } of f.cases) {
      const [left, q, bottom, s, da, db, c] = numbers(content);
      const [lx, hx, ly, hy, op] = [...content.matchAll(/\\le |</g)].map(
        (m) => m[0] !== "<",
      );
      expect(parameters).toEqual({
        p: -left,
        q,
        h: (lx ? "[" : "(") + (hx ? "]" : ")"),
        r: -bottom,
        s,
        j: (ly ? "[" : "(") + (hy ? "]" : ")"),
        a: -da,
        b: -db,
        c,
        weak: op,
      });
      const ok = (k: number, x: number, y: number) =>
        op ? (k + da) * x + (k + db) * y <= c : (k + da) * x + (k + db) * y < c;
      const grid = (lo: number, hi: number, l: boolean, h: boolean) =>
        Array.from({ length: 2 * (hi - lo) + 1 }, (_, i) => lo + i / 2).filter(
          (x) => (x !== lo || l) && (x !== hi || h),
        );
      const xs = grid(left, q, lx, hx),
        ys = grid(bottom, s, ly, hy);
      const found = [];
      for (let k = -40; k <= 40; k++) {
        if (xs.every((x) => ys.every((y) => ok(k, x, y)))) found.push(k);
      }
      const [first, last] = numbers(answer);
      expect(found).toEqual(
        Array.from({ length: last - first + 1 }, (_, i) => first + i),
      );
      expect(ok(first, -1000, 0)).toBe(false);
      expect(ok(first, 0, -1000)).toBe(false);
      expect(ok(last, 1000, 0)).toBe(false);
      expect(ok(last, 0, 1000)).toBe(false);
      const opened = content.replace(/(<)([xy]|[2-9]\$)/g, "\\le $2");
      if (!op && [lx, hx, ly, hy].includes(false))
        expect(f.solve(opened)).not.toBe(answer);
    }
    expect(f.solve(f.cases[0].content.replace("<42", "\\le 42"))).toBe(
      "$-2\\le k\\le 7$인 모든 정수",
    );
  });
});

describe("평균과 판매 가격", () => {
  it("수열의 각 위치를 바꾸어 정확한 평균을 확인하고 양 끝과 반대의 기록 방식도 시험한다", () => {
    const f = get("recorded-mean");
    for (const { content, parameters, answer } of f.cases) {
      const [n, lo, hi] = numbers(content);
      const [left, right] = [...content.matchAll(/\\le |</g)].map(
        (m) => m[0] !== "<",
      );
      const kind = content.includes("홀수")
        ? "홀수"
        : content.includes("짝수")
          ? "짝수"
          : "자연수";
      const twice = content.includes("두 번");
      expect(parameters).toEqual({ n, lo, hi, left, right, kind, twice });
      const step = kind === "자연수" ? 1 : 2;
      const hits: string[] = [];
      let below = false,
        above = false;
      for (let x = 1; x <= hi + 2 * n; x++) {
        if (step === 2 && x % 2 !== Number(kind === "홀수")) continue;
        const list = Array.from(
          { length: n },
          (_, i) => x + (i - (n - 1) / 2) * step,
        );
        if (list[0] <= 0) continue;
        for (const value of list) {
          const y =
            (list.reduce((a, b) => a + b, 0) + (twice ? value : -value)) /
            (n + (twice ? 1 : -1));
          if (y < lo || (!left && y === lo)) below = true;
          else if (y > hi || (!right && y === hi)) above = true;
          else hits.push(`$(${x},${value})$`);
        }
      }
      expect([below, above]).toEqual([true, true]);
      expect(hits.join(", ")).toBe(answer);
      expect(
        f.solve(
          content.replace(left ? "\\le y" : "<y", left ? "<y" : "\\le y"),
        ),
      ).not.toBe(answer);
      expect(
        f.solve(
          content.replace(right ? "y\\le " : "y<", right ? "y<" : "y\\le "),
        ),
      ).not.toBe(answer);
      expect(() =>
        f.solve(
          content.replace(
            twice ? "두 번 적었다" : "빠뜨렸다",
            twice ? "빠뜨렸다" : "두 번 적었다",
          ),
        ),
      ).toThrow();
    }
  });

  it("모든 할인 조합으로 결과를 대조하고 할인 한도, 서로 다름, 원가 포함, 평균 대상의 필요성을 확인한다", () => {
    const f = get("different-prices");
    for (const { content, parameters, answer } of f.cases) {
      const [cost, price, n, , cap, , mean] = numbers(content);
      const mode = content.includes("가장 비싸게")
        ? "최고 제외"
        : content.includes("가장 싸게")
          ? "최저 제외"
          : "전체";
      const side = content.split("전체에서 ")[1].split(" 물건의")[0];
      expect(parameters).toEqual({ n, cost, price, cap, mode, mean, side });
      const count = (
        limit: number,
        repeat: boolean,
        change = false,
        all = false,
      ) => {
        const outcomes = new Set<number>();
        function choose(start: number, values: number[]) {
          if (values.length < n) {
            for (let i = start; i <= limit; i++)
              choose(i + Number(!repeat), [...values, i]);
            return;
          }
          const discount = values.slice(
            Number(!all && mode === "최고 제외"),
            n - Number(!all && mode === "최저 제외"),
          );
          if (
            discount.reduce((a, b) => a + b, 0) * 100 !==
            discount.length * (price - mean)
          )
            return;
          const gains = values.filter((d) => price - d * 100 > cost).length;
          const losses = values.filter((d) => price - d * 100 < cost).length;
          const wanted =
            side === "이익을 낸"
              ? change
                ? n - losses
                : gains
              : side === "손해를 본"
                ? change
                  ? n - gains
                  : losses
                : side === "이익을 내지 못한"
                  ? change
                    ? losses
                    : n - gains
                  : change
                    ? gains
                    : n - losses;
          outcomes.add(wanted);
        }
        choose(0, []);
        return [...outcomes].sort((a, b) => a - b);
      };
      const expected = numbers(answer);
      expect(count(cap / 100, false)).toEqual(expected);
      expect(count(cap / 100, true)).not.toEqual(expected);
      expect(count(cap / 100, false, true)).not.toEqual(expected);
      expect(count(Math.min(20, price / 100 - 1), false)).not.toEqual(expected);
      if (mode !== "전체")
        expect(count(cap / 100, false, false, true)).not.toEqual(expected);
    }
    const row = f.cases[4];
    expect(f.solve(row.content.replace("가장 비싸게", "가장 싸게"))).toBe(
      "$2$개 또는 $3$개",
    );
  });
});

describe("소금물의 농도와 두 가지 순서", () => {
  it("매번 두 그릇에서 실제로 덜고 다시 합쳐 전체 소금을 확인하고 비교의 등호를 바꿔 본다", () => {
    const f = get("exchange");
    for (const { content, parameters, answer } of f.cases) {
      const [rate, mass, a, b, unit, target] = numbers(content);
      const source = content.includes("같은 양의 물")
        ? "희석"
        : content.includes("나에는 물")
          ? "용해"
          : "그대로";
      const [right, amount] = source === "용해" ? [b, a] : [a, b];
      const metric = content.includes("나눈") ? "비" : "차";
      const rule = content.match(/이상|미만|이하|초과/)![0] as
        "이상" | "미만" | "이하" | "초과";
      expect(parameters).toEqual({
        source,
        rate,
        mass,
        right,
        amount,
        metric,
        target,
        rule,
      });
      const m = source === "희석" ? mass * 2 : mass,
        n = source === "용해" ? amount + right : amount;
      const first = (mass * rate) / 100,
        second = source === "용해" ? right : (right * amount) / 100;
      const expected: number[] = [],
        signs = new Set<number>();
      let boundary = false;
      for (let size = unit; size <= Math.min(m, n); size += unit) {
        const takenA = (first * size) / m,
          takenB = (second * size) / n;
        const left = first - takenA + takenB,
          last = second - takenB + takenA;
        expect(left + last).toBeCloseTo(first + second, 10);
        const u = (left * 100) / m,
          v = (last * 100) / n;
        expect(Math.min(u, v)).toBeGreaterThan(0);
        const value =
          metric === "차" ? Math.abs(u - v) : Math.max(u, v) / Math.min(u, v);
        if (value === target) boundary = true;
        const fits = {
          이상: value >= target,
          초과: value > target,
          미만: value < target,
          이하: value <= target,
        };
        if (fits[rule]) expected.push(size);
        signs.add(Math.sign(u - v));
      }
      expect(expected).toEqual(numbers(answer));
      expect(signs.has(1) && signs.has(-1) && boundary).toBe(true);
      const reverse = {
        이상: "초과",
        초과: "이상",
        이하: "미만",
        미만: "이하",
      };
      expect(f.solve(content.replace(rule, reverse[rule]))).not.toBe(answer);
      expect(() => f.solve(content.replace("서로 바꾸어", "한쪽만"))).toThrow();
    }
    const page = f.cases[0].content;
    expect(numbers(f.solve(page.replace("6\\%", "8\\%")))).toEqual([
      50, 100, 400,
    ]);
  });

  it("남기고 난 뒤 소금과 전체 질량을 따로 추적하고 양쪽의 탈락 후보가 반대 순서에서는 통과함을 보인다", () => {
    const f = get("order");
    for (const { content, parameters, answer } of f.cases) {
      const [start, amount, remain, , range] = content.split(". ");
      const [p, m] = numbers(start),
        [value] = numbers(amount),
        [, r] = numbers(remain),
        [l, h] = numbers(range);
      const [left, right] = [...range.matchAll(/\\le |</g)].map(
        (m) => m[0] !== "<",
      );
      const water = amount.includes("무거운")
        ? ["추가", value]
        : amount.includes("배인")
          ? ["배수", value]
          : ["같음"];
      expect(parameters).toEqual({ p, m, water, r, l, h, left, right });
      const test = (x: number) => {
        const w =
          water[0] === "같음" ? x : water[0] === "추가" ? x + value : x * value;
        const orders = [true, false].map((saltFirst) => {
          let total = m + (saltFirst ? x : w);
          let salt = (m * p) / 100 + (saltFirst ? x : 0);
          total /= r;
          salt /= r;
          total += saltFirst ? w : x;
          salt += saltFirst ? 0 : x;
          return Math.round(salt * 100 * r) / Math.round(total * r);
        });
        const meets = orders.map(
          (y) => (y > l || (left && y === l)) && (y < h || (right && y === h)),
        );
        return { orders, meets };
      };
      const expected = [];
      for (let x = 1; x <= 2 * m; x++) {
        const { orders, meets } = test(x);
        if (orders[0] >= orders[1])
          throw Error(`두 순서의 농도가 뒤집힘 x = ${x}`);
        if (meets.every(Boolean)) expected.push(x);
      }
      expect(numbers(answer)).toEqual(expected);
      const first = expected[0],
        last = expected.at(-1)!;
      expect(test(first - 1).meets).toEqual([false, true]);
      expect(test(last + 1).meets).toEqual([true, false]);
      expect(test(first - Number(!left)).orders[0]).toBe(l);
      expect(test(last + Number(!right)).orders[1]).toBe(h);
      expect(
        f.solve(
          content.replace(left ? "\\le y" : "<y", left ? "<y" : "\\le y"),
        ),
      ).not.toBe(answer);
      expect(
        f.solve(
          content.replace(right ? "y\\le " : "y<", right ? "y<" : "y\\le "),
        ),
      ).not.toBe(answer);
      expect(() => f.solve(content.replace(`{1}{${r}}`, "{1}{0}"))).toThrow();
      expect(() =>
        f.solve(content.replace("어느 쪽을 먼저 넣어도 ", "")),
      ).toThrow();
    }
  });
});

describe("두 제품과 다시 섞은 원액", () => {
  it("두 금속의 실제 무게를 다시 배분하고 각 제품 기록을 하나씩 뺐을 때의 반례를 만든다", () => {
    const f = get("alloys");
    for (const { content, answer, parameters } of f.cases) {
      const [intro, division, , one, two] = content.split(". ");
      const [m, n] = numbers(intro),
        [e, h, g, j] = numbers(division);
      const a = (m * e) / h,
        b = (n * g) / j,
        c = m - a,
        d = n - b;
      function report(line: string) {
        return [
          line.includes("비는")
            ? "비"
            : line.includes("그램") || line.includes("mathrm")
              ? "무게"
              : line.includes("아연")
                ? "아연"
                : "구리",
          ...numbers(line),
        ];
      }
      expect(parameters).toEqual({
        m,
        n,
        e,
        f: h,
        g,
        h: j,
        one: report(one),
        two: report(two),
      });
      const [p, q] = numbers(answer);
      const agrees = (
        line: string,
        x: number,
        y: number,
        u: number,
        v: number,
      ) => {
        const copper = x * u + y * v,
          zinc = x * (100 - u) + y * (100 - v);
        const [first, second] = numbers(line);
        if (line.includes("비는")) return copper * second === zinc * first;
        if (line.includes("든 구리")) return copper === first * 100;
        return (line.includes("구리") ? copper : zinc) === first * (x + y);
      };
      expect(a * d - b * c).not.toBe(0);
      const matches = [];
      for (let u = 1; u < 100; u++)
        for (let v = 1; v < 100; v++)
          if (agrees(one, a, b, u, v) && agrees(two, c, d, u, v))
            matches.push([u, v]);
      expect(matches).toEqual([[p, q]]);
      // Alter the initial percentages by a small opposite pair. The
      // retained record stays exact; the omitted one changes.
      for (const [i, j, k, l] of [
        [a, b, c, d],
        [c, d, a, b],
      ]) {
        const u = 100 * p + j,
          v = 100 * q - i;
        expect(u < 10000 && v > 0).toBe(true);
        expect(i * u + j * v).toBe(100 * (i * p + j * q));
        expect(k * u + l * v).not.toBe(100 * (k * p + l * q));
      }
      expect(() =>
        f.solve(content.replace(`{${e}}{${h}}`, `{${g}}{${j}}`)),
      ).toThrow();
      expect(() =>
        f.solve(content.replace(`{${g}}{${j}}`, `{${g}}{0}`)),
      ).toThrow();
    }
    const problem = f.cases[0].content;
    expect(f.solve(problem.replace("50\\%", "55\\%"))).toBe(
      "가 $90\\%$, 나 $\\frac{75}{2}\\%$",
    );
  });

  it("처음 병 수, 남긴 비율, 더 넣은 병과 마지막 두 기록을 독립적으로 검사하고 각 단서의 반례를 찾는다", () => {
    const f = get("bottles");
    let fractionalRefill = false;
    for (const { content, parameters, answer } of f.cases) {
      const [intro, kept, , law, report] = content.split(". ");
      const [p, m, q, n] = numbers(intro),
        [a, b] = numbers(kept);
      const rule = law.includes("절반")
        ? "절반"
        : law.includes("$2$병")
          ? "합"
          : law.includes("다른")
            ? "다른"
            : "같은";
      const mode = report.includes("소금물에 든")
        ? "전체 미상"
        : report.includes("농도")
          ? "농도"
          : "소금";
      const [s, t] = numbers(report);
      expect(parameters).toEqual({
        p,
        m,
        q,
        n,
        a,
        b,
        rule,
        report: [mode, s, t],
      });
      const finalMass = mode === "전체 미상" ? (100 * s) / t : s;
      const finalSalt =
        mode === "전체 미상" ? s : mode === "소금" ? t : (s * t) / 100;
      const finalRate = (100 * finalSalt) / finalMass;
      const matches: string[] = [];
      const relax = new Set<string>();
      // Even a single kind contributes less than the final mass before
      // refilling. Widen that exhaustive bound for missing-clue witnesses.
      const upper = Math.max(
        60,
        Math.ceil((finalMass * b) / (a * Math.min(m, n))),
      );
      for (const kind of ["가", "나"]) {
        const size = kind === "가" ? m : n;
        const rate = kind === "가" ? p : q;
        for (let x = 1; x < upper; x++)
          for (let y = 1; y < upper; y++) {
            const chosen = kind === "가" ? x : y;
            const count =
              rule === "절반"
                ? chosen / 2
                : rule === "합"
                  ? x + y - 2
                  : rule === "다른"
                    ? x + y - chosen
                    : chosen;
            const mixed = m * x + n * y;
            const salt100 = m * x * p + n * y * q;
            const remaining = finalMass * b - mixed * a;
            const saltGap = finalSalt * 100 * b - salt100 * a;
            if (
              remaining > 0 &&
              remaining % (b * size) === 0 &&
              remaining * rate === saltGap &&
              remaining !== b * size * count
            )
              relax.add("추가 규칙");
            if (count <= 0) continue;
            const added = count * size;
            const wet = mixed * a + added * b,
              dry = salt100 * a + added * b * rate;
            const W = wet === finalMass * b,
              D = dry === 100 * finalSalt * b,
              R = dry === finalRate * wet;
            if (!Number.isInteger(count)) {
              if (W && D) fractionalRefill = true;
              continue;
            }
            const left = finalMass - added;
            if (
              left > 0 &&
              left < mixed &&
              left * b !== mixed * a &&
              left * salt100 === mixed * (100 * finalSalt - added * rate)
            )
              relax.add("남긴 비율");
            const [first, second] =
              mode === "소금" ? [W, D] : mode === "농도" ? [W, R] : [D, R];
            if (first && !second) relax.add("뒤 기록");
            if (!first && second) relax.add("앞 기록");
            if (first && second)
              matches.push(
                `처음 가 $${x}$병과 나 $${y}$병, 추가 ${kind} $${count}$병`,
              );
          }
      }
      expect(matches.join(" 또는 ")).toBe(answer);
      expect(relax, content).toEqual(
        new Set(["추가 규칙", "남긴 비율", "뒤 기록", "앞 기록"]),
      );
      expect(() =>
        f.solve(content.replace(`{${a}}{${b}}`, `{${b}}{${b}}`)),
      ).toThrow();
    }
    expect(fractionalRefill).toBe(true);
    const problem = f.cases[0].content;
    expect(f.solve(problem.replace("600\\,", "400\\,"))).not.toBe(
      f.cases[0].answer,
    );
  });
});

describe("분수와 연립방정식의 해를 거꾸로 확인", () => {
  it("부호 하나를 고정하지 않고 작은 정수 격자에서 세 식의 절댓값을 직접 비교한다", () => {
    const f = get("equal-magnitudes"),
      sizes = new Set<number>();
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [p, t, q, c, , ...tail] = numbers(content);
      const r = tail.at(-1)!;
      // The numerator sum is fixed, so even permuting or scaling
      // the three denominators repeats the same sign comparison.
      const sorted = [p, q, r].sort((a, b) => a - b);
      const profile = sorted.map((n) => n / sorted[0]).join(",");
      expect(profiles.has(profile), content).toBe(false);
      profiles.add(profile);
      const s = content.includes("{x+y}") ? 1 : -1;
      const positive = content.includes("양수");
      expect(parameters).toEqual({ s, t, p, q, r, c, positive });
      const matches: string[] = [],
        withoutSign: string[] = [];
      const labels = content.split("의 절댓값")[0];
      const parse = labels.match(/-2x([+-])(\d*)y/)!;
      const d = (parse[1] === "+" ? 1 : -1) * Number(parse[2] || 1);
      expect(d).toBe(-s - t);
      // Certify the search grid for *all real* solutions of the
      // printed questions, including cases with a cancelling sum.
      let expectedSize = 0;
      for (const index of [0, 1, 2]) {
        const [u, v, w] = [p, q, r].map((m, i) =>
          (i === index) === positive ? m : -m,
        );
        if (u + v + w <= 0) continue;
        const z = c / (u + v + w);
        const y = ((v - u) * z) / (t - s),
          x = u * z - s * y;
        expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(80);
        expectedSize++;
      }
      for (let x = -80; x <= 80; x++)
        for (let y = -80; y <= 80; y++) {
          const values = [
            (x + s * y) * q * r,
            (x + t * y) * p * r,
            (c - 2 * x + d * y) * p * q,
          ];
          if (!values.every((v) => Math.abs(v) === Math.abs(values[0])))
            continue;
          const place = values.map((v) => v > 0 === positive);
          const pair = `$(${x},${y})$`;
          if (place.filter(Boolean).length === 1)
            matches[place.indexOf(true)] = pair;
          else withoutSign.push(pair);
        }
      const pairs = matches.filter(Boolean);
      expect(pairs).toHaveLength(expectedSize);
      sizes.add(pairs.length);
      expect(pairs.join(", ")).toBe(answer);
      // All-positive fractions also have equal magnitudes, and they
      // always violate the one-sign condition, even for rational pairs.
      const z = c / (p + q + r),
        y = ((q - p) * z) / (t - s),
        x = p * z - s * y;
      expect((c - 2 * x + d * y) / r).toBeCloseTo(z, 10);
      expect(z).toBeGreaterThan(0);
      for (const candidate of withoutSign)
        expect(pairs).not.toContain(candidate);
      expect(() => f.solve(content.replace(`y}{${p}}`, "y}{0}"))).toThrow();
    }
    expect(sizes).toEqual(new Set([1, 2, 3]));
    expect(f.solve(f.cases[0].content.replace("24-2x", "48-2x"))).toBe(
      "$(20,16)$, $(56,16)$",
    );
  });

  it("각 후보에서 두 수를 재구성해 원래 분모와 등식을 검사하고 영의 허용 여부를 한쪽씩 바꾼다", () => {
    const f = get("reciprocals");
    let equalX = false,
      equalY = false,
      zeroReciprocal = false;
    for (const { content, answer, parameters } of f.cases) {
      const [p, q, m, r, num] = numbers(content);
      const s =
        num === 0 ? 0 : content.split("=k")[1].includes("+\\frac") ? -num : num;
      const allowX = content.includes("$x\\ge"),
        allowY = content.includes("$y\\ge");
      expect(parameters).toEqual({ p, q, r, s, m, allowX, allowY });
      const values: number[] = [];
      const algebraic: number[] = [];
      // For x+y>0, the first relation gives 1/(x-y)<m/p. As
      // qr-ps>0, this bounds k by m+rm/p, including for negatives of x-y.
      const cap = m + (m * r) / p;
      expect(Number.isInteger(cap)).toBe(true);
      for (let k = 1; k <= cap; k++) {
        const v = (m * r - (k - m) * p) / (q * r - s * p);
        const u = (m - q * v) / p;
        if (v === 0) {
          expect(k).toBe(cap);
          continue;
        }
        if (u === 0) {
          zeroReciprocal = true;
          expect(numbers(answer)).not.toContain(k);
          continue;
        }
        const x = (1 / v + 1 / u) / 2,
          y = (1 / v - 1 / u) / 2;
        expect(x - y).not.toBe(0);
        expect(x + y).not.toBe(0);
        expect(p / (x - y) + q / (x + y)).toBeCloseTo(m, 9);
        expect(k - r / (x - y) - s / (x + y)).toBeCloseTo(m, 9);
        algebraic.push(k);
        const zeroX = Math.abs(x) < 1e-9,
          zeroY = Math.abs(y) < 1e-9;
        equalX ||= zeroX;
        equalY ||= zeroY;
        if ((zeroX ? allowX : x > 0) && (zeroY ? allowY : y > 0))
          values.push(k);
      }
      expect(numbers(answer)).toEqual(values);
      expect(algebraic.length).toBeGreaterThanOrEqual(values.length);
      for (const [variable, equal] of [
        ["x", allowX],
        ["y", allowY],
      ] as const) {
        const sign = equal ? "\\ge " : ">",
          change = equal ? ">" : "\\ge ";
        const newValues = numbers(
          f.solve(
            content.replace(`$${variable}${sign}0$`, `$${variable}${change}0$`),
          ),
        );
        expect(newValues.length - values.length).toBe(equal ? -1 : 1);
      }
      expect(() => f.solve(content.replace("x-y", "x+y"))).toThrow();
    }
    expect([equalX, equalY, zeroReciprocal]).toEqual([true, true, true]);
  });
});

describe("해의 개수에 관한 두 기록", () => {
  it("가능한 카드마다 모든 쌍을 다시 세며 어느 한 장 또는 한 기록을 빼도 새로운 답이 생긴다", () => {
    const f = get("equation-cards");
    const sizes = new Set<number>();
    const profiles = new Set<string>();
    type Pair = readonly [number, number];
    const counts = (list: readonly Pair[]) => {
      let many = 0,
        none = 0;
      for (const [i, [p, q]] of list.entries())
        for (const [r, s] of list.slice(i + 1)) {
          if (p !== r) continue;
          if (q === s) many++;
          else none++;
        }
      return [many, none];
    };
    for (const { content, parameters, answer } of f.cases) {
      const coeff = (s: string) =>
        Number(!s || s === "+" ? 1 : s === "-" ? -1 : s);
      const cards = [
        ...content.matchAll(/\$(-?\d*)x([+-]\d*)y=(-?\d+)\$/g),
      ].map((m) => [coeff(m[1]), coeff(m[2]), Number(m[3])]);
      const d = coeff(/ax([+-]\d*)y=b/.exec(content)![1]);
      const [infinite, none] = numbers(content).slice(-2);
      expect(parameters).toEqual({ cards, d, infinite, none });
      const group: Pair[] = cards.map(([p, q, c]) => [q / p, c / p]);
      expect(counts(group)[0]).toBeLessThan(infinite);
      // After dividing through by the coefficient of x, a new left
      // side contributes no special pairs. For an existing left side
      // it suffices to distinguish each known constant and new ones.
      const choices: Pair[] = [];
      const groups: string[] = [];
      for (const u of new Set(group.map(([u]) => u))) {
        const constants = group.filter(([p]) => p === u).map(([, q]) => q);
        groups.push(
          [...new Set(constants)]
            .map((v) => constants.filter((q) => q === v).length)
            .sort()
            .join(","),
        );
        for (const v of new Set(constants.concat([90, 99]))) {
          choices.push([u, v]);
        }
      }
      // Ignore all printed coefficients and card order. Equal group
      // multiplicities and both tallies would repeat the same puzzle.
      const profile = [...groups.sort(), infinite, none].join("|");
      expect(profiles.has(profile), content).toBe(false);
      profiles.add(profile);
      choices.push([100, 100], [100, 200]);
      const fits = (rows: Pair[]) => {
        const [i, n] = counts(rows);
        return i === infinite && n === none;
      };
      const good = choices.filter((v) => fits([...group, v]));
      const extra = choices.filter((v) => !good.includes(v));
      const answers = good
        .map(([u, v]) => [d / u, (d * v) / u])
        .sort((a, b) => a[1] - b[1]);
      sizes.add(answers.length);
      expect(answers.map(([a, b]) => `$(${a},${b})$`).join(", ")).toBe(answer);
      expect(extra.some((v) => counts([...group, v])[0] === infinite)).toBe(
        true,
      );
      expect(extra.some((v) => counts([...group, v])[1] === none)).toBe(true);
      for (let i = 0; i < group.length; i++) {
        const rest = group.filter((_, j) => i !== j);
        expect(
          extra.some((v) => choices.some((z) => fits([...rest, v, z]))),
          content,
        ).toBe(true);
      }
      expect(() =>
        f.solve(
          content
            .replace(/\$\d+\$가지이고/, "$1$가지이고")
            .replace(/\$\d+\$가지이다/, "$99$가지이다"),
        ),
      ).toThrow();
      expect(() => f.solve(content.replace(/ax[+-]\d*y/, "ax+0y"))).toThrow();
    }
    expect(sizes).toEqual(new Set([1, 2, 3]));
    expect(f.solve(f.cases[0].content.replace("ax+4y", "ax+6y"))).toBe(
      "$(3,-9)$",
    );
  });

  it("두 값의 역할을 바꾸어 전수 확인하고 해가 양쪽에서 무수히 많은 반례와 상수항이 영인 해를 구분한다", () => {
    const family = get("exceptional-values");
    let bothInfinite = 0,
      sameValue = 0,
      zeroB = 0;
    for (const { content, parameters, answer } of family.cases) {
      const [, dc, ec, cc] = /\(k-a\)x([+-]\d+)y=(-?\d*)k([+-]\d+)/.exec(
        content,
      )!;
      const d = Number(dc),
        e = ec === "-" ? -1 : Number(ec || 1),
        c = Number(cc);
      const [mult, f] = numbers(content).slice(-2);
      expect(parameters).toEqual({ d, e, c, mult, f });
      // From the first equation y is determined for every x. Test
      // two different choices of x against the second equation. An
      // affine difference has zero, one or infinitely many roots.
      function result(a: number, b: number, k: number) {
        const rest = (x: number) =>
          d * d * x + (k - a) * (e * k + c - (k - a) * x) - d * b;
        if (rest(0) !== rest(1)) return "한 쌍";
        return rest(0) === 0 ? "무수히 많음" : "없음";
      }
      // These givens make both possible distances r-s give integral s.
      for (const gap of [2 * d, -2 * d])
        expect(Number.isInteger((gap - f) / (mult - 1))).toBe(true);
      const limit = Math.ceil((2 * Math.abs(d) + Math.abs(f)) / (mult - 1));
      const cap = limit + Math.abs(d);
      const answers: string[] = [];
      const removed = new Set<string>();
      for (let a = -cap; a <= cap; a++)
        for (let s = -limit; s <= limit; s++) {
          const r = mult * s + f;
          const b = ((r - a) * (e * r + c)) / d;
          if (result(a, b, r) !== "무수히 많음") continue;
          if (result(a, b, s) === "무수히 많음") {
            if (r === s) sameValue++;
            else bothInfinite++;
          }
          if (result(a, b, s) !== "없음") continue;
          if (b === 0) zeroB++;
          answers.push(`$(${a},${b},${r},${s})$`);
          for (let k = -cap - Math.abs(d); k <= cap + Math.abs(d); k++) {
            if (k !== r && k !== s) expect(result(a, b, k)).toBe("한 쌍");
          }
          for (const newB of [b - 1, b + 1])
            if (
              result(a, newB, r) !== "무수히 많음" &&
              result(a, newB, s) === "없음"
            )
              removed.add("무수히 많음");
          const newS = s + 100,
            newR = mult * newS + f;
          const newA = newR - d,
            newB = e * newR + c;
          if (
            result(newA, newB, newR) === "무수히 많음" &&
            result(newA, newB, newS) !== "없음"
          )
            removed.add("없음");
          const otherS = newA - d;
          if (
            newR !== mult * otherS + f &&
            result(newA, newB, newR) === "무수히 많음" &&
            result(newA, newB, otherS) === "없음"
          )
            removed.add("두 값의 관계");
        }
      expect(answers.join(", ")).toBe(answer);
      expect(removed).toEqual(new Set(["무수히 많음", "없음", "두 값의 관계"]));
    }
    expect(bothInfinite).toBe(8);
    expect(sameValue).toBeGreaterThan(0);
    expect(zeroB).toBe(2);
    const p = family.cases[0].content;
    expect(family.solve(p.replace("r=2s", "r=4s"))).toBe(
      "$(-\\frac{11}{3},\\frac{64}{3},-\\frac{17}{3},-\\frac{5}{3})$, $(3,0,5,1)$",
    );
    expect(() => family.solve(p.replace("+2y=", "+3y="))).toThrow();
    expect(() => family.solve(p.replace("+2y=", "+0y="))).toThrow();
    expect(() => family.solve(p.replace("r=2s", "r=s"))).toThrow();
  });
});
