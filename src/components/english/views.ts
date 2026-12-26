/**
 * 오늘의 영어 — 뷰의 id (D-148 · 25 §1.2). 셸(`UnifiedWorkspace`)과 뷰 뿌리(`EnglishStudio`)가 같이 쓴다.
 * React 를 모르는 작은 모듈이라 셸이 정적으로 불러도 영어 화면 묶음이 같이 실리지 않는다.
 * 홈(`english` — «오늘 수업»)과 «학교별 내신 대비»(`english-prep`)는 둘 다 english-school 권한이다.
 */
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
export const ENGLISH_VIEWS = [
  "english",
  "english-prep",
  "english-maker",
  "english-library",
  "english-questions",
  "english-studio",
  "english-exam-analysis",
] as const;
export type EnglishView = (typeof ENGLISH_VIEWS)[number];
/**
 * 영어 패널(`EnglishStudio`)이 그리지 않는 뷰.
 * 홈(`english`)은 수학 홈과 같은 화면이라 셸이 바로 세운다(`EnglishToday`, 2026-12-26).
 * «문제 추출»(`english-studio`, 2026-12-07)은 수학 작업실(`StudioView`)의
 * 영어판이 그린다 — 원장님 «수학하고 같은 디자인하면되잖아». 메뉴 값은 수학 «문제 추출»과 같은 `studio` 다.
 * «기출분석»(`english-exam-analysis`, 2026-12-08)은 수학 «기출분석» 화면의 영어판(`exam-analysis/EnglishExamAnalysisView`)이
 * 그린다 — 메뉴 값은 수학과 같은 `examAnalysis` 다(새 메뉴 키 없음).
 */
const OUTSIDE_PANEL = [
  "english",
  "english-studio",
  "english-exam-analysis",
] as const;
export type EnglishPanelView = Exclude<
  EnglishView,
  (typeof OUTSIDE_PANEL)[number]
>;

export const isEnglishView = (value: string): value is EnglishView =>
  (ENGLISH_VIEWS as readonly string[]).includes(value);
export const isEnglishPanelView = (value: string): value is EnglishPanelView =>
  isEnglishView(value) && !(OUTSIDE_PANEL as readonly string[]).includes(value);

export const englishViewMenu = (view: EnglishView): WorkspaceMenu =>
  view === "english" || view === "english-prep"
    ? "english-school"
    : view === "english-questions"
      ? "english-library"
      : view === "english-studio"
        ? "studio"
        : view === "english-exam-analysis"
          ? "examAnalysis"
          : view;

/** 홈에서 지문 · 듣기 과제 화면을 여는 말 — 그 과제 하나, 또는 «과제 내기». 없으면 과제 목록이다. */
export type TaskOpen = { taskId: string } | { form: true };
/** 셸이 과제 화면에 넘기는 요청 — `version` 이 바뀔 때마다 한 번 */
export type TaskOpenRequest = { open?: TaskOpen; version: number };

/** 셸 알림 줄 — `role="status"` / `"alert"` (토스트 없음). 기본은 status */
export type EnglishNotice = (
  message: string,
  tone?: "status" | "alert",
) => void;
