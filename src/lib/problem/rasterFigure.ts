/**
 * **스캔(래스터) 그림 주소**인가 — 출제 열림을 막는 DB 규칙과 같은 한 벌(원장님 2026-12-17 «DB 규칙으로 막기»).
 *
 * 스캔해 오려 온 그림(`/figures/…png` · `.jpg` …)이 남은 문항은 출제에 열지 않는다. 도형 엔진으로 다시 그려
 * `/figures-svg/…svg` 로 바꾼 문항만 연다(`scripts/qa/scan-redraw/apply.ts`). 그 규칙을 세 곳이 같은 글로 읽는다:
 *   · DB CHECK `problem_raster_figure_locked`(마이그레이션 `20261217180000_problem_raster_figure_locked`)
 *   · 적재기의 잠금 까닭(`scanFigureHold.ts` → `load-school-textbook.ts`)
 *   · 운영 탐침(`scripts/qa/scan-redraw/probe-raster-open.ts` · `census.ts` 한 줄)
 * 정규식을 고치면 `problemRasterFigureLock.test.ts` 가 마이그레이션의 글과 견준다 — 두 벌이 되면 운다.
 *
 * ## 무엇이 래스터인가
 * - 경로의 확장자가 png · jpg · jpeg · gif · webp · avif · bmp(대소문자 무관 · 뒤의 `?…` `#…` 과 끝 빈칸은 본다 —
 *   `"/figures/a.png "` 도 래스터다. `\s*$` 에서 JS 는 NBSP(U+00A0)도 끝 빈칸으로 보지만 Postgres 에서는 로캘에 따라 다르다).
 *   공용 그림 저장소가 받는 래스터 꼴(`src/lib/sharedFigureAssets.ts` 의 MIME 표)에 bmp 를 더했다.
 * - `data:image/png` · `jpeg` … 주소. 오늘 운영에는 0 이지만 «주소만 다른 같은 스캔»이 새지 않게 넣었다.
 * - `data:image/svg+xml` 은 **아니다** — 작업실이 다시 그린 도형이 이 꼴로 `figure_urls` 에 실린다
 *   (`figurePrintSize.ts` `figureSvgFromUrl`). 그 SVG 안에 에셋 PNG 가 base64 로 들어 있어도(Codex 그림 ·
 *   `figure_assets.py`) 그것은 엔진 그림이다. 그래서 «어디든 png 가 보이면»이 아니라 «주소의 꼴»로 가른다.
 *
 * ## 정규식을 이렇게 쓴 까닭
 * - 점은 `[.]` 로 쓴다 — JS 문자열 · SQL 글 · 정규식 세 층에서 역빗금이 다르게 읽히는 일을 줄인다. 역빗금은 끝 빈칸의 `\s`
 *   하나뿐이다 — SQL 표준 문자열(`'…'`, standard_conforming_strings)에서는 글자 그대로 정규식에 간다.
 * - Postgres 는 배열 원소마다 묻지 못하므로(CHECK 안에 하위 질의를 못 쓴다) 원소를 줄바꿈으로 이어 붙이고
 *   `(?n)`(줄 단위 모드)로 `^` `$` 를 원소의 처음 · 끝에 맞춘다. 줄 단위 모드에서 `[^?#]` 는 줄바꿈을 넘지 않는다.
 *   따라서 주소 원소 안에 줄바꿈이 있으면 Postgres 는 그 자리에서도 처음 · 끝을 찾지만 JS 는 원소 전체에 한 번 맞춘다.
 */

/** 규칙의 이름 — DB 제약 이름이자 거절 사유에 찍히는 낱말. */
export const RASTER_FIGURE_CONSTRAINT = "problem_raster_figure_locked";

/** 원소 하나에 대는 정규식(대소문자 무관으로 쓴다). DB 와 JS 가 이 글 그대로를 쓴다. */
export const RASTER_FIGURE_URL_PATTERN =
  "^(data:image/(png|jpe?g|gif|webp|avif|bmp)[;,]|(?!data:)[^?#]*[.](png|jpe?g|gif|webp|avif|bmp)([?#].*)?\\s*$)";

const RASTER_RE = new RegExp(RASTER_FIGURE_URL_PATTERN, "i");

/** 이 주소가 스캔(래스터) 그림인가. */
export function isRasterFigureUrl(url: string): boolean {
  return RASTER_RE.test(url);
}

/** 그림 주소들 가운데 래스터가 한 장이라도 있나. */
export function hasRasterFigure(urls: readonly string[]): boolean {
  return urls.some(isRasterFigureUrl);
}

/**
 * SQL 술어 — 그 배열에 래스터 주소가 한 장이라도 있나(빈 배열은 거짓).
 * `column` 은 열 이름이나 식(`p.figure_urls` · `$1::text[]`) — 사용자 입력을 넣지 않는다.
 */
export function rasterFigureSql(column: string): string {
  return `(array_to_string(${column}, E'\\n') ~* '(?n)${RASTER_FIGURE_URL_PATTERN}')`;
}
