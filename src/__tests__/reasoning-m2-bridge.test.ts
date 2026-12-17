import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m2BridgeAnchors,
  m2BridgeFamilies,
} from "@/lib/examStudy/families/reasoning/m2Bridge";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { stableStringify } from "@/lib/examStudy/identity";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";

const terms: Record<string, string> = {
  "m2-09-03-c2": "사건 $A$가 일어날 확률",
  "m2-09-01-c5": "두 사건 $A$, $B$가 동시에 일어나는 경우의 수",
  "m2-09-01-c7": "겹치는 경우가 있을 때",
  "m2-04-07-c5": "움직이는 점과 도형의 넓이",
  "m2-04-07-c1": "남은 거리",
  "m2-04-07-c3": "요금에 관한 문제",
  "m2-03-04-c1": "해가 주어진 연립방정식",
  "m2-03-04-c2": "해의 조건이 주어진 경우",
  "m2-03-04-c4": "해가 서로 같은 두 연립방정식",
  "m2-03-04-c5": "계수를 잘못 보고 푼 경우",
  "m2-04-06-c2": "일정하게 변하는 양",
  "m2-04-06-c6": "두 쌍의 값에서 식 구하기",
  "m2-01-03-c2": "순환소수를 분수로 나타내기 — 식 이용",
  "m2-01-03-c3": "순환소수를 분수로 나타내기 — 분모",
  "m2-01-03-c4": "순환소수를 분수로 나타내기 — 분자",
};

function get(name: string) {
  const family = m2BridgeFamilies.find(
    (f) => f.id === "reasoning-m2-bridge-" + name,
  );
  if (!family) throw Error(`유형 누락 ${name}`);
  return family;
}
const values = (text: string) =>
  [...text.matchAll(/\d+/g)].map((m) => Number(m[0]));
const shape = (prompt: string) =>
  prompt.replace(/\s/g, "").replace(/\d+/g, "#");

// Evaluate consecutive numeric sides of equalities and inequalities. Never use
// substitutions obtained from the author or feed algebra to an eval call.
function arithmetic(steps: readonly string[]) {
  let checks = 0;
  for (const [, tex] of steps.join("\n").matchAll(/\$([^$]+)\$/g)) {
    let previous: number | undefined;
    const parts = tex.split(/(=|<|>|\\le\b|\\ge\b|\\ne\b)/);
    for (let i = 0; i < parts.length; i += 2) {
      const expression = parts[i]
        .trim()
        .replace(/\|(-?\d+)\|/g, (_, n: string) => String(Math.abs(Number(n))))
        .replaceAll("\\times", "*")
        .replaceAll("\\div", "/")
        .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
        .replace(/(\d+)\^(\d+)/g, (_, n: string, k: string) =>
          String(Number(n) ** Number(k)),
        );
      if (!/^[\d().+*/ -]+$/.test(expression)) {
        previous = undefined;
        continue;
      }
      const next = evaluatePrintedExpression(expression, {});
      if (previous !== undefined) {
        const op = parts[i - 1];
        if (op === "=") expect(next, tex).toBeCloseTo(previous, 9);
        if (op === ">") expect(previous, tex).toBeGreaterThan(next);
        if (op === "<") expect(previous, tex).toBeLessThan(next);
        if (op === "\\le") expect(previous, tex).toBeLessThanOrEqual(next);
        if (op === "\\ge") expect(previous, tex).toBeGreaterThanOrEqual(next);
        if (op === "\\ne") expect(previous, tex).not.toBe(next);
        checks++;
      }
      previous = next;
    }
  }
  return checks;
}

describe("중2 교재의 반대 난도 보강", () => {
  it("실제 개념과 차시를 양쪽 원본에서 확인하고 숫자를 지워도 같은 발문이 없음을 검사한다", () => {
    const { concepts } = JSON.parse(
      readFileSync("data/concept-blank/m2.json", "utf8"),
    ) as { concepts: { id: string; section: string; term: string }[] };
    const scripts = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
    ) as { sectionKey: string; title: string; conceptIds: string[] }[];
    // Keep the baseline independent of whether the coordinator has already
    // registered these new authors. Compare against every other grade-eight
    // author, including strategies outside the previous two expansion waves.
    const bridgeIds = m2BridgeFamilies.map((f) => f.id);
    const bridgeAnchors = Object.keys(m2BridgeAnchors).filter((id) =>
      id.startsWith("reasoning-m2-bridge-"),
    );
    const old = reasoningAuthors.filter(
      (f) => f.grade === "중2" && !bridgeIds.includes(f.id),
    );
    const shapes = new Set(
      old.flatMap((f) => f.cases.map((c) => shape(c.content))),
    );
    expect(bridgeAnchors.sort()).toEqual(bridgeIds.sort());
    expect(new Set(bridgeAnchors.flatMap((id) => m2BridgeAnchors[id]))).toEqual(
      new Set(Object.keys(terms)),
    );
    for (const family of m2BridgeFamilies) {
      expect(family.grade).toBe("중2");
      expect(family.id).toMatch(/^reasoning-m2-bridge-[a-z]+(?:-[a-z]+)*$/);
      expect(family.insight.length).toBeGreaterThan(35);
      const ids = m2BridgeAnchors[family.id];
      expect([1, 2]).toContain(ids.length);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        const c = concepts.find((c) => c.id === id)!;
        expect(c.term).toBe(terms[id]);
        expect(c.section.split("::").at(-1)).toBe(family.section);
        expect(
          scripts.find(
            (s) => s.sectionKey === c.section && s.title === family.section,
          )?.conceptIds,
        ).toContain(id);
        expect(
          old.some(
            (f) =>
              f.difficulty !== family.difficulty &&
              conceptsOfStrategy(f.id).includes(id),
          ),
          id,
        ).toBe(true);
      }
      for (const row of family.cases) {
        const signature = shape(row.content);
        expect(shapes.has(signature), row.content).toBe(false);
        shapes.add(signature);
      }
    }
  });

  it("각 분야에서 필요한 반대 난도의 유형 수를 확보한다", () => {
    const count = (difficulty: "심화중" | "심화상", ...ids: string[]) =>
      m2BridgeFamilies.filter(
        (f) =>
          f.difficulty === difficulty &&
          ids.every((id) => m2BridgeAnchors[f.id].includes(id)),
      ).length;
    expect(count("심화중")).toBeGreaterThanOrEqual(6);
    expect(count("심화상")).toBeGreaterThanOrEqual(8);
    expect(
      count("심화중", "m2-04-06-c2", "m2-04-06-c6"),
    ).toBeGreaterThanOrEqual(2);
    expect(count("심화중", "m2-01-03-c2")).toBeGreaterThanOrEqual(2);
    expect(
      count("심화중", "m2-03-04-c1", "m2-03-04-c4"),
    ).toBeGreaterThanOrEqual(1);
    expect(
      count("심화중", "m2-03-04-c2", "m2-03-04-c5"),
    ).toBeGreaterThanOrEqual(1);
    expect(count("심화상", "m2-04-07-c3")).toBeGreaterThanOrEqual(2);
    expect(count("심화상", "m2-04-07-c1")).toBeGreaterThanOrEqual(1);
    expect(count("심화상", "m2-04-07-c5")).toBeGreaterThanOrEqual(1);
    expect(
      count("심화상", "m2-09-01-c5", "m2-09-01-c7"),
    ).toBeGreaterThanOrEqual(2);
    expect(count("심화상", "m2-09-03-c2")).toBeGreaterThanOrEqual(2);
  });

  for (const f of m2BridgeFamilies) {
    it(`${f.title} · 발문 전수 재풀이, 조건 유일성, 순환 경계와 훼손 검증`, () => {
      const rows = f.cases;
      const keys = new Map(rows.map((c) => [stableStringify(c.parameters), c]));
      expect(rows.length).toBeGreaterThanOrEqual(12);
      expect(keys.size).toBe(rows.length);
      for (const key of ["full", "partial", "alternative", "error"] as const) {
        const evidence = rows.map((row) =>
          stableStringify(row.methods.map((mark) => mark[key])),
        );
        expect(new Set(evidence).size, key).toBe(rows.length);
      }
      for (const row of rows) {
        expect(row.branch).toMatch(/^[가-힣 ]+$/);
        for (const key of ["branch", "answer"] as const)
          expect(
            rows.filter((other) => other[key] === row[key]).length,
          ).toBeLessThanOrEqual(rows.length / 2);
        expect(Object.keys(row.parameters).join(",")).not.toMatch(
          /answer|seed|branch|solution|steps|index|found|best|hint|variant/i,
        );
        expect(f.solve(row.content), row.content).toBe(row.answer);
        expect(() => f.solve(row.content, {})).toThrow();
        expect(() => f.solve(row.content + " ")).toThrow();
        const sentences = row.content.slice(0, -1).split(". ");
        for (let i = 0; i < sentences.length; i++)
          expect(() =>
            f.solve(sentences.filter((_, j) => j !== i).join(". ") + "."),
          ).toThrow();
      }
      const adapter = createReasoningFamily(f);
      const cycle = rows.map((_, i) => adapter.generate(-13, i));
      expect(new Set(cycle.map((c) => c.content)).size).toBe(rows.length);
      for (const [i, item] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(keys.get(stableStringify(item.parameters))!.branch).not.toBe(
          keys.get(stableStringify(next.parameters))!.branch,
        );
        expect(item.answer).not.toBe(next.answer);
        expect(verifyDraft(adapter, item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        const rubric = structuredClone(item.rubric!);
        rubric.criteria[0].errors.splice(0);
        for (const change of [
          { parameters: {} },
          { content: item.content + " 단서를 지운다." },
          { solution: item.solution.slice(1) },
          { answer: "없음" },
          { rubric },
          { figureSpec: { version: 2 } },
        ])
          expect(adapter.verify({ ...item, ...change }).valid).toBe(false);
      }
      // A corrupt source and its generated draft agree with each other.
      // Only solving from the printed givens can catch this corruption.
      const changed = createReasoningFamily({
        ...f,
        cases: rows.map((row) => ({ ...row, answer: "없음" })),
      });
      expect(changed.verify(changed.generate(0, 0)).valid).toBe(false);
    });
    it(`${f.title} · 해설의 계산, 서법, 조사, 수식과 채점 근거`, () => {
      const formulas = new Set<string>();
      let count = 0;
      for (const row of f.cases) {
        expect(proofreadReasoningCase(f, row).changes).toEqual([]);
        expect(row.content).toMatch(/설명하시오\.$/);
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
        for (const step of row.steps) {
          expect(step).toMatch(/다\.$/);
          expect(step).not.toMatch(
            /[?？]|단계|해\s*보자|하자|하시오|까요|랍니다|입니다|한다면요/,
          );
        }
        count += arithmetic(row.steps);
        expect(row.methods.length).toBeGreaterThanOrEqual(2);
        for (const m of row.methods) {
          expect(new Set(Object.values(m)).size).toBe(4);
          for (const field of Object.values(m))
            expect(field.length).toBeGreaterThan(10);
        }
        const all = [
          f.insight,
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(all).not.toMatch(
          /undefined|NaN|Infinity|\$\$|\\\\[a-zA-Z]|필요충분조건|행렬|미분|최적화|이차방정식|조건부확률|벡터/,
        );
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all), row.content).toEqual([]);
        const prose = all.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
          formulas.add(tex);
          return "";
        });
        expect(prose).not.toMatch(/[$\\=<>]|[A-Za-z]/);
      }
      expect(count).toBeGreaterThanOrEqual(f.cases.length * 3);
      for (const tex of formulas)
        katex.renderToString(tex, {
          strict: "error",
          throwOnError: true,
          trust: false,
        });
    });
  }
});

describe("길이와 온도의 실제 변화", () => {
  it("전시판을 한 장씩 실제로 세워 경계와 동점을 조사하며 두 측정 중 하나만으로는 폭을 정할 수 없다", () => {
    const f = get("panel-span");
    let ties = 0,
      exact = 0;
    for (const { content, parameters, answer } of f.cases) {
      const [, , pair, assembly, rule] = content.split(". ");
      const [a, u, b, v] = values(pair);
      const mode = assembly.includes("두 배")
        ? "두 배"
        : assembly.includes("절반")
          ? "절반"
          : assembly.includes("띄운다")
            ? "간격"
            : "판의 삼분의 일";
      const [target] = values(rule);
      const goal = rule.includes("이상")
        ? "이상"
        : rule.includes("이하")
          ? "이하"
          : "근접";
      expect(parameters).toEqual({ a, u, b, v, mode, target, goal });
      const [width, seam, ...reported] = values(answer);
      expect(a * width - (a - 1) * seam).toBe(u);
      expect(b * width - (b - 1) * seam).toBe(v);
      // Change both lengths while preserving only the retained measurement.
      for (const [n, y] of [
        [a, u],
        [b, v],
      ]) {
        const alt = width + (n - 1) / n;
        expect(alt * n - (n - 1) * (seam + 1)).toBeCloseTo(y, 10);
        expect(alt).not.toBe(width);
      }
      const gap =
        mode === "두 배"
          ? -2 * seam
          : mode === "절반"
            ? -seam / 2
            : mode === "간격"
              ? seam
              : -width / 3;
      expect(-2 * gap).toBeLessThan(width);
      const choices = [];
      for (
        let n = 1, size = width;
        size <= target + 2 * width;
        n++, size += width + gap
      ) {
        if (
          (goal === "이상" && size < target) ||
          (goal === "이하" && size > target)
        )
          continue;
        choices.push({ n, size, loss: Math.abs(size - target) });
      }
      const cost = Math.min(...choices.map((c) => c.loss));
      expect(
        choices.filter((c) => c.loss === cost).flatMap((c) => [c.n, c.size]),
      ).toEqual(reported);
      if (!cost) exact++;
      if (reported.length === 4) ties++;
      const other = mode === "간격" ? f.cases[0] : f.cases.at(-1)!;
      expect(
        f.solve(content.replace(assembly, other.content.split(". ")[3])),
      ).not.toBe(answer);
    }
    expect(exact).toBeGreaterThan(0);
    expect(ties).toBeGreaterThan(0);
    const page = f.cases[0].content;
    expect(() => f.solve(page.replace("$124$", "$134$"))).toThrow();
    expect(f.solve(page.replace("$104$", "$105$"))).toBe(
      "한 장의 폭 $24\\,\\mathrm{cm}$, 처음 겹친 폭 $4\\,\\mathrm{cm}$, $7$장일 때 전체 폭 $120\\,\\mathrm{cm}$",
    );
  });

  it("전환 시각을 전부 바꾸며 매분의 온도를 재현하고 양 끝에서 기준과 같은 경우까지 센다", () => {
    const f = get("heat-cycle");
    const limits = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [, , observations, rate, last, , bound] = content.split(". ");
      const [a, b, u, v] = values(observations),
        [k] = values(rate),
        [total, r, s] = values(last),
        [h] = values(bound);
      const cooling = rate.includes("배")
        ? "배수"
        : rate.includes("동안")
          ? "분할"
          : rate.includes("작다")
            ? "차이"
            : "직접";
      const reference = last.includes("낮았다")
        ? "처음"
        : last.includes("높았다")
          ? "뒤 기록"
          : "온도";
      expect(parameters).toEqual({
        a,
        u,
        b,
        v,
        cooling,
        k,
        total,
        reference,
        value: s ?? r,
        h,
      });
      const hits = [];
      for (let start = 1; start < u; start++) {
        const m = (u - start) / a;
        if (start + b * m !== v) continue;
        const down =
          cooling === "직접"
            ? k
            : cooling === "배수"
              ? k * m
              : cooling === "분할"
                ? m / k
                : m - k;
        for (let t = b + 1; t < total; t++) {
          const readings = [start];
          for (let j = 1; j <= total; j++)
            readings.push(readings.at(-1)! + (j <= t ? m : -down));
          const end = readings.at(-1)!;
          if (
            reference === "온도"
              ? end !== r
              : reference === "처음"
                ? start - end !== r
                : end - readings[r] !== s
          )
            continue;
          expect(readings[a]).toBe(u);
          expect(readings[b]).toBe(v);
          expect(Math.max(...readings)).toBe(readings[t]);
          // Measure durations, including fractional portions of a minute.
          let duration = 0;
          for (let j = 0; j < total; j++) {
            const low = Math.min(readings[j], readings[j + 1]),
              high = Math.max(readings[j], readings[j + 1]);
            duration += Math.max(0, high - Math.max(low, h)) / (high - low);
          }
          limits.add(`${Math.sign(start - h)},${Math.sign(end - h)}`);
          hits.push([t, readings[t], duration]);
        }
      }
      expect(hits).toEqual([values(answer)]);
      // Keep just one heating reading and perturb the slope. The resulting
      // experiment must still match every other clue, including a final
      // temperature stated relative to a reading whose value was removed.
      const rise = (v - u) / (b - a) + 0.01;
      const drop =
        cooling === "직접"
          ? k
          : cooling === "배수"
            ? k * rise
            : cooling === "분할"
              ? rise / k
              : rise - k;
      for (const [time, known] of [
        [a, u],
        [b, v],
      ]) {
        const begin = known - rise * time;
        const last =
          reference === "온도"
            ? r
            : reference === "처음"
              ? begin - r
              : begin + rise * r + s;
        const t = (last - begin + drop * total) / (rise + drop),
          top = begin + rise * t;
        expect(t).toBeGreaterThan(b);
        expect(t).toBeLessThan(total);
        expect(begin + rise * time).toBeCloseTo(known, 9);
        expect(top - drop * (total - t)).toBeCloseTo(last, 9);
        expect(top).toBeGreaterThan(h);
        expect(
          Math.abs(t - hits[0][0]) + Math.abs(top - hits[0][1]),
        ).toBeGreaterThan(0.00001);
      }
      expect(() =>
        f.solve(content.replace(`$${h}$도 이상`, "$99$도 이상")),
      ).toThrow();
    }
    expect(limits).toEqual(new Set(["-1,1", "1,-1", "-1,-1", "-1,0", "0,-1"]));
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$38$도였다", "$33$도였다"))).toBe(
      "시작 후 $8$분, 최고 $43$도, 기준 온도 이상인 시간 $9$분",
    );
    expect(() => f.solve(page.replace("$38$도였다", "$18$도였다"))).toThrow();
  });
});

function reduced(n: number, d: number): boolean {
  for (let i = 2; i <= n; i++) if (n % i === 0 && d % i === 0) return false;
  return true;
}

describe("순환소수의 경계와 끝자리", () => {
  it("각 후보의 나눗셈으로 실제 순환마디를 만들어 양 끝을 확인하고 등호 하나씩을 바꾸어 본다", () => {
    const f = get("fraction-window");
    for (const { content, parameters, answer } of f.cases) {
      const [d] = values(content);
      const [[, a, b], [, c, e]] = [
        ...content.matchAll(/0\.(\d*)((?:\\dot\{\d\})\d?(?:\\dot\{\d\})?)/g),
      ];
      const [left, right] = [...content.matchAll(/\\le|</g)].map(
        (m) => m[0] === "\\le",
      );
      const block = (s: string) => s.replace(/\D/g, "");
      expect(parameters).toEqual({
        d,
        a,
        b: block(b),
        c,
        e: block(e),
        left,
        right,
      });
      function expand(m: number) {
        const seen = new Map<number, number>();
        let digits = "",
          r = m;
        while (!seen.has(r)) {
          seen.set(r, digits.length);
          digits += Math.floor((10 * r) / d);
          r = (r * 10) % d;
        }
        return [digits.slice(0, seen.get(r)), digits.slice(seen.get(r))].join(
          "/",
        );
      }
      const nums = Array.from({ length: d - 1 }, (_, i) => i + 1);
      const lo = nums.find((m) => expand(m) === a + "/" + block(b))!,
        hi = nums.find((m) => expand(m) === c + "/" + block(e))!;
      expect(lo).toBeLessThan(hi);
      expect(reduced(lo, d) && reduced(hi, d)).toBe(true);
      const candidates = nums.filter(
        (n) => (left ? n >= lo : n > lo) && (right ? n <= hi : n < hi),
      );
      const valid = candidates.filter((n) => reduced(n, d));
      expect(valid.length).toBeLessThan(candidates.length);
      expect(answer.split(", ").map(values)).toEqual(valid.map((n) => [n, d]));
      for (const index of [0, 1]) {
        let cursor = 0;
        const flipped = content.replace(/\\le|</g, (s) =>
          cursor++ !== index ? s : s === "<" ? "\\le" : "<",
        );
        const changed = f
          .solve(flipped)
          .split(", ")
          .map((v) => values(v)[0]);
        expect(
          nums.filter((n) => changed.includes(n) !== valid.includes(n)),
        ).toEqual([index ? hi : lo]);
      }
    }
    // Removing just the first dot still gives a valid decimal, now 0.2444…
    expect(f.solve(f.cases[0].content.replace("\\dot{2}", "2"))).toBe(
      "$\\frac{10}{33}$, $\\frac{13}{33}$",
    );
    expect(() =>
      f.solve(f.cases[0].content.replace("\\dot{2}\\dot{4}", "24")),
    ).toThrow();
    expect(() => f.solve(f.cases[0].content.replace("{33}", "{11}"))).toThrow();
  });

  it("더 작은 배수 전부에서 끝 숫자와 자릿수 중 하나만 만족하는 두 종류의 반례를 확인한다", () => {
    const f = get("last-digit");
    for (const { content, parameters, answer, steps } of f.cases) {
      const [, prefix, end] = content.match(/0\.(\d+)((?:\\dot\{\d\})+)/)!;
      const block = end.replace(/\D/g, "");
      const t = content.includes("첫째") ? 1 : content.includes("둘째") ? 2 : 3;
      const kind = content.includes("이상")
        ? "이상"
        : content.includes("이하")
          ? "이하"
          : content.includes("배수")
            ? "배수"
            : "지정";
      const criterion = values(content.split("숫자는 ")[1]);
      expect(parameters).toEqual({ prefix, block, t, kind, d: criterion[0] });
      const [, multiplier, x] = answer.match(
        /^\$k=(\d+)\$, \$kx=(\d+\.\d+)\$$/,
      )!;
      const k = Number(multiplier);
      // Write the finite prefix and the purely periodic fraction separately.
      const unit = 10 ** block.length - 1,
        den = unit * 10 ** prefix.length;
      const num = Number(prefix) * unit + Number(block);
      const fitting = [],
        terminating = [],
        otherPlaces = [];
      const digitFits = (digit: number) =>
        kind === "이상"
          ? digit >= criterion[0]
          : kind === "이하"
            ? digit <= criterion[0]
            : kind === "배수"
              ? Number.isInteger(digit / criterion[0])
              : criterion.includes(digit);
      for (let m = 1; m <= k; m++) {
        for (let j = 1; j <= prefix.length; j++) {
          const value = (10 ** j * num * m) / den;
          if (!Number.isInteger(value)) continue;
          if (j !== t && value % 10 && digitFits(value % 10))
            otherPlaces.push(m);
          break;
        }
        const scaled = 10 ** t * num * m;
        if (scaled % den !== 0) continue;
        const digit = (scaled / den) % 10;
        if (!digit) continue;
        terminating.push(m);
        if (digitFits(digit)) fitting.push(m);
      }
      expect(fitting).toEqual([k]);
      expect(terminating[0]).toBeLessThan(k);
      expect(otherPlaces[0]).toBeLessThan(k);
      expect(steps.join(" ")).toContain(`예를 들어 $k=${otherPlaces[0]}$이면`);
      expect(x.split(".")[1]).toHaveLength(t);
      expect(Number(x.replace(".", "")) * den).toBe(k * num * 10 ** t);
    }
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$3$이다", "$2$이다"))).toBe(
      "$k=120$, $kx=6.2$",
    );
    expect(f.solve(page.replace("첫째", "둘째"))).toBe("$k=18$, $kx=0.93$");
    expect(() => f.solve(page.replace("\\dot{6}", "\\dot{1}"))).toThrow();
    expect(() =>
      f.solve(page.replace("051", "0").replace("첫째", "둘째")),
    ).toThrow();
  });
});

describe("연립방정식에서 해의 존재와 유일성", () => {
  it("오른쪽 두 수를 어느 쪽에 두어도 공통 해는 있다. 탈락한 쪽의 한 연립방정식에는 다른 해를 직접 만든다", () => {
    const f = get("same-pair");
    for (const { content, answer, parameters } of f.cases) {
      const [part, record] = content.split(". ");
      const [[, a1, b1, c1], [, a2, b2, c2]] = [
        ...part.matchAll(/\$(\d*)x([+-]\d*)y=(\d+)\$/g),
      ];
      const p = Number(a1),
        e = Number(b1 + "1"),
        m = Number(c1),
        g = Number(a2 || 1),
        q = Number(b2.length === 1 ? b2 + "1" : b2),
        n = Number(c2);
      const sigma = part.includes("ax+by") ? 1 : -1;
      const [high, low] = values(record);
      expect(parameters).toEqual({ p, e, m, g, q, n, sigma, high, low });
      const [x, y, a, b] = values(answer);
      expect(p * x + e * y).toBe(m);
      expect(g * x + q * y).toBe(n);
      expect(p * q).not.toBe(e * g);
      // In these printed cases the common pair is integral. Scan possible
      // coefficients rather than taking sums/differences of the second rows.
      const all = [];
      for (let i = 1; i <= high; i++)
        for (let j = 1; j <= high; j++) {
          const r = i * x + sigma * j * y,
            s = j * x + sigma * i * y;
          if (Math.max(r, s) !== high || Math.min(r, s) !== low) continue;
          // Moving by (e,-p) or (q,-g) always preserves its corresponding
          // first row. The second row need only be tried at this other point.
          expect(p * (x + e) + e * (y - p)).toBe(m);
          expect(g * (x + q) + q * (y - g)).toBe(n);
          const extraA = i * (x + e) + sigma * j * (y - p) === r;
          const extraB = j * (x + q) + sigma * i * (y - g) === s;
          all.push({ i, j, extraA, extraB });
        }
      expect(all).toHaveLength(2);
      expect(all).toContainEqual({ i: a, j: b, extraA: false, extraB: false });
      const other = all.find((pair) => pair.i !== a)!;
      expect([other.i, other.j]).toEqual([b, a]);
      expect(other.extraA).not.toBe(other.extraB);
    }
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$39$, $33$", "$78$, $66$"))).toBe(
      "$(x,y)=(5,3)$, $(a,b)=(6,12)$",
    );
    expect(() => f.solve(page.replace("$33$", "$39$"))).toThrow();
    expect(() => f.solve(page.replace("bx+ay", "bx-ay"))).toThrow();
    // Both orderings now give two systems with one solution each.
    expect(() => f.solve(page.replace("$39$, $33$", "$21$, $19$"))).toThrow();
  });

  it("원래 식과 잘못 읽은 식을 각각 복원하고 원래 해의 조건이나 오독 기록이 없으면 다른 계수가 가능하다", () => {
    const f = get("intact-row");
    const changes = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [first, error, reported] = content.split(". ");
      const [p, abs, m, n, d] = values(first),
        q = first.includes(`${p}x-`) ? -abs : abs;
      const type = first.includes("$x+y")
          ? "합"
          : first.includes("$x-y")
            ? "차"
            : "배",
        wrong = error.includes("$x$") ? "x" : "y";
      const [u, v] = values(reported);
      expect(parameters).toEqual({ p, q, m, n, type, d, wrong, u, v });
      const [x, y, a, b, k] = answer.match(/-?\d+/g)!.map(Number);
      const r = wrong === "x" ? k : p,
        s = wrong === "x" ? q : k;
      expect(type === "합" ? x + y : type === "차" ? x - y : x / y).toBe(d);
      expect(p * x + q * y).toBe(m);
      expect(a * x + b * y).toBe(n);
      expect(a * u + b * v).toBe(n);
      expect(r * u + s * v).toBe(m);
      expect(p * u + q * v).not.toBe(m);
      expect(r * x + s * y).not.toBe(m);
      expect(p * b).not.toBe(q * a);
      expect(r * b).not.toBe(s * a);
      expect(x * v).not.toBe(u * y);
      changes.add(`${wrong}${Math.sign(k)}`);
      // Keep ONLY one of the two known points on the second equation.
      // A normal perpendicular to (X,Y) changes both coefficients without
      // changing its value there. Pick one keeping both systems solvable.
      for (const [X, Y, otherX, otherY] of [
        [x, y, u, v],
        [u, v, x, y],
      ]) {
        const alternatives = [1, 2, 3]
          .map((t) => [a + t * Y, b - t * X])
          .filter(([i, j]) => i * q !== j * p && i * s !== j * r);
        expect(alternatives.length).toBeGreaterThan(0);
        const [i, j] = alternatives[0];
        expect(i * X + j * Y).toBe(n);
        expect(i * otherX + j * otherY).not.toBe(n);
      }
    }
    expect(changes.has("y-1")).toBe(true);
    const page = f.cases[0].content;
    expect(f.solve(page.replace("by=20", "by=40"))).toBe(
      "$(x,y)=(4,2)$, $a=8$, $b=4$, 잘못 읽은 계수 $4$",
    );
    expect(() => f.solve(page.replace("(2,6)", "(4,2)"))).toThrow();
    expect(() => f.solve(page.replace("(2,6)", "(6,3)"))).toThrow();
  });
});

describe("두 가지 요금 문제의 경계와 반례", () => {
  it("기본요금마다 허용되는 횟수의 양 끝을 역산한다. 등호 또는 이용 횟수 제한을 바꾸면 정답이 달라진다", () => {
    const f = get("studio-fees");
    const sizes = new Set<number>();
    for (const { content, parameters, answer } of f.cases) {
      const [, , table, range, rule] = content.split(". ");
      const [a, r, s, c, t] = values(table),
        [count] = values(rule);
      const strictA = rule.includes("작고"),
        strictC = rule.includes("작은");
      const usage = range.includes("짝수")
        ? "짝수"
        : range.includes("홀수")
          ? "홀수"
          : "전체";
      expect(parameters).toEqual({
        a,
        r,
        s,
        c,
        t,
        usage,
        strictA,
        strictC,
        count,
      });
      function solveBounds(first: boolean, last: boolean, domain: string) {
        const answers = [];
        for (let k = 1; k <= c; k++) {
          const left = (k - a) / (r - s),
            right = (c - k) / (s - t);
          const low = Math.max(
            1,
            first ? Math.floor(left) + 1 : Math.ceil(left),
          );
          const high = last ? Math.ceil(right) - 1 : Math.floor(right);
          const xs = [];
          for (let x = low; x <= high; x++)
            if (domain === "전체" || x % 2 === Number(domain === "홀수"))
              xs.push(x);
          if (xs.length === count) answers.push([k, ...xs]);
        }
        return answers;
      }
      const actual = solveBounds(strictA, strictC, usage);
      const [ks, visits] = answer.split(", ");
      const xs = values(visits);
      expect(actual).toEqual(values(ks).map((k) => [k, ...xs]));
      expect(solveBounds(!strictA, strictC, usage)).not.toEqual(actual);
      expect(solveBounds(strictA, !strictC, usage)).not.toEqual(actual);
      expect(
        solveBounds(strictA, strictC, usage === "전체" ? "짝수" : "전체"),
      ).not.toEqual(actual);
      sizes.add(actual.length);
      for (const k of values(ks)) {
        for (const x of xs) {
          const na = k + s * x;
          expect(strictA ? na < a + r * x : na <= a + r * x).toBe(true);
          expect(strictC ? na < c + t * x : na <= c + t * x).toBe(true);
        }
        // Without the declining bound every sufficiently large use qualifies.
        expect(k + s * (c + k)).toBeLessThan(a + r * (c + k));
        // Without the rising bound there is at least one earlier use.
        const step = usage === "전체" ? 1 : 2;
        expect(xs[0] - step).toBeGreaterThan(0);
        expect(k + s * (xs[0] - step)).toBeLessThan(c + t * (xs[0] - step));
      }
    }
    expect(sizes).toEqual(new Set([1, 2, 3]));
    const page = f.cases[0].content;
    expect(f.solve(page.replace("작거나 같고", "작고"))).toBe(
      "$k=18,19,20$, 각각 이용 횟수 $3,4$회",
    );
    expect(() => f.solve(page.replace("$2$가지", "$90$가지"))).toThrow();
    expect(() => f.solve(page.replace("$(k,7)$", "$(k,3)$"))).toThrow();
  });

  it("모든 상자 배분과 차 대수를 대조하고 용량, 할인, 배분 제한이 각각 최적 배분을 바꿈을 확인한다", () => {
    const f = get("freight");
    let tied = 0;
    const singleCarrier = new Set<string>();
    for (const { content, answer, parameters, steps } of f.cases) {
      const [total, , , table, prices, rule] = content.split(". ");
      const [n] = values(total),
        [c, a, r, d, b, s] = values(table),
        [gap] = values(rule);
      const deal = prices.startsWith("모든")
        ? "일반"
        : prices.startsWith("가")
          ? "가"
          : "나";
      const kind = gap
        ? "차"
        : rule.includes("짝수")
          ? "짝수"
          : rule.includes("적어야")
            ? "적게"
            : "많게";
      const input = { n, c, d, a, r, b, s, deal, kind };
      expect(parameters).toEqual(gap ? { ...input, gap } : input);
      function optimum(omit = "") {
        const charges = [];
        for (let x = 0; x <= n; x++) {
          const y = n - x;
          const permit =
            kind === "차"
              ? Math.abs(x - y) <= gap
              : kind === "짝수"
                ? !(x % 2)
                : kind === "적게"
                  ? x < y
                  : x > y;
          if (!permit && omit !== "rule") continue;
          // Empty trucks cannot improve the price. Consider all nonempty
          // truck counts, including choices using more than the minimum.
          let price = Infinity;
          for (let i = 0; i <= x; i++)
            for (let j = 0; j <= y; j++) {
              if (
                i * (omit === "A" ? n : c) < x ||
                j * (omit === "B" ? n : d) < y
              )
                continue;
              const full = i * a + j * b + x * r + y * s;
              const saving =
                omit === "discount"
                  ? 0
                  : deal === "가"
                    ? (Math.max(0, i - 1) * a) / 2
                    : deal === "나"
                      ? (Math.max(0, j - 1) * b) / 2
                      : 0;
              price = Math.min(price, full - saving);
            }
          charges.push({ x, y, price });
        }
        const best = Math.min(...charges.map((z) => z.price));
        const wins = charges.filter((z) => z.price === best);
        return [1000 * best, ...wins.flatMap((z) => [z.x, z.y])];
      }
      const actual = optimum();
      expect(actual).toEqual(values(answer));
      if (actual.length > 3) tied++;
      for (let i = 1; i < actual.length; i += 2) {
        const [x, y] = actual.slice(i, i + 2);
        if (x && y) continue;
        singleCarrier.add(x ? "가" : "나");
        expect(actual.length).toBeGreaterThan(3);
        expect(steps.join(" ")).toContain(
          `${x ? "나" : "가"} 업체에는 상자를 맡기지 않으므로`,
        );
      }
      expect(steps.join(" ")).not.toContain("$-1$대");
      for (const change of [
        "A",
        "B",
        "rule",
        ...(deal !== "일반" ? ["discount"] : []),
      ])
        expect(optimum(change).slice(1)).not.toEqual(actual.slice(1));
    }
    expect(tied).toBeGreaterThan(1);
    expect(singleCarrier).toEqual(new Set(["가", "나"]));
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$41$개", "$43$개"))).toBe(
      "최소 $223000$원, $(18,25)$",
    );
    expect(() => f.solve(page.replace("$(9,20,2)$", "$(0,20,2)$"))).toThrow();
  });
});

describe("남은 거리와 움직이는 점의 실제 시각", () => {
  it("팀의 순서를 바꾸어 두 승하차 시각과 도착 시각을 독립적으로 재현한다", () => {
    const f = get("shuttle");
    for (const { content, parameters, answer } of f.cases) {
      const [, , , speeds, vehicle, measure] = content.split(". ");
      const [a, b] = values(speeds),
        [one, two] = values(vehicle),
        [length] = values(measure);
      const mode = vehicle.includes("멈춘 뒤")
        ? "정차"
        : vehicle.includes("빈 차")
          ? "속력"
          : "같음";
      const c = mode === "정차" ? two : one,
        v = mode === "속력" ? two : c,
        wait = mode === "정차" ? one : 0;
      const record = measure.includes("걸은")
        ? "걷기"
        : measure.includes("사람")
          ? "태움"
          : measure.includes("포함")
            ? "전체"
            : "편도";
      expect(parameters).toEqual({
        a,
        b,
        c,
        mode,
        record,
        length,
        ...(mode === "같음" ? {} : { detail: wait || v }),
      });
      const [p, q, r, s, t] = values(answer);
      expect(p).toBeGreaterThan(q);
      expect(r).toBeGreaterThan(s);
      expect(p - q).toBe(r - s);
      expect(p).not.toBe(r);
      for (const [first, second, drop, take] of [
        [a, b, p, q],
        [b, a, r, s],
      ]) {
        const matches: [number, number, number][] = [],
          others: [number, number, number][] = [];
        // These cases were chosen to have whole-minute turns, meetings and
        // arrivals. Test by a clock search without the distance equations.
        for (let turn = 1; turn < 60; turn++) {
          const x = turn * c;
          for (let meet = turn + wait + 1; meet < 70; meet++) {
            const y = meet * second;
            if (x - (meet - turn - wait) * v !== y) continue;
            for (let finish = meet + 1; finish < 80; finish++) {
              const end = y + (finish - meet) * c;
              if (x + (finish - turn) * first !== end) continue;
              const loaded = turn * c + (finish - meet) * c;
              const measured =
                record === "편도"
                  ? end
                  : record === "걷기"
                    ? y + (finish - turn) * first
                    : record === "태움"
                      ? loaded
                      : loaded + v * (meet - turn - wait);
              (measured === length ? matches : others).push([x, y, finish]);
            }
          }
        }
        expect(matches).toEqual([[drop, take, t]]);
        expect(others.length).toBeGreaterThan(0);
        const stopTime = drop / c,
          meetTime = take / second;
        expect((meetTime - stopTime - wait) * v).toBe(drop - take);
        expect(drop + (t - stopTime) * first).toBe(take + (t - meetTime) * c);
        if (wait > 0) expect(drop - (meetTime - stopTime) * v).not.toBe(take);
        if (v !== c) expect(drop - (meetTime - stopTime) * c).not.toBe(take);
      }
    }
    const outside = f.cases[0].content.replace("1200", "300");
    expect(f.solve(outside)).toBe(
      "가 팀 먼저 $360\\,\\mathrm{m}$, $180\\,\\mathrm{m}$, 나 팀 먼저 $300\\,\\mathrm{m}$, $120\\,\\mathrm{m}$, 모두 $\\frac{7}{2}$분",
    );
    expect(() => f.solve(f.cases[8].content.replace("720", "90"))).toThrow();
    expect(() => f.solve(outside.replace("240", "60"))).toThrow();
  });

  it("각 작은 시간 간격에서 두 삼각형을 다시 만들고, 길이가 없는 낱시각과 등호도 별도로 검사한다", () => {
    const f = get("area-difference");
    const singles = new Set<string>();
    for (const { content, parameters, answer, steps } of f.cases) {
      const [, , lengths, motion, , time] = content.split(". ");
      const [l, d, r, h, j] = values(lengths),
        [before, after = before] = values(motion),
        [k] = values(time);
      const start = motion.includes("{A}$에서") ? "A" : "B";
      const turn = motion.includes("{M}$까지는")
        ? "M"
        : motion.includes("{N}$까지는")
          ? "N"
          : "일정";
      const rule = time.includes("이상") ? "이상" : "이하";
      expect(parameters).toEqual({
        l,
        d,
        r,
        h,
        j,
        start,
        speed: turn === "일정" ? [before] : [before, turn, after],
        rule,
        k,
      });
      // Change exactly one given length at a time, or a speed in just one
      // leg. A correct answer must depend on each of the printed values.
      for (const clause of [lengths, motion]) {
        for (let i = 0; i < values(clause).length; i++) {
          let seen = 0;
          // The original destination satisfies the target, sometimes with
          // equality. Shorten the last piece to delete that endpoint. Extending
          // it could leave the original endpoint as an interior boundary.
          const tail = clause === lengths && i === (start === "A" ? 2 : 0);
          const change = clause.replace(/\d+/g, (t) =>
            seen++ === i ? String(Number(t) + (tail ? -1 : 1)) : t,
          );
          expect(f.solve(content.replace(clause, change)), change).not.toBe(
            answer,
          );
        }
      }
      const parts = answer.split(", ");
      const [duration] = values(parts.pop()!);
      const ranges = parts.map((text) => {
        const [a, b = a] = values(text);
        return [a, b];
      });
      const end = l + d + r,
        change =
          turn === "M" ? l : turn === "N" ? l + d : start === "A" ? end : 0;
      const distance = start === "A" ? change : end - change;
      const last = distance / before + (end - distance) / after;
      expect(Number.isInteger(last)).toBe(true);
      expect(ranges.at(-1)![1]).toBe(last);
      // The signed-area line in each leg must also be true as printed, not
      // just its final time interval. Check both bases before combining them.
      const equations = [
        ...steps
          .join("\n")
          .matchAll(/\$f=(\d+)\(([^()]+)\)-(\d+)\(([^()]+)\)=([^$]+)\$/g),
      ];
      const path = [0, l, l + d, end];
      if (start === "B") path.reverse();
      expect(equations).toHaveLength(3);
      for (const [index, [, one, m, two, n, formula]] of equations.entries()) {
        const left = path[index],
          right = path[index + 1];
        const v = Math.abs(path[0] - left) < distance ? before : after;
        expect([Number(one), Number(two)]).toEqual([h / 2, j / 2]);
        for (const part of [0, 0.5, 1]) {
          const x = left + (right - left) * part,
            u = Math.abs(x - left) / v;
          const at = (expr: string) =>
            evaluatePrintedExpression(
              expr.replace(
                /(\d*)u/g,
                (_, coeff: string) => `${coeff || "1"}*${u}`,
              ),
              {},
            );
          expect(at(m)).toBe(Math.abs(x - l));
          expect(at(n)).toBe(Math.abs(x - l - d));
          expect(at(formula)).toBe((h * at(m) - j * at(n)) / 2);
        }
      }
      // Every possible boundary is on this grid: a signed doubled area
      // changes by (h+j)*speed or |h-j|*speed in one second. Use twice
      // that precision to check an interior point between any two roots.
      const scale = 2 * Math.abs(h - j) * (h + j) * before * after;
      let counted = 0,
        mismatch = false,
        hits = 0;
      for (let tick = 0; tick <= last * scale; tick++) {
        const travelled =
          Math.min(distance * scale, tick * before) +
          Math.max(0, tick - (distance * scale) / before) * after;
        const x = start === "A" ? travelled : end * scale - travelled;
        const first = h * Math.abs(x - l * scale),
          second = j * Math.abs(x - (l + d) * scale);
        const diff = Math.abs(first - second);
        const meets =
          rule === "이하" ? diff <= 2 * scale * k : diff >= 2 * scale * k;
        const printed = ranges.some(
          ([a, b]) => a * scale <= tick && tick <= b * scale,
        );
        if (meets !== printed) mismatch = true;
        if (meets && tick % 2) counted++;
        if (diff === 2 * scale * k) hits++;
      }
      expect(mismatch, content).toBe(false);
      expect(hits).toBeGreaterThanOrEqual(2);
      expect((2 * counted) / scale).toBe(duration);
      expect(ranges.reduce((sum, [x, y]) => sum + y - x, 0)).toBe(duration);
      for (const [x, y] of ranges)
        if (x === y) singles.add(x === 0 ? "처음" : x === last ? "끝" : "중간");
      expect(
        f.solve(content.replace(rule, rule === "이하" ? "이상" : "이하")),
      ).not.toBe(answer);
      expect(() =>
        f.solve(content.replace("\\overline{\\mathrm{AM}}", "\\mathrm{AM}")),
      ).toThrow();
    }
    expect(singles).toEqual(new Set(["처음", "중간", "끝"]));
    const first = f.cases[0].content;
    expect(f.solve(first.replace("$12$ 이하", "$16$ 이하"))).toBe(
      "$\\frac{35}{2}\\le t\\le \\frac{43}{2}$, $29\\le t\\le 36$, 총 $11$초",
    );
    expect(() =>
      f.solve(first.replace("발은 각각", "발은 순서 없이")),
    ).toThrow();
  });
});

describe("겹치는 기록의 두 가지 처리", () => {
  it("학급 구성원이 실제로 만들 수 있는 모든 두 번째 명단과 두 학생의 배정을 대조한다", () => {
    const f = get("club-records");
    let separated = false;
    for (const { content, answer, parameters } of f.cases) {
      const [classroom, , , rule, amount] = content.split(". ");
      const [n, a, b] = values(classroom);
      const kind = rule.includes("한 명만")
        ? "한 명"
        : rule.includes("다른 기록")
          ? "역할"
          : "이름";
      const bounds = values(amount),
        relation =
          bounds.length === 2
            ? "사이"
            : amount.includes("정확히")
              ? "정확"
              : amount.includes("이상")
                ? "이상"
                : "이하";
      expect(parameters).toEqual({ n, a, b, kind, relation, bounds });
      const accepts = (m: number) =>
        relation === "정확"
          ? m === bounds[0]
          : relation === "이상"
            ? m >= bounds[0]
            : relation === "이하"
              ? m <= bounds[0] && m >= 0
              : m >= bounds[0] && m <= bounds[1];
      // Fix the first roster by relabelling the class. Independently choose
      // every second roster, then inspect each unordered pair of classmates.
      const records = new Map<number, Set<number>>(),
        wrong = new Set<number>(),
        unrestricted = new Set<number>(),
        sameStudent = new Set<number>();
      for (let mask = 0; mask < 2 ** n; mask++) {
        const act = (i: number) => (mask & (1 << i)) !== 0;
        let members = 0,
          shared = 0,
          neither = 0;
        for (let i = 0; i < n; i++) {
          if (act(i)) members++;
          if (i < a && act(i)) shared++;
          if (i >= a && !act(i)) neither++;
        }
        if (members !== b) continue;
        let ways = 0,
          other = 0,
          withoutCommon = 0;
        for (let i = 0; i < n; i++)
          for (let j = i + 1; j < n; j++) {
            const assignments =
              Number(i < a && act(j)) + Number(j < a && act(i));
            const common = Number(i < a && act(i)) + Number(j < a && act(j));
            if (!assignments) continue;
            withoutCommon += kind === "역할" ? assignments : 1;
            if (!common) continue;
            ways +=
              kind === "역할"
                ? assignments
                : kind === "한 명"
                  ? Number(common === 1)
                  : 1;
            other += kind === "이름" ? assignments : 1;
          }
        const key = 100 * shared + neither;
        const amounts = records.get(key) ?? new Set<number>();
        amounts.add(ways);
        records.set(key, amounts);
        if (accepts(other)) wrong.add(key);
        if (accepts(withoutCommon)) unrestricted.add(key);
        if (accepts(ways + shared)) sameStudent.add(key);
      }
      const admitted = [];
      for (const [key, counts] of records) {
        expect(counts.size).toBe(1);
        if (accepts([...counts][0])) admitted.push(key);
      }
      expect(new Set(admitted)).not.toEqual(wrong);
      expect(new Set(admitted)).not.toEqual(unrestricted);
      // When exactly one representative belongs to both clubs, assigning
      // both offices to a single student is ruled out by the role count itself.
      if (kind !== "한 명") expect(new Set(admitted)).not.toEqual(sameStudent);
      if (relation === "사이") {
        const possible = [...records.values()].flatMap((v) => [...v]);
        expect(Math.min(...possible)).toBeLessThan(bounds[0]);
        expect(Math.max(...possible)).toBeGreaterThan(bounds[1]);
      }
      const pairs = admitted
        .sort((x, y) => x - y)
        .map((code) => [Math.floor(code / 100), code % 100]);
      expect(pairs).toEqual(answer.split(", ").map(values));
      if (pairs.some(([x], i) => i > 0 && x - pairs[i - 1][0] > 1))
        separated = true;
      if (relation !== "정확")
        for (const bound of bounds)
          expect([...records.values()].some((set) => set.has(bound))).toBe(
            true,
          );
    }
    expect(separated).toBe(true);
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$20$가지", "$27$가지"))).toBe("$(3,1)$");
    expect(() => f.solve(page.replace("$20$가지", "$21$가지"))).toThrow();
    expect(() => f.solve(page.replace("서로 다른 학생", "학생"))).toThrow();
  });

  it("격자마다 두 지점과 통제된 길을 지난 여부를 누적하고 여덟 경우가 모두 실제로 나타나는지 검사한다", () => {
    const f = get("closed-paths");
    for (const { content, answer, parameters } of f.cases) {
      const [grid, , , stops, closure, goalText] = content.split(". ");
      const [, , w, h] = values(grid),
        [ax, ay, bx, by] = values(stops),
        [cx, cy] = values(closure);
      const block = closure.includes("오른쪽")
        ? "가로"
        : closure.includes("위로")
          ? "세로"
          : "점";
      const goal = goalText.includes("적어도")
        ? "하나 이상"
        : goalText.includes("정확히")
          ? "한 곳만"
          : goalText.includes("모두 지나거나")
            ? "같이"
            : "둘 다 안";
      expect(parameters).toEqual({
        w,
        h,
        a: [ax, ay],
        b: [bx, by],
        c: [cx, cy],
        block,
        goal,
      });
      // Mask bits are A, B and closure respectively. Crossing a closed
      // edge is different from merely touching its start or end.
      const cells = Array.from({ length: h + 1 }, () =>
        Array.from({ length: w + 1 }, () => Array<number>(8).fill(0)),
      );
      cells[0][0][0] = 1;
      for (let y = 0; y <= h; y++)
        for (let x = 0; x <= w; x++) {
          for (const [dx, dy] of [
            [1, 0],
            [0, 1],
          ]) {
            const i = x + dx,
              j = y + dy;
            if (i > w || j > h) continue;
            const closed =
              block === "점"
                ? i === cx && j === cy
                : x === cx &&
                  y === cy &&
                  (block === "가로" ? dx === 1 : dy === 1);
            const added =
              Number(i === ax && j === ay) +
              2 * Number(i === bx && j === by) +
              4 * Number(closed);
            for (let mask = 0; mask < 8; mask++)
              cells[j][i][mask | added] += cells[y][x][mask];
          }
        }
      const counts = cells[h][w];
      expect(Math.min(...counts)).toBeGreaterThan(0);
      const wanted = {
        "하나 이상": [1, 2, 3],
        "한 곳만": [1, 2],
        같이: [0, 3],
        "둘 다 안": [0],
      }[goal];
      const total = wanted.reduce((sum, i) => sum + counts[i], 0);
      expect(answer).toBe(`$${total}$가지`);
      expect(
        wanted.reduce((sum, i) => sum + counts[i] + counts[i + 4], 0),
      ).not.toBe(total);
      if (block !== "점") {
        for (const [px, py] of [
          [cx, cy],
          [cx + Number(block === "가로"), cy + Number(block === "세로")],
        ]) {
          const node = content.replace(
            closure,
            `지점 $(${px},${py})$에서 길이 막혀 이 점을 통과할 수 없다`,
          );
          expect(values(f.solve(node))[0]).toBeLessThan(total);
        }
      }
    }
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$(2,2)$", "$(3,2)$"))).toBe("$43$가지");
    expect(() => f.solve(page.replace("$(2,2)$", "$(6,2)$"))).toThrow();
    expect(() => f.solve(page.replace("$(1,2)$", "$(1,1)$"))).toThrow();
  });
});

describe("막대의 절단 위치와 세 길이의 차이", () => {
  it("모든 양 끝 조각의 길이를 정해 다시 센다. 삼각형, 길이, 위치 조건을 각각 빼면 실제 반례가 생긴다", () => {
    const f = get("cut-rod");
    for (const { content, parameters, answer, steps } of f.cases) {
      const [n, unit, d] = values(content);
      expect(unit).toBe(1);
      const place = content.includes("짧지 않을")
        ? "가운데 최장"
        : content.includes("길지 않을")
          ? "가운데 최단"
          : "양끝 다름";
      const rule = content.includes("차가")
        ? "차"
        : content.includes("가장 짧은")
          ? "최단"
          : content.includes("가장 긴")
            ? "최장"
            : "포함";
      expect(parameters).toEqual({ n, place, rule, d });
      let all = 0,
        count = 0,
        boundary = 0,
        straight = 0;
      const without = [0, 0, 0];
      const weights = new Map<string, number>();
      const printed = steps.join(" ");
      for (let x = 1; x < n; x++)
        for (let z = 1; x + z < n; z++) {
          const y = n - x - z;
          const t = [x, y, z].sort((a, b) => a - b);
          const [a, , c] = t;
          const triangle = 2 * c < n;
          const measure =
            rule === "최장"
              ? c
              : rule === "최단"
                ? a
                : rule === "차"
                  ? c - a
                  : d;
          const length = rule === "포함" ? t.includes(d) : measure >= d;
          const order =
            place === "양끝 다름"
              ? x !== z
              : y === (place === "가운데 최장" ? c : a);
          all++;
          if (length && order) {
            without[0]++;
            if (2 * c === n) straight++;
          }
          if (triangle && order) without[1]++;
          if (triangle && length) without[2]++;
          if (!triangle) continue;
          const key = `$(${t})$`;
          expect(printed).toContain(key);
          if (!length || !order) continue;
          if (measure === d) boundary++;
          count++;
          weights.set(key, (weights.get(key) ?? 0) + 1);
        }
      const [p, q] = values(answer);
      expect(reduced(p, q)).toBe(true);
      expect(p * all).toBe(count * q);
      expect(straight).toBeGreaterThan(0);
      expect(boundary).toBeGreaterThan(0);
      for (const more of without) expect(more).toBeGreaterThan(count);
      expect(new Set(weights.values())).toEqual(
        new Set(place === "양끝 다름" ? [2, 6] : [1, 2]),
      );
      for (const [key, ways] of weights) {
        const evidence = printed.slice(printed.lastIndexOf(key + "에서 "));
        expect(evidence.split("가지")[0]).toContain(`${ways}$`);
      }
    }
  });
  it("목록 밖의 길이 조건을 다시 풀고 잘못된 단위와 불균등 추첨 및 상충하는 문장을 거부한다", () => {
    const f = get("cut-rod"),
      page = f.cases[0].content;
    expect(f.solve(page.replace("$6\\,", "$5\\,"))).toBe("$\\frac{7}{78}$");
    expect(() => f.solve(page.replace("cm", "mm"))).toThrow();
    expect(() =>
      f.solve(page.replace("확률은 같다", "확률은 모두 다르다")),
    ).toThrow();
    expect(() =>
      f.solve(page.replace("이상이며", "인 조각이 적어도 하나 있으며")),
    ).toThrow();
    expect(() => f.solve(page.replace("$14\\,", "$02\\,"))).toThrow();
  });
});

describe("두 확률로 주사위의 세 수 찾기", () => {
  it("서로 다른 세 수의 모든 순서를 검사한다. 어느 한 확률만 쓰거나 순서를 빼면 답이 더 생긴다", () => {
    const f = get("hidden-faces");
    for (const { parameters, content, steps, answer } of f.cases) {
      const [, n] = values(content);
      const faces = content.match(/\$([abc](?:,[abc]){5})\$/)![1];
      const relation = content.match(/\$(x[^$]+y)\$/)![1];
      const [p, q] = [...content.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g)].map(
        (m) => m.slice(1).map(Number),
      );
      const rule = content.includes("곱이")
        ? "곱"
        : content.includes("차가")
          ? "차"
          : content.includes("합이")
            ? "소수"
            : "배수";
      const given = content.match(/(?:곱이|차가) \$(\d+)\$/);
      const d = Number(given?.[1]);
      expect(parameters).toEqual({
        n,
        faces,
        relation,
        p,
        rule,
        q,
        ...(given ? { d } : {}),
      });
      const wheel = Array.from({ length: n }, (_, i) => i + 1);
      const times = ["a", "b", "c"].map(
        (symbol) => faces.split(symbol).length - 1,
      );
      const limits = wheel.map((num) => {
        const one =
          relation === "x>y"
            ? num - 1
            : relation === "x<y"
              ? n - num
              : relation.includes("ge")
                ? num
                : n - num + 1;
        let two = 0;
        for (const y of wheel) {
          if (rule === "배수" && Math.max(num, y) % Math.min(num, y) === 0)
            two++;
          if (rule === "소수" && [2, 3, 5, 7, 11, 13, 17].includes(num + y))
            two++;
          if (rule === "차" && Math.max(num, y) - Math.min(num, y) === d) two++;
          if (rule === "곱" && Number.isInteger((num * y) / d)) two++;
        }
        return [one, two];
      });
      const first: string[] = [],
        both: string[] = [];
      let second = 0,
        shuffled = 0;
      const proof = steps.join(" ");
      for (const a of wheel)
        for (const b of wheel)
          for (const c of wheel) {
            if (new Set([a, b, c]).size !== 3) continue;
            const t = [a, b, c];
            const [u, v] = [0, 1].map((i) =>
              t.reduce((s, x, j) => s + times[j] * limits[x - 1][i], 0),
            );
            const meetsFirst = u * p[1] === n * 6 * p[0];
            const meetsSecond = v * q[1] === n * 6 * q[0];
            if (!(a < b && b < c)) {
              if (meetsFirst && meetsSecond) shuffled++;
              continue;
            }
            if (meetsSecond) second++;
            if (!meetsFirst) continue;
            first.push(`$(${t})$`);
            expect(proof).toContain(
              `$(${t})$일 때 $${times.map((k, i) => `${k}\\times${limits[t[i] - 1][1]}`).join("+")}=${v}$가지`,
            );
            if (meetsSecond) both.push(`$(a,b,c)=(${t})$`);
          }
      expect(first.length).toBeGreaterThanOrEqual(3);
      expect(proof).toContain(
        `첫 확률에 맞는 $(a,b,c)$는 ${first.join(", ")}이다.`,
      );
      expect(second).toBeGreaterThanOrEqual(3);
      expect(shuffled).toBeGreaterThan(0);
      expect(both).toEqual([answer]);
    }
  });
  it("확률이 달라진 지면에서도 해를 찾고 두 답, 불가능한 확률과 잘못된 설명을 거부한다", () => {
    const f = get("hidden-faces"),
      page = f.cases[0].content;
    expect(f.solve(page.replace("\\frac{1}{2}", "\\frac{5}{8}"))).toBe(
      "$(a,b,c)=(1,2,8)$",
    );
    expect(() =>
      f.solve(
        page.replace("{29}", "{31}").replace("\\frac{1}{2}", "\\frac{19}{48}"),
      ),
    ).toThrow(/여러 가지/);
    expect(() => f.solve(page.replace("{29}", "{1}"))).toThrow(/없습니다/);
    expect(() =>
      f.solve(
        page.replace(
          "두 수가 같은 경우도 배수인 경우에 포함한다",
          "두 수의 차는 큰 수에서 작은 수를 뺀 값이다",
        ),
      ),
    ).toThrow();
    expect(() => f.solve(page.replace("a,b,b,c,c,c", "a,a,a,c,c,c"))).toThrow();
    expect(() => f.solve(page.replace("a<b<c", "a<b"))).toThrow();
  });
});
