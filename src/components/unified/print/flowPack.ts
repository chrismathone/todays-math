/**
 * 오늘 영어 «문제 이어 싣기» — 쪽 나누기 계획(순수 함수 · DOM 없음).
 *
 * 영어는 수학과 달리 글이 단에서 단으로, 쪽에서 쪽으로 이어져도 자연스럽다(원장님 2026-12-08). 문항을 통째로만 싣는
 * `packMeasured` 는 단 끝에 안 들어가는 지문을 다음 단으로 밀어 단 아래를 비웠다. 여기서는 **글줄 경계에서 잘라** 남은 자리를 채운다.
 *
 * 입력 — 문항 높이 · 문항마다 자를 자리(`FlowInfo`, 없으면 통째로만) · 단 높이.
 * 출력 — `PackedPage[]`. 문항의 일부만 싣는 항목은 `pieces[k] = {from, to}`(문항 안 y 구간)이다.
 *
 * 규칙
 *  1. 문항은 차례대로 단에 싣는다. 남은 자리에 통째로 들어가면 통째로.
 *  2. 안 들어가면 «남은 자리 안에서 가장 아래»의 자를 자리에서 자르고 나머지를 다음 단(2단의 오른쪽 단 · 다음 쪽 첫 단)으로 잇는다.
 *  3. 자를 자리의 조건 — 앞 조각에 본문 글줄이 2줄 이상(번호 머리 · 발문 · 그림만 덜렁 남기지 않는다) · 뒷 조각에 본문 글줄이
 *     2줄 이상(한 줄만 덜렁 넘기지 않는다). 글줄 · 그림 · 보기 한 개의 안쪽은 후보에 없다(`flowCuts.ts`).
 *  4. 조건에 맞는 자리가 없으면 그 문항 몫을 다음 단으로 통째로 넘긴다(단 아래가 빈다). 빈 단에서도 안 들어가고 자를 자리도 없으면
 *     지금처럼 줄여 싣는다(`scales < 1` — 화면이 «출력을 멈췄습니다» 로 알린다).
 *  5. 단 사이(문항과 문항)는 간격 `gap`. 잘려서 다음 단으로 이어지는 조각의 아래에는 간격이 없다(글이 이어진다).
 */
import type { FlowInfo } from "./flowCuts";
import { FLOW_MIN_LINES } from "./flowCuts";
import type { PackedPage } from "./pack";
import type { FlowPiece, PrintOptions } from "./types";

interface Entry {
  index: number;
  piece: FlowPiece | undefined;
  /** 이 조각 뒤에 같은 문항이 이어진다. */
  continues: boolean;
  scale: number;
  /** 이 단에서 차지하는 높이(축소 반영). */
  height: number;
}

export function packFlowing(
  heights: number[],
  flows: (FlowInfo | undefined)[],
  avail: { first: number; cont: number },
  options: Pick<PrintOptions, "columns" | "spacing" | "smartSpacing">,
): PackedPage[] {
  const columns = options.columns;
  const gap = options.smartSpacing ? 16 : options.spacing;
  const capacity = (slot: number) =>
    Math.max(1, (slot < columns ? avail.first : avail.cont) - 12);
  const slots: Entry[][] = [[]];
  let slot = 0;
  let used = 0;
  // 마지막으로 통째로 실린 항목 뒤의 간격 — 다음 항목이 같은 단에 오면 그만큼 비우고, 단이 닫히면 버린다.
  let pending = 0;
  const open = () => {
    slot += 1;
    slots[slot] = [];
    used = 0;
    pending = 0;
  };

  for (let index = 0; index < heights.length; index++) {
    const height = Math.max(1, heights[index]);
    const flow = flows[index];
    let from = 0;
    let fromLines = 0;
    for (;;) {
      const room = capacity(slot) - used - pending;
      const rest = height - from;
      if (rest <= room) {
        slots[slot].push({
          index,
          piece: from > 0 ? { from, to: height, scale: 1 } : undefined,
          continues: false,
          scale: 1,
          height: rest,
        });
        used += pending + rest;
        pending = gap;
        break;
      }
      const cut = flow && bestCut(flow, from, fromLines, room);
      if (cut) {
        slots[slot].push({
          index,
          piece: { from, to: cut.y, scale: 1 },
          continues: true,
          scale: 1,
          height: cut.y - from,
        });
        from = cut.y;
        fromLines = cut.lines;
        open();
        continue;
      }
      if (slots[slot].length) {
        open();
        continue;
      }
      // 빈 단에서도 안 들어가고 자를 자리도 없다 — 지금처럼 그 문항만 줄여 싣는다.
      const scale = Math.min(1, Math.max(1, capacity(slot) - gap) / rest);
      slots[slot].push({
        index,
        piece: from > 0 ? { from, to: height, scale } : undefined,
        continues: false,
        scale,
        height: rest * scale,
      });
      used += rest * scale;
      pending = gap;
      break;
    }
  }

  const pages: PackedPage[] = [];
  for (let first = 0; first < slots.length; first += columns) {
    const page: PackedPage = {
      indices: [],
      splitIndex: 0,
      scales: [],
      whitespace: [],
      pieces: [],
    };
    for (let column = 0; column < columns; column++) {
      const entries = slots[first + column] ?? [];
      for (const entry of entries) {
        page.indices.push(entry.index);
        page.scales.push(entry.scale);
        page.pieces!.push(entry.piece);
      }
      page.whitespace!.push(
        ...whitespaceOf(entries, capacity(first + column), gap),
      );
      if (column === 0) page.splitIndex = page.indices.length;
    }
    pages.push(page);
  }
  return pages;
}

/** 남은 자리 안에서 가장 아래의 자를 자리 — 앞 · 뒷 조각의 본문 글줄이 `FLOW_MIN_LINES` 이상인 것만. */
export function bestCut(
  flow: FlowInfo,
  from: number,
  fromLines: number,
  room: number,
) {
  let best: FlowInfo["cuts"][number] | undefined;
  for (const cut of flow.cuts) {
    if (cut.y <= from || cut.y - from > room) continue;
    if (cut.lines - fromLines < FLOW_MIN_LINES) continue;
    if (flow.lines - cut.lines < FLOW_MIN_LINES) continue;
    if (!best || cut.y > best.y) best = cut;
  }
  return best;
}

/**
 * 한 단의 항목별 아래 여백. 잘려서 이어지는 조각으로 끝나는 단은 문항 사이 간격(`gap`)만 두고 이어지는 조각 아래는 0 이다.
 * 그 밖의 단은 수학 쪽 나누기와 같이 남은 높이를 항목 수로 나눠 나눈다(최대 `max(gap, 120)`).
 * 단 높이를 넘지 않게 마지막 항목의 여백은 남는 만큼만이다.
 */
function whitespaceOf(entries: Entry[], capacity: number, gap: number) {
  if (!entries.length) return [];
  const last = entries.at(-1)!;
  if (last.continues) return entries.map((entry) => (entry === last ? 0 : gap));
  const visible = entries.reduce((sum, entry) => sum + entry.height, 0);
  const left = Math.max(0, capacity - visible);
  const share = Math.min(Math.max(gap, 120), left / entries.length);
  if (share >= gap) return entries.map(() => share);
  return entries.map((_, k) =>
    k < entries.length - 1
      ? gap
      : Math.max(0, left - gap * (entries.length - 1)),
  );
}
