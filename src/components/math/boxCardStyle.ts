/**
 * 지면 〈보기〉·〈조건〉 상자의 꼴 — 수학 본문 렌더러(`MarkdownRenderer` 의 `BoxQuote`)와 오늘 영어 «문제 추출»의 〈보기〉·〈조건〉
 * 상자(`EnglishExtractBoxes`)가 같이 쓴다(원장님 2026-12-08 «보기가 제대로 구현 안됨. 수학의 보기 구현 참고»). 그리는 부품도
 * 같다(`BoxQuoteCard` · `StaticBoxQuoteCard`). 클래스는 Tailwind 가 읽도록 글자 그대로 적는다.
 */
import type { BoxColumns } from "@/lib/math/boxHeader";

export const QUOTE_CLASS =
  "my-4 border border-[#8A8A88] bg-white p-4 not-italic print:border-black";
/** 넓은 수식이 카드를 밀어내지 않게 — 정본 1040행의 오버플로 보정과 같은 취지. */
export const BOX_CARD_CLASS = `${QUOTE_CLASS} max-w-full overflow-hidden print:break-inside-avoid [&_.katex-display]:overflow-x-auto`;
/**
 * «나란히» 칸 묶음 — 테두리·배경·안쪽 여백·제목이 **없다**(원장님 2026-09-22). 칸만 선다.
 * 위아래 `my-2` 는 인쇄 높이 자(`SIDE_BY_SIDE_CHROME_PX`)가 같은 값으로 센다 — 바꾸면 거기도.
 */
export const SIDE_CARD_CLASS =
  "my-2 max-w-full overflow-hidden not-italic print:break-inside-avoid [&_.katex-display]:overflow-x-auto";

/**
 * 열 수별 격자 — Tailwind 가 읽도록 **글자 그대로** 적는다(`md:grid-cols-${n}` 로 짜면 클래스가 안 생긴다).
 * 격자 칸은 기준선 맞춤(`items-baseline`), 그림 칸만 위쪽(`has-[img]:self-start`) — 트랙 51.
 */
export const BOX_GRID_CLASS: Record<BoxColumns, string> = {
  1: "space-y-1",
  2: "grid grid-cols-1 items-baseline gap-x-6 gap-y-1 md:grid-cols-2 print:grid-cols-2",
  3: "grid grid-cols-1 items-baseline gap-x-6 gap-y-1 md:grid-cols-3 print:grid-cols-3",
  4: "grid grid-cols-1 items-baseline gap-x-6 gap-y-1 md:grid-cols-4 print:grid-cols-4",
};

/** 상자 안 칸 하나 */
export const BOX_ITEM_CLASS =
  "min-w-0 break-words text-left font-normal has-[img]:self-start [&>p]:my-0";

/**
 * 지면에 찍히는 라벨 — 괄호는 **홑화살괄호**다(D-108, 2026-08-25).
 *
 * 본문 규약은 여전히 ASCII `<보기>` 이고(파서·DB·`BOX_HEADER_RE` 전부 그대로),
 * **지면에 그리는 순간에만** 바꾼다. ASCII `<>` 를 그대로 찍으면 태그처럼 읽히고,
 * 실제로 이 저장소에서 `<나열1>` 이 날문자로 지면에 나간 사고가 있었다.
 */
export const boxCardLabel = (label: string) => `〈${label}〉`;
