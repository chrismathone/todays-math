/**
 * 사진 위 빨간 글(말)의 모양 — 자리를 고르는 쪽(penPlace.ts, 채점 때 서버)과 그리는 쪽(ScanPhotoInk, 화면)이
 * 같은 함수로 같은 답을 낸다. 둘이 따로 어림하면 한쪽은 한 줄, 다른 쪽은 두 줄이 된다.
 *
 * 2026-12-05 원장님 «서지원 10번 보면 첨삭과 밑줄이 겹치는데 해결할 것 · 앞으로도 이런 일 없게»:
 * 말이 두 줄이 되면 윗줄을 «위로» 쌓았다 — 바로 위는 밑줄 친 학생 글줄이다. 게다가 폭 어림이 실제
 * Gaegu 보다 12% 넓어 한 줄에 드는 말까지 두 줄로 접혔다. 그래서
 *   ⑴ 폭은 Gaegu Bold 를 Chromium 에서 잰 값으로 센다
 *   ⑵ 말은 위로 자라지 않는다 — 둘째 줄은 다음 인쇄 줄 위(아래로), 그 줄이 비어 있을 때만
 *   ⑶ 그 밖에는 글자를 줄여 한 줄로 쓴다
 *   ⑷ 그리기 전에 밑줄 · 번호 · 다른 말과 겹치는지 보고, 겹치면 한 줄로 물러난다.
 */

/** 말 앞 번호 원이 차지하는 폭(mm) */
export const SCAN_SAY_BADGE_MM = 6.2;
/** 사진 위 손글씨가 읽히는 가장 작은 글자(mm) — 이보다 작아지면 두 줄을 먼저 본다 */
export const SCAN_SAY_MIN_MM = 5;
/** 둘째 줄은 다음 인쇄 줄 위 — 지면 CSS 의 줄 간격 */
export const SCAN_SAY_LEAD_MM = 7.94;
/** 둘째 줄의 글자 밑선이 칸 아래 끝을 넘어도 되는 만큼(마지막 인쇄 줄은 칸 끝에서 2mm 아래까지 선다) */
const BOX_SLACK_MM = 2.5;

/**
 * Gaegu Bold 의 글자 폭(글자 크기의 1/100) — `public/fonts/Gaegu-Bold.woff2` 를 Chromium canvas 로 잰 값을 올림했다.
 * U+0020 ~ U+007E 차례.
 */
const ASCII = [
  42, 45, 44, 74, 67, 77, 76, 32, 44, 44, 56, 62, 35, 62, 35, 46, 58, 43, 53,
  54, 56, 50, 49, 48, 55, 52, 35, 35, 45, 62, 45, 55, 77, 54, 58, 55, 58, 50,
  50, 63, 63, 39, 39, 54, 45, 72, 61, 57, 49, 59, 52, 52, 49, 58, 55, 76, 56,
  49, 52, 52, 46, 52, 59, 32, 34, 47, 47, 43, 48, 48, 36, 51, 49, 31, 31, 43,
  31, 73, 48, 43, 47, 47, 39, 40, 35, 49, 46, 65, 47, 48, 40, 42, 39, 42, 80,
];
/** Gaegu 에 든 한글 음절은 KS X 1001 의 2,350자와 같은 집합이다(2026-12-05 전수 대조 — 어긋남 0). 폭 0.82 */
const GAEGU_HANGUL = 0.82;
/** 그 밖의 음절은 기기의 대체 글꼴로 그려진다 — 넉넉히 */
const FALLBACK_HANGUL = 0.95;
let ksHangul: Set<string> | null | undefined;
function inGaegu(ch: string) {
  if (ksHangul === undefined) {
    try {
      const decoder = new TextDecoder("euc-kr");
      const set = new Set<string>();
      for (let lead = 0xb0; lead <= 0xc8; lead++)
        for (let trail = 0xa1; trail <= 0xfe; trail++)
          set.add(decoder.decode(new Uint8Array([lead, trail])));
      ksHangul = set;
    } catch {
      ksHangul = null; // 디코더가 없으면 전부 넉넉한 폭으로
    }
  }
  return ksHangul?.has(ch) ?? false;
}

function em(ch: string) {
  const code = ch.codePointAt(0)!;
  if (code >= 0x20 && code <= 0x7e) return ASCII[code - 0x20] / 100;
  if (code >= 0xac00 && code <= 0xd7a3)
    return inGaegu(ch) ? GAEGU_HANGUL : FALLBACK_HANGUL;
  if (code >= 0x3131 && code <= 0x318e) return 0.87; // 자모
  if (code >= 0x2018 && code <= 0x201f) return 0.82; // 굽은 따옴표(Gaegu)
  if (code >= 0xff01 && code <= 0xff5e) return 0.86; // 전각 기호
  if (
    (code >= 0x2190 && code <= 0x21ff) || // 화살표
    code === 0x2026 ||
    (code >= 0x2e80 && code <= 0x9fff) ||
    (code >= 0xf900 && code <= 0xfaff)
  )
    return 1;
  return 0.75; // · × ÷ π √ … — 대체 글꼴에서 잰 것 가운데 가장 넓은 쪽
}

/** 말 한 줄의 폭(mm) */
export function scanSayWidth(text: string, size: number) {
  let total = 0;
  for (const ch of text) total += em(ch);
  return total * size;
}

const floor10 = (n: number) => Math.floor(n * 10 + 1e-9) / 10;

/** 낱말 단위로 폭 안에서 줄을 나눈다(낱말이 폭보다 길면 글자로 자른다). 낱말은 잃지 않는다. */
export function wrapScanSay(text: string, width: number, size: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const next = line ? `${line} ${word}` : word;
    if (scanSayWidth(next, size) <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (scanSayWidth(line + ch, size) > width && line) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 두 줄로 고르게 — 둘째 줄에 «보세요.» 하나만 남지 않게, 두 줄이 되는 가장 좁은 폭으로 나눈다. */
function twoLines(text: string, width: number, size: number) {
  const greedy = wrapScanSay(text, width, size);
  if (greedy.length !== 2) return greedy.length < 2 ? greedy : null;
  let best = greedy;
  for (let w = width - 1; w > width / 2; w -= 1) {
    const lines = wrapScanSay(text, w, size);
    if (lines.length !== 2) break;
    best = lines;
  }
  return best;
}

export type ScanSaySpot = { width: number; size: number };
export type ScanSayLayout = { size: number; lines: string[] };

/**
 * 한 자리에 말을 쓰는 모양. `room` 은 그 아래 다음 인쇄 줄까지 비어 있는가(2) 아닌가(1).
 * ⑴ 한 줄이 `SCAN_SAY_MIN_MM`(자리가 그보다 작게 정했으면 그 크기) 이상으로 들면 한 줄
 * ⑵ 아래가 비었으면 두 줄 — 둘째 줄은 `SCAN_SAY_LEAD_MM` 아래(위로는 쌓지 않는다)
 * ⑶ 아니면 한 줄로 줄인다.
 * 자리의 `size` 가 `SCAN_SAY_MIN_MM` 보다 작으면 자리를 고른 쪽이 «한 줄로 줄여라»고 정한 것이다 — 두 줄로 가지 않는다.
 */
export function layoutScanSay(
  text: string,
  spot: ScanSaySpot,
  room: 1 | 2 = 1,
): ScanSayLayout {
  const width = spot.width - SCAN_SAY_BADGE_MM;
  const one = floor10(Math.min(spot.size, width / scanSayWidth(text, 1)));
  if (
    room === 1 ||
    spot.size < SCAN_SAY_MIN_MM ||
    one >= Math.min(spot.size, SCAN_SAY_MIN_MM)
  )
    return { size: one, lines: [text] };
  for (let size = floor10(spot.size); size >= 3; size = floor10(size - 0.1)) {
    const lines = twoLines(text, width, size);
    if (lines) return { size, lines };
  }
  return { size: one, lines: [text] };
}

/** 자리를 고른 쪽이 «한 줄로 줄여라»를 자리에 적는 크기 — 그리는 쪽이 같은 크기에서 한 줄로 쓴다. */
export function scanSayOneLineSize(text: string, spot: ScanSaySpot) {
  return Math.max(3, layoutScanSay(text, spot, 1).size);
}

/** 사진 위에 이미 그린 것 — 점들(mm)과 그 둘레 여유(mm) */
export type ScanInkShape = {
  points: readonly { x: number; y: number }[];
  pad: number;
};
export const scanUnderlineShape = (u: {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}): ScanInkShape => ({
  points: [
    { x: u.x0, y: u.y0 },
    { x: u.x1, y: u.y1 },
  ],
  pad: 1.3, // 물결 높이 0.7 + 획
});
export const scanBadgeShape = (b: { x: number; y: number }): ScanInkShape => ({
  points: [b],
  pad: 3.1, // 원 2.9 + 흰 테두리
});

type Placed = {
  x: number;
  baseline: number;
  slope: number;
  layout: ScanSayLayout;
};
/** 말 덩이가 차지하는 자리 — 말의 틀(기울기째)에서 u 는 줄 방향, v 는 아래쪽 */
function extent({ layout }: Placed) {
  const { size, lines } = layout;
  const widest = Math.max(...lines.map((l) => scanSayWidth(l, size)));
  return {
    u0: 0,
    u1: SCAN_SAY_BADGE_MM + widest + 0.8,
    v0: Math.min(-0.86 * size, -0.34 * size - 2.7),
    v1: (lines.length - 1) * SCAN_SAY_LEAD_MM + 0.2 * size + 0.3,
  };
}
function frame(at: Placed) {
  const angle = Math.atan(at.slope);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    to: (p: { x: number; y: number }) => {
      const dx = p.x - at.x;
      const dy = p.y - at.baseline;
      return { u: dx * cos + dy * sin, v: -dx * sin + dy * cos };
    },
    from: (u: number, v: number) => ({
      x: at.x + u * cos - v * sin,
      y: at.baseline + u * sin + v * cos,
    }),
  };
}
function hits(at: Placed, shape: ScanInkShape) {
  const box = extent(at);
  const pts = shape.points.map(frame(at).to);
  const u0 = Math.min(...pts.map((p) => p.u)) - shape.pad;
  const u1 = Math.max(...pts.map((p) => p.u)) + shape.pad;
  const v0 = Math.min(...pts.map((p) => p.v)) - shape.pad;
  const v1 = Math.max(...pts.map((p) => p.v)) + shape.pad;
  return u0 < box.u1 && u1 > box.u0 && v0 < box.v1 && v1 > box.v0;
}
/** 말 덩이의 네 모서리(mm) — 시험과 다음 말의 겹침 검사에 쓴다 */
export function scanSayCorners(at: Placed) {
  const box = extent(at);
  const { from } = frame(at);
  return [
    from(box.u0, box.v0),
    from(box.u1, box.v0),
    from(box.u1, box.v1),
    from(box.u0, box.v1),
  ];
}

/**
 * 둘째 줄(다음 인쇄 줄 위)이 그 답 칸 안에 드는가 — 자리를 고르는 쪽과 그리는 쪽이 같은 물음을 묻는다.
 * 말이 시작하는 왼쪽에서 본다: 종이가 휘어 줄이 기울면 칸 끝과 다음 문항도 같이 기운다.
 */
export function scanSaySecondLineFits(
  spot: { baseline: number },
  boxBottom: number,
) {
  return spot.baseline + SCAN_SAY_LEAD_MM <= boxBottom + BOX_SLACK_MM;
}

export type ScanPenSayInput = {
  text: string;
  spot: {
    x: number;
    baseline: number;
    width: number;
    slope: number;
    size: number;
  } | null;
  /** 그 답 칸의 아래 끝(mm) — 둘째 줄이 칸 밖(다음 문항)으로 나가지 않게 */
  boxBottom?: number;
};

/**
 * 한 쪽의 말들을 그릴 모양. 두 줄은 둘째 줄이 칸 안이고 이미 그린 것(밑줄 · 번호)과도,
 * 다른 말(앞선 말의 덩이 · 뒤에 올 말의 한 줄 자리)과도 겹치지 않을 때만 — 아니면 한 줄로 줄인다.
 * 말은 위로 자라지 않는다.
 */
export function layoutScanPenSays(
  says: readonly ScanPenSayInput[],
  drawn: readonly ScanInkShape[],
): (ScanSayLayout | null)[] {
  const place = (
    spot: NonNullable<ScanPenSayInput["spot"]>,
    layout: ScanSayLayout,
  ): Placed => ({
    x: spot.x,
    baseline: spot.baseline,
    slope: spot.slope,
    layout,
  });
  const block = (at: Placed): ScanInkShape => ({
    points: scanSayCorners(at),
    pad: 0,
  });
  // 뒤에 올 말이 적어도 차지할 자리 — 앞선 말의 둘째 줄이 그 자리를 먼저 덮지 않게
  const single = says.map(({ text, spot }) =>
    spot ? block(place(spot, layoutScanSay(text, spot, 1))) : null,
  );
  const taken: ScanInkShape[] = [...drawn];
  return says.map(({ text, spot, boxBottom }, index) => {
    if (!spot) return null;
    let layout = layoutScanSay(text, spot, 2);
    if (layout.lines.length > 1) {
      const inside =
        boxBottom !== undefined && scanSaySecondLineFits(spot, boxBottom);
      const later = single.slice(index + 1).filter((s) => s !== null);
      if (
        !inside ||
        [...taken, ...later].some((shape) => hits(place(spot, layout), shape))
      )
        layout = layoutScanSay(text, spot, 1);
    }
    taken.push(block(place(spot, layout)));
    return layout;
  });
}

/** 시험용 — 말 덩이가 이미 그린 것과 겹치는가 */
export function scanSayHits(
  spot: { x: number; baseline: number; slope: number },
  layout: ScanSayLayout,
  shape: ScanInkShape,
) {
  return hits({ ...spot, layout }, shape);
}
