/**
 * 오늘 영어 «문제 추출» 시험용 합성 쪽 그림 — 회색 배열(0 = 검정, 255 = 흰)에 글줄 · 선 · 상자를 그린다.
 * 실제 시험지 그림(영진고 스캔)은 저장소에 넣지 않는다 — 시험은 이 합성 그림으로만 잰다.
 *
 * 글줄은 «낱말» 덩어리(높이 h · 폭 30 · 틈 8)를 줄마다 어긋나게 늘어놓는다 — 실제 글처럼 낱말 틈이 줄끼리 맞지 않아야
 * 한 단 지면에 가짜 세로 홈이 생기지 않는다.
 */
export interface SyntheticPage {
  W: number;
  H: number;
  grey: Uint8Array;
}

export function blankPage(W: number, H: number): SyntheticPage {
  return { W, H, grey: new Uint8Array(W * H).fill(255) };
}

export function fillRect(
  page: SyntheticPage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  value = 0,
) {
  for (let y = Math.max(0, y0); y < Math.min(page.H, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(page.W, x1); x++)
      page.grey[y * page.W + x] = value;
}

/** 글줄 하나 — [x0, x1) 안에 낱말 덩어리를 [y, y + h) 높이로 */
export function textLine(
  page: SyntheticPage,
  x0: number,
  x1: number,
  y: number,
  h = 18,
  shift = 0,
) {
  for (let x = x0 - (shift % 38); x < x1; x += 38)
    fillRect(page, Math.max(x0, x), y, Math.min(x1, x + 30), y + h, 20);
}

/** 세로선 — 가운데 줄 · 테두리 */
export function verticalLine(
  page: SyntheticPage,
  x: number,
  y0: number,
  y1: number,
  value = 0,
  thick = 2,
) {
  fillRect(page, x, y0, x + thick, y1, value);
}

/** 상자 테두리(속은 비움) */
export function frame(
  page: SyntheticPage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thick = 2,
) {
  fillRect(page, x0, y0, x1, y0 + thick);
  fillRect(page, x0, y1 - thick, x1, y1);
  fillRect(page, x0, y0, x0 + thick, y1);
  fillRect(page, x1 - thick, y0, x1, y1);
}

/**
 * 두 단 시험지 — 쪽 800×1100, 가운데 x = 400 에 흐린 줄(회색 180), 단마다 글줄 `rows` 개(y = 100 + 36k, 높이 18).
 * 왼쪽 단 글은 x 60~380, 오른쪽 단 글은 420~740.
 */
export const TWO_COLUMN = {
  W: 800,
  H: 1100,
  rule: 400,
  left: [60, 380] as const,
  right: [420, 740] as const,
  top: 100,
  pitch: 36,
  height: 18,
};
export function twoColumnPage(
  rows: { left: number[]; right: number[] } = {
    left: range(20),
    right: range(20),
  },
): SyntheticPage {
  const t = TWO_COLUMN;
  const page = blankPage(t.W, t.H);
  verticalLine(page, t.rule, 40, t.H - 40, 180);
  for (const k of rows.left)
    textLine(page, t.left[0], t.left[1], t.top + k * t.pitch, t.height, k * 13);
  for (const k of rows.right)
    textLine(
      page,
      t.right[0],
      t.right[1],
      t.top + k * t.pitch,
      t.height,
      k * 13,
    );
  return page;
}

export const range = (n: number, from = 0) =>
  Array.from({ length: n }, (_, k) => from + k);

/** 회색 배열 → PNG(라우트 · 번호표 시험용) */
export async function pagePng(page: SyntheticPage): Promise<Buffer> {
  const sharp = (await import("sharp")).default;
  return sharp(Buffer.from(page.grey), {
    raw: { width: page.W, height: page.H, channels: 1 },
  })
    .png()
    .toBuffer();
}
