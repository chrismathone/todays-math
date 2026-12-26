/**
 * 듣기평가 연습 — 학생 신호 기록기(D-166 · listen-signals). 브라우저 · React 를 모르는 순수 부품이다(시험이 가짜 시계 · 가짜
 * 보내기로 그대로 부른다). React 훅은 `usePracticeSignals.ts`.
 *
 *  - 사건은 메모리에 모으기만 한다 — 🔴 키 하나마다 네트워크를 쓰지 않는다(학생 화면을 느리게 하지 않는다).
 *  - 보내는 때: 걸음이 바뀔 때(`begin`) · 모은 크기가 `PRACTICE_SIGNAL_PACKET_SOFT_BYTES` 에 닿을 때 · 가장 오래된 사건이 30초를
 *    넘길 때(다음 사건을 적을 때 본다 — 타이머를 돌리지 않는다) · 떠날 때(`leave` — beacon).
 *  - 실패하면 같은 꾸러미 id 로 **한 번** 다시 보낸다(서버가 두 번째를 한 번으로 친다). 또 실패하면 버리고 다음 꾸러미에
 *    `netFail`(signal)을 적는다. 4xx(남의 판 · 끝난 판 · 너무 큼)는 다시 보내지 않는다. 409 한 번 · 그 밖의 4xx 가
 *    `MAX_REFUSED` 번 잇달면 그 화면은 닫는다(더 적지도 보내지도 않는다).
 *  - 떠날 때는 아직 답을 못 받은 꾸러미와 남은 사건을 `sendBeacon` 으로 — 꾸러미마다 따로(브라우저가 64 KiB 까지만 싣는다 —
 *    꾸러미 상한 60 KiB).
 *  - 떠난 화면이 뒤로 가기 캐시(bfcache)에서 살아나면 `reopen()` — 새 화면(session · 차례 0 · 시각 원점)으로 다시 적는다(검토 S4).
 * 🔴 이 파일은 학생 화면 쪽이라 `@/lib/english/**` 를 import 하지 않는다(영어 울타리) — 계약만.
 */
import {
  PRACTICE_SIGNAL_MAX_EVENTS,
  PRACTICE_SIGNAL_PACKET_SOFT_BYTES,
  practiceSignalBytes,
  type PracticeSignalEventInput,
  type PracticeSignalPacketInput,
  type PracticeSignalStep,
} from "@/contracts/listeningPracticeSignals.contract";

/** 사건에서 `t` 를 뺀 꼴 — 시각은 기록기가 넣는다 */
export type SignalEventBody = PracticeSignalEventInput extends infer E
  ? E extends { t: number }
    ? Omit<E, "t">
    : never
  : never;

export type SendResult = "ok" | "retry" | "drop";
export interface SignalTransport {
  /** 보통 보내기 — 받았으면 ok · 망 오류 · 5xx 면 retry · 4xx 면 drop. 상태 코드(망 끊김은 0)를 같이 */
  post(
    url: string,
    body: string,
  ): Promise<{ result: SendResult; status: number }>;
  /** 떠날 때(`navigator.sendBeacon`) — 브라우저가 받아 줬으면 true */
  beacon(url: string, body: string): boolean;
}

export interface SignalRecorderOptions {
  url: string;
  /** 단조 시계(`performance.now()`) */
  now(): number;
  /** 벽시계(`Date.now()`) */
  wall(): number;
  newId(): string;
  transport: SignalTransport;
  /** 다시 보내기를 미루는 자리(`setTimeout`) */
  schedule(run: () => void, ms: number): void;
  retryMs?: number;
  maxAgeMs?: number;
  /** 꾸러미를 먼저 보내는 크기(시험이 줄여 잰다) */
  softBytes?: number;
}

/** 꾸러미 머리(꾸러미 id · 화면 · 차례 · 걸음 · 보낸 때)의 넉넉한 크기 */
const ENVELOPE_BYTES = 320;
/** 거절(4xx)이 이만큼 잇달면 다음 것도 거절이다 — 그만 보낸다(2026-12-26 — 켜 둔 화면 하나가 400 을 천 번 넘게 받았다) */
const MAX_REFUSED = 3;

export class PracticeSignalRecorder {
  private sessionId: string;
  private origin: number;
  private seq = 0;
  private step: PracticeSignalStep = "page";
  private round = 0;
  private buffer: PracticeSignalEventInput[] = [];
  private bytes = 0;
  private lastT = 0;
  private readonly unacked = new Map<string, string>();
  private stopped = false;
  /** 신호 서버의 409는 이 판 자체가 닫혔거나 한도를 다 썼다는 뜻이다. 잇단 거절로도 닫는다. */
  private closed = false;
  /** 잇달아 거절된 수 — 하나라도 받아 주면 0 */
  private refused = 0;
  /** 버린 꾸러미 수(다시 보내도 실패) — 시험 · 화면 진단용 */
  dropped = 0;

  constructor(private readonly options: SignalRecorderOptions) {
    this.sessionId = options.newId();
    this.origin = options.now();
  }

  /** 판 화면 한 번 — `t` 의 원점 */
  get session(): string {
    return this.sessionId;
  }

  /**
   * 떠난 화면이 다시 살아났다(뒤로 가기 캐시) — 새 화면으로 다시 적는다. 앞 화면은 `leave` 로 닫혔으므로 거기 잇지 않는다
   * (계산은 화면마다 원점이 다르다). 걸음은 그대로 — 화면이 `begin` 으로 다시 알린다.
   */
  reopen(): void {
    if (this.closed) return;
    this.sessionId = this.options.newId();
    this.origin = this.options.now();
    this.seq = 0;
    this.lastT = 0;
    this.buffer = [];
    this.bytes = 0;
    this.stopped = false;
  }

  private t(): number {
    this.lastT = Math.max(
      this.lastT,
      Math.max(0, Math.round(this.options.now() - this.origin)),
    );
    return this.lastT;
  }

  /** 사건 하나를 적는다 — 네트워크 없음(크기 · 나이가 차면 그때 한 번 보낸다) */
  record(event: SignalEventBody): void {
    if (this.stopped) return;
    const full = { ...event, t: this.t() } as PracticeSignalEventInput;
    this.buffer.push(full);
    this.bytes += practiceSignalBytes(JSON.stringify(full)) + 1;
    const soft =
      (this.options.softBytes ?? PRACTICE_SIGNAL_PACKET_SOFT_BYTES) -
      ENVELOPE_BYTES;
    const oldest = this.buffer[0]!.t;
    if (
      this.bytes >= soft ||
      this.buffer.length >= PRACTICE_SIGNAL_MAX_EVENTS ||
      full.t - oldest >= (this.options.maxAgeMs ?? 30_000)
    )
      this.flush();
  }

  /** 걸음이 바뀐다 — 앞 걸음의 사건을 보내고 새 걸음으로 */
  begin(step: PracticeSignalStep, round: number): void {
    if (step === this.step && round === this.round) return;
    this.flush();
    this.step = step;
    this.round = round;
  }

  private take() {
    if (!this.buffer.length) return null;
    const id = this.options.newId();
    const packet: PracticeSignalPacketInput = {
      v: 1,
      packetId: id,
      session: this.sessionId,
      seq: this.seq++,
      step: this.step,
      round: this.round,
      sentT: this.t(),
      sentAt: Math.round(this.options.wall()),
      events: this.buffer,
    };
    this.buffer = [];
    this.bytes = 0;
    const body = JSON.stringify(packet);
    this.unacked.set(id, body);
    const diagnosticOnly = packet.events.every(
      (e) => e.type === "netFail" && e.what === "signal",
    );
    return { id, body, diagnosticOnly };
  }

  /** 모은 사건을 지금 보낸다(기다리지 않는다) */
  flush(): void {
    const next = this.take();
    if (next) void this.send(next, 0);
  }

  private async send(
    packet: { id: string; body: string; diagnosticOnly: boolean },
    attempt: number,
  ) {
    const { id, body } = packet;
    if (!this.unacked.has(id)) return;
    let outcome: { result: SendResult; status: number };
    try {
      outcome = await this.options.transport.post(this.options.url, body);
    } catch {
      outcome = { result: "retry", status: 0 };
    }
    if (!this.unacked.has(id)) return; // 떠날 때 beacon 으로 이미 보냈다
    if (outcome.result === "drop") this.refused++;
    else if (outcome.result === "ok") this.refused = 0;
    if (outcome.status === 409 || this.refused >= MAX_REFUSED) {
      this.closed = true;
      this.stopped = true;
      this.dropped += this.unacked.size + Number(this.buffer.length > 0);
      this.unacked.clear();
      this.buffer = [];
      this.bytes = 0;
      return;
    }
    if (outcome.result !== "retry") {
      if (outcome.result === "drop") this.dropped++;
      this.unacked.delete(id);
      return;
    }
    if (attempt === 0) {
      this.options.schedule(
        () => void this.send(packet, 1),
        this.options.retryMs ?? 2_000,
      );
      return;
    }
    this.unacked.delete(id);
    this.dropped++;
    // 실패 진단만 보낸 요청의 실패가 다음 진단을 만들지 않게 한다.
    if (!packet.diagnosticOnly)
      this.record({ type: "netFail", what: "signal", status: outcome.status });
  }

  /**
   * 떠난다 — `leave` 를 적고, 답을 못 받은 꾸러미와 남은 사건을 beacon 으로. `via` 없이 부르면(화면이 가려짐) `leave` 를
   * 적지 않고 보내기만 한다(폰은 가려진 뒤 페이지가 그대로 닫힐 수 있다).
   */
  leave(via?: "exit" | "pagehide"): void {
    if (this.stopped) return;
    if (via) this.record({ type: "leave", via });
    const last = this.take();
    // 브라우저는 떠나는 요청을 합계 64 KiB 까지만 싣는다 — 넘치면 뒤의 것이 거절된다. 그래서 `leave` 가 든 마지막 꾸러미를
    // 먼저, 그다음 답을 못 받은 앞 꾸러미(보통은 30초치 · 몇 KB)를 보낸다.
    const order = [...this.unacked.keys()];
    if (last) order.unshift(order.pop()!);
    for (const id of order) {
      if (
        !this.options.transport.beacon(this.options.url, this.unacked.get(id)!)
      )
        this.dropped++;
      this.unacked.delete(id);
    }
    if (via) this.stopped = true;
  }

  /** 시험용 — 아직 답을 못 받은 꾸러미 id */
  get pendingIds(): string[] {
    return [...this.unacked.keys()];
  }
}
