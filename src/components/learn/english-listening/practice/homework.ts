/**
 * 듣기평가 연습 — 학생 숙제의 몫 · 글(연습 화면과 영어듣기 첫 화면이 같이 쓴다 · 원장님 2026-12-22 «배정된 숙제만»).
 * 서버 `GET today` 가 준 오늘 몫과 받는 기한(7일) 안의 늦은 몫을 한 줄씩으로 편다.
 */
import {
  practiceExamPassLine,
  practiceStepsLine,
} from "@/contracts/listeningPracticeSteps.contract";
import { KIND_LONG, roundTitle } from "./labels";
import type {
  PracticeDictationForm,
  PracticeToday,
  PracticeTodayExam,
  PracticeTodayHomework,
  PracticeTodayItem,
} from "./types";

/** 숙제 한 몫 — 오늘 몫 또는 받는 기한(7일) 안의 지난 몫 */
export interface HomeworkPortion {
  key: string;
  homework: PracticeTodayHomework;
  date: string;
  late: boolean;
  items: PracticeTodayItem[];
  /** «실전처럼» 낸 과제만 — 그날의 판(아직 시작하지 않았으면 null) */
  exam?: PracticeTodayExam | null;
}

export function homeworkPortions(
  today: PracticeToday | null,
): HomeworkPortion[] {
  if (!today) return [];
  const out: HomeworkPortion[] = [];
  for (const homework of today.homeworks) {
    if (homework.items.length)
      out.push({
        key: `${homework.homeworkId}-${today.date}`,
        homework,
        date: today.date,
        late: false,
        items: homework.items,
        exam: homework.exam,
      });
    for (const late of homework.late)
      if (late.items.some((i) => i.status !== "done"))
        out.push({
          key: `${homework.homeworkId}-${late.date}`,
          homework,
          date: late.date,
          late: true,
          items: late.items,
          exam: late.exam,
        });
  }
  return out;
}

const DICTATION_FORM: Record<PracticeDictationForm, string> = {
  basic: "기본형",
  advanced: "심화형",
};

/** «받아쓰기 심화형 · 틀린 문항만 · 70 미만 다시» — 문제풀이 단계가 있는 과제는 그 차례 */
export function policyLine(policy: PracticeTodayHomework["policy"]): string {
  if (policy.steps) return practiceStepsLine(policy.steps, true);
  if (policy.dictationScope === "none") return "받아쓰기 없음";
  return [
    `받아쓰기 ${DICTATION_FORM[policy.dictationForm]}`,
    policy.dictationScope === "wrongOnly" ? "틀린 문항만" : null,
    policy.retryBelowPass ? `${policy.passMark} 미만 다시` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** «2026 봄 · 변형 중» — 학년은 학생의 것이라 뺀다. 만든 자료는 자료 이름 */
export function homeworkTitle(item: PracticeTodayItem): string {
  return [
    item.title,
    item.year && item.round ? roundTitle(item.year, item.round) : null,
    item.kind ? KIND_LONG[item.kind] : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export const monthDay = (date: string) => {
  const [, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일`;
};

/** 푸는 방식 — «실전처럼» 낸 과제인가 */
export const isExamPortion = (portion: HomeworkPortion) =>
  portion.homework.mode === "exam";

/** «실전처럼» 푸는 하루 몫의 이름 — «오늘 과제 · 2026 봄 · 실제 기출» · 자료가 여럿이면 «… 외 2» */
export function examPortionTitle(portion: HomeworkPortion): string {
  const names = [...new Set(portion.items.map(homeworkTitle).filter(Boolean))];
  return [
    portion.late ? `${monthDay(portion.date)} 과제` : "오늘 과제",
    names.length > 1 ? `${names[0]} 외 ${names.length - 1}` : names[0],
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 과제 카드의 아랫줄 — «실전처럼» 낸 과제는 방식과 점수, 그 밖에는 문제풀이 차례 */
export function portionLine(portion: HomeworkPortion): string {
  const { exam, homework, items } = portion;
  if (!isExamPortion(portion))
    return `${policyLine(homework.policy)}${portionLeft(portion).length ? "" : " · 끝냈습니다"}`;
  if (exam?.finished)
    return `실전처럼 · ${exam.score}점 · ${practiceExamPassLine(exam.passed === true, homework.policy.passMark)}`;
  return `실전처럼 · ${items.length}문항을 이어 듣고 끝에 채점합니다`;
}

/** 몫이 있고 다 끝냈다 — 화면은 «오늘 숙제를 마쳤습니다.» 한 줄 */
export const portionsDone = (portions: readonly HomeworkPortion[]) =>
  portions.length > 0 &&
  portions.every((p) => p.items.every((i) => i.status === "done"));

/** 남은 몫(아직 다 안 한 날) */
export const portionLeft = (portion: HomeworkPortion) =>
  portion.items.filter((i) => i.status !== "done");
