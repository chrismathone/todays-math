import { equivalent, linearOf, sameForm, toLatex, type Eq } from "./equation";
import {
  actionFor,
  applicableKinds,
  applyKind,
  makeProblem,
  mistakesFor,
  promptFor,
  solvePath,
  type GuidedItem,
  type Problem,
  type StepKind,
} from "./generate";
import { ratLatex } from "./rational";
import { readEquation } from "./readEquation";
import type { QuestionRecord, WritingHint } from "./round";

export const WRITING_HINT_NAMES = ["없음", "목표", "방법", "그 줄"] as const;

/**
 * 판 · 선생님 보기의 «이 줄에서 연 힌트» — 낱말 «힌트»를 같이 쓴다
 * (원장님 2026-12-14 «우측의 없음은 뭐야?» — 줄 옆 «없음»만으로는 뜻이 안 보였다).
 */
export function writtenHintLabel(hint: WritingHint): string {
  return hint === 0 ? "힌트 없이" : `힌트 · ${WRITING_HINT_NAMES[hint]}`;
}

const goalTail: Record<StepKind, (before: Eq) => string> = {
  distribute: () => "$x$가 괄호 안에 묶여 있어요.",
  combine: () => "한쪽에 같은 종류의 항이 둘 이상 있어요.",
  moveX: () => "양쪽에 $x$항이 있어요.",
  moveConst: () => "$x$항과 같은 쪽에 수가 있어요.",
  divide: (before) =>
    `$x$ 앞에 $${ratLatex(linearOf(before.l).a)}$가 곱해져 있어요.`,
};

export function nextWritingHints(before: Eq) {
  const next = solvePath(before)[0]!;
  return {
    goal: `목표는 $x$ = (수) 꼴이에요. 지금은 ${goalTail[next.kind](before)}`,
    method: promptFor(before, next.kind),
    equation: next.eq,
  };
}

function rulePath(before: Eq, answer: Eq): StepKind[] {
  const firstSteps = applicableKinds(before).map((kind) => ({
    kind,
    eq: applyKind(before, kind),
  }));
  const direct = firstSteps.find((step) => sameForm(step.eq, answer));
  if (direct) return [direct.kind];
  for (const step of firstSteps) {
    const after = applicableKinds(step.eq).find((kind) =>
      sameForm(applyKind(step.eq, kind), answer),
    );
    if (after) return [step.kind, after];
  }
  return [];
}

type Step = { hint: WritingHint; attempts: readonly string[] };
type Line = Step & {
  equation: Eq;
  shown: boolean;
  autoFilled: boolean;
  rules: StepKind[];
  note?: ReturnType<typeof actionFor>;
};
type WritingRecord = Pick<
  QuestionRecord,
  "kind" | "stepIndex" | "autoFilled" | "forced" | "written"
>;

export interface WritingSession {
  item: GuidedItem;
  seed: number;
  phase: "main" | "twinReady" | "twin" | "done";
  before: Eq;
  step: Step;
  lines: readonly Line[];
  twin?: {
    problem: Problem;
    lines: readonly Line[];
  };
  feedback?: { tone: "right" | "wrong"; text: string };
  records: readonly WritingRecord[];
}

const emptyStep = (): Step => ({ hint: 0, attempts: [] });
const differentSolution = "앞 줄과 해가 달라졌어요. 어디서 달라졌는지 봐요.";

export function startWriting(item: GuidedItem, seed: number): WritingSession {
  return continueMain({
    item,
    seed,
    phase: "main",
    before: item.problem.eq,
    step: emptyStep(),
    lines: [],
    records: [],
  });
}

export function submitWritten(
  session: WritingSession,
  text: string,
): WritingSession {
  if (session.phase !== "main" && session.phase !== "twin") return session;
  const reject = (message: string, equation?: Eq): WritingSession => ({
    ...session,
    feedback: { tone: "wrong", text: message },
    step: equation
      ? {
          ...session.step,
          attempts: [...session.step.attempts, toLatex(equation)],
        }
      : session.step,
  });
  const read = readEquation(text);
  if (!read) return reject("식으로 읽지 못했어요.");
  const { before } = session;
  const { equation } = read;
  if (sameForm(before, equation))
    return reject("앞 줄 그대로예요. 바꿀 곳을 고쳐 봐요.");
  if (equivalent(before, equation)) {
    if (solvePath(equation).length < solvePath(before).length)
      return advanceWriting(session, equation, false);
    return reject("맞는 식이에요. 그런데 아직 앞 줄과 같아요.", equation);
  }

  const mistake =
    session.phase === "main"
      ? applicableKinds(before)
          .flatMap((kind) => mistakesFor(before, kind))
          .find((candidate) => sameForm(candidate.eq, equation))
      : undefined;
  return reject(mistake?.reason ?? differentSolution, equation);
}

export function openWritingHint(session: WritingSession): WritingSession {
  if (session.phase !== "main") return session;
  const { hint, attempts } = session.step;
  if (hint !== 0 && !attempts.length) return session;
  if (hint === 2) {
    const opened: WritingSession = { ...session, step: { hint: 3, attempts } };
    return advanceWriting(
      opened,
      nextWritingHints(session.before).equation,
      true,
    );
  }
  return { ...session, step: { hint: hint === 0 ? 1 : 2, attempts } };
}

export function startWritingTwin(session: WritingSession): WritingSession {
  return session.phase === "twinReady" ? beginTwin(session) : session;
}

export function stopWritingTwin(session: WritingSession): WritingSession {
  if (session.phase !== "twin" || !session.twin) return session;
  return {
    ...session,
    phase: "done",
    records: [
      ...session.records,
      {
        autoFilled: false,
        written: {
          ...session.step,
          shown: false,
          twin: true,
          outcome: "stopped",
        },
      },
    ],
    feedback: undefined,
  };
}

function indexOfStep(
  session: WritingSession,
  kind: StepKind,
  used: ReadonlySet<number>,
) {
  return session.item.steps.findIndex(
    (step, index) => step.kind === kind && !used.has(index),
  );
}

function usedSteps(session: WritingSession) {
  const used = new Set<number>();
  for (const { stepIndex } of session.records) {
    if (stepIndex !== undefined) used.add(stepIndex);
  }
  return used;
}

/** 남은 길에서 이어지는 종류를 지우면 학생이 건너온 단계만 남아요. */
function coveredKinds(before: Eq, equation: Eq) {
  const path = solvePath(before);
  const rest = solvePath(equation);
  const remaining = rest.map(({ kind }) => kind);
  const covered = path.filter(({ kind }) => {
    const next = remaining.indexOf(kind);
    if (next === -1) return true;
    remaining.splice(next, 1);
    return false;
  });
  return covered.slice(0, path.length - rest.length).map(({ kind }) => kind);
}

function advanceWriting(
  session: WritingSession,
  equation: Eq,
  shown: boolean,
): WritingSession {
  const line: Line = {
    ...session.step,
    equation,
    shown,
    autoFilled: false,
    rules: shown ? [] : rulePath(session.before, equation),
  };
  const twin = session.phase === "twin" ? session.twin : undefined;
  const solved = solvePath(equation).length === 0;
  const written = {
    ...session.step,
    equation: toLatex(equation),
    shown,
    ...(twin && { twin: true, ...(solved && { outcome: "solved" as const }) }),
  };
  const used = usedSteps(session);
  const kinds = coveredKinds(session.before, equation);
  const records = kinds.map((kind, index): WritingRecord => {
    const stepIndex = twin ? -1 : indexOfStep(session, kind, used);
    if (stepIndex >= 0) used.add(stepIndex);
    // 한 줄이 여러 단계를 덮어도 쌍둥이 결과는 마지막에 한 번만 표시해요.
    const result =
      written.outcome && index < kinds.length - 1
        ? { ...written, outcome: undefined }
        : written;
    return {
      kind,
      stepIndex: stepIndex >= 0 ? stepIndex : undefined,
      autoFilled: false,
      written: result,
    };
  });
  const next: WritingSession = {
    ...session,
    before: equation,
    step: emptyStep(),
    feedback: shown ? undefined : { tone: "right", text: "맞는 줄이에요." },
    records: [...session.records, ...records],
  };
  if (twin) {
    return {
      ...next,
      phase: solved ? "done" : "twin",
      twin: { ...twin, lines: [...twin.lines, line] },
    };
  }
  return continueMain({ ...next, lines: [...session.lines, line] }, shown);
}

function continueMain(
  session: WritingSession,
  justShown = false,
): WritingSession {
  const used = usedSteps(session);
  for (const { kind, eq } of solvePath(session.before)) {
    const stepIndex = indexOfStep(session, kind, used);
    const step = session.item.steps[stepIndex];
    if (!step?.autoFilled) return session;
    used.add(stepIndex);
    session = {
      ...session,
      before: eq,
      lines: [
        ...session.lines,
        {
          ...emptyStep(),
          equation: eq,
          shown: false,
          autoFilled: true,
          rules: [],
          note: actionFor(session.before, kind),
        },
      ],
      records: [
        ...session.records,
        {
          kind,
          stepIndex,
          autoFilled: true,
          forced: step.choices.length === 1,
        },
      ],
    };
  }
  if (!session.lines.some((line) => line.shown))
    return { ...session, phase: "done" };
  // 마지막 줄을 열었으면 그 줄을 판에서 먼저 확인해요.
  return justShown ? { ...session, phase: "twinReady" } : beginTwin(session);
}

function beginTwin(session: WritingSession): WritingSession {
  let seed = session.seed;
  let problem = makeProblem(session.item.problem.tier, seed);
  while (sameForm(problem.eq, session.item.problem.eq)) {
    seed += 1;
    problem = makeProblem(session.item.problem.tier, seed);
  }
  return {
    ...session,
    phase: "twin",
    before: problem.eq,
    twin: { problem, lines: [] },
    feedback: undefined,
  };
}
