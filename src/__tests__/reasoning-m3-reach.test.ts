import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import lessons from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m3ReachAnchors,
  m3ReachFamilies,
} from "@/lib/examStudy/families/reasoning/m3Reach";
import * as middle3 from "@/lib/examStudy/families/reasoning/middle3";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";
import { displayWidth } from "@/lib/math/displayWidth";
import { compareFrac, evalTex } from "@/lib/middle/judge/texArith";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";

const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => i + lo);
const nums = (s: string) => Array.from(s.matchAll(/\d+/g), (m) => Number(m[0]));
const ordered = (ns: Iterable<number>) =>
  [...new Set(ns)].sort((a, b) => a - b);
const listed = (ns: Iterable<number>) =>
  ordered(ns)
    .map((n) => `$${n}$`)
    .join(", ");
const tuples = (rows: number[][]) =>
  rows.map((row) => `$(${row.join(",")})$`).join(", ");
function family(name: string) {
  const f = m3ReachFamilies.find((x) => x.id === `reasoning-m3-reach-${name}`);
  if (!f) throw Error(name);
  return f;
}
const terms: Record<string, string> = {
  "m3-02-01-c7": "$(ax+b)(cx+d)$의 전개",
  "m3-02-02-c8": "완전제곱식이 되기 위한 조건",
  "m3-02-03-c2": "공통부분을 한 문자로 놓기",
  "m3-02-03-c4": "항이 $4$개인 식의 인수분해",
  "m3-02-03-c5": "인수분해를 이용한 식의 값",
  "m3-03-01-c2": "이차방정식의 해",
  "m3-03-01-c6": "중근",
  "m3-03-01-c7": "제곱근을 이용한 이차방정식의 풀이",
  "m3-03-02-c6": "$x$의 계수가 짝수인 이차방정식의 근의 공식",
  "m3-04-01-c15": "이차함수 $y=a(x-p)^2+q$의 그래프",
  "m3-04-01-c16": "평행이동과 그래프의 모양",
  "m3-04-03-c3": "이차함수의 최댓값과 최솟값",
  "m3-04-03-c5": "일반형의 최댓값 · 최솟값 구하기",
  "m3-04-03-c6": "최댓값 · 최솟값의 활용",
};

it("실제 교재와 대본의 같은 핵심 개념에 차시마다 서로 다른 두 난도를 연결한다", () => {
  const sections = [
    ...new Set(Object.keys(terms).map((id) => id.split("-c")[0])),
  ];
  expect(Object.keys(m3ReachAnchors).sort()).toEqual(
    m3ReachFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(m3ReachAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const prefix of sections) {
    const pair = m3ReachFamilies.filter((f) =>
      m3ReachAnchors[f.id].every((id) => id.startsWith(prefix + "-c")),
    );
    expect(pair.map((f) => f.difficulty).sort()).toEqual(["심화상", "심화중"]);
    expect(
      m3ReachAnchors[pair[0].id].some((id) =>
        m3ReachAnchors[pair[1].id].includes(id),
      ),
    ).toBe(true);
  }
  for (const f of m3ReachFamilies) {
    expect(f.id).toMatch(/^reasoning-m3-reach-[a-z]+(?:-[a-z]+)*$/);
    expect(f.grade).toBe("중3");
    expect(f.title).not.toMatch(/심화|이용한|풀이|단계|\d/);
    const ids = m3ReachAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = bank.concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      const lesson = lessons.find((s) => s.sectionKey === concept.section)!;
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some(
          (line) =>
            line.role === "teacher" &&
            line.conceptIds.includes(id) &&
            line.markdown.includes(concept.term),
        ),
      ).toBe(true);
    }
  }
});

it("기존 중삼 저작 유형과 이름·근거·수치를 지운 발문이 겹치지 않는다", () => {
  const older: ReasoningFamily[] = Object.entries(middle3)
    .filter(([name]) => name !== "m3ReachFamilies")
    .flatMap(([, group]) => [...(Array.isArray(group) ? group : [group])]);
  const shape = (s: string) => s.replace(/\s|\$/g, "").replace(/\d+/g, "#");
  const words = new Set(
    older.flatMap((f) => f.cases.map((c) => shape(c.content))),
  );
  for (const key of ["id", "title", "insight"] as const) {
    const seen = new Set(older.map((f) => f[key]));
    for (const f of m3ReachFamilies) {
      expect(seen.has(f[key]), f.id).toBe(false);
      seen.add(f[key]);
    }
  }
  for (const f of m3ReachFamilies) {
    for (const s of new Set(f.cases.map((c) => shape(c.content)))) {
      expect(words.has(s), s).toBe(false);
      words.add(s);
    }
  }
});

for (const f of m3ReachFamilies) {
  describe(f.title, () => {
    it("원문과 통합 교정본을 전수 검산하고 답·갈래의 빈도와 출제 순환의 양 끝을 확인한다", () => {
      const author = createReasoningFamily(f);
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      for (const key of ["parameters", "content", "steps"] as const)
        expect(new Set(f.cases.map((c) => stableStringify(c[key]))).size).toBe(
          n,
        );
      for (const key of ["answer", "branch"] as const) {
        const frequencies = new Map<string, number>();
        for (const c of f.cases)
          frequencies.set(c[key], 1 + (frequencies.get(c[key]) ?? 0));
        expect(Math.max(...frequencies.values())).toBeLessThanOrEqual(n / 2);
      }
      const cycle = f.cases.map((_, i) => {
        const draft = author.generate(-31, i);
        const task = f.cases.find(
          (c) =>
            stableStringify(c.parameters) === stableStringify(draft.parameters),
        )!;
        const { corrected, changes } = proofreadReasoningCase(f, task);
        expect(changes, task.content).toEqual([]);
        expect(draft.content).toBe(corrected.content);
        expect(f.solve(task.content), task.content).toBe(task.answer);
        expect(f.solve(corrected.content)).toBe(corrected.answer);
        expect(f.solve(draft.content.replaceAll(" ", "\n"))).toBe(draft.answer);
        expect(verifyDraft(author, draft).errors, draft.content).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        if (!("scoring" in rubric.criteria[0])) {
          throw new Error("revision 2 rubric expected");
        }
        rubric.criteria[0].scoring.partial[0].condition = "다른 경우";
        for (const edit of [
          { content: draft.content + " 조건 변경" },
          { answer: draft.answer + "." },
          { parameters: { ...draft.parameters, branch: task.branch } },
          { figureSpec: { version: 1 } },
          { solution: task.steps.slice(1).join("\n") },
          { rubric },
        ])
          expect(author.verify({ ...draft, ...edit }).valid).toBe(false);
        return task;
      });
      expect(new Set(cycle).size).toBe(n);
      cycle.forEach((c, i) => {
        const next = cycle[(i + 1) % n];
        expect(next.branch).not.toBe(c.branch);
        expect(next.answer).not.toBe(c.answer);
      });
      const wrong = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "오답" })),
      });
      expect(wrong.verify(wrong.generate(0, 0)).valid).toBe(false);
    });

    it("발문·교사용 풀이·채점 근거의 표기와 지면 분량을 점검한다", () => {
      const formulas = new Set<string>();
      for (const c of f.cases) {
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        for (const step of c.steps) expect(step).toMatch(/다\.$/);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect
          .soft(estimateSolutionPx(c.steps.join("\n")), c.content)
          .toBeLessThan(JASEUP_MEASURED_PX.answerSolutionsFull);
        expect(c.methods.length).toBeGreaterThanOrEqual(3);
        for (const method of c.methods) {
          const fields = Object.values(method);
          expect(new Set(fields).size).toBe(4);
          for (const s of fields)
            expect.soft(displayWidth(s), s).toBeLessThan(120);
        }
        const text = [
          f.insight,
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap(Object.values),
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|\$\$|[?？①-⑳]|\d+\s*단계|(?:보자|하자|놓자|쓰자|합니다|해요)\.|미분|판별식|근과 계수|나머지정리|고등|좌표평면|이차부등식|등차수열|\\mathrm|\\text/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
            formulas.add(tex);
            return "";
          }),
        ).not.toMatch(/[$\\a-zA-Z\d]/);
      }
      // proofreadReasoningCase already renders every formula with KaTeX strict.
      for (const s of formulas)
        expect.soft(displayWidth(`$${s}$`), s).toBeLessThanOrEqual(52);
    });

    it("각 기호와 조건의 훼손, 숫자 범위 초과, 추가 그림을 모두 거부한다", () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const broken = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(broken);
          } catch {
            continue;
          }
          throw Error(broken);
        }
        for (const m of content.matchAll(/\d+/g)) {
          const broken =
            content.slice(0, m.index) +
            "99999999" +
            content.slice(m.index! + m[0].length);
          expect(() => f.solve(broken), broken).toThrow();
        }
        for (const broken of [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 조건 추가",
          content.replace(/\$[^$]*\$/, ""),
        ])
          expect(() => f.solve(broken)).toThrow();
        expect(() => f.solve(content, {})).toThrow();
      }
    });
  });
}

// Require a genuine solvable counterexample after changing only the given
// being tested. Rejection of the edited syntax never counts as evidence.
function differs(
  f: ReasoningFamily,
  c: ReasoningCase,
  positions: number[],
  options: number[],
) {
  const witness = options.find((value) => {
    let index = 0;
    const edit = c.content.replace(/\d+/g, (s) =>
      positions.includes(index++) ? String(value) : s,
    );
    if (f.cases.some((other) => other.content === edit)) return false;
    try {
      return f.solve(edit) !== c.answer;
    } catch {
      return false;
    }
  });
  expect(witness, `${c.content} / ${positions}`).toBeDefined();
}

const swapped = family("swapped-terms");
it.each(swapped.cases)(
  "두 전개식의 네 항을 모두 더해 확인한다 · $parameters",
  (c) => {
    const [m, n, m2, n2, value, total] = nums(c.content);
    expect([m2, n2]).toEqual([m, n]);
    const kind = c.content.includes("차의") ? "차의 절댓값" : "합";
    expect(c.parameters).toEqual({ m, n, kind, value, total });
    const rows: number[][] = [];
    for (let a = 1; a < total; a++)
      for (let b = 1; b < total; b++) {
        const p = m * b + n * a,
          q = m * a + n * b;
        if (
          m * n + p + a * b === total &&
          (kind === "합" ? p + q : Math.abs(p - q)) === value
        )
          rows.push([a, b]);
      }
    expect(c.answer).toBe(tuples(rows));
    differs(swapped, c, [0, 2], range(2, 19));
    differs(swapped, c, [1, 3], range(2, 19));
    differs(swapped, c, [4], range(1, 250));
    differs(swapped, c, [5], range(1, 250));
    expect(() =>
      swapped.solve(c.content.replace("첫째 식", "둘째 식")),
    ).toThrow();
  },
);

const largest = family("largest-coefficient");
it.each(largest.cases)(
  "모든 배치와 서로 다른 조건을 푼 반례를 대조한다 · $parameters",
  (c) => {
    const [sum, limit] = nums(c.content);
    const goal = c.content.includes("차의 절댓값")
      ? "$x^2$의 계수와 상수항의 차의 절댓값"
      : "$x^2$의 계수";
    expect(c.parameters).toEqual({ sum, limit, goal });
    const scores = new Map<number, number[]>();
    let relaxed = 0;
    for (let a = 1; a <= limit; a++)
      for (let d = 1; d <= limit; d++)
        for (let b = 1; b <= limit; b++) {
          const x = sum - a - d - b;
          if (x < 1 || Math.max(a, d, b, x) !== limit) continue;
          const value = a * d + b * x;
          relaxed = Math.max(relaxed, value);
          if (new Set([a, b, x, d]).size < 4) continue;
          const possibilities = scores.get(value) ?? [];
          possibilities.push(
            goal.endsWith("계수") ? a * x : Math.abs(a * x - b * d),
          );
          scores.set(value, possibilities);
        }
    const top = Math.max(...scores.keys());
    expect(relaxed).toBeGreaterThan(top);
    expect(c.answer).toBe(
      `최댓값은 $${top}$, 가능한 값은 ${listed(scores.get(top)!)}`,
    );
    differs(largest, c, [0], [sum - 1, sum + 1]);
    differs(largest, c, [1], [limit + 1, limit - 1]);
    expect(() => largest.solve(c.content.replace("서로 다른 ", ""))).toThrow();
  },
);

const repairs = family("two-repairs");
it.each(repairs.cases)(
  "각 항을 양쪽으로 직접 바꾸어 네 방향을 모두 검사한다 · $parameters",
  (c) => {
    const [, step, change] = nums(c.content);
    expect(c.parameters).toEqual({ step, change });
    const valid: number[][] = [];
    let up = false,
      down = false;
    for (let a = 1; a <= step + 4 * change; a++)
      for (const sign of [-1, 1]) {
        const b = ((a + sign * step) / 2) ** 2;
        if (
          !Number.isInteger(b) ||
          !b ||
          Math.abs(a * a - 4 * b) !== 4 * change
        )
          continue;
        valid.push([a, b]);
        if (sign > 0) up = true;
        else down = true;
      }
    expect(down).toBe(true);
    expect(c.answer).toBe(
      `${tuples(valid)}, $a$는 ${up ? "늘릴 수도 줄일 수도 있다" : "반드시 줄여야 한다"}`,
    );
    differs(repairs, c, [1], range(1, 2 * change));
    differs(repairs, c, [2], range(1, 100));
    expect(() =>
      repairs.solve(c.content.replace("처음 식", "바꾼 식")),
    ).toThrow();
  },
);

const cost = family("square-cost");
it.each(cost.cases)(
  "원래 두 수에서 목표까지 필요한 모든 변경 횟수로 비교한다 · $parameters",
  (c) => {
    const [, a, b, , p, q] = nums(c.content);
    expect(c.parameters).toEqual({ a, b, p, q });
    // Reaching x² bounds the two move counts. Consider both signs of each move.
    let best = p * a + q * b;
    const ts = new Set<number>();
    for (let i = 0; i * p <= best; i++)
      for (let j = 0; i * p + j * q <= best; j++) {
        for (const u of [a - i, a + i])
          for (const v of [b - j, b + j]) {
            if (u * u !== 4 * v) continue;
            const spent = i * p + j * q;
            if (spent < best) ts.clear();
            best = spent;
            ts.add(u / 2);
          }
      }
    const forms = ordered(ts)
      .map((t) => `$(x+${t})^2$`)
      .join(", ");
    expect(c.answer).toBe(`최소 비용은 $${best}$점, 가능한 식은 ${forms}`);
    for (const i of [1, 2, 4, 5]) differs(cost, c, [i], range(1, 25));
    expect(() => cost.solve(c.content.replace("하나를", "둘을"))).toThrow();
  },
);

const paired = family("paired-values");
it.each(paired.cases)(
  "원래 네 항과 한쪽 등식만 맞는 반례를 구한다 · $parameters",
  (c) => {
    const [, h, h2, p, , k, k2, q] = Array.from(
      c.content.matchAll(/-?\d+/g),
      (m) => Number(m[0]),
    );
    expect([h, k]).toEqual([h2, k2]);
    expect(c.parameters).toEqual({ h: -h, k: -k, p, q });
    const hits: number[][] = [];
    const missing = new Set<string>();
    // q times the first equation minus p times the second gives a line
    // through any possible pair, so two exact hits exhaust its intersection.
    for (let x = -60; x <= 60; x++)
      for (let y = -60; y <= 60; y++) {
        const left = x * x + x * y + h * x + h * y,
          right = y * y + x * y + k * x + k * y;
        if (left === p && right === q) hits.push([x, y]);
        if (left === p && right !== q && right < p) missing.add("둘째 식");
        if (right === q && left !== p && left > q) missing.add("첫째 식");
      }
    expect(missing.size).toBe(2);
    expect(hits).toHaveLength(2);
    hits.sort(([x, y], [u, v]) => x + y - u - v);
    expect(c.answer).toBe(
      `${tuples(hits)}이며 주장은 ${hits.some(([x, y]) => x <= y) ? "옳지 않다" : "옳다"}`,
    );
    // Shift x and y in opposite directions while leaving their sum
    // fixed. The two observed values survive and the new pairs must
    // be recomputed, even when the direction of the claim changes.
    const edits = range(2 + h, -k - 2).map((delta) => ({
      delta,
      text: c.content.replace(/-(\d+)x-\1y/g, (_, n: string) => {
        const next = Number(n) + (Number(n) === -h ? delta : -delta);
        return `-${next}x-${next}y`;
      }),
    }));
    const fresh = edits.find(
      (e) => !paired.cases.some((o) => o.content === e.text),
    )!;
    const moved = hits.map(([x, y]) => [x + fresh.delta, y - fresh.delta]);
    expect(paired.solve(fresh.text)).toBe(
      `${tuples(moved)}이며 주장은 ${moved.every(([x, y]) => x > y) ? "옳다" : "옳지 않다"}`,
    );
    expect(() =>
      paired.solve(c.content.replace("반드시 $x>y$", "반드시 $x\\ge y$")),
    ).toThrow();
  },
);

const multiples = family("common-multiple");
it.each(multiples.cases)(
  "두 몫의 독립 범위와 실제 상한 증거 두 쌍을 검사한다 · $parameters",
  (c) => {
    const [m, n, r, s, , , , constant] = nums(c.content);
    expect(c.parameters).toEqual({ m, n, r, s, c: constant });
    const value = (x: number, y: number) =>
      x * x + 2 * x * y + y * y - constant;
    const sample = range(0, 9).flatMap((i) =>
      range(0, 9).map((j) => value(m * i + r, n * j + s)),
    );
    const top = Number(c.answer.slice(1, -1));
    expect(sample.every((x) => x % top === 0)).toBe(true);
    const witnesses = c.steps
      .filter((step) => step.startsWith("몫이 차례로"))
      .map((step) => {
        const [i, j, x, y] = nums(step);
        expect([x, y]).toEqual([m * i + r, n * j + s]);
        expect(step).toContain(`=${value(x, y)}$이다.`);
        return Math.abs(value(x, y));
      });
    expect(witnesses).toHaveLength(2);
    const common = range(1, Math.min(...witnesses)).filter((d) =>
      witnesses.every((x) => x % d === 0),
    );
    expect(common.at(-1)).toBe(top);
    for (const i of [0, 1, 2, 3]) differs(multiples, c, [i], range(1, 48));
    differs(
      multiples,
      c,
      [7],
      range(1, 19).map((v) => v * v),
    );
    expect(() => multiples.solve(c.content.replace("모든", "어떤"))).toThrow();
  },
);

const shared = family("shared-solution");
it.each(shared.cases)(
  "두 식의 실제 해를 비교하고 일차와 중근을 별도로 조사한다 · $parameters",
  (c) => {
    const [, a, b, , l, , d, e] = nums(c.content);
    expect(c.parameters).toEqual({ a, b, l, c: d, d: e });
    const f = (x: number) => x * x - a * x + b,
      g = (x: number) => l * x * x - d * x + e;
    const both = range(-100, 100).filter((x) => !f(x) && !g(x));
    expect(both).toHaveLength(1);
    const [r] = both;
    const solo = new Set<string>(),
      repeated = new Set<string>();
    // Try reduced multipliers. At a double root the entire polynomial
    // equals its leading coefficient times (x-r)², checked on three inputs.
    for (let m = 1; m <= 64; m++)
      for (let n = -9; n <= 9; n++) {
        if (range(2, m).some((t) => m % t === 0 && n % t === 0)) continue;
        const k =
          m === 1
            ? String(n)
            : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${m}}`;
        const h = (x: number) => m * f(x) + n * g(x);
        if (m + n * l === 0) {
          if (h(0) !== h(1) && !h(r)) solo.add(k);
        } else if ([0, 1, 2].every((x) => h(x) === (m + n * l) * (x - r) ** 2))
          repeated.add(k);
      }
    expect(solo.size).toBe(1);
    expect(repeated.size).toBeLessThanOrEqual(1);
    expect(c.answer).toBe(
      `공통해는 $x=${r}$이고 가능한 경우는 $k=${[...solo][0]}$인 일차방정식${repeated.size ? `과 $k=${[...repeated][0]}$인 이차방정식` : ""}`,
    );
    // Rescale only the second equation: its roots stay put, but the
    // multiplier that removes the quadratic term must change.
    const changed = range(2, 9).flatMap((scale) => {
      if ((scale * d) / l >= 100 || (scale * e) / l >= 1000) return [];
      const next = c.content.replace(
        `${l}x^2-${d}x+${e}=0`,
        `${scale}x^2-${(scale * d) / l}x+${(scale * e) / l}=0`,
      );
      return shared.cases.some((o) => o.content === next)
        ? []
        : [{ scale, next }];
    })[0];
    const rescaled = shared.solve(changed.next);
    expect(rescaled).toContain(
      `공통해는 $x=${r}$이고 가능한 경우는 $k=-\\frac{1}{${changed.scale}}$인 일차방정식`,
    );
    expect(rescaled).not.toBe(c.answer);
    // Replacing one equation by a square centred at a different root
    // either changes the common root or leaves no common solution.
    for (const original of [f, g]) {
      const alt =
        range(1, 10).find((x) => x !== r && original(x) === 0) ?? r + 1;
      const roots = range(0, 20).filter(
        (x) => original(x) === 0 && (x - alt) ** 2 === 0,
      );
      expect(roots).not.toEqual([r]);
    }
    expect(() =>
      shared.solve(c.content.replace("정확히 같아지는", "하나라도 겹치는")),
    ).toThrow();
  },
);

const repeated = family("repeated-roots");
it.each(repeated.cases)(
  "같은 방정식은 한 번만 세고 경계 밖 번호도 직접 대입한다 · $parameters",
  (c) => {
    const [, a, , b, h, , count] = nums(c.content);
    expect(c.parameters).toEqual({ a, b, h, count });
    const seen = new Set<number>(),
      overlaps = new Set<number>();
    const valid: number[] = [];
    let values = "";
    for (let k = 1; k <= 100; k++) {
      const extent = (a + b) * k + h;
      for (let x = -extent; x <= extent; x++)
        if ((x - a * k) ** 2 === (b * k - h) ** 2) {
          if (seen.has(x)) overlaps.add(x);
          seen.add(x);
        }
      if (overlaps.size === count) {
        valid.push(k);
        values = listed(overlaps);
      }
      if (overlaps.size > count) break;
    }
    expect(overlaps.size).toBe(count + 1);
    expect(valid).toEqual(range(valid[0], valid.at(-1)!));
    expect(c.answer).toBe(
      `$${valid[0]}\\le n\\le ${valid.at(-1)}$, 두 번 나온 해는 ${values}`,
    );
    for (const i of [1, 4, 6]) differs(repeated, c, [i], range(1, 12));
    if (a === 3)
      expect(repeated.solve(c.content.replace("(2k-", "(k-"))).not.toBe(
        c.answer,
      );
    else differs(repeated, c, [3], range(2, 9));
    expect(() => repeated.solve(c.content.replace("서로 다른 ", ""))).toThrow();
  },
);

const transfer = family("root-transfer");
it.each(transfer.cases)(
  "두 실근에서 정수만큼 떨어진 모든 배수를 대조한다 · $parameters",
  (c) => {
    const equations = Array.from(
      c.content.matchAll(/\$(\d+)x\^2-(\d+)x([+-]\d+)=0\$/g),
      (m) => m.slice(1).map(Number),
    );
    const [[a, b, r], [p, q, s]] = equations;
    expect(c.parameters).toEqual({ a, b, c: r, p, q, r: s });
    const roots = ([u, v, w]: number[]) =>
      [1, -1].map(
        (sign) => (v + sign * Math.sqrt(v * v - 4 * u * w)) / (2 * u),
      );
    const [large, small] = roots(equations[0]);
    const targets = roots(equations[1]);
    const actual: string[] = [];
    // Conjugation sends the two source roots to the two target roots in
    // some order. Their separation bounds the absolute multiplier.
    const max = Math.ceil((targets[0] - targets[1]) / (large - small)) + 1;
    for (let m = max; m >= -max; m--)
      for (const [index, target] of targets.entries()) {
        const offset = target - m * large,
          n = Math.round(offset);
        if (Math.abs(offset - n) > 1e-8) continue;
        expect(m * small + n).toBeCloseTo(targets[1 - index], 10);
        const x = m * large + n;
        expect(p * x * x - q * x + s).toBeCloseTo(0, 9);
        actual.push(`$(${m},${n})$이면 ${index ? "작은" : "큰"} 근`);
      }
    expect(c.answer).toBe(actual.join(", "));
    // Shifting the source by one sends n to n-m. Shifting only the
    // target sends n to n+1. Both produce valid counterexamples.
    const print = ([u, v, w]: number[]) =>
      `$${u}x^2-${v}x${w > 0 ? "+" : ""}${w}=0$`;
    for (const [u, v, w] of equations) {
      const edit = c.content.replace(
        print([u, v, w]),
        print([u, v + 2 * u, w + u + v]),
      );
      expect(transfer.cases.some((o) => o.content === edit)).toBe(false);
      expect(transfer.solve(edit)).not.toBe(c.answer);
    }
    expect(() =>
      transfer.solve(c.content.replace("큰 근", "작은 근")),
    ).toThrow();
    expect(() =>
      transfer.solve(c.content.replace("정수의", "실수의")),
    ).toThrow();
  },
);

const above = family("integer-above");
it.each(above.cases)(
  "양의 근을 이웃한 정수와 비교하고 시작점과 등호를 각각 바꾼다 · $parameters",
  (c) => {
    const [, , m, , start] = nums(c.content),
      strict = c.content.includes("근보다 큰");
    expect(c.parameters).toEqual({ m, start, strict });
    const f = (k: number) => {
      const x = k + Math.sqrt(k * k + m);
      return strict ? Math.floor(x) + 1 : Math.ceil(x);
    };
    const exceptions = range(1, 2 * m + 5).filter((k) => f(k + 1) !== f(k) + 2);
    expect(exceptions.some((k) => k < start)).toBe(true);
    expect(exceptions.at(-1)).toBeLessThan(m);
    expect(c.answer).toBe(listed(exceptions.filter((k) => k >= start)));
    for (const k of exceptions.filter((k) => k >= start)) {
      expect(c.steps.join(" ")).toContain(`$f(${k})=${f(k)}$`);
      expect(c.steps.join(" ")).toContain(`$f(${k + 1})=${f(k + 1)}$`);
    }
    differs(above, c, [2], [m - 2, m + 2]);
    differs(above, c, [4], [1]);
    const other = c.content.replace(
      /근(?:과 같거나 그)?보다 큰/,
      strict ? "근과 같거나 그보다 큰" : "근보다 큰",
    );
    expect(above.solve(other)).not.toBe(c.answer);
    expect(() =>
      above.solve(c.content.replace("양의 근", "음의 근")),
    ).toThrow();
    expect(() =>
      above.solve(c.content.replace("가장 작은", "가장 큰")),
    ).toThrow();
  },
);

const scrambled = family("scrambled-values");
it.each(scrambled.cases)(
  "꼭짓점을 옮기며 세 관측값을 재현하고 한 값씩 지웠을 때의 반례를 찾는다 · $parameters",
  (c) => {
    const [a, , , h, k, ...values] = Array.from(
      c.content.matchAll(/-?\d+/g),
      (m) => Number(m[0]),
    );
    expect(c.parameters).toEqual({ a, h, k, values });
    const xs = [0, h, k];
    const rows: number[][] = [];
    // At most two vertices: the value of f(h) is fixed by the sum
    // for k=2h. Otherwise all six assignments are checked below.
    for (let p = -80; p <= 80; p++)
      for (const u of values) {
        const q = u - a * p * p;
        if (
          ordered(xs.map((x) => a * (x - p) ** 2 + q)).join() ===
          ordered(values).join()
        )
          rows.push([p, q]);
      }
    expect(rows.length).toBe(k === 2 * h ? 2 : 1);
    expect(c.answer).toBe(tuples(rows));
    const lost = new Set<number>();
    let changedShape = false,
      orders = 0;
    for (const u of values)
      for (const v of values) {
        if (v === u) continue;
        const w = values.find((y) => y !== u && y !== v)!;
        // Recover the leading coefficient without assuming the shape.
        const numerator = h * (w - u) - k * (v - u);
        if (numerator === a * h * k * (k - h)) orders++;
        else if (numerator !== 0) changedShape = true;
        // Prescribe only u, v at two of the inputs. A genuinely different third
        // reading (even at a nonintegral vertex) disproves redundancy.
        for (const [x1, x2, x3] of [
          [0, h, k],
          [0, k, h],
          [h, k, 0],
        ]) {
          const p = (a * (x2 * x2 - x1 * x1) + u - v) / (2 * a * (x2 - x1)),
            q = u - a * (x1 - p) ** 2;
          const y = a * (x3 - p) ** 2 + q;
          if (
            Math.abs(y - w) > 1e-7 &&
            Math.abs(y - u) > 1e-7 &&
            Math.abs(y - v) > 1e-7
          )
            lost.add(w);
        }
      }
    expect(orders).toBe(rows.length);
    expect(changedShape).toBe(true);
    expect(ordered(lost)).toEqual(ordered(values));
    // A vertical translation does not affect which order is possible.
    const delta = range(1, 9).find((d) => !values.includes(-d))!;
    const lifted = c.content.replace(
      /\$(-?\d+)\$/g,
      (_, n: string) => `$${Number(n) + delta}$`,
    );
    expect(scrambled.cases.some((o) => o.content === lifted)).toBe(false);
    expect(scrambled.solve(lifted)).toBe(
      tuples(rows.map(([p, q]) => [p, q + delta])),
    );
    expect(() =>
      scrambled.solve(c.content.replace("평행이동", "확대")),
    ).toThrow();
    expect(() =>
      scrambled.solve(c.content.replace("순서 없이", "입력 순서대로")),
    ).toThrow();
  },
);

const band = family("graph-band");
it.each(band.cases)(
  "두 차의 실제 최솟값을 입력별로 찾고 이동의 양쪽 경계를 대조한다 · $parameters",
  (c) => {
    const [a] = nums(c.content);
    const [, l, left, right, u, d] =
      /\$(\d*)x\^2(<|\\le )f\(x\)(<|\\le )(\d+)\(x-(\d+)\)/.exec(c.content)!;
    const lower = Number(l || 1),
      upper = Number(u),
      shift = Number(d);
    expect(c.parameters).toEqual({
      a,
      lower,
      upper,
      d: shift,
      left: left.trim(),
      right: right.trim(),
    });
    expect([lower, upper]).toEqual([a - 1, a + 1]);
    const low = Number(left === "<"),
      high = Number(right === "<");
    // The two gaps have leading term x² and even linear coefficients.
    // Their minima occur at integers. Scan until each stops decreasing.
    const smallest = (gap: (x: number) => number) => {
      let min = gap(0);
      for (const dir of [-1, 1]) {
        let best = gap(0);
        for (let x = dir; gap(x) < best; x += dir) best = gap(x);
        min = Math.min(min, best);
      }
      return min;
    };
    const [k] = nums(c.answer),
      bound = Math.floor(Math.sqrt(k / lower));
    const hits: number[][] = [];
    // At x=p and x=d the comparisons force lower*p² <= q <= k.
    for (let p = -bound; p <= bound; p++) {
      const bottom = smallest((x) => a * (x - p) ** 2 - lower * x * x);
      const top = smallest(
        (x) => upper * (x - shift) ** 2 + k - a * (x - p) ** 2,
      );
      for (let q = 0; q <= k; q++) {
        expect(bottom + q >= low && top - q - 1 >= high).toBe(false);
        if (bottom + q >= low && top - q >= high) hits.push([p, q]);
      }
    }
    expect(hits.length).toBeGreaterThan(0);
    expect(c.answer).toBe(`최솟값은 $${k}$, 그때의 $(p,q)$는 ${tuples(hits)}`);
    // Omitting either boundary leaves k unbounded below. Reinstating
    // each boundary with the opposite endpoint rule changes the answer.
    for (const [from, to] of [
      [left + "f(x)", (low ? "\\le " : "<") + "f(x)"],
      ["f(x)" + right, "f(x)" + (high ? "\\le " : "<")],
    ])
      expect(band.solve(c.content.replace(from, to))).not.toBe(c.answer);
    expect(
      band.solve(c.content.replace(`(x-${d})`, `(x-${shift + 1})`)),
    ).not.toBe(c.answer);
    // Without the prescribed shape, moving the upper parabola by
    // p=d gives another feasible triple with k no larger.
    const peak = (lower * upper * shift * shift) / (upper - lower);
    const alt = low ? Math.floor(peak) + 1 : Math.ceil(peak);
    expect(alt + high).toBeLessThanOrEqual(k);
    expect(hits).not.toContainEqual([shift, alt]);
    expect(() =>
      band.solve(c.content.replace("모든 실수", "어떤 실수")),
    ).toThrow();
    expect(() => band.solve(c.content.replace("정수", "실수"))).toThrow();
  },
);

const windowed = family("window-range");
it.each(windowed.cases)(
  "일반형을 가능한 범위의 양 끝과 내부의 모든 정수에 직접 대입한다 · $parameters",
  (c) => {
    const [a, , b, constant, width, spread] = Array.from(
      c.content.matchAll(/-?\d+/g),
      (m) => Number(m[0]),
    );
    expect(c.parameters).toEqual({ a, b, c: constant, width, spread });
    const evaluate = (x: number) => a * x * x + b * x + constant;
    // These data have an integral vertex. For a fixed width the spread
    // strictly increases as the interval's centre moves away from it:
    // one extreme stays put until the vertex leaves, then the difference
    // of the endpoint values grows linearly. At most one reflected pair.
    const vertex = -b / (2 * a);
    expect(Number.isInteger(vertex)).toBe(true);
    const starts: number[] = [];
    let high = 0,
      low = 0;
    for (let t = vertex - 100; t <= vertex + 100; t++) {
      const ys = range(t, t + width).map(evaluate);
      const max = Math.max(...ys),
        min = Math.min(...ys);
      if (max - min !== spread) continue;
      if (starts.length) expect([max, min]).toEqual([high, low]);
      high = max;
      low = min;
      starts.push(t);
    }
    expect(starts.length).toBe(starts[0] + width / 2 === vertex ? 1 : 2);
    expect(starts[0] + starts.at(-1)! + width).toBe(2 * vertex);
    expect(c.answer).toBe(
      `가능한 $t$는 ${listed(starts)}, 최댓값은 $${high}$, 최솟값은 $${low}$`,
    );
    expect(windowed.solve(c.content.replace(`y=${a}x`, `y=${-a}x`))).not.toBe(
      c.answer,
    );
    for (const i of [2, 3, 4]) differs(windowed, c, [i], range(1, 12));
    differs(
      windowed,
      c,
      [5],
      [spread + Math.abs(a) * 2 * width, Math.abs(a) * width * width * 3],
    );
    expect(() =>
      windowed.solve(
        c.content.replace("최댓값과 최솟값의 차", "최댓값과 최솟값의 합"),
      ),
    ).toThrow();
    expect(() => windowed.solve(c.content.replace("\\le x", "<x"))).toThrow();
  },
);

const sampled = family("sampled-extrema");
it.each(sampled.cases)(
  "입력 두 개를 독립적으로 고른 뒤 실제 모든 이웃과 비교하고 동률을 제거한다 · $parameters",
  (c) => {
    const [a, , m, b, n] = Array.from(c.content.matchAll(/-?\d+/g), (t) =>
      Number(t[0]),
    );
    expect(c.parameters).toEqual({ a, b, m, n });
    expect(c.content.match(a > 0 ? /최솟값/g : /최댓값/g)).toHaveLength(3);
    const extreme = a > 0 ? Math.min : Math.max;
    // Within [0,4b) all possible attaining inputs are present below.
    // Intersect the two equations for each pair without using an interval
    // partition or a chosen denominator. Test against all competing inputs.
    const even = range(-1, 2 * b + 1).map((i) => i * 2),
      multiples = range(-1, 5).map((i) => i * b);
    const heights = new Map<number, Set<number>>();
    for (const x of even)
      for (const y of multiples) {
        if (x === y) continue;
        const p = (x + y - (m - n) / (a * (x - y))) / 2;
        if (p < 0 || p >= 4 * b) continue;
        const q = m - a * (x - p) ** 2;
        const f = (t: number) => a * (t - p) ** 2 + q;
        if (
          Math.abs(extreme(...even.map(f)) - m) > 1e-7 ||
          Math.abs(extreme(...multiples.map(f)) - n) > 1e-7
        )
          continue;
        expect(Number.isInteger(q)).toBe(true);
        expect(Number.isInteger(p * 8)).toBe(true);
        const ps = heights.get(q) ?? new Set<number>();
        ps.add(p);
        heights.set(q, ps);
      }
    const answer = ordered(heights.keys()).map((q) => {
      const ps = ordered(heights.get(q)!);
      const p = ps[0];
      expect(ps).toContain(2 * b - p);
      expect(ps).toContain(2 * b + p);
      const positions = ps.slice(0, 2).map((x) => {
        const d = [1, 2, 4, 8].find((d) => Number.isInteger(d * x))!;
        return d === 1 ? x : `\\frac{${d * x}}{${d}}`;
      });
      return `$(${q},${positions.join(",")})$`;
    });
    expect(c.answer).toBe(answer.join(", "));
    // At p=0 either observation alone can be met with q=m or q=n,
    // and the other then fails. Also change each observation alone
    // with a still-solvable value, retaining every other clue.
    expect(m).not.toBe(n);
    for (const key of [m, n]) {
      const other = [-1, -2, 1]
        .map((d) => (key === m ? n + a * d : m - a * d))
        .find((x) => x && x !== key)!;
      expect(
        sampled.solve(c.content.replace(`$${key}$`, `$${other}$`)),
      ).not.toBe(c.answer);
    }
    differs(sampled, c, [0], [99]);
    differs(sampled, c, [3], [3, 5, 7, 9]);
    expect(() =>
      sampled.solve(c.content.replace("짝수일", "홀수일")),
    ).toThrow();
    expect(() =>
      sampled.solve(c.content.replace("정수배일", "양의 정수배일")),
    ).toThrow();
    expect(() => sampled.solve(c.content.replace("음이 아닌 ", ""))).toThrow();
    expect(() =>
      sampled.solve(
        c.content.replace(
          a > 0 ? "최솟값" : "최댓값",
          a > 0 ? "최댓값" : "최솟값",
        ),
      ),
    ).toThrow();
  },
);

// Use the middle-school print judge's BigInt fractions. Augment its
// notation for finite decimals, integer exponents and absolute differences.
// A link is checked only when both its sides are purely numeric; e.g. in
// "2p=15-3=12" this checks 15-3=12 without assuming anything about p.
function printedNumber(input: string) {
  const tex = input
    .trim()
    .replaceAll("\\frac", "\\dfrac")
    .replace(
      /(\d+)\.(\d+)/g,
      (_, i: string, d: string) =>
        `\\dfrac{${i}${d}}{1${"0".repeat(d.length)}}`,
    )
    .replace(/\^(\d)/g, "^{$1}")
    .replace(/([\d)}])\s*\(/g, "$1\\times(");
  if (!/^[\d(){}|+\s^-]+$/.test(tex.replace(/\\(?:times|div|dfrac)/g, "")))
    return;
  const inside = tex.startsWith("|") && tex.endsWith("|");
  if (tex.includes("|") && !inside) return;
  const result = evalTex(inside ? tex.slice(1, -1) : tex);
  if (!result) throw Error(`계산 불가 · ${input}`);
  return inside && result.n * result.d < BigInt(0)
    ? { n: -result.n, d: result.d }
    : result;
}

it("모든 풀이에서 순수 수치로 적은 등식과 경계의 각 연결을 분수의 교차곱으로 대조한다", () => {
  const signs: Record<string, number[]> = {
    "=": [0],
    "\\ne": [-1, 1],
    ">": [1],
    "<": [-1],
    "\\ge": [0, 1],
    "\\le": [-1, 0],
  };
  for (const f of m3ReachFamilies)
    for (const c of f.cases) {
      let checked = 0;
      for (const step of c.steps)
        for (const [, tex] of step.matchAll(/\$([^$]+)\$/g)) {
          const parts = tex.split(/(\\ne|\\ge|\\le|[<>=])/);
          for (let i = 1; i < parts.length; i += 2) {
            const left = printedNumber(parts[i - 1]),
              right = printedNumber(parts[i + 1]);
            if (!left || !right) continue;
            expect
              .soft(signs[parts[i]], step)
              .toContain(compareFrac(left, right));
            checked++;
          }
        }
      expect.soft(checked, c.content).toBeGreaterThanOrEqual(3);
    }
});

it("상수 이동과 단순 확대를 걷어 낸 뒤에도 수치 관계가 다른 문제를 낸다", () => {
  const distinct = (
    f: ReasoningFamily,
    normalized: (numbers: number[]) => number[],
  ) => {
    const keys = f.cases.map(({ content }) => {
      const values = Array.from(content.matchAll(/-?\d+/g), (m) =>
        Number(m[0]),
      );
      const ratios = normalized(values);
      expect(ratios.every(Number.isFinite)).toBe(true);
      return JSON.stringify(ratios);
    });
    expect(new Set(keys).size, f.id).toBe(f.cases.length);
  };
  distinct(swapped, ([m, n, , , v, t]) => [m / n, v / (m * n), t / (m * n)]);
  distinct(largest, ([sum, limit]) => [sum / limit]);
  distinct(cost, ([, a, b, , p, q]) => [b / (a * a), p / (q * a)]);
  distinct(paired, ([, h, , p, , k, , q]) => [h / k, p / (k * k), q / (k * k)]);
  distinct(multiples, ([m, n, r, s, , , , c]) => [
    m / n,
    (r + s) / n,
    c / (n * n),
  ]);
  // Move the common root to zero. Only the ratio of the remaining
  // offsets and the leading multiplier matter, including double roots.
  distinct(shared, ([, a, b, , l, , u, v]) => {
    const r = (v - l * b) / (l * a - u);
    const left = -a - 2 * r,
      right = -u / l - 2 * r;
    return right ? [l, 1, left / right] : [l, 0];
  });
  distinct(transfer, ([a, , b, c, , p, , q, r]) => [
    (a * c) / (b * b),
    (p * r) / (q * q),
    (a * q) / (p * b),
  ]);
  distinct(above, ([, , m, , start]) => [m, start]);
  distinct(band, (ns) => [ns[0], ns.at(-2)!]);
  // Scaling a linear coefficient by t scales its matching constant by t².
  distinct(repairs, ([, step, change]) => [change / (step * step)]);
  // Divide x, both slopes and the offset by the same factor.
  distinct(repeated, ([, a, , b, h, , n]) => [a / b, h / b, n]);
  // Undo the vertical shift, horizontal scale and reflection of the
  // graph. Only the ratio of input spacings and two output gaps remain.
  distinct(scrambled, ([a, , , h, k, ...ys]) => {
    const [u, v, w] = ys.map((y) => y * Math.sign(a)).sort((x, y) => x - y);
    return [
      k / h,
      (v - u) / (Math.abs(a) * h * h),
      (w - v) / (Math.abs(a) * h * h),
    ];
  });
  distinct(sampled, ([a, , m, b, n]) => [b, (m - n) / a]);
  distinct(windowed, ([a, , , , w, d]) => [d / (a * w * w)]);
  // Even if maximum and minimum are interchanged, keep at least twelve
  // genuinely distinct relative spreads, including both endpoint ties.
  const spreads = windowed.cases.map((c) => {
    const [a, , , , w, d] = nums(c.content);
    return d / (a * w * w);
  });
  expect(new Set(spreads).size).toBeGreaterThanOrEqual(12);
  expect(spreads).toEqual(expect.arrayContaining([0.25, 1]));
});
