/**
 * 듣기평가 연습 신호 — 꾸러미를 화면 한 번(session)씩 사건의 줄로 편다. 순수 함수.
 *
 *  - 한 화면 안의 간격은 사건의 상대 ms(`t`)로만 잰다 — 화면이 다르면(새로 고침 · 다시 열기) 원점이 달라 견주지 않는다.
 *  - 화면끼리의 차례는 서버가 받은 때(가장 이른 꾸러미)로 — 기기 시계는 믿지 않는다.
 *  - 이탈 구간 = 화면이 가려진 동안(`hidden` → `visible`) ∪ 창 초점을 잃은 동안(`blur` → `focus`). 시간 지표는 이 구간과
 *    겹치면 **뺀다**(빼고 «뺐다»를 센다 — 보고서 §4.2). 덜어 내지 않는 까닭: 돌아온 뒤 다시 집중하는 데 드는 시간까지는 못 덜어 낸다.
 */
import type {
  PracticeSignalEvent,
  PracticeSignalPacket,
  PracticeSignalStep,
} from "@/contracts/listeningPracticeSignals.contract";

export interface SignalPacketRow {
  packet: PracticeSignalPacket;
  /** 서버가 받은 때(ISO) */
  receivedAt: string;
}

export interface TimedEvent {
  e: PracticeSignalEvent;
  session: string;
  step: PracticeSignalStep;
  round: number;
  t: number;
}

export interface SignalSession {
  id: string;
  /** 이 화면의 꾸러미 가운데 가장 먼저 받은 때(ms) */
  firstReceivedAt: number;
  events: TimedEvent[];
  /** 이탈 구간 [시작, 끝)(t) — 겹치지 않게 합쳤다 */
  away: [number, number][];
  /** 화면이 가려진 횟수 · 합(ms) · 창 초점을 잃은 횟수 · 합(ms) */
  hidden: { count: number; ms: number };
  blur: { count: number; ms: number };
  /** 이 화면의 마지막 시각(사건 또는 보낸 때) */
  lastT: number;
}

/** 꾸러미들 → 화면들(받은 차례). 같은 화면 · 같은 차례(seq)가 두 번이면 먼저 받은 것 하나 */
export function sessionsOf(rows: readonly SignalPacketRow[]): SignalSession[] {
  const bySession = new Map<
    string,
    { first: number; packets: SignalPacketRow[] }
  >();
  for (const row of rows) {
    const at = Date.parse(row.receivedAt);
    const entry = bySession.get(row.packet.session);
    if (!entry)
      bySession.set(row.packet.session, { first: at, packets: [row] });
    else {
      entry.first = Math.min(entry.first, at);
      entry.packets.push(row);
    }
  }
  const sessions: SignalSession[] = [];
  for (const [id, { first, packets }] of bySession) {
    const seen = new Set<number>();
    const ordered = [...packets]
      .sort(
        (a, b) =>
          a.packet.seq - b.packet.seq ||
          Date.parse(a.receivedAt) - Date.parse(b.receivedAt),
      )
      .filter((row) => {
        if (seen.has(row.packet.seq)) return false;
        seen.add(row.packet.seq);
        return true;
      });
    const events: TimedEvent[] = [];
    let lastT = 0;
    for (const { packet } of ordered) {
      lastT = Math.max(lastT, packet.sentT);
      for (const e of packet.events)
        events.push({
          e,
          session: id,
          step: packet.step,
          round: packet.round,
          t: e.t,
        });
    }
    // 꾸러미 차례 다음으로 t — 차례가 섞여 온 꾸러미도 시각 차례로(같은 t 는 꾸러미 · 사건 차례 그대로)
    events.sort((a, b) => a.t - b.t);
    if (events.length) lastT = Math.max(lastT, events.at(-1)!.t);
    const hidden = spans(events, "hidden", "visible", lastT);
    const blur = spans(events, "blur", "focus", lastT);
    sessions.push({
      id,
      firstReceivedAt: first,
      events,
      away: union([...hidden, ...blur]),
      hidden: { count: hidden.length, ms: total(hidden) },
      blur: { count: blur.length, ms: total(blur) },
      lastT,
    });
  }
  return sessions.sort(
    (a, b) => a.firstReceivedAt - b.firstReceivedAt || (a.id < b.id ? -1 : 1),
  );
}

function spans(
  events: readonly TimedEvent[],
  open: PracticeSignalEvent["type"],
  close: PracticeSignalEvent["type"],
  lastT: number,
): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null;
  for (const { e, t } of events) {
    if (e.type === open && start === null) start = t;
    else if (e.type === close && start !== null) {
      out.push([start, t]);
      start = null;
    }
  }
  // 돌아오지 않고 끝난 화면 — 마지막 시각까지
  if (start !== null) out.push([start, Math.max(start, lastT)]);
  return out;
}

const total = (list: readonly [number, number][]) =>
  list.reduce((sum, [a, b]) => sum + (b - a), 0);

function union(list: [number, number][]): [number, number][] {
  const sorted = [...list].sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const [a, b] of sorted) {
    const last = out.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

/** [a, b] 가 이탈 구간과 겹치나(끝이 닿기만 하면 겹침이 아니다) */
export function overlapsAway(
  session: Pick<SignalSession, "away">,
  a: number,
  b: number,
): boolean {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return session.away.some(([x, y]) => x < hi && y > lo);
}

/** 한 화면 안의 간격 — 이탈과 겹치면 값 없이 «뺐다» */
export interface Measured {
  ms: number | null;
  excluded: boolean;
}
export function measure(
  session: Pick<SignalSession, "away">,
  from: number,
  to: number,
): Measured {
  if (overlapsAway(session, from, to)) return { ms: null, excluded: true };
  return { ms: to - from, excluded: false };
}

/** 중앙값과 표본 수 — 시간 값은 평균이 아니라 중앙값(한 번 자리 비운 학생에 끌리지 않게) */
export interface MedianOf {
  median: number | null;
  n: number;
}
export function medianOf(
  values: readonly (number | null | undefined)[],
): MedianOf {
  const list = values
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v))
    .sort((a, b) => a - b);
  if (!list.length) return { median: null, n: 0 };
  const mid = Math.floor(list.length / 2);
  const median =
    list.length % 2 ? list[mid]! : (list[mid - 1]! + list[mid]!) / 2;
  return { median: Math.round(median), n: list.length };
}

/** 사건 고르기 */
export function ofType<K extends PracticeSignalEvent["type"]>(
  events: readonly TimedEvent[],
  type: K,
): (TimedEvent & { e: Extract<PracticeSignalEvent, { type: K }> })[] {
  return events.filter(
    (x): x is TimedEvent & { e: Extract<PracticeSignalEvent, { type: K }> } =>
      x.e.type === type,
  );
}
