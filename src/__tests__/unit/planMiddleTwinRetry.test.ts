import { describe, expect, it } from "vitest";

import type { RetryTwinMode } from "@/contracts/retry.contract";
import { expandFamily } from "@/lib/engine/expandEngine";
import { planRetry, type RetryCandidate } from "@/lib/generator/planRetry";
import { retryTwinEvidence } from "@/lib/generator/retryTwinEvidence";
import { generateMiddleProblem, registeredTypes } from "@/lib/middle/generate";

const SYSTEM = "2-1|연립일차방정식|09";
const FACTOR = "3-1|다항식의 인수분해|06";
const QUADRATIC = "3-1|이차방정식의 풀이|05";
const RADICAL = "3-1|이차방정식의 활용|17";
const RATIONAL = "1-1|정수와 유리수의 계산|01";
const DECIMAL_DIGIT = "2-1|유리수와 순환소수|04";
const SOURCE_SEED = 20260903;

function candidate(
  key: string,
  variant: number,
  content: string,
  answer: string,
  attrs: Partial<RetryCandidate> = {},
): RetryCandidate {
  const questionType = attrs.questionType ?? "단답형";
  return {
    id: key + ":" + variant + ":" + questionType,
    unitId: key.split("|").slice(0, 2).join("|"),
    familyKey: "mid:" + key,
    externalId: `engine-mid:${key}|s${SOURCE_SEED}|v${variant}|${questionType}`,
    source: "manual",
    originProblemId: null,
    pool: "shared",
    reviewStatus: "approved",
    directUseAllowed: true,
    problemType: "계산",
    difficulty: "기본",
    content,
    answer,
    questionType,
    ...attrs,
  };
}

function emitted(key: string) {
  const entry = registeredTypes().find((type) => type.key === key)!;
  const { items } = expandFamily((variant) => {
    const generated = generateMiddleProblem(key, SOURCE_SEED, variant);
    return {
      ...generated,
      variant,
      familyKey: "mid:" + key,
      problemType:
        generated.difficulty === "연산" || generated.difficulty === "기본"
          ? "계산"
          : "활용",
    };
  }, 32);
  return items.map((p) => {
    if (!("variant" in p) || typeof p.variant !== "number")
      throw new Error("Missing engine variant");
    return candidate(key, p.variant, p.content, p.answer, {
      questionType: p.questionType,
      problemType: p.problemType,
      unitId: entry.grade + ":" + entry.unitSection,
    });
  });
}

function pick(
  mode: RetryTwinMode,
  wrong: RetryCandidate,
  pool: RetryCandidate[],
) {
  return planRetry({
    wrong: [wrong],
    pool,
    seed: "middle-twin",
    twinMode: mode,
  }).picked[0]?.problem;
}

describe("strict retry twins for middle-school engine stock", () => {
  it.each([SYSTEM, FACTOR, QUADRATIC, RADICAL, RATIONAL])(
    "finds separate numbers and method twins from the stored formats for %s",
    (key) => {
      const rows = emitted(key);
      for (const format of ["단답형", "객관식"]) {
        const pool = rows.filter((row) => row.questionType === format);
        const pair = pool
          .map((wrong) => ({
            wrong,
            numbers: pick("numbers", wrong, pool),
            method: pick("method", wrong, pool),
          }))
          .find(({ numbers, method }) => numbers && method);
        expect(pair, format).toBeDefined();
        const { wrong, numbers, method } = pair!;
        expect(pick("numbers", wrong, [method!])).toBeUndefined();
        expect(pick("method", wrong, [numbers!])).toBeUndefined();
        expect(pick("numbers", wrong, [numbers!])).toEqual(numbers);
        expect(pick("method", wrong, [method!])).toEqual(method);
      }
    },
  );

  it("verifies both printed system equations and rejects rescaling, singular systems, and out-of-scope rows", () => {
    const system = (variant: number, lines: string, answer: string) =>
      candidate(
        SYSTEM,
        variant,
        `연립방정식 $\\begin{cases}${lines}\\end{cases}$의 해를 구하시오.`,
        answer,
      );

    // x + y = 5, x - y = 1 -> (3, 2).
    const wrong = system(
      0,
      String.raw`0.5x+0.5y=2.5\\0.5x-0.5y=0.5`,
      "$x=3$, $y=2$",
    );
    const numbers = system(
      1,
      String.raw`0.5x+0.5y=3.5\\0.5x-0.5y=1.5`,
      "$x=5$, $y=2$",
    );
    // x/2 + y/3 = 3, x/2 - y/3 = 1 -> (4, 3).
    const method = system(
      2,
      String.raw`\dfrac{x}{2}+\dfrac{y}{3}=3\\\dfrac{x}{2}-\dfrac{y}{3}=1`,
      "$y=3$, $x=4$",
    );
    const scaledAndReordered = system(
      3,
      String.raw`\dfrac{x}{2}-\dfrac{y}{2}=0.5\\\dfrac{x}{2}+\dfrac{y}{2}=2.5`,
      "$x=3$, $y=2$",
    );
    const sameSystem = system(
      4,
      String.raw`\dfrac{x}{3}-\dfrac{y}{3}=1\\\dfrac{x}{3}+\dfrac{y}{3}=5`,
      "$x=9$, $y=6$",
    );
    const equivalentDecimal = system(
      5,
      String.raw`0.3x+0.3y=4.5\\0.3x-0.3y=0.9`,
      "$x=9$, $y=6$",
    );
    const renamed = system(
      7,
      String.raw`0.3x+0.3y=4.5\\-0.3x+0.3y=0.9`,
      "$x=6$, $y=9$",
    );
    const singular = system(
      6,
      String.raw`\dfrac{x}{2}-\dfrac{y}{3}=1\\\dfrac{x}{2}-\dfrac{y}{3}=2`,
      "$x=4$, $y=3$",
    );
    expect(pick("numbers", wrong, [method, numbers])).toEqual(numbers);
    expect(pick("method", wrong, [numbers, method])).toEqual(method);
    expect(retryTwinEvidence(scaledAndReordered)).toBeNull();
    expect(retryTwinEvidence(sameSystem)?.identity).toBe(
      retryTwinEvidence(equivalentDecimal)?.identity,
    );
    expect(retryTwinEvidence(renamed)?.identity).toBe(
      retryTwinEvidence(equivalentDecimal)?.identity,
    );
    expect(pick("method", equivalentDecimal, [sameSystem])).toBeUndefined();
    expect(retryTwinEvidence(singular)).toBeNull();
    expect(retryTwinEvidence({ ...method, answer: "$x=3$, $y=4$" })).toBeNull();
    expect(
      pick("method", wrong, [
        { ...method, unitId: "another-unit" },
        { ...method, reviewStatus: "pending" },
        { ...method, directUseAllowed: false },
        { ...method, pool: "private" },
        { ...method, problemType: "활용" },
        { ...method, externalId: method.externalId!.replace("2-1", "1-1") },
      ]),
    ).toBeUndefined();
  });

  it("requires canonical factorization and complete real quadratic root sets", () => {
    const factor = candidate(
      FACTOR,
      0,
      "다음 식을 인수분해하시오. $4x^2-36$",
      "$4(x-3)(x+3)$",
    );
    const reorder = candidate(
      FACTOR,
      1,
      "다음 식을 인수분해하시오. $-36+4x^{2}$",
      "$4(x+3)(x-3)$",
    );
    expect(retryTwinEvidence(factor)?.identity).toBe(
      retryTwinEvidence(reorder)?.identity,
    );
    expect(pick("method", factor, [reorder])).toBeUndefined();
    expect(
      retryTwinEvidence({ ...factor, answer: "$(2x-6)(2x+6)$" }),
    ).toBeNull();
    expect(
      retryTwinEvidence({ ...factor, answer: "$4(x-2)(x+2)$" }),
    ).toBeNull();

    // (x+1)^2=12, whose two roots are -1 ± 2√3.
    const stem = "다음 이차방정식을 푸시오. $x^2+2x-11=0$";
    const roots = String.raw`$x=-1\pm2\sqrt{3}$`;
    const radical = candidate(RADICAL, 0, stem, roots);
    const scaled = candidate(
      RADICAL,
      1,
      "다음 이차방정식을 푸시오. $3x^2+6x=33$",
      String.raw`$x=-1\pm\sqrt{12}$`,
    );
    expect(retryTwinEvidence(radical)?.answer).toBe("-1,12");
    expect(retryTwinEvidence(radical)?.identity).toBe(
      retryTwinEvidence(scaled)?.identity,
    );
    expect(pick("numbers", radical, [scaled])).toBeUndefined();
    expect(pick("method", radical, [scaled])).toBeUndefined();
    expect(
      retryTwinEvidence({ ...radical, answer: String.raw`$x=-1+2\sqrt{3}$` }),
    ).toBeNull();
    const choices = candidate(
      RADICAL,
      2,
      stem +
        "\n" +
        [
          "① " + roots,
          String.raw`② $x=-1\pm\sqrt{12}$`,
          String.raw`③ $x=-2\pm2\sqrt{3}$`,
        ].join("\n"),
      "①",
      { questionType: "객관식" },
    );
    expect(retryTwinEvidence(choices)).toBeNull();
    const factored = candidate(
      QUADRATIC,
      3,
      "이차방정식 $(2x-1)(x+3)=0$을 푸시오.",
      String.raw`$x=\dfrac{1}{2}$ 또는 $x=-3$`,
    );
    expect(retryTwinEvidence(factored)).not.toBeNull();
    expect(retryTwinEvidence({ ...factored, answer: "$x=-3$" })).toBeNull();
    // U = x-5 gives U^2-3U+2=(U-1)(U-2).
    const shifted = candidate(
      "3-1|이차방정식의 활용|03",
      4,
      "이차방정식 $(x-5)^2-3(x-5)+2=0$을 푸시오.",
      "$x=6$ 또는 $x=7$",
    );
    expect(retryTwinEvidence(shifted)).not.toBeNull();
    expect(
      retryTwinEvidence({
        ...shifted,
        content: shifted.content!.replace("-3(x-5)", "-3(x-4)"),
      }),
    ).toBeNull();

    const objective = emitted(QUADRATIC).find(
      (row) => row.questionType === "객관식" && retryTwinEvidence(row),
    )!;
    expect(
      retryTwinEvidence({
        ...objective,
        content: objective.content!.replace("\n① ", "\n② "),
      }),
    ).toBeNull();
  });

  it("checks signed rational operations and repeating decimal positions independently", () => {
    const add = (variant: number, expression: string, answer: string) =>
      candidate(
        RATIONAL,
        variant,
        `다음을 계산하시오. $${expression}$`,
        answer,
      );
    const sum = add(0, String.raw`(-\dfrac{7}{3})+(-\dfrac{5}{3})`, "$-4$");
    const reordered = add(
      1,
      String.raw`(-\frac{10}{6})+(-\frac{14}{6})`,
      "$-4$",
    );
    const subtract = add(2, String.raw`(-\frac{7}{3})-(+\frac{5}{3})`, "$-4$");
    expect(retryTwinEvidence(sum)?.answer).toBe("-4/1");
    expect(retryTwinEvidence(reordered)?.identity).toBe(
      retryTwinEvidence(sum)?.identity,
    );
    expect(retryTwinEvidence(subtract)?.identity).toBe(
      retryTwinEvidence(sum)?.identity,
    );
    expect(pick("numbers", sum, [reordered, subtract])).toBeUndefined();
    expect(pick("method", sum, [reordered, subtract])).toBeUndefined();
    expect(retryTwinEvidence({ ...sum, answer: "$4$" })).toBeNull();
    const digit = candidate(
      DECIMAL_DIGIT,
      0,
      String.raw`분수 $\dfrac{1}{6}$을 소수로 나타낼 때, 소수점 아래 $27$번째 자리의 숫자를 구하시오.`,
      "$6$",
    );
    expect(retryTwinEvidence(digit)?.answer).toBe("6/1");
    expect(retryTwinEvidence({ ...digit, answer: "$1$" })).toBeNull();
    const fraction = candidate(
      "2-1|유리수와 순환소수|40",
      0,
      String.raw`다음 순환소수를 기약분수로 나타내시오. $0.\overline{3}$`,
      String.raw`$\dfrac{1}{3}$`,
    );
    expect(retryTwinEvidence(fraction)?.answer).toBe("1/3");
    expect(
      retryTwinEvidence({ ...fraction, answer: String.raw`$\dfrac{3}{9}$` }),
    ).toBeNull();
  });
});
