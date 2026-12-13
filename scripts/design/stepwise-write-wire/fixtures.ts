import { sideLatex, toLatex } from "../../../src/lib/stepwise/equation";
import {
  applyKind,
  mistakesFor,
  solvePath,
} from "../../../src/lib/stepwise/generate";
import { mainProblem, Session, twinProblem } from "./session";

export const scenes = [
  ["entry", "첫 줄 앞"],
  ["alternate", "다른 순서로 맞음"],
  ["wrong", "틀린 줄"],
  ["shown", "그 줄을 본 순간"],
  ["twin", "쌍둥이"],
  ["end", "끝"],
] as const;

export function sceneSession(variant: Session["variant"], scene: string) {
  const session = new Session(variant);
  if (scene === "entry") return { session, draft: "" };
  const first = solvePath(mainProblem)[0];
  const second = solvePath(first.eq)[0];
  const miss = toLatex(mistakesFor(first.eq, second.kind)[0].eq);
  const final = (problem: typeof mainProblem) =>
    sideLatex(solvePath(problem).at(-1)!.eq.r);

  if (session.paper) {
    if (scene === "alternate") {
      session.submit(final(mainProblem));
      return { session, draft: final(mainProblem) };
    }
    // The product engine's divide-by-subtraction mistake supplies this sample answer.
    const divide = solvePath(mainProblem).at(-2)!.eq;
    const wrongAnswer = sideLatex(mistakesFor(divide, "divide")[0].eq.r);
    session.submit(wrongAnswer);
    session.togglePaper(1);
    if (scene === "wrong") return { session, draft: wrongAnswer };
    session.openPaperHint(1);
    session.openPaperHint(1);
    if (scene === "shown") return { session, draft: wrongAnswer };
    if (scene === "end") {
      session.togglePaper(0);
      session.togglePaper(2);
      session.openPaperHint(2);
    }
    session.submit(final(mainProblem));
    session.finishMain();
    if (scene === "end") session.submit(final(twinProblem));
    return { session, draft: "" };
  }

  if (scene === "end") session.openHint();
  if (variant === 3) session.pick(first.kind);
  session.submit(toLatex(first.eq));
  if (scene === "alternate") {
    if (variant === 3) session.pick("moveConst");
    session.submit(toLatex(applyKind(first.eq, "moveConst")));
    return { session, draft: "" };
  }

  if (variant === 3) session.pick(second.kind);
  if (scene === "wrong") {
    session.openHint();
    session.submit(miss);
    return { session, draft: miss };
  }
  session.submit(miss);
  for (let level = 0; level < 3; level++) session.openHint();
  if (scene === "shown") return { session, draft: "" };

  for (const line of solvePath(session.before)) {
    if (variant === 3) session.pick(line.kind);
    if (scene === "end" && line.kind === "moveConst") {
      session.openHint();
      const mistake = mistakesFor(session.before, line.kind)[0];
      session.submit(toLatex(mistake.eq));
      session.openHint();
    }
    session.submit(toLatex(line.eq));
  }
  if (scene === "end") {
    for (const line of solvePath(twinProblem)) {
      if (variant === 3) session.pick(line.kind);
      session.submit(toLatex(line.eq));
    }
  }
  return { session, draft: "" };
}
