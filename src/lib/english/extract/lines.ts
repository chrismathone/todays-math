/**
 * 오늘 영어 «문제 추출» ② — 쪽 그림(회색 0 = 검정)에서 잉크 · 세로 줄 · 단 · 글줄을 찾는다(계약 `englishExtract.contract.ts`).
 *
 * 순수 함수다(sharp 없음 — 그림을 읽고 번호표를 찍는 것은 `labels.server.ts`). 시험대 `step2-seg/lines.mts`(2026-12-07 ·
 * 영진고 고1 영어 스캔 8쪽)를 옮겼다 — 상수(회색 128 / 200 · 선 길이 쪽 높이 2.7% · 가운데 42~58% · 홈 15% · 가장자리 10칸 ·
 * 틈 2칸 · 높이 6칸)는 그 8쪽에서 잰 값이라 그대로 둔다.
 */

/** [a, b) */
export interface Span {
  a: number;
  b: number;
}
export interface Column {
  x0: number;
  x1: number;
}

const DARK = 128;
/** 선을 찾을 때는 더 옅은 회색까지 본다 — 스캔의 가운데 줄은 흐리다(128 로는 끊겨서 선이 안 된다) */
const LINE_LIGHT = 200;

/** 픽셀마다 «같은 x 에서 이어진 세로 잉크 길이»(1칸 틈은 잇는다). 선(테두리 · 상자 옆선)을 글자와 가른다. */
export function verticalRunLengths(
  grey: Uint8Array,
  W: number,
  H: number,
): Uint16Array {
  const len = new Uint16Array(W * H);
  for (let x = 0; x < W; x++) {
    let y = 0;
    while (y < H) {
      if (grey[y * W + x] >= LINE_LIGHT) {
        y++;
        continue;
      }
      let end = y + 1;
      while (
        end < H &&
        (grey[end * W + x] < LINE_LIGHT ||
          (end + 1 < H && grey[(end + 1) * W + x] < LINE_LIGHT))
      )
        end++;
      const n = Math.min(65535, end - y);
      for (let k = y; k < end; k++) len[k * W + x] = n;
      y = end;
    }
  }
  return len;
}

export interface PageInk {
  W: number;
  H: number;
  grey: Uint8Array;
  vrun: Uint16Array;
  /** 이만큼 세로로 이어지면 글자가 아니라 선이다(쪽 높이의 2.7% · 40칸 이상). */
  lineArt: number;
}

export function pageInk(grey: Uint8Array, W: number, H: number): PageInk {
  return {
    W,
    H,
    grey,
    vrun: verticalRunLengths(grey, W, H),
    lineArt: Math.max(40, Math.round(H * 0.027)),
  };
}

/** 쪽을 가로지르는 세로선(내용 높이의 30% 넘게 — 흐린 줄은 군데군데 끊긴다) — 기울어진 스캔을 위해 ±2칸 안의 선 픽셀을 센다 */
export function verticalRules(ink: PageInk): Span[] {
  const { W, H, vrun, lineArt } = ink;
  const y0 = Math.floor(H * 0.03),
    y1 = Math.ceil(H * 0.97);
  const hit = new Array<number>(W).fill(0);
  for (let y = y0; y < y1; y++) {
    const row = new Uint8Array(W);
    for (let x = 0; x < W; x++) if (vrun[y * W + x] >= lineArt) row[x] = 1;
    for (let x = 0; x < W; x++) {
      let any = 0;
      for (let d = -2; d <= 2 && !any; d++) any = row[x + d] ?? 0;
      hit[x] += any;
    }
  }
  const rules: Span[] = [];
  for (let x = 0; x < W; x++) {
    if (hit[x] < (y1 - y0) * 0.3) continue;
    const last = rules[rules.length - 1];
    if (last && x - last.b <= 3) last.b = x + 1;
    else rules.push({ a: x, b: x + 1 });
  }
  return rules;
}

/**
 * 단 나누기: 가운데 42~58% 에서 «글자 잉크»(선 픽셀 제외)가 가장 적은 세로 홈을 찾는다. 스캔의 가운데 줄은 흐려서
 * 선으로 안 잡히는 일이 많다(영진고 8쪽 중 7쪽) — 그래서 선이 아니라 홈으로 가른다. 바깥 끝은 테두리(없으면 잉크 끝).
 */
export function detectColumns(
  ink: PageInk,
  rules = verticalRules(ink),
): Column[] {
  const { W, H, grey, vrun, lineArt } = ink;
  const colInk = new Array<number>(W).fill(0);
  for (let y = Math.floor(H * 0.05); y < H * 0.95; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (grey[i] < DARK && vrun[i] < lineArt) colInk[x]++;
    }
  const outerL =
    rules.filter((r) => r.b < W * 0.25).pop()?.b ??
    colInk.findIndex((c) => c > 2);
  const outerR =
    rules.find((r) => r.a > W * 0.75)?.a ??
    W - [...colInk].reverse().findIndex((c) => c > 2);
  const mid = rules.find((r) => r.a > W * 0.4 && r.b < W * 0.6);
  if (mid)
    return [
      { x0: outerL, x1: mid.a },
      { x0: mid.b, x1: outerR },
    ];
  const smooth = (x: number) => {
    let s = 0;
    for (let d = -4; d <= 4; d++) s += colInk[x + d] ?? 0;
    return s;
  };
  let split = -1,
    low = Infinity;
  for (let x = Math.floor(W * 0.42); x < W * 0.58; x++) {
    const v = smooth(x);
    if (v < low) {
      low = v;
      split = x;
    }
  }
  // 홈이 글자 잉크로 차 있으면 한 단 — 기준: 쪽 평균 세로줄 잉크의 15%
  let mean = 0;
  for (let x = outerL; x < outerR; x++) mean += colInk[x];
  mean = (mean / Math.max(1, outerR - outerL)) * 9;
  if (low > mean * 0.15) return [{ x0: outerL, x1: outerR }];
  return [
    { x0: outerL, x1: split },
    { x0: split, x1: outerR },
  ];
}

/**
 * 단 안의 글줄: 선 픽셀(세로로 길게 이어진 잉크)을 뺀 잉크가 있는 가로줄 묶음. 단 폭의 60% 넘게 가로로 이어진 잉크만
 * 있는 줄(상자 위 · 아래 테두리)은 글줄로 세지 않는다. 2칸 이하 틈은 잇고, 높이 6칸 미만은 버린다.
 */
export function detectLines(ink: PageInk, col: Column): Span[] {
  const { W, H, grey, vrun, lineArt } = ink;
  // 단 가장자리 10칸은 안 본다 — 흐린 가운데 줄 · 테두리 조각이 «글줄»로 잡히지 않게(글줄은 단 폭을 채운다)
  const a = col.x0 + 10,
    b = col.x1 - 10;
  const runs: Span[] = [];
  for (let y = 0; y < H; y++) {
    let n = 0,
      longest = 0,
      run = 0;
    for (let x = a; x < b; x++) {
      const i = y * W + x;
      if (grey[i] < DARK && vrun[i] < lineArt) {
        n++;
        run++;
        if (run > longest) longest = run;
      } else run = 0;
    }
    if (n < 4 || longest >= (b - a) * 0.6) continue;
    const last = runs[runs.length - 1];
    if (last && y - last.b <= 2) last.b = y + 1;
    else runs.push({ a: y, b: y + 1 });
  }
  return runs.filter((r) => r.b - r.a >= 6);
}

/** 번호표가 붙는 글줄 하나 — 쪽 픽셀 좌표. id 는 왼쪽 단 L1, L2, … · 오른쪽 단 R1, R2, …(한 단 지면은 L 만). */
export interface EnglishExtractLine {
  id: string;
  col: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** 쪽 하나의 짜임 — 단과 번호표를 붙인 글줄. `segment.ts` 가 번호표 답을 상자로 바꿀 때 쓴다. */
export interface EnglishExtractLayout {
  W: number;
  H: number;
  ink: PageInk;
  columns: Column[];
  lines: EnglishExtractLine[];
}

/** 시험대 `label.mts` 의 글줄 이름 짓기 — 단마다 위에서 아래로 L1… / R1… */
export function pageLayout(
  grey: Uint8Array,
  W: number,
  H: number,
): EnglishExtractLayout {
  const ink = pageInk(grey, W, H);
  const columns = detectColumns(ink, verticalRules(ink));
  const lines: EnglishExtractLine[] = [];
  columns.forEach((c, ci) => {
    const prefix = columns.length === 1 ? "L" : ci === 0 ? "L" : "R";
    detectLines(ink, c).forEach((s, k) =>
      lines.push({
        id: `${prefix}${k + 1}`,
        col: ci,
        x0: c.x0,
        x1: c.x1,
        y0: s.a,
        y1: s.b,
      }),
    );
  });
  return { W, H, ink, columns, lines };
}
