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
const marked = byId("marked-triangle");
const commonAngle = byId("shared-angle");
const parallel = byId("parallel-squares");
const cord = byId("surface-cord");
const missing = byId("missing-card");
const bands = byId("area-bands");
const moving = byId("equal-area-times");

const values = (text: string) =>
  Array.from(text.matchAll(/\d+/g), (m) => Number(m[0]));
function changed(text: string, index: number, n: number) {
  let cursor = 0;
  return text.replace(/\d+/g, (v) => (cursor++ === index ? String(n) : v));
}
const terms: Record<string, string> = {
  "m2-04-07-c5": "움직이는 점과 도형의 넓이",
  "m2-07-06-c1": "닮은 두 평면도형의 둘레의 길이의 비",
  "m2-07-06-c4": "닮은 두 평면도형의 넓이의 비",
  "m2-08-02-c1": "직사각형의 대각선",
  "m2-08-02-c9": "겉면을 따라 가는 가장 짧은 길",
  "m2-06-01-c6": "닮음비 — 평면도형",
  "m2-06-01-c5": "평면도형에서 닮음의 성질",
  "m2-06-02-c3": "$\\mathrm{SAS}$ 닮음",
  "m2-06-02-c9": "겹쳐 있는 삼각형에서 닮음 찾기",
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
    expect(m2MediumFamilies.length).toBeGreaterThanOrEqual(11);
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
        for (const match of content.matchAll(/\d+/g)) {
          const position = match.index!;
          const padded =
            content.slice(0, position) + "0" + content.slice(position);
          expect(() => f.solve(padded)).toThrow();
        }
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

describe("삼각형의 닮음과 닮음비", () => {
  it("세 자리에 별을 각각 붙여 보고 제한을 빼면 다른 닮음비가 생기는지 확인한다", () => {
    let sameSize = false,
      fractionalScale = false;
    for (const { content, answer, parameters } of marked.cases) {
      const [a, b, c, p] = values(content);
      const source = [a, b, c];
      const record = content.includes("길이의 합")
        ? "합"
        : content.includes("길이의 차")
          ? "차"
          : "표시";
      const rule = content.includes("가장 긴")
        ? "긴 변 제외"
        : content.includes("자연수")
          ? "자연수"
          : content.includes("확대")
            ? "확대"
            : "축소";
      expect(parameters).toEqual({ a, b, c, record, p, rule });
      expect(a + b).toBeGreaterThan(c);
      const guesses = source.map((side, i) => {
        const [s, t] = source.filter((x) => x !== side);
        const scale =
          p / (record === "표시" ? side : record === "합" ? s + t : t - s);
        const ok =
          rule === "긴 변 제외"
            ? i !== 2
            : rule === "자연수"
              ? source.every((x) => Number.isInteger(x * scale))
              : rule === "확대"
                ? scale > 1
                : scale < 1;
        return { scale, ok };
      });
      expect(new Set(guesses.map((x) => x.scale)).size).toBe(3);
      expect(guesses.some((x) => !x.ok)).toBe(true);
      const reported = answer.split(", ").map(values);
      expect(reported).toHaveLength(guesses.filter((x) => x.ok).length);
      for (const [old, copy, ...sides] of reported) {
        const position = guesses.findIndex(
          (x) => x.scale === copy / old && x.ok,
        );
        expect(position).toBeGreaterThanOrEqual(0);
        expect(sides.map((x) => x * old)).toEqual(source.map((x) => x * copy));
        expect(sides[0] + sides[1]).toBeGreaterThan(sides[2]);
        const [x, y] = sides.filter((_, i) => i !== position);
        expect(
          record === "표시" ? sides[position] : record === "합" ? x + y : y - x,
        ).toBe(p);
        if (old === copy) sameSize = true;
        if (rule === "자연수" && old > 1) fractionalScale = true;
      }
    }
    expect(sameSize && fractionalScale).toBe(true);
    const page = marked.cases[0].content;
    expect(() => marked.solve(changed(page, 2, 18))).toThrow();
    expect(marked.solve(changed(page, 3, 5))).toBe(
      "$6:5$일 때 $(5,10,\\frac{35}{3})$, $12:5$일 때 $(\\frac{5}{2},5,\\frac{35}{6})$",
    );
  });
  it("같은 반직선끼리의 대응과 뒤바꾼 대응을 모두 시험하고 끝점과 연장선을 구별한다", () => {
    const patterns = new Set<string>();
    for (const { content, parameters, answer } of commonAngle.cases) {
      const [b, c, m, n] = values(content);
      const area = content.includes("반직선")
        ? "반직선"
        : content.includes("양 끝")
          ? "내부"
          : content.includes("연장")
            ? "연장"
            : "가까운 쪽";
      const kind = content.includes(":")
        ? "비"
        : content.includes("길다")
          ? "길다"
          : content.includes("짧다")
            ? "짧다"
            : "남은 길이";
      expect(parameters).toEqual({
        b,
        c,
        division: n ? [kind, m, n] : [kind, m],
        area,
      });
      // In these layouts AD is integral. Check both side matchings on an
      // AE grid fine enough to represent every rational SAS solution.
      const cuts = [];
      for (let d = 1; d < b; d++) {
        const end = b - d;
        if (
          kind === "비"
            ? d * n === end * m
            : kind === "길다"
              ? d - end === m
              : kind === "짧다"
                ? end - d === m
                : end === m
        )
          cuts.push(d);
      }
      expect(cuts).toHaveLength(1);
      const d = cuts[0],
        den = b * c;
      const all: number[] = [],
        admitted: number[] = [];
      for (let i = 1; i <= d * Math.max(b, c) ** 2; i++) {
        if (d * c * den !== b * i && d * b * den !== c * i) continue;
        const e = i / den;
        all.push(e);
        if (
          area === "반직선" ||
          (area === "내부" ? e < c : area === "연장" ? e > c : e < c - e)
        )
          admitted.push(e);
      }
      expect(all).toHaveLength(2);
      expect(answer.split(", ").map(values)).toEqual(
        admitted.map((e) => [d, e]),
      );
      if (area !== "반직선") {
        expect(admitted).toHaveLength(1);
        const withoutPosition = content.split(". ");
        withoutPosition[2] = commonAngle.cases[0].content.split(". ")[2];
        expect(
          commonAngle.solve(withoutPosition.join(". ")).split(", ").map(values),
        ).toEqual(all.map((e) => [d, e]));
      }
      patterns.add(all.includes(c) ? "끝점" : area);
    }
    expect(patterns.size).toBe(5);
    const page = commonAngle.cases[0].content;
    expect(() => commonAngle.solve(changed(page, 2, 5))).toThrow();
    expect(commonAngle.solve(changed(page, 2, 4))).toBe(
      "$(1,\\frac{1}{2})$, $(1,2)$",
    );
    expect(() =>
      commonAngle.solve(
        page.replace("\\overline{\\mathrm{AC}}", "\\mathrm{AC}"),
      ),
    ).toThrow();
  });
});

describe("피타고라스 정리의 활용", () => {
  it("직사각형을 실제로 만드는 네 수선의 길이를 찾고 평행이 빠질 때의 반례를 만든다", () => {
    for (const { content, answer, parameters } of parallel.cases) {
      const [, pLine, qLine] = content.split(". ");
      const [x, y, z] = values(pLine),
        [m, n] = values(qLine);
      const atP = pLine.includes(":")
        ? "합과 비"
        : !pLine.includes("만큼")
          ? "두 길이"
          : pLine.includes("합은")
            ? "합과 차"
            : "한 변과 차";
      const atQ = qLine.includes(":")
        ? "제곱의 비"
        : qLine.includes("합은")
          ? "제곱의 합"
          : "한 제곱";
      const sign = pLine.endsWith("길다") ? "길다" : "짧다";
      expect(parameters).toEqual({
        first: z
          ? [atP, x, y, z]
          : atP === "두 길이"
            ? [atP, x, y]
            : [atP, x, y, sign],
        second: n ? [atQ, m, n] : [atQ, m],
      });
      const [, r, , s] = values(answer);
      const qFits = (b: number, c: number) =>
        n ? b * n === c * m : atQ === "한 제곱" ? b === m : b + c === m;
      expect(qFits(r, s)).toBe(true);
      // u and v are the distances from P and Q to AD and BC. A width of
      // u+v+1 realizes both points strictly inside, one unit apart.
      const witnesses = [];
      for (let u = 1; u <= 40; u++)
        for (let v = 1; v <= 40; v++) {
          const h = Math.sqrt(r - v * v),
            k = Math.sqrt(s - v * v);
          if (!(h > 0 && k > 0 && Number.isInteger(h) && Number.isInteger(k)))
            continue;
          const a = Math.sqrt(h * h + u * u),
            d = Math.sqrt(k * k + u * u);
          if (!Number.isInteger(a) || !Number.isInteger(d)) continue;
          const fits =
            atP === "두 길이"
              ? a === x && d === y
              : atP === "합과 비"
                ? a + d === x && a * z === d * y
                : (atP === "합과 차" ? a + d === x : a === x) &&
                  d - a === (sign === "길다" ? y : -y);
          if (fits) witnesses.push({ h, k });
        }
      expect(witnesses.length, content).toBeGreaterThan(0);
      const { h, k } = witnesses[0],
        height = h + k;
      // Keep the record at Q but move it to a different height. Solve for
      // its new perpendicular distance squared and allow a wider rectangle.
      const h2 = n
        ? r < s
          ? h / 2
          : height - k / 2
        : atQ === "한 제곱"
          ? h / 2
          : height / 2;
      const k2 = height - h2;
      const v2 = n
        ? (m * k2 * k2 - n * h2 * h2) / (n - m)
        : atQ === "한 제곱"
          ? m - h2 * h2
          : (m - h2 * h2 - k2 * k2) / 2;
      expect(v2).toBeGreaterThan(0);
      const alt = [v2 + h2 * h2, v2 + k2 * k2];
      if (n) expect(alt[0] * n).toBeCloseTo(alt[1] * m, 8);
      else expect(qFits(alt[0], alt[1])).toBe(true);
      expect(alt).not.toEqual([r, s]);
    }
    expect(() =>
      parallel.solve(changed(parallel.cases[1].content, 2, 1)),
    ).toThrow();
    expect(() =>
      parallel.solve(changed(parallel.cases[2].content, 3, 10)),
    ).toThrow();
  });

  it("세 면의 직선이 두 모서리 안을 지나며 한 길과 두 길에 필요한 자연수 경계가 다른지 확인한다", () => {
    let exact = false,
      shiftZero = false;
    for (const { content, answer, parameters } of cord.cases) {
      const [box, , front, left, goal] = content.split(". ");
      const [height] = values(box);
      const [sqF, sqL, minimum] = values(answer);
      function offsets(line: string) {
        const [a, b] = values(line);
        const form = line.includes("모두")
          ? "같음"
          : line.includes("합은")
            ? "합차"
            : line.includes("배이다")
              ? "배수"
              : "직접";
        return {
          given: b ? [form, a, b] : [form, a],
          near: form === "합차" ? (a - b) / 2 : a,
          far:
            form === "합차"
              ? (a + b) / 2
              : form === "배수"
                ? a * b
                : form === "같음"
                  ? a
                  : b,
        };
      }
      const f = offsets(front),
        l = offsets(left);
      const one = goal.includes("적어도");
      expect(parameters).toEqual({
        height,
        front: f.given,
        left: l.given,
        need: one ? "하나" : "모두",
      });
      for (const [edge, across, square] of [
        [f, l, sqF],
        [l, f, sqL],
      ] as const) {
        const width = 1 + Math.max(across.near, across.far);
        const span = edge.near + height + edge.far;
        const slope = (across.far - across.near) / span;
        const first = across.near + slope * edge.near;
        const second = across.far - slope * edge.far;
        expect(first > 0 && second > 0 && first < width && second < width).toBe(
          true,
        );
        const length =
          Math.hypot(edge.near, first - across.near) +
          Math.hypot(height, second - first) +
          Math.hypot(edge.far, second - across.far);
        expect(length ** 2).toBeCloseTo(square, 9);
        if (slope === 0) shiftZero = true;
      }
      const enough = (k: number) =>
        one ? k * k >= sqF || k * k >= sqL : k * k >= sqF && k * k >= sqL;
      expect(enough(minimum)).toBe(true);
      expect(enough(minimum - 1)).toBe(false);
      if (minimum ** 2 === (one ? Math.min(sqF, sqL) : Math.max(sqF, sqL)))
        exact = true;
      const opposite = cord.cases
        .find((c) => c.parameters.need === (one ? "모두" : "하나"))!
        .content.split(". ")[4];
      expect(cord.solve(content.replace(goal, opposite))).not.toBe(answer);
    }
    expect(exact && shiftZero).toBe(true);
    expect(() => cord.solve(changed(cord.cases[2].content, 4, 10))).toThrow();
  });
});

describe("빠진 카드와 색별 넓이의 역검산", () => {
  it("같은 두 장을 뽑은 짝과 순서만 다른 짝의 무게를 구별하여 빠질 수 있는 모든 번호를 찾는다", () => {
    const counts = new Set<number>();
    for (const { content, parameters, answer } of missing.cases) {
      const [n, t, num, den] = values(content);
      const operation = content.includes("합이")
        ? "합"
        : content.includes("곱이")
          ? "곱"
          : "차";
      const kind = content.includes("이상일")
        ? "이상"
        : content.includes("이하일")
          ? "이하"
          : content.includes("아닐")
            ? "아님"
            : "배수";
      const replace = content.includes("다시 넣고");
      expect(parameters).toEqual({ n, operation, kind, t, replace, num, den });
      // List unordered pairs including doubles, then assign their weights.
      // With replacement a distinct pair has twice the weight of a double.
      function candidates(withReplacement: boolean) {
        const solutions = [];
        for (let omit = 1; omit <= n; omit++) {
          const weight = [0, 0];
          for (let x = 1; x <= n; x++)
            for (let y = x; y <= n; y++) {
              if (x === omit || y === omit || (!withReplacement && x === y))
                continue;
              const value =
                operation === "차" ? y - x : operation === "합" ? x + y : x * y;
              const fits =
                kind === "이상"
                  ? value >= t
                  : kind === "이하"
                    ? value <= t
                    : kind === "아님"
                      ? !Number.isInteger(value / t)
                      : Number.isInteger(value / t);
              weight[Number(fits)] += withReplacement && x !== y ? 2 : 1;
            }
          if (weight[1] * (den - num) === weight[0] * num) solutions.push(omit);
        }
        return solutions;
      }
      const removed = candidates(replace);
      expect(removed).toEqual(values(answer));
      expect(removed.length).toBeLessThan(n);
      counts.add(removed.length);
      expect(candidates(!replace)).not.toEqual(removed);
    }
    expect(counts).toEqual(new Set([1, 2, 3, 4]));
    const page = missing.cases[0].content;
    expect(() => missing.solve(changed(page, 3, 17))).toThrow();
    expect(() => missing.solve(changed(page, 2, 5))).toThrow();
    // With the same sum condition, probabilities 6/15 and 11/15 remove
    // different cards. An equivalent unreduced fraction still reads correctly.
    expect(missing.solve(changed(changed(page, 2, 6), 3, 15))).toBe("$7$");
    expect(missing.solve(changed(changed(page, 2, 11), 3, 15))).toBe("$1$");
  });

  it("세 색을 다시 합친 넓이에서 둘레의 조건을 복원하고 합과 차를 바꾸면 다른 해가 나온다", () => {
    const orders = new Set<number>();
    for (const { content, answer, parameters } of bands.cases) {
      const [, , perimeter, comparison] = content.split(". ");
      const [a, b, c, d] = values(perimeter);
      const [amount] = values(comparison);
      const kind = c ? "연결" : perimeter.includes("같은 양") ? "간격" : "반복";
      const operation = comparison.includes("합은") ? "합" : "차";
      const color = comparison.startsWith("노란색") ? "노란" : "초록";
      expect(parameters).toEqual({
        perimeters: c ? [kind, a, b, c, d] : [kind, a, b],
        color,
        operation,
        amount,
      });
      const [yellow, green, blue] = values(answer);
      expect(Math.min(yellow, green, blue)).toBeGreaterThan(0);
      const part = color === "노란" ? yellow : green;
      if (operation === "차") orders.add(Math.sign(part - blue));
      expect(operation === "합" ? part + blue : Math.abs(part - blue)).toBe(
        amount,
      );
      // A right isosceles triangle of area A has legs sqrt(2A).
      // Reconstruct the three actual perimeters using that concrete shape.
      const [small, mid, outer] = [
        yellow,
        yellow + green,
        yellow + green + blue,
      ].map((area) => 2 * Math.sqrt(2 * area) + 2 * Math.sqrt(area));
      if (kind === "간격") {
        expect(small / outer).toBeCloseTo(a / b, 12);
        expect(mid - small).toBeCloseTo(outer - mid, 12);
        expect(green).not.toBe(blue);
      } else {
        expect(small / mid).toBeCloseTo(a / b, 12);
        expect(mid / outer).toBeCloseTo(c ? c / d : a / b, 12);
        if (kind === "반복")
          expect(mid - small).not.toBeCloseTo(outer - mid, 12);
      }
      expect((yellow + green) / (yellow + green + blue)).not.toBeCloseTo(
        mid / outer,
        12,
      );
      const changedRelation =
        operation === "합"
          ? content.replace("합은", "차는")
          : content.replace("차는", "합은");
      expect(bands.solve(changedRelation)).not.toBe(answer);
      const swappedColor = comparison.replace(
        color,
        color === "노란" ? "초록" : "노란",
      );
      expect(bands.solve(content.replace(comparison, swappedColor))).not.toBe(
        answer,
      );
    }
    expect(orders).toEqual(new Set([-1, 1]));
    const page = bands.cases[0].content;
    expect(() => bands.solve(changed(page, 0, 3))).toThrow();
    expect(() => bands.solve(changed(page, 3, 1))).toThrow();
    // 3:4:5 gives green 7 and blue 9 shares. 1:5:7 gives 24
    // each, so no positive difference can be prescribed in that case.
    const gap = bands.cases[2].content;
    expect(bands.solve(gap.replace("1:3", "3:4"))).toBe(
      "노란색 $\\frac{423}{2}$, 초록색 $\\frac{329}{2}$, 파란색 $\\frac{423}{2}$",
    );
    expect(() =>
      bands.solve(gap.replace("1:3", "1:5").replace("4:5", "5:7")),
    ).toThrow();
  });
});

describe("일차함수의 활용 · 움직이는 점과 도형의 넓이", () => {
  it("각 변의 속력으로 한 초씩 움직여 같은 넓이가 되는 모든 시각과 꼭짓점 사이의 구간을 확인한다", () => {
    for (const { content, parameters, answer } of moving.cases) {
      const [w, h, a, b, k] = values(content);
      const [, , speed, shape, clue] = content.split(". ");
      const base = shape.includes("ABP") ? "AB" : "DC";
      const turn = speed.startsWith("두 변") ? "C" : "D";
      const record = clue.includes("차는")
        ? "차"
        : clue.includes("합은")
          ? "합"
          : "배";
      expect(parameters).toEqual({ w, h, a, b, turn, base, record, k });
      const [t1, t2, s] = values(answer);
      const distances: number[] = [];
      for (let traveled = 0; traveled < h; traveled += a)
        distances.push(traveled);
      for (let traveled = 0; traveled < w; traveled += turn === "C" ? a : b)
        distances.push(h);
      for (let traveled = 0; traveled <= h; traveled += b)
        distances.push(h - traveled);
      const end = distances.length - 1;
      const byArea = new Map<number, number[]>();
      for (let time = 1; time < end; time++) {
        const level = distances[time];
        const area = (w * (base === "AB" ? level : h - level)) / 2;
        byArea.set(area, [...(byArea.get(area) ?? []), time]);
      }
      const plateau = base === "AB" ? (w * h) / 2 : 0;
      expect(byArea.get(plateau)!.length).toBeGreaterThan(2);
      expect(byArea.get(s)).toEqual([t1, t2]);
      expect(t1 + t2).not.toBe(end);
      const twice = [...byArea.entries()].filter(
        ([, times]) => times.length === 2,
      );
      const matches = twice.filter(([, [first, last]]) =>
        record === "배"
          ? last === k * first
          : record === "합"
            ? first + last === k
            : last - first === k,
      );
      expect(matches).toEqual([[s, [t1, t2]]]);
      const otherBase = shape.replace(
        base === "AB" ? "ABP" : "DCP",
        base === "AB" ? "DCP" : "ABP",
      );
      const swapped = moving.solve(content.replace(shape, otherBase));
      expect(values(swapped)).toEqual([t1, t2, (w * h) / 2 - s]);
      expect(swapped).not.toBe(answer);
    }
    const page = moving.cases[0].content;
    // D and C are reached at seconds 6 and 11. Choosing those two
    // overlooks the whole interval of constant area between them.
    expect(() => moving.solve(changed(page, 4, 5))).toThrow();
    expect(() => moving.solve(changed(page, 4, 14))).toThrow();
    expect(moving.solve(changed(page, 4, 12))).toBe(
      "출발 후 $\\frac{4}{3}$초와 $\\frac{40}{3}$초, 넓이 $\\frac{40}{3}$",
    );
    // At equal speeds every pair of matching heights has the same
    // time sum. That sum alone cannot determine either instant.
    const sumPage = moving.cases[4].content;
    expect(() =>
      moving.solve(changed(changed(sumPage, 3, 6), 4, 14)),
    ).toThrow();
  });
});
