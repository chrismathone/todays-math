/**
 * 교과서 적재기의 잠금 까닭 — «스캔 그림 — 엔진으로 다시 그리기 전» (원장님 2026-12-17).
 *
 * 스캔해 오려 온 그림(래스터)이 남은 문항은 출제에 열지 않는다. 적재기는 이 까닭을 «그림 까닭»에 넣고,
 * 그림 까닭은 잠금 까닭(`hold`)으로 · 잠금 까닭은 `direct_use_allowed = false` 로 간다
 * (`load-school-textbook.ts` — 새 적재 `--apply` 와 갱신 계획 `--refresh` 가 같은 줄을 읽는다).
 * 일반 적재(`src/lib/import/toLoadRows.ts`)도 같은 까닭으로 그 행을 잠근다(`scanHeld` 로 알린다 · 리드 2026-12-17).
 * DB CHECK `problem_raster_figure_locked` 가 같은 판정(`rasterFigure.ts`)으로 뒤를 막는다 —
 * 이 까닭이 없으면 적재가 그 CHECK 에 걸려 멈춘다(조용히 열리지 않는다).
 *
 * 풀리는 길은 하나: 도형 엔진으로 다시 그려 검수를 지난 그림으로 `figure_urls` 를 바꾼 뒤
 * (`scripts/qa/scan-redraw/apply.ts`). 그때 그림이 SVG 라 이 까닭이 사라진다.
 */
import { hasRasterFigure } from "../../problem/rasterFigure";

export const SCAN_FIGURE_HOLD = "스캔 그림 — 엔진으로 다시 그리기 전";

/** 그림 경로들에 래스터가 있으면 잠금 까닭, 없으면 null. */
export function scanFigureHoldNote(urls: readonly string[]): string | null {
  return hasRasterFigure(urls) ? SCAN_FIGURE_HOLD : null;
}
