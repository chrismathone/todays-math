"use client";

/**
 * 듣기평가 연습 — 학생 신호를 모으는 훅(D-166 · listen-signals). 판 화면(문항 판 · 실전) 하나에 하나.
 *
 * 화면이 하는 일은 둘뿐이다 — 걸음이 바뀔 때 `begin(step, round)`, 일이 일어날 때 `record({ type, … })`. 나가기 단추는 `exit()`.
 * 꽂을 자리(사건 → 화면 부품 · 콜백)는 보고서 `docs/planning/tracks/reports/listening-practice-20261210/signals.md` §5 표.
 * 훅이 스스로 적는 것: 판 화면 열기(`open` — 새로 고침 · 이어 하기) · 기기(`device`) · 입력 수단(`input`) · 화면 이탈 · 창 초점 ·
 * 떠남(`pagehide`). 화면이 가려지면(폰에서 앱 바꾸기) 모은 것을 beacon 으로 먼저 보낸다. 떠난 화면이 뒤로 가기 캐시에서
 * 살아나면(`pageshow` 의 `persisted`) 새 화면으로 다시 연다(`open` back_forward · 이어 하기 — 검토 S4).
 *
 * 🔴 키 하나마다 네트워크를 쓰지 않는다(`signalRecorder.ts`). `record` 는 배열에 넣고 크기만 더한다.
 * 🔴 학생 화면을 느리게 하지 않는다 — 보내기는 기다리지 않고(`void`), 실패는 화면에 알리지 않는다(기록에만 `netFail`).
 * 🔴 학생 화면 파일(`PracticeItemFlow` · `PracticeDictation` · `PracticeExam`)은 이 갈래가 고치지 않았다 — 학생 화면 갈래가 꽂는다.
 */
import { useEffect, useMemo, useRef } from "react";
import {
  deviceKindOf,
  type PracticeSignalStep,
} from "@/contracts/listeningPracticeSignals.contract";
import {
  PracticeSignalRecorder,
  type SignalEventBody,
  type SignalTransport,
} from "./signalRecorder";

export interface PracticeSignals {
  /** 걸음이 바뀐다(앞 걸음의 사건을 보낸다) — 걸음 · 번호는 계약 `PRACTICE_SIGNAL_STEPS` 의 주석 */
  begin(step: PracticeSignalStep, round: number): void;
  /** 사건 하나 — 시각은 훅이 넣는다 */
  record(event: SignalEventBody): void;
  /** 지금까지 모은 것을 보낸다(기다리지 않는다) */
  flush(): void;
  /** 나가기 단추 — `leave`(exit)를 적고 beacon 으로 보낸다 */
  exit(): void;
}

export interface PracticeSignalTarget {
  kind: "run" | "exam";
  id: string;
  /** 이미 시작한 판을 이어 열었다(새 판이 아니다) */
  resume: boolean;
}

export function signalUrl(target: Pick<PracticeSignalTarget, "kind" | "id">) {
  return `/api/english/learn/listening/practice/${target.kind === "run" ? "runs" : "exams"}/${target.id}/signals`;
}

export const browserSignalTransport: SignalTransport = {
  async post(url, body) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body,
      });
      if (response.ok) return { result: "ok", status: response.status };
      return {
        result:
          response.status >= 500 || response.status === 429 ? "retry" : "drop",
        status: response.status,
      };
    } catch {
      return { result: "retry", status: 0 };
    }
  },
  beacon(url, body) {
    if (typeof navigator === "undefined" || !navigator.sendBeacon) return false;
    // JSON 형 Blob 을 막는 브라우저가 있어 글 형으로 — 서버는 형을 보지 않고 JSON 으로 읽는다
    return navigator.sendBeacon(
      url,
      new Blob([body], { type: "text/plain;charset=UTF-8" }),
    );
  },
};

const NAV = new Set(["navigate", "reload", "back_forward"]);
function navigationType(): "navigate" | "reload" | "back_forward" | "other" {
  const entry = performance.getEntriesByType?.("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  const type = entry?.type ?? "other";
  return NAV.has(type)
    ? (type as "navigate" | "reload" | "back_forward")
    : "other";
}

/** `target` 이 null 이면 아무것도 적지 않는다(판을 열기 전 · 시연) */
export function usePracticeSignals(
  target: PracticeSignalTarget | null,
  transport: SignalTransport = browserSignalTransport,
): PracticeSignals {
  const recorder = useRef<PracticeSignalRecorder | null>(null);
  const key = target ? `${target.kind}:${target.id}` : null;
  const resume = target?.resume ?? false;

  useEffect(() => {
    if (!key) return;
    const [kind, id] = key.split(":") as ["run" | "exam", string];
    const r = new PracticeSignalRecorder({
      url: signalUrl({ kind, id }),
      now: () => performance.now(),
      wall: () => Date.now(),
      newId: () => crypto.randomUUID(),
      transport,
      schedule: (run, ms) => void setTimeout(run, ms),
    });
    recorder.current = r;
    const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const opened = (
      nav: "navigate" | "reload" | "back_forward" | "other",
      resumed: boolean,
    ) => {
      r.record({ type: "open", nav, resume: resumed });
      r.record({
        type: "device",
        w: Math.round(window.innerWidth),
        h: Math.round(window.innerHeight),
        touch: coarse,
        kind: deviceKindOf(window.innerWidth, window.innerHeight, coarse),
      });
    };
    opened(navigationType(), resume);
    const seen = new Set<string>();
    const input = (
      via: "touch" | "mouse" | "pen" | "keyboard" | "softkeyboard",
    ) => {
      if (seen.has(via)) return;
      seen.add(via);
      r.record({ type: "input", via });
    };
    const onPointer = (event: PointerEvent) =>
      input(
        event.pointerType === "touch" || event.pointerType === "pen"
          ? event.pointerType
          : "mouse",
      );
    // 폰 화면 자판은 keydown 의 key 가 «Unidentified» · «Process»
    const onKey = (event: KeyboardEvent) =>
      input(
        event.key === "Unidentified" || event.key === "Process"
          ? "softkeyboard"
          : "keyboard",
      );
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        r.record({ type: "hidden" });
        r.leave();
      } else r.record({ type: "visible" });
    };
    const onBlur = () => r.record({ type: "blur" });
    const onFocus = () => r.record({ type: "focus" });
    // 떠날 때는 늘 «떠남»을 적어 보낸다(캐시에 들어간 화면도 그대로 버려질 수 있다). 캐시에서 살아나면 새 화면으로 다시 연다.
    const onPageHide = () => r.leave("pagehide");
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      r.reopen();
      seen.clear();
      opened("back_forward", true);
    };
    window.addEventListener("pointerdown", onPointer, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", onKey, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pointerdown", onPointer, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      // 화면 안에서 다음 판으로 — 남은 것을 보통으로 보낸다
      r.flush();
      if (recorder.current === r) recorder.current = null;
    };
    // resume 은 판을 연 때의 값 하나만 본다 — 바뀌어도 다시 열지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, transport]);

  return useMemo<PracticeSignals>(
    () => ({
      begin: (step, round) => recorder.current?.begin(step, round),
      record: (event) => recorder.current?.record(event),
      flush: () => recorder.current?.flush(),
      exit: () => recorder.current?.leave("exit"),
    }),
    [],
  );
}
