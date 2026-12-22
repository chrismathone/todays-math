/**
 * 듣기평가 연습 — 학생 숙제의 몫 · 글(연습 화면과 영어듣기 첫 화면이 같이 쓴다 · 원장님 2026-12-22 «배정된 숙제만»).
 * 서버 `GET today` 가 준 오늘 몫과 받는 기한(7일) 안의 늦은 몫을 한 줄씩으로 편다.
 */
import { practiceStepsLine } from "@/contracts/listeningPracticeSteps.contract";
import { KIND_LONG, roundTitle } from "./labels";
import type {
  PracticeDictationForm,
  PracticeToday,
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
      });
    for (const late of homework.late)
      if (late.items.some((i) => i.status !== "done"))
        out.push({
          key: `${homework.homeworkId}-${late.date}`,
          homework,
          date: late.date,
          late: true,
          items: late.items,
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

/** 몫이 있고 다 끝냈다 — 화면은 «오늘 숙제를 마쳤습니다.» 한 줄 */
export const portionsDone = (portions: readonly HomeworkPortion[]) =>
  portions.length > 0 &&
  portions.every((p) => p.items.every((i) => i.status === "done"));

/** 남은 몫(아직 다 안 한 날) */
export const portionLeft = (portion: HomeworkPortion) =>
  portion.items.filter((i) => i.status !== "done");
