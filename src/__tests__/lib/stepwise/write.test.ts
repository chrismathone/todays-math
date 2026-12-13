import { describe, expect, it } from "vitest";
import { eq, gt, nt, toLatex, xt } from "@/lib/stepwise/equation";
import {
  buildGuidedItem,
  guidedStepsFor,
  makeProblem,
  rng,
  solvePath,
} from "@/lib/stepwise/generate";
import {
  conceptStatus,
  firstTry,
  masteredKinds,
  weakKinds,
} from "@/lib/stepwise/round";
import { readEquation } from "@/lib/stepwise/readEquation";
import {
  openWritingHint,
  startWritingTwin,
  startWriting,
  stopWritingTwin,
  submitWritten,
} from "@/lib/stepwise/writing";

const main = () => startWriting(buildGuidedItem(4, 1151, new Set()), 2896);

describe("일차방정식 줄 읽기", () => {
  it("한글 자판, 대문자와 두 빼기 기호를 읽어요", () => {
    const read = readEquation("3ㅌ−6=X-4");
    expect(read && toLatex(read.equation)).toBe("3x - 6 = x - 4");
  });

  it("길이, 항 수, 괄호 깊이, 수 크기를 제한해요", () => {
    expect(readEquation(" ".repeat(93) + "x=1")).not.toBeNull();
    expect(readEquation(" ".repeat(94) + "x=1")).toBeNull();
    expect(readEquation("x" + "+1".repeat(10) + "=2")).not.toBeNull();
    expect(readEquation("x" + "+1".repeat(11) + "=2")).toBeNull();
    expect(readEquation("(((x)))=1")).not.toBeNull();
    expect(readEquation("((((x))))=1")).toBeNull();
    expect(readEquation("9999(100x)=1")).not.toBeNull();
    expect(readEquation("9999(101x)=1")).toBeNull();
    expect(readEquation("10000x=1")).toBeNull();
  });

  it.each(["1/2x=1", "x^2=1", "√x=1", "y=2", "x=1=2", "x=", "x++1=2"])(
    "읽을 수 없는 식 %s",
    (value) => expect(readEquation(value)).toBeNull(),
  );
});

describe("다음 줄 쓰기", () => {
  it("합친 줄에 덮인 단계가 같은 시도와 힌트 기록을 가져요", () => {
    let session = main();
    const answer = solvePath(session.before).at(-1)!.eq;
    session = submitWritten(session, "x=999");
    session = openWritingHint(session);
    session = submitWritten(session, toLatex(answer));
    expect(session.phase).toBe("done");
    expect(session.lines).toHaveLength(1);
    expect(session.records).toHaveLength(solvePath(main().before).length);
    for (const record of session.records) {
      expect(record.written).toEqual(
        expect.objectContaining({
          equation: toLatex(answer),
          hint: 1,
          attempts: ["x = 999"],
          shown: false,
        }),
      );
    }
  });

  it("읽지 못한 줄과 같은 꼴은 힌트를 열 시도가 아니에요", () => {
    let session = main();
    session = submitWritten(session, "x=");
    expect(session.feedback?.text).toBe("식으로 읽지 못했어요.");
    session = submitWritten(session, toLatex(session.before));
    expect(session.feedback?.text).toBe(
      "앞 줄 그대로예요. 바꿀 곳을 고쳐 봐요.",
    );
    session = openWritingHint(session);
    expect(openWritingHint(session)).toBe(session);
    expect(session.step.attempts).toEqual([]);
  });

  it("진전이 없는 동치는 시도로 세고, 힌트는 차례로 열려요", () => {
    let session = startWriting(buildGuidedItem(1, 1026, new Set()), 2896);
    session = submitWritten(session, "6x+12=36");
    expect(session.feedback?.text).toBe(
      "맞는 식이에요. 그런데 아직 앞 줄과 같아요.",
    );
    session = openWritingHint(session);
    expect(session.step.hint).toBe(1);
    session = openWritingHint(session);
    expect(session.step.hint).toBe(2);
    session = openWritingHint(session);
    expect(session.lines[0]).toMatchObject({ shown: true, hint: 3 });
    expect(session.step.hint).toBe(0);
    expect(session.records[0]?.written?.attempts).toEqual(["6x + 12 = 36"]);
  });

  it("본 문제는 흔한 실수의 까닭을 알려 주고, 쌍둥이는 일반 문구만 보여요", () => {
    let session = startWriting(buildGuidedItem(1, 1026, new Set()), 1026);
    session = submitWritten(session, "3x=24");
    expect(session.feedback?.text).toBe(
      "왼쪽의 $6$을 없애려면 오른쪽에서도 똑같이 빼야 해요.",
    );
    for (let i = 0; i < 3; i++) session = openWritingHint(session);
    session = submitWritten(session, "x=4");
    expect(session.phase).toBe("twin");
    expect(session.twin?.problem.tier).toBe(1);
    expect(session.before).not.toEqual(makeProblem(1, 1026).eq);
    expect(openWritingHint(session)).toBe(session);
    session = submitWritten(session, "x=999");
    expect(session.feedback?.text).toBe(
      "앞 줄과 해가 달라졌어요. 어디서 달라졌는지 봐요.",
    );
    const stopped = stopWritingTwin(session);
    expect(stopped.phase).toBe("done");
    expect(stopped.records.at(-1)?.written).toMatchObject({
      twin: true,
      outcome: "stopped",
      attempts: ["x = 999"],
    });
    const solved = submitWritten(
      session,
      toLatex(solvePath(session.before).at(-1)!.eq),
    );
    expect(solved.records.at(-1)?.written).toMatchObject({
      twin: true,
      outcome: "solved",
    });
  });

  it("첫 단계와 중간에 지정된 자동 채움을 하고 그 결과를 기록해요", () => {
    const item = buildGuidedItem(4, 1151, new Set());
    expect(item.steps.length).toBeGreaterThanOrEqual(4);
    item.steps[0]!.autoFilled = true;
    item.steps[2]!.autoFilled = true;
    let session = startWriting(item, 2896);
    expect(session.lines.map((line) => line.autoFilled)).toEqual([true]);
    session = submitWritten(session, toLatex(solvePath(session.before)[0]!.eq));
    expect(session.lines.map((line) => line.autoFilled)).toEqual([
      true,
      false,
      true,
    ]);
    expect(session.records.map((record) => record.autoFilled)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it("곱할 수가 1뿐인 자동 줄은 판에서 먼저 쓰고 forced로 기록해요", () => {
    const equation = eq([gt(1, [xt(1), nt(1)])], [nt(3)]);
    const steps = guidedStepsFor(equation, rng(1), new Set())!;
    const session = startWriting(
      { type: "guided", problem: { tier: 1, eq: equation, x: 2 }, steps },
      2896,
    );
    expect(session.lines[0]?.equation).toEqual(solvePath(equation)[0]?.eq);
    expect(session.records[0]).toMatchObject({
      kind: "distribute",
      autoFilled: true,
      forced: true,
    });
  });

  it("상수항부터 옮긴 줄의 규칙과 기록을 실제로 없앤 단계에 붙여요", () => {
    let session = submitWritten(main(), "3x−6=x+4");
    session = submitWritten(session, "3x=x+10");
    expect(session.lines.at(-1)?.rules).toEqual(["moveConst"]);
    expect(session.records.at(-1)).toMatchObject({
      kind: "moveConst",
      stepIndex: 2,
    });
  });

  it("마지막 줄을 본 경우 판에서 본 줄을 확인한 뒤 쌍둥이를 열어요", () => {
    let session = startWriting(buildGuidedItem(1, 1026, new Set()), 2896);
    session = submitWritten(session, "3x=12");
    session = submitWritten(session, "x=5");
    for (let i = 0; i < 3; i++) session = openWritingHint(session);
    expect(session.phase).toBe("twinReady");
    expect(session.lines.at(-1)).toMatchObject({ shown: true, hint: 3 });
    expect(startWritingTwin(session).phase).toBe("twin");
  });

  it("힌트나 틀린 시도가 있는 줄은 첫 시도 성공에서 빼고, 쌍둥이는 학습 집계에서 빼요", () => {
    const record = {
      round: 0,
      itemIndex: 0,
      role: "full",
      kind: "moveConst",
      form: "step",
      concept: "equality",
      picks: [],
      answerIndex: -1,
      autoFilled: false,
      revealed: false,
      written: { equation: "3x = 12", hint: 0, attempts: [], shown: false },
    } as const;
    const clean = {
      ...record,
      picks: [],
      written: { ...record.written, attempts: [] },
    };
    expect(firstTry(clean)).toBe(true);
    expect(firstTry({ ...clean, written: { ...clean.written, hint: 1 } })).toBe(
      false,
    );
    expect(
      firstTry({
        ...clean,
        written: { ...clean.written, attempts: ["3x = 24"] },
      }),
    ).toBe(false);
    const twin = { ...clean, written: { ...clean.written, twin: true } };
    expect(masteredKinds([twin, twin, twin])).toEqual(new Set());
    expect(
      weakKinds([
        { ...twin, written: { ...twin.written, attempts: ["3x = 24"] } },
      ]),
    ).toEqual(new Set());
    expect(conceptStatus([twin, twin]).equality.apply).toBe(false);
  });
});
