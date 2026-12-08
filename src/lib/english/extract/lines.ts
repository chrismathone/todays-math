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
  /**
   * 단마다 본문 테두리의 아랫면 y(`frameBottom`) — 없으면 null. 영역 상자의 아래 끝은 이 선을 넘지 않는다(테두리 밖 꼬리말과
   * 테두리 선이 크롭에 들지 않게).
   */
  floors: (number | null)[];
}

/** 꼬리말을 찾는 쪽 아래 띠 — 쪽 높이의 85% 아래에서 시작하는 글줄만 본다 */
const FOOTER_ZONE = 0.85;
/** 꼬리말 조각은 짧다 — 단 폭의 35% 이하(영진고 «1학년 영어 8-3» 조각은 9%) */
const FOOTER_NARROW = 0.35;
/** 조각이 가운데 홈에 «닿는다» — 단 끝에서 이만큼 안(px) */
const FOOTER_TOUCH = 20;

/** 글줄 하나의 잉크 가로 끝 [x0, x1](선 픽셀 제외) — 잉크가 없으면 null */
function inkExtent(
  ink: PageInk,
  col: Column,
  span: Span,
): { x0: number; x1: number } | null {
  const { W, grey, vrun, lineArt } = ink;
  let x0 = Infinity,
    x1 = -Infinity;
  for (let y = span.a; y < span.b; y++)
    for (let x = col.x0; x < col.x1; x++) {
      const i = y * W + x;
      if (grey[i] < DARK && vrun[i] < lineArt) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
    }
  return x1 >= x0 ? { x0, x1 } : null;
}

/**
 * 쪽 아래 꼬리말(«1학년 영어 8-3» · 학교 · 시험 정보) — 단의 글이 아니라 번호표를 찍지 않는다. 번호표가 없으니 모델이 영역의 끝으로
 * 고를 수 없고, 안전장치(`segment.ts` 의 이어 붙이기)와 대략 상자 맞추기(`snap.ts`)도 닿지 못한다(원장님 2026-12-08 «시험지
 * 하단의 학교나 시험 정보도 크롭으로 이어지던데 · 스마트하게 걸러내»).
 * 꼬리말의 꼴 — 영진고 8쪽 전부에서 잰 것: 쪽 높이 93~94%, 그 단의 마지막 글줄, 쪽 가운데에 짧게 인쇄됐다.
 *  - 두 단: 왼쪽 단의 짧은 조각이 단 오른쪽 끝(가운데 홈)에 닿고, 같은 높이에 오른쪽 단의 짧은 조각이 단 왼쪽 끝에서 시작한다.
 *    (본문 글줄은 홈을 넘지 않는다 — 단을 가른 곳이 잉크가 가장 적은 홈이다.)
 *  - 한 단: 짧은 글줄이 단 가운데에 있다.
 * 쪽 아래 띠 밖이거나 그 아래 글줄이 더 있으면 꼬리말이 아니다 — 본문을 버리지 않는 쪽으로 좁게 잡는다.
 * 돌려주는 것은 단마다 뺄 글줄의 차례(그 단 `detectLines` 결과의 번호).
 */
export function footerSpans(
  ink: PageInk,
  columns: readonly Column[],
  spans: readonly Span[][],
): Set<number>[] {
  const drop = columns.map(() => new Set<number>());
  const zone = ink.H * FOOTER_ZONE;
  const lastOf = (c: number) => spans[c].length - 1;
  const narrow = (c: number, e: { x0: number; x1: number }) =>
    e.x1 - e.x0 + 1 <= (columns[c].x1 - columns[c].x0) * FOOTER_NARROW;
  if (columns.length === 2) {
    const [l, r] = [lastOf(0), lastOf(1)];
    if (l < 0 || r < 0) return drop;
    const [ls, rs] = [spans[0][l], spans[1][r]];
    if (ls.a < zone || rs.a < zone) return drop;
    // 같은 높이 — 두 조각의 세로 범위가 겹친다
    if (ls.b <= rs.a || rs.b <= ls.a) return drop;
    const le = inkExtent(ink, columns[0], ls);
    const re = inkExtent(ink, columns[1], rs);
    if (
      le &&
      re &&
      narrow(0, le) &&
      narrow(1, re) &&
      le.x1 >= columns[0].x1 - FOOTER_TOUCH &&
      re.x0 <= columns[1].x0 + FOOTER_TOUCH
    ) {
      drop[0].add(l);
      drop[1].add(r);
    }
    return drop;
  }
  if (columns.length === 1) {
    const last = lastOf(0);
    if (last < 1) return drop;
    const span = spans[0][last];
    if (span.a < zone) return drop;
    const extent = inkExtent(ink, columns[0], span);
    const col = columns[0];
    const width = col.x1 - col.x0;
    if (
      extent &&
      narrow(0, extent) &&
      Math.abs((extent.x0 + extent.x1) / 2 - (col.x0 + col.x1) / 2) <=
        width * 0.08
    )
      drop[0].add(last);
  }
  return drop;
}

/** 가로로 이만큼 이어진 잉크(1칸 틈은 잇는다)만 «가로 선»으로 본다 — 글자의 가로획은 이보다 짧다 */
const H_RULE_RUN = 40;
/** 테두리 아랫면은 단 전체 폭(두 단이면 가운데 홈을 건너 두 단)의 85% 넘게 덮는다 — 단 안의 상자는 홈을 못 건넌다 */
const RULE_COVER = 0.85;
/** 테두리 밖 꼬리말은 단마다 글줄 셋까지(학년도 · 고사 줄 · 쪽 번호 · 학교 이름이 높이가 달라 둘로 잡히기도 한다) */
const FOOTER_MAX_LINES = 3;
/** 테두리 위에 본문이 이만큼은 있어야 한다 — 맨 위 머리 아래의 테두리 윗면을 아랫면으로 읽지 않게 */
const BODY_MIN_LINES = 3;

export interface FrameBottom {
  /** 단마다 테두리 아랫면의 윗끝 y(기울어진 스캔 — 단 안 선 높이의 아래쪽 20% 값) */
  top: number[];
  /** 테두리 아랫면의 아래끝 y(단 전체 — 위쪽 80% 값) */
  bottom: number;
  /** 단마다 테두리 아래에 있어 뺄 글줄의 차례(그 단 `detectLines` 결과의 번호) */
  footer: Set<number>[];
}

const percentile = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * p))];
};

/**
 * 본문 테두리의 아랫면과 그 밖(아래)의 꼬리말 — 시험지가 본문을 테두리로 두르고 학년도 · 고사 · 쪽 번호 · 학교 이름을 테두리
 * 아래에 쪽 폭 전체로 찍는 꼴(원장님 2026-12-08 «하단 시험 정보까지 크롭되지 않게 · 마지막 5번이 끝이기 때문에 거기서
 * 크롭을 스마트하게»). 이 꼴의 꼬리말은 짧지 않고(왼쪽 조각이 단 폭의 90%), 스캔의 아래 여백이 넓으면 쪽 높이 73% 에도
 * 선다 — `footerSpans` 의 «쪽 아래 띠 · 짧은 조각»으로는 못 잡는다. 그래서 자리 대신 **테두리**로 가른다.
 *  · 가로 선: 가로로 40칸 넘게 이어진 잉크가 높이 0.8% 띠 안에서 단 전체 폭의 85% 넘게 덮는 곳(기울어진 스캔도 띠에 든다).
 *    두 단이면 가운데 홈을 건너야 하니 단 안의 상자(보기 상자 · 도표 테두리)는 후보가 못 된다.
 *  · 아랫면: 그 선 아래에 세로 선(테두리 옆선 · 가운데 줄)이 더 없다 — 상자의 윗면이면 옆선이 아래로 이어진다.
 *  · 그 아래 글줄은 단마다 셋 이하, 위에는 본문 글줄이 셋 이상.
 * 한 단 지면은 테두리 옆선이 둘 다 있을 때만 본다(옆선 없는 한 단 지면의 넓은 상자를 테두리로 읽지 않게).
 * 위에서부터 처음 맞는 선을 고른다 — 그 아래의 스캔 가장자리 선은 아래에 글줄이 없어 후보가 못 된다.
 */
export function frameBottom(
  ink: PageInk,
  columns: readonly Column[],
  spans: readonly Span[][],
  rules: readonly Span[] = verticalRules(ink),
): FrameBottom | null {
  const { W, H, grey, vrun, lineArt } = ink;
  if (!columns.length || !spans.some((s) => s.length)) return null;
  if (
    columns.length === 1 &&
    !(rules.some((r) => r.b < W * 0.25) && rules.some((r) => r.a > W * 0.75))
  )
    return null;
  const xa = Math.max(0, columns[0].x0 - 3),
    xb = Math.min(W, columns[columns.length - 1].x1 + 3);
  const need = (columns[columns.length - 1].x1 - columns[0].x0) * RULE_COVER;
  // 줄마다 «가로 선 픽셀» — 1칸 틈은 잇는다
  const hl = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    let x = xa;
    while (x < xb) {
      if (grey[y * W + x] >= LINE_LIGHT) {
        x++;
        continue;
      }
      let end = x + 1;
      while (
        end < xb &&
        (grey[y * W + end] < LINE_LIGHT ||
          (end + 1 < xb && grey[y * W + end + 1] < LINE_LIGHT))
      )
        end++;
      if (end - x >= H_RULE_RUN) hl.fill(1, y * W + x, y * W + end);
      x = end;
    }
  }
  // 높이 B 띠마다 덮은 폭 — 띠 [y-B+1, y] 가 넉넉히 덮으면 후보, 이어진 후보를 한 선으로
  const B = Math.max(6, Math.round(H * 0.008));
  const cnt = new Uint16Array(W);
  let covered = 0;
  const bands: Span[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = xa; x < xb; x++)
      if (hl[y * W + x] && cnt[x]++ === 0) covered++;
    if (y >= B)
      for (let x = xa; x < xb; x++)
        if (hl[(y - B) * W + x] && --cnt[x] === 0) covered--;
    if (covered < need) continue;
    const a = Math.max(0, y - B + 1);
    const last = bands[bands.length - 1];
    if (last && a <= last.b) last.b = y + 1;
    else bands.push({ a, b: y + 1 });
  }
  for (const band of bands) {
    // 단마다 선의 윗끝(아래쪽 20% 값) · 쪽 전체 선의 아래끝(위쪽 80% 값) — 띠에 걸친 밑줄 몇 개에 끌려가지 않게
    const top = columns.map((c) => {
      const ys: number[] = [];
      for (let x = Math.max(xa, c.x0); x < Math.min(xb, c.x1); x++)
        for (let y = band.a; y < band.b; y++)
          if (hl[y * W + x]) {
            ys.push(y);
            break;
          }
      return ys.length ? percentile(ys, 0.2) : band.a;
    });
    const lows: number[] = [];
    for (let x = xa; x < xb; x++)
      for (let y = band.b - 1; y >= band.a; y--)
        if (hl[y * W + x]) {
          lows.push(y);
          break;
        }
    const bottom = lows.length ? percentile(lows, 0.8) + 1 : band.b;
    const footer = columns.map(
      (_, ci) =>
        new Set(spans[ci].flatMap((s, k) => (s.a >= top[ci] - 1 ? [k] : []))),
    );
    const body = spans.reduce(
      (n, s, ci) => Math.max(n, s.filter((x) => x.b <= top[ci]).length),
      0,
    );
    if (
      !footer.some((f) => f.size) ||
      footer.some((f) => f.size > FOOTER_MAX_LINES) ||
      body < BODY_MIN_LINES
    )
      continue;
    // 아랫면 아래에 세로 선이 있으면 상자의 윗면이다(옆선 · 가운데 줄이 이어진다)
    let vertical = 0;
    for (let y = bottom + 4; y < H && vertical < 5; y++)
      for (let x = xa; x < xb; x++) if (vrun[y * W + x] >= lineArt) vertical++;
    if (vertical >= 5) continue;
    return { top, bottom, footer };
  }
  return null;
}

/** 시험대 `label.mts` 의 글줄 이름 짓기 — 단마다 위에서 아래로 L1… / R1…(쪽 아래 꼬리말은 빼고 — `footerSpans` · `frameBottom`) */
export function pageLayout(
  grey: Uint8Array,
  W: number,
  H: number,
): EnglishExtractLayout {
  const ink = pageInk(grey, W, H);
  const rules = verticalRules(ink);
  const columns = detectColumns(ink, rules);
  const spans = columns.map((c) => detectLines(ink, c));
  const footers = footerSpans(ink, columns, spans);
  const floor = frameBottom(ink, columns, spans, rules);
  if (floor)
    floor.footer.forEach((drop, ci) => drop.forEach((k) => footers[ci].add(k)));
  const lines: EnglishExtractLine[] = [];
  columns.forEach((c, ci) => {
    const prefix = columns.length === 1 ? "L" : ci === 0 ? "L" : "R";
    spans[ci]
      .filter((_, k) => !footers[ci].has(k))
      .forEach((s, k) =>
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
  return {
    W,
    H,
    ink,
    columns,
    lines,
    floors: columns.map((_, ci) => floor?.top[ci] ?? null),
  };
}
