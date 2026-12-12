import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m2ReachAnchors,
  m2ReachFamilies,
} from "@/lib/examStudy/families/reasoning/m2Reach";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { stableStringify } from "@/lib/examStudy/identity";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";

const terms: Record<string, string> = {
  "m2-02-01-c9": "부등식의 성질 — 음수를 곱하거나 나눌 때",
  "m2-02-01-c10": "식의 값의 범위 구하기",
  "m2-02-04-c2": "연속하는 수 놓기",
  "m2-02-04-c3": "평균",
  "m2-02-04-c5": "판매 가격과 이익",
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
    const parts = tex.split(/(=|<|>|\\le\b|\\ge\b|\\ne\b)/);
    let prev: number | undefined;
    for (let i = 0; i < parts.length; i += 2) {
      const side = parts[i]
        .trim()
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
    for (const lesson of ["m2-02-01", "m2-02-04"]) {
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
