import {
  watchEvidenceProgressSchema,
  type WatchEvidenceProgress,
} from "@/contracts/lectureWatchEvidence.contract";
import type { WatchReport } from "@/lib/learn/watchEvidence";

type Open =
  | {
      source: "list" | "student_srs";
      lectureId: string;
      providerVideoId: string;
    }
  | { lectureCode: string; lectureId: string; providerVideoId: string }
  | { slug: string; providerVideoId: string };

type Signal = Omit<WatchReport, "receivedAtMs">;

export function createWatchReporter(
  open: Open,
  options?: {
    studentId?: string;
    onAccepted?: (watch: WatchEvidenceProgress) => void;
  },
) {
  const base =
    "slug" in open
      ? "/api/learn/textbook/watch"
      : "lectureCode" in open
        ? "/api/learn/l/watch"
        : "/api/learn/watch";
  const queue: (Signal & { sequence: number })[] = [];
  let sequence = 0;
  let sessionId: string | undefined;
  let sending = false;
  let requested = false;
  let keepalive = false;
  let hasPlayed = false;
  let closed = false;
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  async function send(path: string, body: object) {
    const response = await fetch(`${base}/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(options?.studentId ? { "x-student-id": options.studentId } : {}),
      },
      body: JSON.stringify(body),
      keepalive,
    });
    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 429
    )
      stopped = true;
    if (!response.ok) throw new Error("시청 보고를 받지 못했습니다.");
    return (await response.json()).data;
  }

  async function flush() {
    if (
      sending ||
      stopped ||
      (sessionId ? !queue.length : !requested) ||
      retry !== undefined
    )
      return;
    sending = true;
    try {
      if (!sessionId) {
        const opened = await send("sessions", open);
        if (typeof opened?.id !== "string")
          throw new Error("시청 세션 응답을 확인해 주세요.");
        sessionId = opened.id;
      }
      while (queue.length) {
        const head = queue[0]!;
        const ack = await send("events", {
          ...head,
          sessionId,
          ...("lectureCode" in open ? { lectureCode: open.lectureCode } : {}),
        });
        if (ack?.sequence !== head.sequence)
          throw new Error("시청 보고 응답 순번이 다릅니다.");
        queue.shift();
        if (!closed && options?.onAccepted) {
          const watch = watchEvidenceProgressSchema.safeParse(ack.watch);
          if (watch.success) options.onAccepted(watch.data);
        }
      }
    } catch {
      if (!stopped && !closed)
        retry = setTimeout(() => {
          retry = undefined;
          void flush();
        }, 1500);
    } finally {
      sending = false;
    }
  }

  return {
    start() {
      if (closed || stopped) return;
      requested = true;
      void flush();
    },
    report(
      kind: Signal["kind"],
      seconds: number,
      playbackRate: number,
      persistent = false,
    ) {
      if (closed || stopped || !Number.isFinite(seconds)) return;
      // 이어 보기 위치로 옮기는 동안에는 재생기가 0초를 먼저 보고할 수 있다.
      if (!hasPlayed && kind === "buffering") return;
      if (kind === "playing") hasPlayed = true;
      requested = true;
      keepalive ||= persistent;
      // 장기 통신 장애에서 브라우저 메모리와 오래된 위치의 연속 재전송을 제한한다.
      if (queue.length >= 64) {
        stopped = true;
        return;
      }
      queue.push({
        kind,
        positionMs: Math.max(0, Math.round(seconds * 1000)),
        playbackRate,
        sequence: ++sequence,
      });
      if (persistent && retry !== undefined) {
        clearTimeout(retry);
        retry = undefined;
      }
      void flush();
    },
    close() {
      closed = true;
      if (!queue.length) requested = false;
      keepalive = true;
      if (retry !== undefined) clearTimeout(retry);
      retry = undefined;
      void flush();
    },
  };
}
