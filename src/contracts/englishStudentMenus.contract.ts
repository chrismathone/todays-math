/**
 * 영어 과제를 낼 때 — 학생 화면에 영어 메뉴가 열려 있나(원장님 2026-12-24 «안내도 추가하고»).
 *
 * 과제를 받아도 학생의 영어 메뉴(`english-listening` — 듣기와 지문이 같이 쓴다)가 닫혀 있으면 학생 화면에 아무것도 보이지 않는다.
 * 과제 내기 화면 둘(지문 · 듣기)이 닫힌 학생을 알리고, 메뉴를 여는 권한이 있는 계정이면 그 자리에서 연다.
 */
import { z } from "zod";

import { uuidSchema } from "./common.contract";

export const ENGLISH_STUDENT_MENUS_PATH = "/api/english/student-menus";
/** 한 요청에 여는 학생 수 — 학생마다 권한을 다시 확인하고 기록을 남긴다. 더 많으면 화면이 나눠 보낸다 */
export const ENGLISH_MENU_OPEN_MAX = 10;

export const englishStudentMenusSchema = z.strictObject({
  /** 보는 교사가 볼 수 있는 학생 가운데 영어 메뉴가 열린 학생 */
  open: z.array(uuidSchema),
  /** 이 계정이 학생의 메뉴를 열 수 있나 — 지점 원장 · 관리자와 최고관리자 */
  canOpen: z.boolean(),
});
export type EnglishStudentMenus = z.infer<typeof englishStudentMenusSchema>;

export const englishMenuOpenRequestSchema = z.strictObject({
  studentIds: z.array(uuidSchema).min(1).max(ENGLISH_MENU_OPEN_MAX),
});
export const englishMenuOpenResultSchema = z.strictObject({
  /** 이제 열려 있는 학생 — 보낸 학생 가운데 여기에 없으면 열지 못했다(권한 밖) */
  opened: z.array(uuidSchema),
});
