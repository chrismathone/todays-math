import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m2MediumAnchors,
  m2MediumFamilies,
} from "@/lib/examStudy/families/reasoning/m2Medium";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { stableStringify } from "@/lib/examStudy/identity";

function byId(name: string) {
  const family = m2MediumFamilies.find((f) => f.id === `reasoning-m2-${name}`);
  if (!family) throw Error(`유형 누락 ${name}`);
  return family;
}
const print = byId("print-coupons");
const rides = byId("ride-plans");
const overlap = byId("overlap");
const stars = byId("star-draw");

const values = (text: string) =>
  Array.from(text.matchAll(/\d+/g), (m) => Number(m[0]));
function changed(text: string, index: number, n: number) {
  let cursor = 0;
  return text.replace(/\d+/g, (v) => (cursor++ === index ? String(n) : v));
}
const terms: Record<string, string> = {
  "m2-04-07-c3": "요금에 관한 문제",
  "m2-09-01-c7": "겹치는 경우가 있을 때",
  "m2-09-01-c5": "두 사건 $A$, $B$가 동시에 일어나는 경우의 수",
  "m2-09-03-c2": "사건 $A$가 일어날 확률",
};

describe("중2 심화중 교재와 지면", () => {
  it("개념의 이름과 소단원이 개념표 및 교재 대본에 모두 일치한다", () => {
    const { concepts } = JSON.parse(
      readFileSync("data/concept-blank/m2.json", "utf8"),
    ) as {
      concepts: { id: string; section: string; term: string }[];
    };
    const scripts = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
    ) as {
      sectionKey: string;
      title: string;
      conceptIds: string[];
    }[];
    expect(Object.keys(m2MediumAnchors).sort()).toEqual(
      m2MediumFamilies.map((f) => f.id).sort(),
    );
    expect(new Set(Object.values(m2MediumAnchors).flat())).toEqual(
      new Set(Object.keys(terms)),
    );
    const structures = new Set<string>();
    for (const f of m2MediumFamilies) {
      expect(f.id).toMatch(/^reasoning-m2-[a-z0-9-]+$/);
      expect(f).toMatchObject({ grade: "중2", difficulty: "심화중" });
      const ids = m2MediumAnchors[f.id];
      expect([1, 2]).toContain(ids.length);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        const concept = concepts.find((c) => c.id === id)!;
        expect(concept.term).toBe(terms[id]);
        expect(concept.section.split("::").at(-1)).toBe(f.section);
        const script = scripts.find((s) => s.sectionKey === concept.section)!;
        expect(script.title).toBe(f.section);
        expect(script.conceptIds).toContain(id);
      }
      // Even after erasing all numbers each prompt has a different condition,
      // operator or goal. A fresh tuple of prices alone cannot pass this test.
      for (const { content } of f.cases) {
        const shape = content.replace(/\d+/g, "#").replace(/\s/g, "");
        expect(structures.has(shape), content).toBe(false);
        structures.add(shape);
      }
    }
  });

  it("해설과 채점 근거까지 숫자, 조사, 기하 표기와 모든 수식을 검사한다", () => {
    const expressions = new Set<string>();
    for (const f of m2MediumFamilies)
      for (const c of f.cases) {
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        for (const step of c.steps) {
          expect(step).toMatch(/다\.$/);
          expect(step).not.toMatch(
            /[?？]|단계|해 보|해보|까요|하시오|반드시 구하/,
          );
        }
        expect(c.methods.length).toBeGreaterThanOrEqual(2);
        for (const m of c.methods) {
          expect(new Set(Object.values(m)).size).toBe(4);
          for (const field of Object.values(m))
            expect(field.length).toBeGreaterThan(10);
        }
        const all = [
          f.insight,
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(all).not.toMatch(
          /NaN|Infinity|undefined|\$\$|\\\\[a-z]|제곱근|좌표|연립방정식|벡터|조건부확률|이차함수|미분|최적화/,
        );
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all), all).toEqual([]);
        const prose = all.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
          expressions.add(tex);
          return "";
        });
        expect(prose).not.toMatch(/[$\\=<>]|[A-Z]/);
      }
    for (const tex of expressions)
      katex.renderToString(tex, {
        strict: "error",
        throwOnError: true,
        trust: false,
      });
  });

  for (const f of m2MediumFamilies) {
    it(`${f.title} · 전수 검산, 갈래와 답의 분포, 순환 경계 및 채점 훼손`, () => {
      const rows = f.cases;
      expect(rows.length).toBeGreaterThanOrEqual(12);
      const keys = new Map(rows.map((c) => [stableStringify(c.parameters), c]));
      expect(keys.size).toBe(rows.length);
      expect(new Set(rows.map((c) => stableStringify(c.methods))).size).toBe(
        rows.length,
      );
      for (const c of rows) {
        expect(c.branch).toMatch(/^[가-힣 ]+$/);
        expect(
          rows.filter((r) => r.branch === c.branch).length,
        ).toBeLessThanOrEqual(rows.length / 2);
        expect(
          rows.filter((r) => r.answer === c.answer).length,
        ).toBeLessThanOrEqual(rows.length / 2);
        expect(Object.keys(c.parameters).join(",")).not.toMatch(
          /answer|seed|index|branch|solution|hint|steps|variant|found|best/i,
        );
        expect(f.solve(c.content), c.content).toBe(c.answer);
      }
      const adapter = createReasoningFamily(f);
      const cycle = rows.map((_, i) => adapter.generate(-13, i));
      for (const [i, draft] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        const branch = (params: typeof draft.parameters) =>
          keys.get(stableStringify(params))!.branch;
        expect(branch(draft.parameters)).not.toBe(branch(next.parameters));
        expect(draft.answer).not.toBe(next.answer);
        expect(adapter.verify(draft).errors).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("채점 기준 누락");
        rubric.criteria[0].scoring.partial[0].condition =
          "결론만 맞으면 인정한다.";
        for (const mutation of [
          { answer: "오답" },
          { content: draft.content + " 예외도 허용한다." },
          { parameters: {} },
          { solution: draft.solution.slice(2) },
          { rubric },
        ]) {
          expect(adapter.verify({ ...draft, ...mutation }).valid).toBe(false);
        }
      }
      // An authored mistake must still fail when the adapter copied it faithfully.
      const bad = createReasoningFamily({
        ...f,
        cases: rows.map((c) => ({ ...c, answer: "잘못 만든 답" })),
      });
      expect(bad.verify(bad.generate(0, 0)).valid).toBe(false);
    });

    it(`${f.title} · 문장의 삭제와 한 글자 훼손을 묵인하지 않는다`, () => {
      for (const { content } of f.cases) {
        const lines = content.split(". ");
        for (let i = 0; i < lines.length; i++)
          expect(() =>
            f.solve(lines.filter((_, j) => i !== j).join(". ")),
          ).toThrow();
        for (const text of [
          content + " ",
          content.slice(0, -1),
          content.replace(/\d+/, "0"),
          content.replace(/\d+/, "0002"),
          content.replace(/\d+/, "9999999999999"),
        ])
          expect(() => f.solve(text)).toThrow();
        expect(() => f.solve(content, { version: 1 })).toThrow();
        for (let j = 0; j < content.length; j++) {
          const corrupted = content.slice(0, j) + "※" + content.slice(j + 1);
          try {
            f.solve(corrupted);
          } catch {
            continue;
          }
          throw Error(`훼손 허용 ${corrupted}`);
        }
      }
    });

    it(`${f.title} · 숫자 하나를 모르면 나머지 조건이 같아도 다른 답이 가능하다`, () => {
      // A rejected mutation is not a witness. Require a second solvable task.
      for (const { content, answer } of f.cases) {
        for (const [index, old] of values(content).entries()) {
          let witness = false;
          for (let delta = 1; delta <= 150 && !witness; delta++) {
            for (const replacement of [old + delta, old - delta]) {
              if (replacement <= 0) continue;
              try {
                witness =
                  f.solve(changed(content, index, replacement)) !== answer;
              } catch {
                continue;
              }
              if (witness) break;
            }
          }
          expect(witness, `${content} / ${index}번째 값 ${old}`).toBe(true);
        }
      }
    });
  }
});

describe("일차함수의 활용 · 같은 요금 개념의 서로 다른 판단", () => {
  it("모든 주문 기록에 정상 요금을 되넣고, 각 쿠폰의 혜택과 동률을 대조한다", () => {
    const choices = new Set<number>();
    for (const c of print.cases) {
      const [base, rate, first, second] = values(c.answer);
      const [n, total, ...rest] = values(c.content);
      const half = c.content.includes("기본요금만 반값");
      const k = half ? 0 : rest.shift()!;
      const [quote, order, amount] = rest;
      const trial = half
        ? "기본료 반값"
        : c.content.includes("나누어")
          ? "분할"
          : c.content.includes("합쳐")
            ? "묶음"
            : "무료 인화";
      const offer = c.content.split("나 쿠폰은 ")[1];
      const kind = offer.startsWith("사진")
        ? "일부 면제"
        : offer.startsWith("정상")
          ? "전체 할인"
          : "인화료 반값";
      expect(c.parameters).toEqual({
        n,
        total,
        change: half ? [trial] : [trial, k],
        quote,
        order,
        coupon: amount ? [kind, amount] : [kind],
      });
      expect(base + rate * n).toBe(total);
      expect(base > 1 && rate > 1).toBe(true);
      // In a split, enumerate even uneven orders and verify that how the
      // photos are grouped within the prescribed number of orders is immaterial.
      if (trial === "분할") {
        function pay(left: number, jobs: number, spent: number) {
          if (jobs === 1) {
            if (spent + base + left * rate !== quote) throw Error(c.content);
            return;
          }
          for (let i = 1; i <= left - jobs + 1; i++)
            pay(left - i, jobs - 1, spent + base + i * rate);
        }
        pay(n, k, 0);
      } else if (trial === "묶음")
        expect(k * total - quote).toBe((k - 1) * base);
      else expect(total - quote).toBe(half ? base / 2 : rate * k);
      const full = order * rate + base;
      expect(full - first).toBe(base);
      expect(full - second).toBe(
        kind === "전체 할인"
          ? (full * amount) / 100
          : kind === "일부 면제"
            ? rate * amount
            : (rate * order) / 2,
      );
      choices.add(Math.sign(first - second));
      expect(c.answer).toContain(
        first === second
          ? "혜택이 같아"
          : first < second
            ? "가 쿠폰이 더"
            : "나 쿠폰이 더",
      );
      // Omitting the second record would leave another positive rate possible.
      expect(base + n + (rate - 1) * n).toBe(total);
    }
    expect(choices.size).toBe(3);
    const page = print.cases[0].content;
    expect(() => print.solve(changed(page, 3, 1800))).toThrow();
    expect(() => print.solve(changed(page, 2, 11))).toThrow();
    expect(print.solve(changed(page, 4, 20))).toBe(
      "기본요금 $800$원, 한 장당 인화료 $120$원, 가 쿠폰 $2400$원, 나 쿠폰 $2000$원으로 나 쿠폰이 더 유리하다",
    );
  });

  it("실제 일정의 양 끝에서 서로 다른 쪽이 손해를 보고 중간 일정은 양쪽 모두를 넘지 못한다", () => {
    const decisions = new Set<number>();
    for (const c of rides.cases) {
      const { usage, a, r, b, s } = c.parameters as {
        usage: [string, number, number, number];
        a: number;
        r: number;
        b: number;
        s: number;
      };
      const [kind, n, p, q] = usage;
      const [tA, worstA, tB, worstB] = values(c.answer);
      const feasible = [];
      for (let t = 1; t <= 50; t++) {
        if (
          kind === "횟수"
            ? t >= n && t <= p
            : kind === "왕복"
              ? t % 2 === 0 && t / 2 >= n && t / 2 <= n + p
              : kind === "도보"
                ? n - t >= p && n - t <= q
                : t >= n && t <= n * 2
        )
          feasible.push(t);
      }
      expect(new Set([tA, tB])).toEqual(
        new Set([feasible[0], feasible.at(-1)]),
      );
      const direct = (t: number) => a + r * t - (b + s * t);
      expect(direct(tA)).toBe(worstA);
      expect(direct(tB)).toBe(-worstB);
      expect(worstA > 0 && worstB > 0).toBe(true);
      for (const t of feasible.filter((t) => t !== tA && t !== tB)) {
        expect(direct(t)).toBeLessThan(worstA);
        expect(direct(t)).toBeGreaterThan(-worstB);
      }
      decisions.add(Math.sign(worstA - worstB));
      expect(c.answer).toContain(
        worstA === worstB
          ? "손해액이 같아"
          : worstA < worstB
            ? "가 요금제의"
            : "나 요금제의",
      );
    }
    expect(decisions.size).toBe(3);
    expect(() => rides.solve(changed(rides.cases[0].content, 1, 2))).toThrow();
    expect(rides.solve(changed(rides.cases[0].content, 0, 3))).toBe(
      "가 요금제는 $12$회에 $2200$원, 나 요금제는 $3$회에 $1400$원이며 나 요금제의 최대 손해액이 더 작다",
    );
  });
});

describe("경우의 수와 확률", () => {
  it("겹치는 짝을 실제로 찾아 한 번과 두 번 빼기를 구별하고 두 조건을 각각 제거한다", () => {
    for (const c of overlap.cases) {
      const [limit, k, t] = values(c.content);
      const first = c.content.includes("의 배수") ? "배수" : "이하";
      const relation = c.content.includes("두 수의 합")
        ? "합"
        : c.content.includes("수의 차")
          ? "차"
          : "배";
      const goal = c.content.includes("적어도 하나")
        ? "적어도 하나"
        : "정확히 하나";
      expect(c.parameters).toEqual({ limit, first, k, relation, t, goal });
      const rowA = new Set<number>(),
        rowB = new Set<number>();
      for (let i = 1; i <= limit; i++)
        for (let j = 1; j <= limit; j++) {
          const key = i * 100 + j;
          if (first === "배수" ? Number.isInteger(i / k) : i <= k)
            rowA.add(key);
          if (
            relation === "합"
              ? j === t - i
              : relation === "차"
                ? j === i + t || j === i - t
                : Math.max(i, j) / Math.min(i, j) === t
          )
            rowB.add(key);
        }
      const common = [...rowA].filter((x) => rowB.has(x));
      expect(common.length).toBeGreaterThan(0);
      const either = new Set([...rowA, ...rowB]).size,
        exactly = either - common.length;
      const [count] = values(c.answer);
      expect(count).toBe(goal === "적어도 하나" ? either : exactly);
      expect([rowA.size, rowB.size, rowA.size + rowB.size]).not.toContain(
        count,
      );
      expect(
        overlap.solve(
          c.content.replace(
            goal,
            goal === "적어도 하나" ? "정확히 하나" : "적어도 하나",
          ),
        ),
      ).toBe(`$${goal === "적어도 하나" ? exactly : either}$가지`);
      for (const id of common)
        expect(c.steps[3]).toContain(`$(${Math.floor(id / 100)},${id % 100})$`);
    }
  });

  it("통별로 가능한 별 배치를 전부 비교하고 배치 제한을 풀면 더 유리한 배치가 있다", () => {
    for (const c of stars.cases) {
      const [a, b, n, k, u = 1, v = 1] = values(c.content);
      const rule = c.content.includes("개수 차")
        ? "차"
        : c.content.includes("별이 없는")
          ? "빈 공"
          : "별";
      const goal = c.content.includes("크게") ? "크게" : "작게";
      expect(c.parameters).toEqual({
        a,
        b,
        stars: n,
        rule,
        k,
        selector: c.content.includes("동전") ? "동전" : [u, v],
        goal,
      });
      const [gx, gy, num, den] = values(c.answer);
      expect(gx + gy).toBe(n);
      // Compute probabilities via the **unmarked** balls, independently
      // of the worked solution's change per star and the solver's draw triples.
      const options = [];
      for (let x = 0; x <= a; x++) {
        const y = n - x;
        if (y < 0 || y > b) continue;
        const ok =
          rule === "차"
            ? Math.abs(x - y) <= k
            : rule === "빈 공"
              ? Math.min(a - x, b - y) >= k
              : Math.min(x, y) >= k;
        const p = 1 - ((u * (a - x)) / a + (v * (b - y)) / b) / (u + v);
        options.push({ x, p, ok });
      }
      options.sort((l, r) => (goal === "크게" ? r.p - l.p : l.p - r.p));
      expect(options[0].ok).toBe(false);
      const legal = options.filter((o) => o.ok);
      expect(legal.length).toBeGreaterThanOrEqual(3);
      expect(legal[0].x).toBe(gx);
      expect(legal[0].p).toBeCloseTo(num / den, 12);
      expect(legal[0].p).not.toBeCloseTo(n / (a + b), 12);
      expect(legal[1].p).not.toBeCloseTo(num / den, 12);
      const other = stars.solve(
        c.content.replace(goal, goal === "크게" ? "작게" : "크게"),
      );
      expect(values(other)[0]).toBe(legal.at(-1)!.x);
    }
    const page = stars.cases[0].content;
    expect(() => stars.solve(changed(page, 2, 18))).toThrow();
    expect(stars.solve(changed(page, 1, 5)).split(" 또는 ")).toHaveLength(4);
  });
});
