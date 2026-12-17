import { EDITORIAL_STAGES, type EditorialStage } from "../editorial";
import { lectureQrSvg } from "@/lib/learn/lectureQrGraphic";
import { escapeHtml as esc } from "../markdown";

export interface RenderResources {
  assetUrl: (assetId: string) => string;
  qrDataUrl: (qrTargetId: string, url: string) => string;
  /** Bundled original v15 art; the PDF renderer supplies embedded data URLs. */
  editorialAssetUrl?: (name: string) => string;
  /**
   * 엔진 SVG 그림의 교재 인쇄 폭(mm) — 라벨 글자 크기에서 정한 값(`render/figureWidth.ts`). 그림 바이트를 아는 쪽이 준다.
   * 표에 없거나(엔진 그림이 아님) 이 함수가 없으면 오늘 그대로(폭 없음). 스냅숏의 `sourceWidthMm` 이 있으면 그것이 먼저다.
   */
  figureWidthMm?: (assetId: string) => number | null;
  /**
   * 객관식 그림 자리를 판단할 글 폭(mm) — 판이 준다(칸 판은 81). 없으면 옛 판 꼴(문항 QR 열이 있으면 54)로 판단한다
   * (`figurePlacement.ts` `textbookFigureTextWidthMm`).
   */
  figureTextWidthMm?: number;
}
export const attrUrl = (url: string) => {
  if (
    !/^(?:data:image\/(?:png|jpeg|webp|svg\+xml);base64,|https:\/\/textbook\.invalid\/|\/(?!\/))/.test(
      url,
    )
  )
    throw new Error("지면에는 고정 로컬 자산 URL만 허용합니다.");
  return esc(url);
};
export const editorialImage = (
  resources: RenderResources,
  name: string,
  alt: string,
) =>
  `<img data-textbook-editorial-image src="${attrUrl(resources.editorialAssetUrl?.(name) ?? `/textbook/editorial/${name}`)}" alt="${esc(alt)}">`;
export const progressHtml = (
  stage: EditorialStage,
  steps?: readonly { activity: string; label: string }[],
  activity?: string,
  activeTab?: number,
) => {
  if (steps)
    return steps.length === 0
      ? ""
      : `<nav class="tb-progress" aria-label="학습 단계">${steps.map((step) => `<span${step.activity === activity || step.activity === stage ? ' class="tb-progress-active" aria-current="step"' : ""}>${esc(step.label)}</span>`).join("")}</nav>`;
  const active = activeTab ?? EDITORIAL_STAGES[stage].tab;
  return active < 0
    ? ""
    : `<nav class="tb-progress" aria-label="학습 단계">${["개념 이해", "개념 정리", "기본 확인", "유형 연습", "설명·적용", "다시 꺼내기"].map((label, i) => `<span${i === active ? ' class="tb-progress-active" aria-current="step"' : ""}>${label}</span>`).join("")}</nav>`;
};
export const imageHtml = (
  resources: RenderResources,
  id: string,
  alt: string,
  width?: number,
  portraitAtlas = false,
) =>
  `<img data-textbook-image${portraitAtlas ? " data-textbook-portrait-atlas" : ""} src="${attrUrl(resources.assetUrl(id))}" alt="${esc(alt)}"${width ? ` style="width:${width}mm;max-width:100%"` : ""}>`;
export const qrHtml = (
  resources: RenderResources,
  id: string,
  url: string,
  lecture?: string,
  kind?: "lesson",
) =>
  kind === "lesson"
    ? `<figure class="tb-qr tb-lesson-qr" data-lecture-qr-url="${esc(url)}">${lectureQrSvg(url)}<figcaption>${esc(lecture ?? "강의 보기")}</figcaption></figure>`
    : `<figure class="tb-qr" data-qr-id="${esc(id)}" data-qr-url="${esc(url)}"><img src="${attrUrl(resources.qrDataUrl(id, url))}" alt="${lecture ? esc(lecture) : "해설 QR"}">${lecture ? "" : "<figcaption>해설 보기</figcaption>"}</figure>`;
