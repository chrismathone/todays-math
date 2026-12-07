/**
 * 사진 위 빨간 펜의 자리 — H1 «빨간 펜»(docs/planning/cb-scan-markup-plan-20261126.md §6.5).
 *
 * 펴진 사진(A4 mm 와 비례)에서 답 칸의 인쇄 줄을 찾아 학생이 쓴 글줄을 나누고,
 * 첨삭의 인용이 든 글줄 전체에 물결 밑줄을 긋고, 빈 줄(없으면 글줄 오른쪽 빈자리)에 말을 쓴다.
 * 모델이 준 좌표는 쓰지 않는다. 자리를 못 찾으면 null — 화면은 칸 단위로 물러난다.
 */
import type { ScanBox } from "@/contracts/conceptBlankScanIssued.contract";
import type { ScanNotePlace } from "@/contracts/conceptBlankScanMarkup.contract";
import {
  layoutScanSay,
  SCAN_SAY_MIN_MM,
  scanSayOneLineSize,
  scanSaySecondLineFits,
} from "./sayLayout";

export type ScanGray = {
  width: number;
  height: number;
  data: Uint8Array;
  /** 1 = 선생님 빨간 펜(같은 크기) — 학생 잉크로 세지 않고 말을 그 위에 쓰지 않는다 */
  teacher?: Uint8Array;
};
/**
 * 선생님이 종이에 직접 쓴 빨간 펜(원장님 2026-12-04 «선생님이 첨삭한 글씨는 알아서 걸러서»).
 * 빨강 · 분홍만 — 연필 · 검정 · 파란 펜은 학생 글, 누런 그늘은 종이다.
 */
export function scanTeacherInk(r: number, g: number, b: number) {
  return r - g >= 60 && r - b >= 45 && r >= 110 && g < 175;
}
/** 기울어진 인쇄 줄 하나 — y = c + slope·(x − 칸 왼쪽), mm */
export type ScanPenLine = { c: number; slope: number };
export type ScanPenRow = {
  top: ScanPenLine;
  bottom: ScanPenLine;
  /** 학생 잉크의 가로 범위(mm) — 없으면 빈 줄 */
  ink: [number, number] | null;
  /** 선생님 빨간 펜의 가로 범위(mm) — 이 범위에는 말을 쓰지 않는다 */
  marked?: [number, number];
  /** 마지막 인쇄 줄 아래의 좁은 띠(문항 사이 점선 위) — 글줄이 아니라 빨간 글을 쓸 여백 */
  margin?: true;
};
export const penY = (line: ScanPenLine, left: number, x: number) =>
  line.c + line.slope * (x - left);

const PAGE_W = 210;
const PAGE_H = 297;
const STRIP_MM = 15;
const MIN_ROW_MM = 5;
const RULE_PITCH_MM = 7.94;
/** 마지막 인쇄 줄과 문항 사이 점선 사이 — 지면 CSS 로 약 6.1mm */
const MARGIN_MM = 5.9;
/** 폰 폭에서 학생 글씨만큼 보이게(원장님 2026-12-03 «조금만 더 잘 보이면») — 줄 간격 7.94mm 안에 든다 */
const SAY_MM = 6.4;
const MARGIN_SAY_MM = 6;
const MIN_FREE_MM = 42;

/**
 * 답 칸 하나의 글줄. 칸을 세로 띠로 나눠 띠마다 «가운데값» 밝기의 얇은 골(인쇄 줄)을 찾고,
 * 기울기를 맞춰 띠들을 꿴다(폰 사진은 펴도 2mm 넘게 기울 수 있다 — 2026-12-02 실제 사진).
 * 가운데값은 글씨 획에 흔들리지 않는다. 인쇄 줄을 못 꿰면 [].
 */
export function findScanPenRows(photo: ScanGray, box: ScanBox): ScanPenRow[] {
  const sx = photo.width / PAGE_W;
  const sy = photo.height / PAGE_H;
  const left = box.x;
  const yA = Math.max(0, Math.round((box.y - 2.5) * sy));
  const yB = Math.min(
    photo.height,
    Math.round((box.y + box.height + 2.5) * sy),
  );
  const strips = Math.floor((box.width - 2) / STRIP_MM);
  if (strips < 3 || yB - yA < 20) return [];
  const half = Math.max(2, Math.round(0.9 * sy));
  const points: { x: number; y: number }[] = [];
  for (let k = 0; k < strips; k++) {
    const xa = Math.round((box.x + 1 + k * STRIP_MM) * sx);
    const xb = Math.round((box.x + 1 + (k + 1) * STRIP_MM) * sx);
    const prof: number[] = [];
    const v = new Uint8Array(xb - xa);
    for (let y = yA; y < yB; y++) {
      // 선생님 빨간 펜은 종이로 본다 — 인쇄 줄 찾기를 흔들지 않게.
      for (let x = xa; x < xb; x++) {
        const i = y * photo.width + x;
        v[x - xa] = photo.teacher?.[i] ? 255 : photo.data[i];
      }
      v.sort();
      prof.push(v[v.length >> 1]);
    }
    for (let i = half; i < prof.length - half; i++) {
      let lo = 255;
      let hi = 0;
      for (let j = i - half; j <= i + half; j++) {
        lo = Math.min(lo, prof[j]);
        hi = Math.max(hi, prof[j]);
      }
      if (prof[i] === lo && hi - lo >= 6 && prof[i - 1] !== lo)
        points.push({ x: box.x + 1 + (k + 0.5) * STRIP_MM, y: (yA + i) / sy });
    }
  }
  // 기울기를 하나 골라 펴면 같은 줄의 골들이 한 높이에 모인다.
  let best: { slope: number; lines: number[]; score: number } | null = null;
  for (let slope = -0.04; slope <= 0.04001; slope += 0.002) {
    const ys = points
      .map((p) => p.y - slope * (p.x - left))
      .sort((a, b) => a - b);
    const lines: number[] = [];
    let score = 0;
    for (let i = 0; i < ys.length;) {
      let j = i;
      while (j + 1 < ys.length && ys[j + 1] - ys[i] <= 0.8) j++;
      const support = j - i + 1;
      if (support >= Math.max(3, Math.ceil(strips * 0.5))) {
        lines.push(ys.slice(i, j + 1).reduce((a, b) => a + b, 0) / support);
        score += support;
      }
      i = j + 1;
    }
    if (!best || score > best.score) best = { slope, lines, score };
  }
  if (!best || !best.lines.length) return [];
  const { slope } = best;
  // 인쇄 줄은 같은 간격(지면 CSS 로 7.94mm)으로 선다. 그 간격의 사슬에 드는 골만 줄로 본다 —
  // 발문 글줄 · 문항 사이 점선 · 학생이 그린 동그라미는 사슬에서 빠진다.
  const gaps = best.lines
    .slice(1)
    .map((c, i) => c - best!.lines[i])
    .filter((g) => g >= 6.5 && g <= 9.5)
    .sort((x, y) => x - y);
  const pitch = gaps.length ? gaps[gaps.length >> 1] : RULE_PITCH_MM;
  // 사슬의 점수: 든 줄 수 − 빠진 칸(건너뛴 간격) — 동점이면 간격에 더 꼭 맞는 쪽.
  let chain: number[] = [];
  let chainScore = -Infinity;
  for (const anchor of best.lines) {
    const linked = best.lines.filter((c) => {
      const k = Math.round((c - anchor) / pitch);
      return Math.abs(c - (anchor + k * pitch)) <= 1.2;
    });
    const steps = linked.map((c) => Math.round((c - anchor) / pitch));
    const missing =
      Math.max(...steps) - Math.min(...steps) + 1 - new Set(steps).size;
    const residual = linked.reduce(
      (sum, c) =>
        sum + Math.abs(c - anchor - Math.round((c - anchor) / pitch) * pitch),
      0,
    );
    const score = new Set(steps).size - 0.6 * missing - 0.05 * residual;
    if (score > chainScore) {
      chain = linked;
      chainScore = score;
    }
  }
  const rules = chain.filter(
    (c, i, all) =>
      c >= box.y + 2.5 &&
      c <= box.y + box.height + 2 &&
      (i === 0 || c - all[i - 1] >= pitch * 0.85),
  );
  if (!rules.length) return [];
  // 학생은 인쇄 줄 «위»에 쓴다 — 글줄은 앞 줄(첫 줄이면 한 간격 위, 칸 위 끝까지)과 그 인쇄 줄 사이다.
  const edges = [Math.max(box.y - 1.5, rules[0] - pitch), ...rules];
  const sample: number[] = [];
  for (let y = yA; y < yB; y += 4)
    for (
      let x = Math.round((box.x + 1) * sx);
      x < (box.x + box.width - 1) * sx;
      x += 4
    )
      sample.push(photo.data[y * photo.width + x]);
  sample.sort((a, b) => a - b);
  const paper = sample[Math.floor(sample.length * 0.7)];
  const inkDark = paper - 55;
  const rows: ScanPenRow[] = [];
  edges.push(edges.at(-1)! + MARGIN_MM);
  for (let i = 0; i + 1 < edges.length; i++) {
    const margin = i + 2 === edges.length;
    const top = { c: edges[i], slope };
    const bottom = { c: edges[i + 1], slope };
    if (!margin && bottom.c - top.c < MIN_ROW_MM) continue;
    const x0 = Math.round((box.x + 1) * sx);
    const x1 = Math.round((box.x + box.width - 1) * sx);
    const cols = new Uint16Array(x1 - x0);
    const tcols = new Uint16Array(x1 - x0);
    for (let x = x0; x < x1; x++) {
      const mmx = x / sx;
      // 인쇄 줄 가까이 0.8mm 는 뺀다 — 줄 자체와 윗줄에서 내려온 획.
      const ya = Math.round((penY(top, left, mmx) + 0.8) * sy);
      const yb = Math.round(
        (penY(bottom, left, mmx) - (margin ? 1.3 : 0.8)) * sy,
      );
      for (let y = Math.max(0, ya); y < Math.min(photo.height, yb); y++) {
        const i = y * photo.width + x;
        if (photo.teacher?.[i]) tcols[x - x0]++;
        else if (photo.data[i] < inkDark) cols[x - x0]++;
      }
    }
    const win = Math.max(2, Math.round(1.5 * sx));
    const need = Math.max(4, Math.round(0.6 * win));
    const span = (counts: Uint16Array, minMm: number) => {
      let first = -1;
      let lastInk = -1;
      let sum = 0;
      for (let k = 0; k < counts.length; k++) {
        sum += counts[k];
        if (k >= win) sum -= counts[k - win];
        if (sum >= need) {
          if (first < 0) first = k - win + 1;
          lastInk = k;
        }
      }
      return first >= 0 && (lastInk - first) / sx >= minMm
        ? ([box.x + 1 + Math.max(0, first) / sx, box.x + 1 + lastInk / sx] as [
            number,
            number,
          ])
        : null;
    };
    // 선생님 표시는 짧아도(✓ · 동그라미 한 획) 자리를 막는다.
    const marked = photo.teacher ? span(tcols, 1.5) : null;
    rows.push({
      top,
      bottom,
      ...(margin ? { margin: true as const } : {}),
      ink: span(cols, 4),
      ...(marked ? { marked } : {}),
    });
  }
  return rows;
}

const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();

/**
 * 한 칸의 첨삭들에 자리를 준다. 인용이 든 글줄은 읽은 글에서 인용의 자리를
 * 글줄들의 잉크 길이에 비례해 나눠 찾는다(줄마다 글씨 크기가 비슷하다는 가정 — 글줄 전체를 긋는 까닭).
 */
export function placeScanNotes(input: {
  box: ScanBox;
  rows: readonly ScanPenRow[];
  text: string;
  notes: readonly { quote: string; say: string }[];
}): (ScanNotePlace | null)[] {
  // 동그라미 끝자락 같은 짧은 잉크는 글줄로 치지 않는다.
  const longest = Math.max(
    0,
    ...input.rows.map((r) => (r.ink && !r.margin ? r.ink[1] - r.ink[0] : 0)),
  );
  const written = input.rows.filter(
    (r) =>
      !r.margin && r.ink && r.ink[1] - r.ink[0] >= Math.max(10, longest * 0.45),
  );
  if (!written.length) return input.notes.map(() => null);
  const text = norm(input.text);
  const lengths = written.map((r) => r.ink![1] - r.ink![0]);
  const total = lengths.reduce((a, b) => a + b, 0);
  const rowAt = (offset: number) => {
    const target = (offset / Math.max(1, text.length)) * total;
    let acc = 0;
    for (let i = 0; i < written.length; i++) {
      acc += lengths[i];
      if (target < acc) return i;
    }
    return written.length - 1;
  };
  // 말을 쓸 자리: 마지막 글줄 아래의 빈 줄들 → 글줄 오른쪽 빈자리.
  // 말을 쓸 자리: 마지막 글줄 아래의 빈 줄 → 문항 사이 여백 띠 → 글줄 오른쪽 빈자리.
  const lastInk = input.rows.findLastIndex((r) => written.includes(r));
  const emptyRows = input.rows
    .slice(lastInk + 1)
    .filter((r) => !r.margin && !r.ink && !r.marked);
  // 여백 띠는 동그라미 끝자락 같은 짧은 잉크가 왼쪽에 걸려 있으면 그 뒤부터 쓴다.
  const marginRow = input.rows.find((r) => r.margin);
  // 여백 띠의 선생님 표시는 학생 잉크처럼 «앞에 걸린 것»으로 본다.
  const marginInk =
    marginRow &&
    (marginRow.ink && marginRow.marked
      ? ([
          Math.min(marginRow.ink[0], marginRow.marked[0]),
          Math.max(marginRow.ink[1], marginRow.marked[1]),
        ] as [number, number])
      : (marginRow.ink ?? marginRow.marked ?? null));
  const marginStart =
    marginRow &&
    (!marginInk
      ? input.box.x + 2
      : marginInk[1] - marginInk[0] <= 15 &&
          marginInk[1] < input.box.x + input.box.width / 3
        ? marginInk[1] + 3
        : null);
  const margin = marginStart != null ? marginRow : undefined;
  type Spot = NonNullable<ScanNotePlace["say"]>;
  /** 빈 글줄의 자리는 그 줄의 차례(`row`)를 안다 — 말이 두 줄이면 바로 아래 빈 줄까지 맡는다. */
  type Free = Spot & { row?: number };
  const marginSpot = (start: number): Spot => ({
    x: start,
    baseline: penY(marginRow!.bottom, input.box.x, start) - 0.3,
    width: input.box.x + input.box.width - 2 - start,
    slope: marginRow!.bottom.slope,
    size: MARGIN_SAY_MM,
  });
  const free: Free[] = [
    ...emptyRows.map((r) => ({
      x: input.box.x + 2,
      baseline: penY(r.bottom, input.box.x, input.box.x + 2) - 1.2,
      width: input.box.width - 4,
      slope: r.bottom.slope,
      size: SAY_MM,
      row: input.rows.indexOf(r),
    })),
    ...(margin ? [marginSpot(marginStart!)] : []),
    ...written
      .map((r) => ({ r, end: Math.max(r.ink![1], r.marked?.[1] ?? 0) + 8 }))
      .map(({ r, end }) => ({
        x: end,
        baseline: penY(r.bottom, input.box.x, end) - 1.2,
        width: input.box.x + input.box.width - 2 - end,
        slope: r.bottom.slope,
        size: SAY_MM,
      }))
      .filter((f) => f.width >= MIN_FREE_MM)
      .sort((a, b) => b.width - a.width),
  ];
  // 마지막 자리: 글씨 끝자락이 걸친 여백 띠 — 흰 바탕이 획을 덮어 읽힌다.
  const spare: Spot | null =
    marginRow && !margin ? marginSpot(input.box.x + 2) : null;
  // 저장 꼴은 엄격하다(scanNotePlaceSchema) — 줄 차례는 떼고 낸다.
  const plain = (f: Free): Spot => ({
    x: f.x,
    baseline: f.baseline,
    width: f.width,
    slope: f.slope,
    size: f.size,
  });
  /** 한 줄로 줄여 쓰라고 자리에 적는다 — 그리는 쪽이 두 줄로 가지 않는다(sayLayout.ts) */
  const oneLineOnly = (spot: Spot, say: string): Spot => {
    const size = scanSayOneLineSize(say, spot);
    return size >= SCAN_SAY_MIN_MM ? spot : { ...spot, size };
  };
  type Taken = { spot: Spot; size: number } | null;
  // 말은 위로 자라지 않는다(2026-12-05 서지원 10번 — 윗줄이 밑줄 친 글줄을 덮었다).
  // ⑴ 한 줄로 드는 자리 ⑵ 바로 아래 빈 줄까지 비어 있는 빈 줄(두 줄 — 아래 줄도 맡는다) ⑶ 한 줄로 줄인다.
  const take = (
    say: string,
    pool: Free[],
    left: { spare: Spot | null },
  ): Taken => {
    const one = pool.findIndex(
      (f) => layoutScanSay(say, f, 1).size >= SCAN_SAY_MIN_MM,
    );
    if (one >= 0) {
      const spot = plain(pool.splice(one, 1)[0]);
      return { spot, size: layoutScanSay(say, spot, 1).size };
    }
    const two = pool.findIndex(
      (f) =>
        f.row !== undefined &&
        pool.some((g) => g.row === f.row! + 1) &&
        scanSaySecondLineFits(f, input.box.y + input.box.height),
    );
    if (two >= 0) {
      const spot = pool.splice(two, 1)[0];
      pool.splice(
        pool.findIndex((g) => g.row === spot.row! + 1),
        1,
      );
      return { spot: plain(spot), size: layoutScanSay(say, spot, 2).size };
    }
    const last = left.spare
      ? left.spare
      : pool.length
        ? plain(
            pool.splice(
              pool.reduce(
                (best, f, i) => (f.width > pool[best].width ? i : best),
                0,
              ),
              1,
            )[0],
          )
        : null;
    if (left.spare) left.spare = null;
    if (!last) return null;
    const spot = oneLineOnly(last, say);
    return { spot, size: layoutScanSay(say, spot, 1).size };
  };
  // 칸이 붐비면 차례가 크기를 가른다 — 긴 말이 좁은 자리에 남지 않게, 차례를 다 견주어
  // «가장 작은 말이 가장 큰» 배정을 고른다(같으면 첨삭 차례 그대로). 말은 칸마다 셋까지다.
  const found = input.notes.map(({ quote }) => text.indexOf(norm(quote)) >= 0);
  const orders = (items: number[]): number[][] =>
    items.length <= 1
      ? [items]
      : items.flatMap((first, k) =>
          orders(items.filter((_, j) => j !== k)).map((rest) => [
            first,
            ...rest,
          ]),
        );
  const placeable = input.notes.flatMap((_, i) => (found[i] ? [i] : []));
  let best: { spots: Taken[]; worst: number; total: number } | null = null;
  for (const order of placeable.length <= 4 ? orders(placeable) : [placeable]) {
    const pool = [...free];
    const left = { spare };
    const spots: Taken[] = [];
    for (const i of order) spots[i] = take(input.notes[i].say, pool, left);
    const sizes = placeable.map((i) => spots[i]?.size ?? 0);
    const worst = Math.min(...sizes);
    const total = sizes.reduce((a, b) => a + b, 0);
    if (
      !best ||
      worst > best.worst + 1e-9 ||
      (Math.abs(worst - best.worst) < 1e-9 && total > best.total + 1e-9)
    )
      best = { spots, worst, total };
  }
  const sayOf = (i: number) => best?.spots[i]?.spot ?? null;
  return input.notes.map(({ quote }, index) => {
    const start = text.indexOf(norm(quote));
    if (start < 0) return null;
    const from = rowAt(start);
    const to = rowAt(start + norm(quote).length - 1);
    const lines = written.slice(from, to + 1).map((r) => ({
      x0: r.ink![0],
      y0: penY(r.bottom, input.box.x, r.ink![0]) - 0.9,
      x1: r.ink![1],
      y1: penY(r.bottom, input.box.x, r.ink![1]) - 0.9,
    }));
    const end = lines.at(-1)!;
    const say = sayOf(index);
    return {
      underline: lines,
      badge: {
        x: Math.min(input.box.x + input.box.width - 2.5, end.x1 + 3.5),
        y: end.y1 - 2.4,
      },
      say,
    };
  });
}
