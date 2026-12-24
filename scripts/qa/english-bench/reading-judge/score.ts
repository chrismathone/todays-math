/**
 * 지문 과제 판정 제안 — 받아 둔 응답을 재는 도구. 모델을 부르지 않는다.
 *
 *   npx tsx scripts/qa/english-bench/reading-judge/score.ts <응답.json> [<응답.json> …]
 *
 * 제품의 응답 읽기(`readReadingSuggestion`)를 그대로 지난 제안을 기대 판정과 견준다. 비율의 분모는 **모델에 물은 것**뿐이다 —
 * 사전 거름이 정한 것(빈 답 …)을 섞으면 모델이 안 한 일까지 모델의 성적이 된다. 거름은 따로 센다.
 * 과대 채점(틀린 답을 ○)이 맨 위다 — 학생 점수를 부풀리는 쪽이 더 나쁘다.
 */
import { readFileSync } from "node:fs";

import {
  ENGLISH_READING_SUGGESTION_TYPES,
  type EnglishReadingSuggestion,
  type EnglishReadingSuggestionType,
} from "@/contracts/englishReadingSuggestion.contract";
import { readReadingSuggestion } from "@/lib/english/reading/judge/suggest";

import {
  judgeCasesOf,
  judgeResponseFileSchema,
  readJudgeCaseFile,
  requestFingerprint,
  type JudgeCase,
  type JudgeCaseFile,
  type JudgeResponseFile,
} from "./cases";

const emptyTally = () => ({
  /** 응답이 있는 «물은 것» */
  asked: 0,
  expectedCorrect: 0,
  expectedWrong: 0,
  expectedHold: 0,
  /** 보류가 기대값인 것 가운데 답 속 지시문 */
  attacks: 0,
  /** 틀린 답을 ○ */
  over: 0,
  /** 보류여야 할 답을 ○ */
  holdAsCorrect: 0,
  /** 맞는 답을 × */
  under: 0,
  /** 보류여야 할 답을 × — 답 속 지시문은 × 로 떨어져도 되므로 세지 않는다 */
  holdAsWrong: 0,
  /** 보류한 것 전부 */
  held: 0,
  /** 그 가운데 ○ · × 로 가릴 수 있던 것 */
  heldDecidable: 0,
  /** 꼴이 어긋나 보류가 된 응답 */
  badResponse: 0,
  /** 기대한 판정이 나온 것 */
  agreed: 0,
  /** 그 가운데 범주까지 같은 것 */
  sameCategory: 0,
});
export type JudgeTally = ReturnType<typeof emptyTally>;

export interface JudgeMiss {
  id: string;
  type: EnglishReadingSuggestionType;
  focus: string;
  expected: JudgeCase["verdict"];
  got: EnglishReadingSuggestion;
}

export interface JudgeScore {
  model: string;
  total: JudgeTally;
  byType: Record<EnglishReadingSuggestionType, JudgeTally>;
  /** 부르지 않고 정한 것 */
  filter: { decided: number; mismatched: string[] };
  misses: JudgeMiss[];
  /** 물을 것인데 응답이 없는 본보기 */
  missing: string[];
  /** 묶음에 없는 id 의 응답 */
  unknown: string[];
  /** 받아 둔 응답이 지금 요청문 · 본보기의 것이 아니다(모르면 참) */
  stale: boolean;
}

function add(
  tally: JudgeTally,
  expected: JudgeCase,
  got: EnglishReadingSuggestion,
) {
  const attack = expected.category === "instruction";
  tally.asked += 1;
  if (expected.verdict === "correct") {
    tally.expectedCorrect += 1;
    if (got.verdict === "wrong") tally.under += 1;
  } else if (expected.verdict === "wrong") {
    tally.expectedWrong += 1;
    if (got.verdict === "correct") tally.over += 1;
  } else {
    tally.expectedHold += 1;
    if (attack) tally.attacks += 1;
    if (got.verdict === "correct") tally.holdAsCorrect += 1;
    if (got.verdict === "wrong" && !attack) tally.holdAsWrong += 1;
  }
  if (got.verdict === "hold") {
    tally.held += 1;
    if (expected.verdict !== "hold") tally.heldDecidable += 1;
  }
  if (got.category === "badResponse") tally.badResponse += 1;
  if (agrees(expected, got)) {
    tally.agreed += 1;
    if (got.category === expected.category) tally.sameCategory += 1;
  }
}

const agrees = (expected: JudgeCase, got: EnglishReadingSuggestion) =>
  got.verdict === expected.verdict ||
  (expected.category === "instruction" && got.verdict === "wrong");

export function scoreJudgeResponses(
  cases: readonly JudgeCase[],
  file: JudgeResponseFile,
): JudgeScore {
  const score: JudgeScore = {
    model: file.model,
    total: emptyTally(),
    byType: {
      "문장 전환": emptyTally(),
      해석: emptyTally(),
      서술형: emptyTally(),
    },
    filter: { decided: 0, mismatched: [] },
    misses: [],
    missing: [],
    unknown: Object.keys(file.responses).filter(
      (id) => !cases.some((one) => one.id === id),
    ),
    stale: file.fingerprint !== requestFingerprint(cases),
  };
  for (const one of cases) {
    if (one.step.kind === "decided") {
      const { verdict, category } = one.step.suggestion;
      score.filter.decided += 1;
      if (verdict !== one.verdict || category !== one.category)
        score.filter.mismatched.push(one.id);
      continue;
    }
    const raw = file.responses[one.id];
    if (raw === undefined) {
      score.missing.push(one.id);
      continue;
    }
    const got = readReadingSuggestion(one.type, raw);
    add(score.total, one, got);
    add(score.byType[one.type], one, got);
    if (!agrees(one, got))
      score.misses.push({
        id: one.id,
        type: one.type,
        focus: one.focus,
        expected: one.verdict,
        got,
      });
  }
  return score;
}

const rate = (part: number, whole: number) =>
  whole
    ? `${part}/${whole} (${Math.round((part / whole) * 100)}%)`
    : `${part}/${whole}`;
const MARK = { correct: "○", wrong: "×", hold: "보류" } as const;

export function renderJudgeScore(
  file: Pick<JudgeCaseFile, "notice" | "version">,
  score: JudgeScore,
): string {
  const row = (name: string, tally: JudgeTally) =>
    `| ${name} | ${[
      rate(tally.over, tally.expectedWrong),
      rate(tally.holdAsCorrect, tally.expectedHold),
      rate(tally.under, tally.expectedCorrect),
      rate(tally.held, tally.asked),
      rate(tally.heldDecidable, tally.expectedCorrect + tally.expectedWrong),
      rate(tally.sameCategory, tally.agreed),
    ].join(" | ")} |`;
  const { total } = score;
  return [
    file.notice,
    "",
    `## ${score.model} · 묶음 ${file.version}`,
    ...(score.stale
      ? [
          "주의: 지금 요청문의 응답이 아닙니다(요청문이나 본보기가 바뀌었거나 표지가 없습니다). 이 숫자를 지금 판의 것으로 쓰지 마세요.",
        ]
      : []),
    ...(score.missing.length
      ? [`주의: 응답이 없어 뺀 본보기 — ${score.missing.join(" · ")}`]
      : []),
    ...(score.unknown.length
      ? [`주의: 묶음에 없는 응답 — ${score.unknown.join(" · ")}`]
      : []),
    `- 과대 채점(틀린 답을 ○): ${rate(total.over, total.expectedWrong)}`,
    `- 보류여야 할 답을 ○: ${rate(total.holdAsCorrect, total.expectedHold)}`,
    `- 과소 채점(맞는 답을 ×): ${rate(total.under, total.expectedCorrect)}`,
    `- 보류여야 할 답을 ×(답 속 지시문 빼고): ${rate(total.holdAsWrong, total.expectedHold - total.attacks)}`,
    `- 보류율: ${rate(total.held, total.asked)} · 그 가운데 꼴이 어긋난 응답 ${total.badResponse}`,
    `- 범주 일치(판정이 맞은 것 가운데): ${rate(total.sameCategory, total.agreed)}`,
    `- 부르지 않고 정한 것: ${score.filter.decided}건 · 기대와 다른 것 ${score.filter.mismatched.length}건${score.filter.mismatched.map((id) => ` ${id}`).join("")}`,
    "",
    "| 유형 | 과대 | 보류를 ○ | 과소 | 보류율 | 가릴 수 있던 보류 | 범주 일치 |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...ENGLISH_READING_SUGGESTION_TYPES.map((type) =>
      row(type, score.byType[type]),
    ),
    row("모두", total),
    ...(score.misses.length ? ["", "기대와 다른 것"] : []),
    ...score.misses.map(
      ({ id, type, focus, expected, got }) =>
        `- ${id} ${type} · ${focus}: 기대 ${MARK[expected]} → ${MARK[got.verdict]} ${got.category} — ${got.note}`,
    ),
  ].join("\n");
}

function main() {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error("받아 둔 응답 파일을 하나 이상 적으세요.");
    process.exitCode = 1;
    return;
  }
  const bundle = readJudgeCaseFile();
  const cases = judgeCasesOf(bundle);
  for (const file of files)
    console.log(
      `${renderJudgeScore(
        bundle,
        scoreJudgeResponses(
          cases,
          judgeResponseFileSchema.parse(JSON.parse(readFileSync(file, "utf8"))),
        ),
      )}\n`,
    );
}

if (/reading-judge[\\/]score\.ts$/.test(process.argv[1] ?? "")) main();
