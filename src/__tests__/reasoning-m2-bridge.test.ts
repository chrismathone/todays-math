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
import {
  m2DepthAnchors,
  m2DepthFamilies,
} from "@/lib/examStudy/families/reasoning/m2Depth";
import {
  m2MediumAnchors,
  m2MediumFamilies,
} from "@/lib/examStudy/families/reasoning/m2Medium";
import { middleFamilies } from "@/lib/examStudy/families/reasoning/middle";
import { exploreFamilies } from "@/lib/examStudy/families/reasoning/explore";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { stableStringify } from "@/lib/examStudy/identity";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";

const terms: Record<string, string> = {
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

// Evaluate consecutive numeric sides of a displayed equality. Never use
// substitutions obtained from the author or feed algebra to an eval call.
function arithmetic(steps: readonly string[]) {
  let checks = 0;
  for (const [, tex] of steps.join("\n").matchAll(/\$([^$]+)\$/g)) {
    let previous: number | undefined;
    for (const part of tex.split("=")) {
      const expression = part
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
        expect(next, tex).toBeCloseTo(previous, 9);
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
    const old = [
      ...m2DepthFamilies,
      ...m2MediumFamilies,
      ...middleFamilies,
      ...exploreFamilies,
    ].filter((f) => f.grade === "중2");
    const shapes = new Set(
      old.flatMap((f) => f.cases.map((c) => shape(c.content))),
    );
    const prior = {
      ...m2DepthAnchors,
      ...m2MediumAnchors,
      "reasoning-m2-robot-gaps": ["m2-04-07-c1"],
    } as Record<string, readonly string[]>;
    expect(Object.keys(m2BridgeAnchors).sort()).toEqual(
      m2BridgeFamilies.map((f) => f.id).sort(),
    );
    expect(new Set(Object.values(m2BridgeAnchors).flat())).toEqual(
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
              f.difficulty !== family.difficulty && prior[f.id]?.includes(id),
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

  for (const f of m2BridgeFamilies) {
    it(`${f.title} · 발문 전수 재풀이, 조건 유일성, 순환 경계와 훼손 검증`, () => {
      const rows = f.cases;
      const keys = new Map(rows.map((c) => [stableStringify(c.parameters), c]));
      expect(rows.length).toBeGreaterThanOrEqual(12);
      expect(keys.size).toBe(rows.length);
      expect(new Set(rows.map((c) => stableStringify(c.methods))).size).toBe(
        rows.length,
      );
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

  it("곱을 분수 그대로 검사하여 모든 더 작은 배수를 배제하고 마지막 자리 조건을 제거하면 반례가 생긴다", () => {
    const f = get("last-digit");
    for (const { content, parameters, answer } of f.cases) {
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
        terminating = [];
      for (let m = 1; m <= k; m++) {
        const scaled = 10 ** t * num * m;
        if (scaled % den !== 0) continue;
        const digit = (scaled / den) % 10;
        if (!digit) continue;
        terminating.push(m);
        if (
          kind === "이상"
            ? digit >= criterion[0]
            : kind === "이하"
              ? digit <= criterion[0]
              : kind === "배수"
                ? Number.isInteger(digit / criterion[0])
                : criterion.includes(digit)
        )
          fitting.push(m);
      }
      expect(fitting).toEqual([k]);
      expect(terminating[0]).toBeLessThan(k);
      expect(x.split(".")[1]).toHaveLength(t);
      expect(Number(x.replace(".", "")) * den).toBe(k * num * 10 ** t);
    }
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$3$이다", "$2$이다"))).toBe("$k=6$, $kx=2.2$");
    expect(() => f.solve(page.replace("첫째", "둘째"))).toThrow();
    expect(() => f.solve(page.replace("\\dot{6}", "\\dot{3}"))).toThrow();
  });
});
