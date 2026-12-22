/**
 * 듣기평가 연습 — 과제 만들기 요청(교사만). `POST /api/english/listening/practice/homeworks`.
 *
 * 🔴 `listeningPracticeHttp.contract` 와 따로 두는 까닭: 그 계약은 학생 화면도 읽는데, 담은 문항의 계약(`englishItem.contract`)은 교사의
 *    영어 문항 계약(`english.contract`)을 끌고 온다 — 학생 화면이 교사 계약에 닿지 않는다는 울타리(`englishFence.test.ts`)를 지킨다.
 */
import { z } from "zod";
import { englishPickedItemsSchema } from "./englishItem.contract";
import {
  listeningPracticeHomeworkSettingsSchema,
  practiceUuidSchema,
} from "./listeningPracticeHttp.contract";
import {
  practiceFlowStepsSchema,
  practiceHomeworkModeSchema,
} from "./listeningPracticeSteps.contract";

export const practiceHomeworkCreateSchema = z
  .strictObject({
    /**
     * 멱등 열쇠 — 화면이 숙제 만들기 창을 열 때 하나 짓는다. 같은 교사가 같은 열쇠 · 같은 내용으로 두 번 보내면 처음 것 하나.
     * 같은 열쇠에 **다른 내용**(반 · 학생 · 설정)이면 409 `IDEMPOTENCY_CONFLICT`(교사 화면 2차 검토 2S1) — 앞 요청이 이미
     * 들어갔다는 뜻이라 화면은 숙제 목록을 다시 읽는다. 학생 차례 · 겹침 · id 대소문자, 요일 · 유형 모드 학년의 차례, 서버가 채우는 기본값은 내용이 아니다(7차 검토 S23).
     */
    requestId: practiceUuidSchema,
    classIds: z.array(practiceUuidSchema).max(30).default([]),
    studentIds: z.array(practiceUuidSchema).max(300).default([]),
    settings: listeningPracticeHomeworkSettingsSchema,
    /**
     * 문제풀이 단계(원장님 2026-12-22) — 낼 때의 구성을 과제에 얼린다. 🔴 `settings` 안에 넣지 않는다: 그 계약은 `strictObject` 라
     * 이 칸을 모르는 판이 그 과제를 읽다 깨진다. 안 주면 단계 구성이 없는 과제(지금 기본 흐름). 주면 서버가 `settings` 의 받아쓰기 ·
     * 다시 듣기 칸을 이 구성에서 다시 뽑아 적는다(`settingsForSteps`).
     */
    steps: practiceFlowStepsSchema.optional(),
    /**
     * 푸는 방식(원장님 2026-12-22) — 안 주면 한 문항씩. 단계(`steps`)와 같은 까닭으로 `settings` 밖에 둔다. `exam` 이면 하루 몫을 시험처럼
     * 이어 듣고 끝에 채점한다(단계는 끝난 뒤 «틀린 문항 연습하기»에 쓴다).
     */
    mode: practiceHomeworkModeSchema.optional(),
    /**
     * 직접 고른 문항(원장님 2026-12-22 «회차로는 전 듣기문항을 표현하기 어려울듯») — 배열의 차례가 푸는 차례다 · 담은 때의 세트 판까지
     * 얼린다. 주면 `settings` 의 범위(`start` · `kind` · `afterRounds`)는 쓰지 않는다 — 서버가 첫 문항의 회차로 다시 적는다
     * (`settingsForPicked`). 단계(`steps`)와 같은 까닭으로 `settings` 밖에 둔다. 안 주면 지금처럼 범위로 고른다.
     */
    pickedItems: englishPickedItemsSchema.optional(),
  })
  .refine((v) => v.classIds.length + v.studentIds.length > 0, {
    message: "반이나 학생을 하나 이상 고르세요.",
  });
