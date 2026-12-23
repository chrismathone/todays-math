/**
 * 듣기평가 연습 — 재생 하나를 학생 신호로 적는다(D-166 · 보고서 signals.md §5 «play · end · stop · audioFail · stall»).
 *
 *  - `play`  = 소리가 처음 난 때(재생기의 지켜보는 손 `playing`) · `delay` = 요청 → 첫 재생 · `auto` = 화면이 저절로 틀었다
 *  - `stall` = 재생 중 버퍼링(재생기의 `stall`)
 *  - `end` · `stop{at}` · `pause{at}` · `audioFail{code}` = 재생의 `done` — 끝까지(true) · 끊김(false) · 밖에서 멈춤(`paused`) · 실패
 *  - `at` = 그 구간 안에서 들은 자리(ms — 재생기의 `onTick`)
 *
 * 소리가 나기 전에 끊긴 재생(곧바로 다른 구간)은 적지 않는다 — 듣지 않은 재생이다.
 * 🔴 부르는 쪽의 재생을 바꾸지 않는다 — 같은 `done` 을 돌려주고, 적기는 기다리지 않는다(`usePracticeSignals` 머리말).
 */
import type { PracticeSignals } from "./usePracticeSignals";
import type { SignalTransport } from "./signalRecorder";
import {
  SegmentPlayError,
  type SegmentPlayback,
  type SegmentPlayer,
} from "./segmentPlayer";
import { PracticeSourceError } from "./source";

/** 신호를 적지 않는 원천의 보내기 자리 — 훅의 의존이 렌더마다 바뀌지 않게 하나로 둔다(대상이 null 이라 부르지 않는다) */
export const NO_SIGNAL_TRANSPORT: SignalTransport = {
  post: async () => ({ result: "drop", status: 0 }),
  beacon: () => false,
};

/** 연습 · 실전 사건 전송이 망 · 5xx 로 실패했다 — `netFail{event}` 의 상태 코드(망 끊김 0) */
export function eventFailStatus(reason: unknown): number {
  const status = reason instanceof PracticeSourceError ? reason.status : 0;
  return Math.max(0, Math.min(599, Math.round(status)));
}

const AT_MAX = 3_600_000;
const whole = (ms: number) =>
  Math.max(0, Math.min(AT_MAX, Math.round(Number.isFinite(ms) ? ms : 0)));

export function playWithSignals(
  signals: PracticeSignals,
  player: SegmentPlayer,
  url: string,
  startMs: number,
  endMs: number,
  options: {
    /** 문장 번호 — 없으면 문항(실전은 걸음) 음원 전체 */
    s?: number;
    auto?: boolean;
    onTick?: (elapsedMs: number) => void;
  } = {},
): SegmentPlayback {
  const { s, auto, onTick } = options;
  const sentence = s === undefined ? {} : { s };
  let started = false;
  let at = 0;
  const playback = player.play(
    url,
    startMs,
    endMs,
    (elapsed) => {
      at = elapsed;
      onTick?.(elapsed);
    },
    {
      playing(delayMs) {
        started = true;
        signals.record({
          type: "play",
          ...sentence,
          delay: whole(delayMs),
          ...(auto ? { auto: true } : {}),
        });
      },
      stall(ms) {
        signals.record({ type: "stall", ...sentence, ms: whole(ms) });
      },
    },
  );
  playback.done.then(
    (ended) => {
      if (!started) return;
      signals.record(
        ended
          ? { type: "end", ...sentence }
          : { type: "stop", ...sentence, at: whole(at) },
      );
    },
    (reason: unknown) => {
      const kind = reason instanceof SegmentPlayError ? reason.kind : null;
      if (kind === "paused") {
        if (started)
          signals.record({ type: "pause", ...sentence, at: whole(at) });
        return;
      }
      signals.record({
        type: "audioFail",
        ...sentence,
        ...(kind ? { code: kind } : {}),
      });
    },
  );
  return playback;
}
