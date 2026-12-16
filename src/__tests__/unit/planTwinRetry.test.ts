import { describe, expect, it } from "vitest";
import type { RetryTwinMode } from "@/contracts/retry.contract";
import { expandFamily } from "@/lib/engine/expandEngine";
import { planRetry, type RetryCandidate } from "@/lib/generator/planRetry";
import { retryTwinEvidence } from "@/lib/generator/retryTwinEvidence";
import { generateMiddleProblem } from "@/lib/middle/generate";

const family = "mid:1-1|일차방정식의 풀이|10";
const row = (
  id: string,
  content: string,
  answer: string,
  overrides: Partial<RetryCandidate> = {},
): RetryCandidate => ({
  id,
  unitId: "linear",
  familyKey: family,
  source: "manual",
  originProblemId: null,
  externalId: "engine-" + family + "|s1|v" + id.replace(/\D/g, "") + "|단답형",
  difficulty: "기본",
  problemType: "계산",
  questionType: "단답형",
  pool: "shared",
  reviewStatus: "approved",
  directUseAllowed: true,
  content,
  answer,
  ...overrides,
});

const eq = (id: string, given: string, answer: string) =>
  row(id, "다음 일차방정식을 푸시오.\n$" + given + "$", answer);

const original = eq("engine-1", "3x+2+4=18", "$x=4$");
const numbers = eq("engine-2", "2x+3+7=16", "$x=3$");
const method = eq("engine-3", "4x+3=8+15", "$x=5$");
const run = (
  mode: RetryTwinMode,
  wrong: RetryCandidate[],
  pool: RetryCandidate[],
) => planRetry({ wrong, pool, seed: "twin", twinMode: mode, count: 100 });

describe("explicit saved-test retry twins", () => {
  it("uses exact numeric slots and independently verifies a textbook condition slot", () => {
    const parent = row("textbook-1", "$3+2$의 값은?", "$5$", {
      source: "school_textbook",
      externalId: null,
    });
    const asSlot = (p: RetryCandidate, slot: number) => ({
      ...p,
      source: "transformed" as const,
      originProblemId: parent.id,
      externalId: "tb-retry-v1:" + parent.id + ":" + slot,
    });
    const a = asSlot(row("textbook-2", "$4+6$의 값은?", "$10$"), 1);
    const b = asSlot(row("textbook-3", "$3+5+7$의 값은?", "$15$"), 2);
    expect(run("numbers", [parent], [a, b]).picked[0]?.problem).toEqual(a);
    expect(run("method", [parent], [a, b]).picked[0]?.problem).toEqual(b);
    expect(run("numbers", [parent], [asSlot(a, 2)]).shortfall).toBe(0);
    expect(run("method", [parent], [asSlot(b, 1)]).shortfall).toBe(0);
    for (const pool of [
      [a],
      [asSlot(a, 2)],
      [asSlot({ ...b, answer: "$14$" }, 2)],
      [asSlot({ ...b, content: "$3+5\\times7$의 값은?", answer: "$38$" }, 2)],
      [asSlot({ ...b, figureSvg: "<svg/>" }, 2)],
    ]) {
      expect(run("method", [parent], pool)).toMatchObject({
        picked: [],
        requestedCount: 1,
        shortfall: 1,
        textbookShortfalls: [
          { wrongProblemId: parent.id, required: 1, available: 0 },
        ],
      });
    }
    expect(run("numbers", [parent], [asSlot(b, 1)]).shortfall).toBe(1);
  });

  it("uses exact numerical templates and equates canonical linear isolation methods", () => {
    expect(
      run("numbers", [original], [numbers, method]).picked[0]?.problem,
    ).toEqual(numbers);
    expect(
      run("method", [original], [numbers, method]).picked[0]?.problem,
    ).toEqual(method);
    expect(run("method", [original], [numbers]).shortfall).toBe(1);
    expect(run("numbers", [original], [method]).shortfall).toBe(1);
    // Matches the deployed middle engine's printed family 10 form.
    const storedA = eq(
      "stored-5",
      String.raw`5x-\left(x+3\right)=14-2\left(4-x\right)`,
      "$x=9/2$",
    );
    const storedB = eq(
      "stored-6",
      String.raw`6x-\left(x+4\right)=11-2\left(3-x\right)`,
      "$x=3$",
    );
    expect(
      run("numbers", [{ ...storedA, answer: "$x=\\frac{9}{2}$" }], [storedB])
        .picked,
    ).toHaveLength(1);
  });

  it("rejects format-only edits, altered operations, answer errors, untrusted rows and images", () => {
    const bad = [
      eq("term-order-4", "4+3x+2=18", "$x=4$"),
      eq("renamed-5", "4y+3=8+15", "$y=5$"),
      eq("other-steps-6", "4x+3=23", "$x=5$"),
      eq("identity-7", "3x+2+4=3x+6", "$x=4$"),
      eq("zero-term-8", "3x+6=18+0", "$x=4$"),
      { ...method, answer: "$x=7$" },
      { ...method, content: "[그림] " + method.content },
      { ...method, figureUrls: ["/figures/id.jpg"] },
      { ...method, source: "past_exam" as const },
      { ...method, familyKey: "mid:1-1|다른 단원|10" },
      { ...method, questionGroupKey: "same-task" },
      { ...method, reviewStatus: "pending" },
      { ...method, directUseAllowed: false },
      { ...method, pool: "private" },
    ];
    for (const candidate of bad) {
      const wrong = [{ ...original, questionGroupKey: "same-task" }];
      expect(run("method", wrong, [candidate]).shortfall).toBe(1);
      expect(run("numbers", wrong, [candidate]).shortfall).toBe(1);
    }
    const rewrite = {
      ...original,
      id: "rewrite",
      content: "방정식 $3x+2+4=18$의 해는?",
    };
    expect(run("method", [original], [rewrite]).shortfall).toBe(1);
  });

  it("rejects shuffled choices and uses independently graded numeric choices for genuine twins", () => {
    const mc = (p: RetryCandidate, choices: string, answer: string) => ({
      ...p,
      externalId: p.externalId!.replace(/단답형$/, "객관식"),
      questionType: "객관식",
      content: p.content + "\n" + choices,
      answer,
    });
    const a = mc(original, "① $x=4$\n② $x=3$\n③ $x=5$", "①");
    const shuffle = mc(
      { ...original, id: "shuffled" },
      "① $x=3$\n② $x=5$\n③ $x=4$",
      "③",
    );
    const b = mc(numbers, "① $x=3$\n② $x=2$\n③ $x=4$", "①");
    const wrongChoice = { ...b, answer: "③" };
    expect(run("numbers", [a], [shuffle, wrongChoice]).picked).toEqual([]);
    expect(run("numbers", [a], [b]).picked[0]?.problem).toEqual(b);
    expect(run("method", [a], [shuffle, b]).shortfall).toBe(1);
  });

  it("finds numeric and method twins in rows printed by middle school engine type 07", () => {
    const key = "1-1|일차방정식의 풀이|07";
    const seed = 20260903;
    const { items } = expandFamily((variant) => {
      const printed = generateMiddleProblem(key, seed, variant);
      return {
        ...printed,
        variant,
        familyKey: "mid:" + key,
        problemType: "계산",
      };
    }, 16);
    const generated = items.map((printed, index) => {
      const v = "variant" in printed ? printed.variant : index;
      return row("fraction-" + index, printed.content, printed.answer, {
        familyKey: "mid:" + key,
        externalId: [
          "engine-mid:" + key,
          "s" + seed,
          "v" + v,
          printed.questionType,
        ].join("|"),
        questionType: printed.questionType,
        problemType: printed.problemType,
      });
    });
    const witnessed = generated.filter((p) => retryTwinEvidence(p));
    for (const format of ["단답형", "객관식"]) {
      const rows = witnessed.filter((p) => p.questionType === format);
      for (const mode of ["numbers", "method"] as const)
        expect(
          rows.some((wrong) => run(mode, [wrong], rows).picked.length === 1),
        ).toBe(true);
    }
  });

  it("accepts ordinary elementary calculation blanks and preserves the exact requested template", () => {
    const elementary = (id: number, content: string, answer: string) => {
      const section = "1-1-1 세 자리 수의 덧셈과 뺄셈";
      return row("elementary-" + id, content, answer, {
        familyKey: ["elem:초3", section, "01"].join("|"),
        externalId: [
          "engine-elem:초3",
          "1-1 덧셈과 뺄셈",
          section,
          "f01",
          "단답형",
          "s" + id,
        ].join("|"),
      });
    };
    const first = elementary(
      1,
      "다음을 계산하시오.\n\n$125+232=\\square$",
      "$357$",
    );
    const second = elementary(
      2,
      "다음을 계산하시오.\n\n$371+329=\\square$",
      "$700$",
    );
    const list = elementary(
      3,
      "두 수의 합을 구하시오.\n\n$157$, $312$",
      "$469$",
    );
    const listTwin = elementary(
      4,
      "두 수의 합을 구하시오.\n\n$385$, $122$",
      "$507$",
    );
    expect(
      run("numbers", [first, list], [second, listTwin]).picked.map(
        (p) => p.problem.id,
      ),
    ).toEqual([second.id, listTwin.id]);
    expect(run("numbers", [first], [list]).shortfall).toBe(1);
    expect(run("method", [first], [list]).shortfall).toBe(1);
  });

  it("keeps same-family wrong seats separate and uses each candidate group once", () => {
    const secondWrong = eq("wrong-9", "5x+2+3=20", "$x=3$");
    const secondNumber = eq("number-10", "2x+8+5=27", "$x=7$");
    const wrong = [original, original, secondWrong];
    const result = run("numbers", wrong, [numbers, secondNumber, secondWrong]);
    expect(result.picked.map((seat) => seat.wrongProblemId)).toEqual([
      original.id,
      secondWrong.id,
    ]);
    expect(result).toMatchObject({
      requestedCount: 2,
      foldedWrong: 0,
      shortfall: 0,
    });
    const dupGroup = run("numbers", wrong, [
      { ...numbers, questionGroupKey: "represented-twice" },
      { ...secondNumber, questionGroupKey: "represented-twice" },
    ]);
    expect(dupGroup).toMatchObject({
      requestedCount: 2,
      foldedWrong: 0,
      shortfall: 1,
    });
    const oldCopy = {
      ...numbers,
      id: "legacy-copy",
      content: "다음 일차방정식을 푸시오. $2x + 3 + 7 = 16$",
      questionGroupKey: null,
    };
    const duplicate = run("numbers", wrong, [numbers, oldCopy]);
    expect(duplicate).toMatchObject({ requestedCount: 2, shortfall: 1 });
    expect(duplicate.picked).toHaveLength(1);
  });

  it("fills both seats when a shared candidate can move to the more constrained wrong question", () => {
    const onlyForFirst = eq("engine-12", "2x+8=3+15", "$x=5$");
    const either = eq("engine-13", "5x+6=7+9+10", "$x=4$");
    const pool = [
      { ...onlyForFirst, questionGroupKey: "first-only" },
      { ...onlyForFirst, id: "legacy-copy-12" },
      either,
    ];
    for (const seed of ["one", "two", "three", "twin"]) {
      const result = planRetry({
        twinMode: "method",
        wrong: [original, method],
        pool,
        seed,
      });
      expect(result.shortfall).toBe(0);
      expect(result.picked[1]?.problem.id).toBe(either.id);
    }
  });
});
