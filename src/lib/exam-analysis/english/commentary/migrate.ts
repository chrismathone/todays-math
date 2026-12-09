/**
 * 재분석 이관 — 재분석은 새 분석 행을 만들고 옛 분석 행을 지운다(연쇄로 총평 행도 지워진다 · 한 트랜잭션).
 * 직전 영어 총평지(`v3.ts` 표지가 있는 행)를 새 분석으로 옮겨 붙여, 재분석 한 번에 총평지를 잃지 않게 한다.
 * 옮긴 총평지의 입력 서명은 옛 분석 기준이라 새 분석과 달라 «이전 근거» 알림이 뜬다.
 * 표지가 없는 행(수학 꼴 · 손상)은 옮기지 않는다.
 * 클라이언트 안전(순수 함수).
 */
import { readEnglishV3Commentary } from "./v3";

export function migrateEnglishCommentaryForReanalysis(
  previousResult: unknown,
  fromAnalysisId: string,
  at: Date = new Date(),
): Record<string, unknown> | null {
  const sheet = readEnglishV3Commentary(previousResult);
  if (!sheet) return null;
  return {
    ...sheet,
    migratedFrom: { analysisId: fromAnalysisId, at: at.toISOString() },
  };
}
