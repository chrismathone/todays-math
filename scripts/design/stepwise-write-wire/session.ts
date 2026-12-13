import {
  equivalent,
  linearOf,
  sameForm,
  solutionOf,
  toLatex,
  type Eq,
} from "../../../src/lib/stepwise/equation";
import {
  actionFor,
  applicableKinds,
  applyKind,
  makeProblem,
  mistakesFor,
  promptFor,
  solvePath,
  type StepKind,
} from "../../../src/lib/stepwise/generate";
import { ratEq, ratLatex, ONE } from "../../../src/lib/stepwise/rational";
import { fsrsPreview } from "../../../src/lib/fading/fsrs";
import { readEquation, readNumber } from "./parse";

export const mainProblem = makeProblem(4, 1151).eq;
export const twinProblem = makeProblem(4, 2896).eq;
export const hintNames = ["없음", "목표", "방법", "그 줄"];

type Hint = 0 | 1 | 2 | 3;
type Variant = 1 | 2 | 3 | 4 | 5;
type Feedback = { tone: "right" | "wrong"; text: string };
type Attempt = { value: string; tag: string };
type Line = {
  equation: Eq;
  hint: Hint;
  shown: boolean;
  attempts: Attempt[];
  note?: ReturnType<typeof actionFor>;
  strategies: StepKind[];
};
type PaperLine = { before: Eq; hint: Hint; open: boolean };

const goalTail: Record<StepKind, (before: Eq) => string> = {
  distribute: () => "$x$가 괄호 안에 묶여 있어요.",
  combine: () => "한쪽에 같은 종류의 항이 둘 이상 있어요.",
  moveX: () => "양쪽에 $x$항이 있어요.",
  moveConst: () => "$x$항과 같은 쪽에 수가 있어요.",
  divide: (before) =>
    `$x$ 앞에 $${ratLatex(linearOf(before.l).a)}$가 곱해져 있어요.`,
};

export function nextHints(before: Eq) {
  const next = solvePath(before)[0];
  if (!next) throw new Error("A hint requires an unfinished line.");
  return {
    kind: next.kind,
    equation: next.eq,
    goal: `목표는 $x$ = (수) 꼴이에요. 지금은 ${goalTail[next.kind](before)}`,
    method: promptFor(before, next.kind),
    note: actionFor(before, next.kind),
  };
}

const startsLine = () => ({
  hint: 0 as Hint,
  attempts: [] as Attempt[],
  strategies: [] as StepKind[],
});
const solved = ({ l, r }: Eq) =>
  l.length === 1 &&
  l[0].k === "x" &&
  ratEq(l[0].c, ONE) &&
  r.length === 1 &&
  r[0].k === "n";

export class Session {
  phase: "main" | "paperDone" | "twin" | "end" = "main";
  before = mainProblem;
  mainLines: Line[] = [];
  twinLines: Line[] = [];
  twinOutcome: "solved" | "stopped" | null = null;
  step = startsLine();
  strategy: StepKind | null = null;
  feedback: Feedback | null = null;
  paperAttempts: Attempt[] = [];
  paperLines: PaperLine[] = solvePath(mainProblem).map((_, i, steps) => ({
    before: i ? steps[i - 1].eq : mainProblem,
    hint: 0,
    open: false,
  }));

  constructor(readonly variant: Variant) {}

  get paper() {
    return this.variant === 4;
  }
  get twin() {
    return this.phase === "twin";
  }
  get lines() {
    return this.twin ? this.twinLines : this.mainLines;
  }
  get problem() {
    return this.twin ? twinProblem : mainProblem;
  }
  get hasAnswer() {
    return this.phase === "paperDone";
  }
  get hintDepth() {
    const levels = (this.paper ? this.paperLines : this.mainLines).map(
      (line) => line.hint,
    );
    return Math.max(0, ...levels);
  }

  get schedule() {
    const depth = this.hintDepth;
    const rating = depth === 3 ? "again" : depth > 0 ? "hard" : "good";
    const { intervalDays } = fsrsPreview(null, 0)[rating];
    const date = new Date(Date.UTC(2026, 11, 13 + intervalDays));
    const label = `${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`;
    return { rating, intervalDays, label };
  }

  pick(kind: StepKind) {
    this.step.strategies.push(kind);
    if (applicableKinds(this.before).includes(kind)) {
      this.strategy = kind;
      this.feedback = null;
    } else {
      this.feedback = {
        tone: "wrong",
        text: "지금 식에서 할 수 있는 일을 골라 봐요.",
      };
    }
  }

  openHint() {
    if (this.phase !== "main" || this.paper) return;
    if (this.step.hint === 0) this.step.hint = 1;
    else if (this.step.attempts.length && this.step.hint === 1)
      this.step.hint = 2;
    else if (this.step.attempts.length && this.step.hint === 2) {
      this.step.hint = 3;
      this.advance(nextHints(this.before).equation, true);
    }
  }

  togglePaper(index: number) {
    const line = this.paperLines[index];
    line.open = !line.open;
    if (line.open && line.hint === 0) line.hint = 1;
  }

  openPaperHint(index: number) {
    const line = this.paperLines[index];
    if (!line.open || !this.paperAttempts.length) return;
    if (line.hint === 1) line.hint = 2;
    else if (line.hint === 2) line.hint = 3;
  }

  submit(text: string) {
    if (this.phase !== "main" && !this.twin) return false;
    if (this.paper) return this.submitNumber(text);
    const read = readEquation(text);
    if (!read) {
      this.feedback = { tone: "wrong", text: "식으로 읽지 못했어요." };
      return false;
    }

    const { equation } = read;
    // W2 · W5 start from the previous line. Submitting it untouched is not an
    // attempt, so it must not unlock hints 2 and 3 with a single tap.
    if (sameForm(this.before, equation)) {
      this.feedback = {
        tone: "wrong",
        text: "앞 줄 그대로예요. 바꿀 곳을 고쳐 봐요.",
      };
      return false;
    }
    if (equivalent(this.before, equation)) {
      if (solvePath(equation).length < solvePath(this.before).length) {
        this.advance(equation, false);
        return true;
      }
      this.step.attempts.push({
        value: toLatex(equation),
        tag: "풀이 진전 없음",
      });
      this.feedback = {
        tone: "wrong",
        text: "맞는 식이에요. 그런데 아직 앞 줄과 같아요.",
      };
      return false;
    }

    const kinds = applicableKinds(this.before);
    const prioritized = this.strategy
      ? [this.strategy, ...kinds.filter((kind) => kind !== this.strategy)]
      : kinds;
    const mistake = prioritized
      .flatMap((kind) => mistakesFor(this.before, kind))
      .find((candidate) => sameForm(candidate.eq, equation));
    this.step.attempts.push({
      value: toLatex(equation),
      tag: mistake?.tag ?? "해가 달라짐",
    });
    const generic = "앞 줄과 해가 달라졌어요. 어디서 달라졌는지 봐요.";
    this.feedback = {
      tone: "wrong",
      text: this.twin ? generic : (mistake?.reason ?? generic),
    };
    return false;
  }

  private submitNumber(text: string) {
    const answer = readNumber(text);
    if (answer === null) {
      this.feedback = { tone: "wrong", text: "수로 읽지 못했어요." };
      return false;
    }
    const solution = solutionOf(this.problem);
    if (solution.kind !== "one" || solution.x.n !== answer * solution.x.d) {
      this.paperAttempts.push({ value: String(answer), tag: "답이 달라짐" });
      this.feedback = {
        tone: "wrong",
        text: "답이 달라요. 공책의 풀이를 다시 확인해 봐요.",
      };
      return false;
    }
    if (this.twin) {
      this.twinOutcome = "solved";
      this.phase = "end";
    } else {
      this.paperAttempts.push({ value: String(answer), tag: "답이 맞음" });
      this.feedback = { tone: "right", text: "답이 맞아요." };
      this.phase = "paperDone";
    }
    return true;
  }

  private advance(equation: Eq, shown: boolean) {
    const kind = applicableKinds(this.before).find((candidate) =>
      sameForm(applyKind(this.before, candidate), equation),
    );
    const line = {
      equation,
      shown,
      ...this.step,
      note: kind && actionFor(this.before, kind),
    };
    this.lines.push(line);
    this.before = equation;
    this.step = startsLine();
    this.strategy = null;
    this.feedback = shown ? null : { tone: "right", text: "맞는 줄이에요." };

    if (!solved(equation)) return;
    if (this.twin) {
      this.twinOutcome = "solved";
      this.phase = "end";
    } else {
      this.finishMain();
    }
  }

  finishMain() {
    this.feedback = null;
    if (this.hintDepth === 3) {
      this.phase = "twin";
      this.before = twinProblem;
    } else {
      this.phase = "end";
    }
  }

  stopTwin() {
    this.twinOutcome = "stopped";
    this.phase = "end";
    this.feedback = null;
  }
}
