/**
 * 교재 지면의 **엔진 그림 폭(mm)** — 라벨 글자 크기에서 정한다(원장님 2026-12-17 · `figurePrintSize.figureSvgLabelWidthMm`).
 * 라벨이 없는 그림은 그림 안 반복 단위(쌓기나무 모서리 · 모눈 칸 — `figure/figureUnitSize.ts`)가 하한 아래면 키운다(리드 2026-12-17).
 *
 * ## 왜 렌더 자원에서 주나
 *
 * 스냅숏의 엔진 SVG 는 `sourceWidthMm: null` 이다(원본 지면이 없다). 폭을 스냅숏에 넣으면 **내용 해시가 바뀐다** —
 * 옛 교재 패키지를 가져올 때 재포착 대조(`imports.ts`)가 «연결을 확인하지 못했다»가 되고, 강의 확인 그림 대조
 * (`snapshotFromProblem.ts` 의 `sourceWidthMm` 비교)가 갈린다. 폭은 내용이 아니라 **지면의 정책**이라 렌더할 때 정한다.
 *
 * 그런데 렌더러(`blocks/problem.ts`)는 그림 주소만 알고 바이트를 모른다. 그래서 **바이트를 아는 쪽**이 이 표를 한 번
 * 만들어 렌더 자원(`RenderResources.figureWidthMm`)으로 넘긴다 — 서버 PDF(`render/server.ts`) · 빠른 만들기 미리보기
 * (`quickCreatePreviewHtml.ts` — data URL) · 브라우저 미리보기(`components/textbook/browserFigureWidths.ts` — 한 번 받아 온다).
 * 셋이 **같은 함수**(`textbookSvgFigureWidthMm`)를 부른다 — 자와 지면이 갈라지지 않게(교훈 2026-08-18).
 *
 * 표를 안 준 자원은 오늘 그대로(폭 없음 → 칸 폭)다 — `textbookFigureSize.test.ts` 가 제품 자원 공급처(서버 조판 넷 · 빠른 만들기 · 두 미리보기)가 모두 표를 주는지 센다.
 */
import { figureSvgFromUrl, figureSvgLabelWidthMm } from "@/lib/figurePrintSize";

/** 루트 `<svg>` 에 제 크기(width)가 있나 — 파일 경로 그림(`/figures-svg/` · `width="70.000mm"`)은 그 크기를 따른다. */
function rootHasWidth(svg: string): boolean {
  const root = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? "";
  return /\swidth\s*=/.test(root);
}

/**
 * SVG 글 한 장의 교재 인쇄 폭(mm · 소수 둘째 자리). 엔진 그림이 아니면(제 크기가 있거나 viewBox 를 못 읽으면) `null`.
 * 상한(칸 폭)은 CSS `max-width:100%` 가 건다 — 여기는 측정값만.
 */
export function textbookSvgFigureWidthMm(svg: string): number | null {
  if (!svg.includes("<svg") || rootHasWidth(svg)) return null;
  const width = figureSvgLabelWidthMm(svg);
  return width ? Math.round(width.widthMm * 100) / 100 : null;
}

/** (assetId, SVG 글) 들 → 폭 표. 엔진 그림이 아닌 것은 표에 안 넣는다. */
export function textbookFigureWidthTable(
  entries: Iterable<readonly [string, string]>,
): Map<string, number> {
  const table = new Map<string, number>();
  for (const [assetId, svg] of entries) {
    const width = textbookSvgFigureWidthMm(svg);
    if (width !== null) table.set(assetId, width);
  }
  return table;
}

/** data URL(빠른 만들기 미리보기)에서 폭. SVG 가 아니면 null. */
export function textbookFigureWidthFromUrl(url: string): number | null {
  const svg = figureSvgFromUrl(url);
  return svg ? textbookSvgFigureWidthMm(svg) : null;
}

/**
 * 바이트를 아는 쪽(서버 조판)의 폭 함수 — 자산을 처음 물을 때 한 번 셈하고 기억한다.
 * `read` 는 자산 id → 바이트 · 형식. SVG 가 아니면 null.
 */
export function textbookFigureWidthResolver(
  read: (
    assetId: string,
  ) => { bytes: Uint8Array; mimeType: string } | undefined,
): (assetId: string) => number | null {
  const cache = new Map<string, number | null>();
  return (assetId) => {
    const known = cache.get(assetId);
    if (known !== undefined) return known;
    const resource = read(assetId);
    const width =
      resource && resource.mimeType === "image/svg+xml"
        ? textbookSvgFigureWidthMm(new TextDecoder().decode(resource.bytes))
        : null;
    cache.set(assetId, width);
    return width;
  };
}
