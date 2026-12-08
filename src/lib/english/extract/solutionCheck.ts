/**
 * 오늘 영어 «문제 추출» ③ 해설의 결정적 검사 — 막지 않고 경고만 더한다(카드의 경고 줄 · 원장님이 검수한다).
 *
 * 해설은 «AI 가 푼 것»이다 — 이 검사를 지나도 «정답이 맞다»는 보증이 아니다(20번 교훈 2026-09-13 «답 관문은 우연히 맞은
 * 지어냄을 못 본다»). 그래서 막지 않는다: 새 해설이 들어오면 검수 완료가 풀리고, 확정은 원장님 몫이다(수학과 같다).
 *  - 객관식의 숫자 정답은 원문자로 맞춘다(«1» → «①»).
 *  - 정답을 못 정했으면(«?») 알린다.
 *  - 정답 번호가 보기 범위 밖 · 객관식인데 번호가 아니다.
 *  - 해설이 가리키는 번호(«… 것은 ③이다» · «정답은 ③»)가 정답과 다르다.
 *  - 근거가 지문(머리 지문 · 문항 지문 · 주어진 글 · 발문)에 글자 그대로 없다 — 밑줄 표시와 띄어쓰기는 같은 글로 본다.
 *  - 오답 풀이에 정답 번호가 있거나, 번호가 보기 범위 밖이다.
 *  - 지문이 있는데 해석이 비었다.
 *  - 어휘에서 각주에 이미 있는 낱말은 뺀다(시중 해설지 — 각주와 겹치지 않는다).
 * 보기 범위는 보기 수, 보기가 없으면 지문 속 원문자(①<u>…</u>)의 수다. 둘 다 없으면 서술형 — 번호 검사를 하지 않는다.
 */
import type {
  EnglishExtractGroupFields,
  EnglishExtractQuestionFields,
  EnglishExtractSolution,
  EnglishExtractSolutionRequest,
  EnglishExtractSolutionResponse,
  EnglishExtractVocabulary,
} from "@/contracts/englishExtract.contract";
import { normalizeEnglishText } from "@/lib/english/validate";

import { englishChoiceMark } from "./solutionParse";

const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩";
const MARKS = /[①-⑩]/g;

const marksOf = (text: string) => [...new Set(text.match(MARKS) ?? [])];

/** 보기 범위 — 보기 수, 보기가 없으면 문항 글 속 원문자의 가장 큰 번호. 0 이면 서술형. */
function choiceCount(question: EnglishExtractQuestionFields): number {
  if (question.options.length >= 2) return question.options.length;
  const marks = marksOf(
    [question.prompt, question.given, question.passage].join("\n"),
  );
  return marks.length >= 2
    ? Math.max(...marks.map((mark) => CIRCLED.indexOf(mark) + 1))
    : 0;
}

/** 해설이 가리키는 번호 — 끝에서 가장 가까운 «것은 ③이다» · «정답은 ③» (여럿이면 «②, ④») */
function explanationMarks(explanation: string): string[] | null {
  const pattern =
    /(?:것은|정답은|정답:|답은)\s*([①-⑩](?:\s*(?:,|와|과|및)\s*[①-⑩])*)/g;
  let last: RegExpExecArray | null = null;
  for (
    let match = pattern.exec(explanation);
    match;
    match = pattern.exec(explanation)
  )
    last = match;
  return last ? marksOf(last[1]!) : null;
}

/** 근거를 찾는 자 — 밑줄 표시를 걷고 띄어쓰기를 접는다(`quality.ts` 근거 검사와 같은 자) */
const plain = (text: string) =>
  normalizeEnglishText(text.replace(/<\/?u>/g, ""));

/** 각주 «*foothold 발판» 의 낱말 — 별표를 걷고 한글 앞까지 */
function noteTerms(notes: readonly string[]): Set<string> {
  return new Set(
    notes
      .map((note) =>
        note
          .replace(/^\*+\s*/, "")
          .split(/\s*[가-힣(]/)[0]!
          .trim()
          .toLowerCase(),
      )
      .filter(Boolean),
  );
}

const withoutNoted = (
  vocabulary: readonly EnglishExtractVocabulary[],
  notes: readonly string[],
) => {
  const noted = noteTerms(notes);
  return vocabulary.filter(
    (item) => !noted.has(item.term.trim().toLowerCase()),
  );
};

const ellipsis = (text: string) =>
  text.length > 60 ? `${text.slice(0, 60)}…` : text;

function checkQuestion(
  question: EnglishExtractQuestionFields,
  heads: readonly EnglishExtractGroupFields[],
  solution: EnglishExtractSolution,
): EnglishExtractSolution {
  const warnings = [...solution.warnings];
  const count = choiceCount(question);
  const range = count ? `①~${CIRCLED[count - 1]}` : "";
  const inRange = (mark: string) => {
    const index = CIRCLED.indexOf(mark);
    return index >= 0 && index < count;
  };
  // 객관식의 숫자 정답 — «1» · «3번» → «③»
  const answer =
    count && !/[①-⑩]/.test(solution.answer)
      ? englishChoiceMark(solution.answer)
      : solution.answer;
  const answerMarks = marksOf(answer);
  if (answer === "?")
    warnings.push("정답을 정하지 못했습니다. 직접 확인해 주세요.");
  else if (count) {
    if (!answerMarks.length)
      warnings.push("객관식인데 정답이 보기 번호가 아닙니다.");
    for (const mark of answerMarks)
      if (!inRange(mark))
        warnings.push(`정답 번호(${mark})가 보기 범위(${range}) 밖입니다.`);
  } else if (!answer.trim()) warnings.push("정답이 비어 있습니다.");
  const said = explanationMarks(solution.explanation);
  if (
    said &&
    answerMarks.length &&
    said.slice().sort().join() !== answerMarks.slice().sort().join()
  )
    warnings.push(
      `해설이 가리키는 번호(${said.join(", ")})가 정답(${answerMarks.join(", ")})과 다릅니다.`,
    );
  const source = plain(
    [
      ...heads.map((head) => head.passage),
      question.prompt,
      question.given,
      question.passage,
    ].join("\n"),
  );
  for (const quote of solution.evidence)
    if (!source.includes(plain(quote)))
      warnings.push(`근거를 지문에서 찾지 못했습니다: "${ellipsis(quote)}"`);
  if (count) {
    for (const item of solution.distractors) {
      if (answerMarks.includes(item.mark))
        warnings.push(`오답 풀이에 정답 번호(${item.mark})가 들어 있습니다.`);
      else if (!inRange(item.mark))
        warnings.push(`오답 풀이의 번호(${item.mark})가 보기 범위 밖입니다.`);
    }
  }
  if (
    (question.passage.trim() || question.given.trim()) &&
    !solution.translation.trim()
  )
    warnings.push("해석이 비어 있습니다.");
  return {
    ...solution,
    answer,
    vocabulary: withoutNoted(solution.vocabulary, [
      ...question.notes,
      ...heads.flatMap((head) => head.notes),
    ]),
    warnings: [...new Set(warnings)].slice(0, 20),
  };
}

/** 읽은 해설에 결정적 검사의 경고를 더하고, 표기를 맞춘다. 막지 않는다. */
export function finishEnglishExtractSolution(
  input: EnglishExtractSolutionRequest,
  response: EnglishExtractSolutionResponse,
): EnglishExtractSolutionResponse {
  if (input.kind === "group" && response.kind === "group") {
    const warnings = [...response.solution.warnings];
    if (input.head.passage.trim() && !response.solution.translation.trim())
      warnings.push("해석이 비어 있습니다.");
    return {
      kind: "group",
      solution: {
        ...response.solution,
        vocabulary: withoutNoted(
          response.solution.vocabulary,
          input.head.notes,
        ),
        warnings: warnings.slice(0, 20),
      },
    };
  }
  if (input.kind === "question" && response.kind === "question")
    return {
      kind: "question",
      solution: checkQuestion(input.question, input.heads, response.solution),
    };
  return response;
}
