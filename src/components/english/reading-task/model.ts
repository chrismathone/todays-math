/** 지문 과제 교사 화면의 말 — 기간 · 규칙 요약 · 차수 · 정답과 판정의 글. 순수 함수다. */
import type {
  EnglishReadingKey,
  EnglishReadingRelease,
  EnglishReadingRules,
} from "@/contracts/englishReading.contract";

import { md } from "../listening/practice-teacher/model";
import { circled } from "../listening/practice-teacher/parts";
import type {
  ReadingRecordQuestion,
  ReadingStudentRecord,
  ReadingTarget,
} from "./source";

export const NO_NAME = "이름을 읽을 수 없음";

export const periodText = (task: {
  startDate: string;
  endDate: string | null;
}) =>
  `${md(task.startDate)} ~ ${task.endDate === null ? "마감 없음" : md(task.endDate)}`;

export const RELEASE_OPTIONS: readonly (readonly [
  EnglishReadingRelease,
  string,
])[] = [
  ["afterSubmit", "제출 직후"],
  ["afterDue", "마감 뒤"],
  ["manual", "선생님이 열 때"],
];

/** 규칙 요약 — 과제 내기의 «이렇게 나갑니다»와 과제 한 벌의 머리가 같은 말을 쓴다 */
export function rulesText(rules: EnglishReadingRules): string[] {
  return [
    rules.passMark === null ? "목표 점수 없음" : `목표 ${rules.passMark}점`,
    `응시 ${rules.maxAttempts}번까지`,
    ...(rules.maxAttempts > 1
      ? [
          rules.retryWrongOnly ? "틀린 문항만 다시" : "모든 문항을 다시",
          ...(rules.reviewBeforeRetry ? ["해설을 본 뒤 재응시"] : []),
        ]
      : []),
    `정답은 ${RELEASE_OPTIONS.find(([key]) => key === rules.release)![1]}`,
    ...(rules.timeLimitMinutes === null
      ? []
      : [`제한 시간 ${rules.timeLimitMinutes}분`]),
    ...(rules.answerOnly ? ["종이로 풀고 답만 넣기"] : []),
    ...(rules.shuffle ? ["문항 순서 섞기"] : []),
  ];
}

/** «1차 25점 · 1 / 4 · 판정 대기 1» · «2차 푸는 중» */
export function attemptText(
  attempt: ReadingStudentRecord["attempts"][number],
): string {
  if (attempt.submittedAt === null) return `${attempt.ordinal}차 푸는 중`;
  return [
    `${attempt.ordinal}차 ${attempt.score}점`,
    `${attempt.correct} / ${attempt.total}`,
    ...(attempt.pending ? [`판정 대기 ${attempt.pending}`] : []),
  ].join(" · ");
}

export const targetState = ({ attempts }: Pick<ReadingTarget, "attempts">) => {
  const last = attempts.at(-1);
  return !last ? "안 함" : last.submittedAt === null ? "푸는 중" : "제출";
};

export const keyText = (key: EnglishReadingKey) =>
  key.kind === "choice" ? circled(key.choice) : key.accepted.join(" / ");

/** 학생 답 — 낸 적이 없으면 «—», 냈는데 비웠으면 «답 없음» */
export function answerText(question: ReadingRecordQuestion): string {
  if (question.askedIn === null) return "—";
  const answer = question.answer?.trim();
  if (!answer) return "답 없음";
  return question.grading === "choice" ? circled(Number(answer)) : answer;
}

export const VERDICT_TEXT = {
  correct: "정답",
  wrong: "오답",
  pending: "확인 중",
} as const;
export const JUDGE_TEXT = {
  machine: "기계",
  ai: "AI",
  teacher: "선생님",
} as const;

/**
 * 학생이 이 문항을 지금 푸는 중이면 그 차수. 보이는 답과 판정은 늘 **제출한** 차수의 것이라(서버가 그렇게 준다) 푸는 중에도
 * 판정할 수 있다 — 다만 학생이 그 차수를 제출하면 새 답으로 다시 채점된다는 것을 한 줄로 알린다.
 */
export const openOrdinal = (
  _record: ReadingStudentRecord,
  question: ReadingRecordQuestion,
): number | null => question.solvingIn;
