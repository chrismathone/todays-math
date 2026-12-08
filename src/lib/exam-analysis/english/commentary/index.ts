/**
 * 영어 총평 — **클라이언트 안전** 진입점 (DB·AI 전송 import 없음).
 * 서버 전용: `./store.server`(표 `mathlab_exam_analysis_extension` 저장 · 잠금). 생성(`./generate`) · 실행(`./service`)은
 * 게이트웨이 · 저장소를 주입받아 돈다(라우트가 공용 Claude 전송과 운영 저장소를 꽂는다).
 */
export * from "./schema";
export {
  buildEnglishCommentaryContext,
  checkEnglishCommentaryReadiness,
  englishSourceStatus,
  representativeCap,
  SMALL_EXAM_MAX_QUESTIONS,
  MAX_REPRESENTATIVE_CANDIDATES,
  MAX_ACTIONS,
  type EnglishCommentaryInput,
  type EnglishCommentaryReadiness,
} from "./context";
export { englishCommentarySignature, stableStringify } from "./signature";
export {
  validateEnglishCommentaryReport,
  FIELD_LENGTHS,
  TOTAL_LENGTH,
} from "./validate";
export { migrateEnglishCommentaryForReanalysis } from "./migrate";
export { englishCommentaryListState } from "./listState";
