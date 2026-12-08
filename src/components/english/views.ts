/**
 * 오늘의 영어 — 뷰 셋의 id (D-148 · 25 §1.2). 셸(`UnifiedWorkspace`)과 뷰 뿌리(`EnglishStudio`)가 같이 쓴다.
 * React 를 모르는 작은 모듈이라 셸이 정적으로 불러도 영어 화면 묶음이 같이 실리지 않는다.
 * 학교 뷰의 기존 주소 english는 english-school 권한으로 연결한다.
 */
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
export const ENGLISH_VIEWS = [
  "english",
  "english-maker",
  "english-library",
  "english-questions",
  "english-studio",
  "english-exam-analysis",
] as const;
export type EnglishView = (typeof ENGLISH_VIEWS)[number];
/**
 * 영어 패널(`EnglishStudio`)이 그리는 뷰. «문제 추출»(`english-studio`, 2026-12-07)은 수학 작업실(`StudioView`)의
 * 영어판이 그린다 — 원장님 «수학하고 같은 디자인하면되잖아». 메뉴 값은 수학 «문제 추출»과 같은 `studio` 다.
 * «기출분석»(`english-exam-analysis`, 2026-12-08)은 수학 «기출분석» 화면의 영어판(`exam-analysis/EnglishExamAnalysisView`)이
 * 그린다 — 메뉴 값은 수학과 같은 `examAnalysis` 다(새 메뉴 키 없음).
 */
export type EnglishPanelView = Exclude<
  EnglishView,
  "english-studio" | "english-exam-analysis"
>;

export const isEnglishView = (value: string): value is EnglishView =>
  (ENGLISH_VIEWS as readonly string[]).includes(value);
export const isEnglishPanelView = (value: string): value is EnglishPanelView =>
  isEnglishView(value) &&
  value !== "english-studio" &&
  value !== "english-exam-analysis";

export const englishViewMenu = (view: EnglishView): WorkspaceMenu =>
  view === "english"
    ? "english-school"
    : view === "english-questions"
      ? "english-library"
      : view === "english-studio"
        ? "studio"
        : view === "english-exam-analysis"
          ? "examAnalysis"
          : view;

/** 셸 알림 줄 — `role="status"` / `"alert"` (토스트 없음). 기본은 status */
export type EnglishNotice = (
  message: string,
  tone?: "status" | "alert",
) => void;
