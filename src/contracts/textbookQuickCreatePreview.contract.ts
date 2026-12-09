import { z } from "zod";
import { textbookExchangeSchema } from "./textbookExchange.contract";

/**
 * 교재 만들기 «구성 확인»의 크게 보기 — 범위의 첫 소단원 하나를 조판 없이 마른 실행으로 조립한 것.
 *
 * DB 는 읽기만 한다(문항 · 단원). 교재 · 판본 · 영수증 · 자산 어느 것도 쓰지 않는다. 유료 AI 호출은 없다.
 * 화면은 이 교환 형식을 발행과 같은 렌더러(`createTextbookRenderModel` · `renderBlockHtml`)로 그린다.
 * 쪽 나눔은 하지 않는다 — 쪽은 조판 때 정해진다.
 */
export const quickCreatePreviewSchema = z.strictObject({
  lesson: z.strictObject({
    unitTitle: z.string().min(1).max(200),
    sectionTitle: z.string().min(1).max(200),
  }),
  exchange: textbookExchangeSchema,
  /** 자산 id → 화면이 그릴 주소. 번들 그림은 공개 경로, 문항 그림은 data: 주소. */
  assetUrls: z.record(
    z.string().min(1).max(160),
    z.string().min(1).max(8_000_000),
  ),
  /** 고른 형태의 새 원고로 그렸는가. 아니면 지금 원고로 그리고 화면이 «새 원고 준비 중»을 단다. */
  conceptFormatReady: z.boolean(),
  warnings: z.array(z.string().min(1).max(2000)).max(1000),
});
export type QuickCreatePreview = z.infer<typeof quickCreatePreviewSchema>;
