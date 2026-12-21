/**
 * 제본소 사양 — **이 한 곳**만 고친다.
 *
 * 2026-12-21 원장님: 거래하는 제본소가 아직 없다(생기면 알려 주신다) — 사양표 없이 아래 기본값으로 짓는다.
 * 제본소 사양표가 오면 이 값들(종이 한 장 두께 · 책등 여유 · 재단 여백 · 글자 넣는 최소 두께)만 바꾼다.
 * 표지: 미색 · 백색 모조지 + 유광 코팅(2026-12-21 원장님) — 코팅 두께는 책등 여유 0.5mm 안에 든다. 화면에서 고르지 않는다.
 */
export const BINDING_SPEC = {
  /** 본문 종이 한 장(앞뒤 두 쪽)의 두께(mm) — 모조지 기준 어림값. 화면에 «대략»으로 적는다. */
  sheetThicknessMm: { 80: 0.1, 90: 0.11, 100: 0.12 },
  /** 처음 고른 종이 */
  defaultPaperGsm: 80,
  /** 책등 여유 — 표지 두 겹과 풀 자리 */
  coverAllowanceMm: 0.5,
  /** 재단 여백(도련) — 펼침 둘레에 더한다 */
  bleedMm: 3,
  /** 이보다 얇은 책등에는 글자를 넣지 않는다(띠 · 색만) */
  minSpineTextMm: 5,
  /** 이보다 얇으면 «무선 제본이 되는지 제본소에 확인» 한 줄 */
  askBinderyBelowMm: 4,
  /** 책등 글자는 접는 선에서 이만큼 안쪽까지만(미리보기의 안내선) */
  spineSafeMm: 1,
  /** 재단 뒤 판형 — A4 */
  trimWidthMm: 210,
  trimHeightMm: 297,
} as const;

export const BINDING_PAPERS = [80, 90, 100] as const;
export type BindingPaperGsm = (typeof BINDING_PAPERS)[number];
