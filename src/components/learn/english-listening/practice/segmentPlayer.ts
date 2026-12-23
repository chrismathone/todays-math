/**
 * 회차 음원 하나에서 문항 · 문장 구간(`startMs` ~ `endMs`)만 트는 재생기.
 * 음원 파일은 자르지 않는다(계약 — 시각은 회차 음원 안의 ms). 화면은 이 접점만 알고, 시험은 가짜 재생기를 넣는다.
 *
 * 틀 수 없으면 `done` 이 `SegmentPlayError` 로 거절된다(검토 B2 — 그 전에는 음원 오류를 몰라 듣기 화면이 멈췄다):
 *  - `blocked` 누름 밖의 첫 재생을 브라우저가 막았다 → 화면은 «듣기 시작»
 *  - `error`   음원을 못 받았다(404 · 409 · 망) — 까닭은 화면이 원천에 묻는다(`PracticeSource.mediaProblem`)
 *  - `stalled` 음원 머리가 안 오거나, 재생 중 시각이 한동안 그대로다(받기가 끊겼다)
 *  - `paused`  우리가 멈추지 않았는데 멈췄다 — 이어폰 빼기 · 잠금 화면 · 블루투스 멈춤 · 전화(2차 F2-1 — 그 전에는 멈춘 채
 *              거절도 끝도 없이 돌아 듣기 화면에 «나가기»만 남았다)
 */
export interface SegmentPlayback {
  /** 구간을 끝까지 들었으면 true · 멈췄으면(`stop` · 다른 구간) false · 틀 수 없으면 거절 */
  done: Promise<boolean>;
}

export type SegmentFailure = "blocked" | "error" | "stalled" | "paused";

/**
 * 재생을 지켜보는 손(학생 신호 — `usePracticeSignals` · 보고서 signals.md §5). 재생기는 부르기만 하고 결과를 기다리지 않는다.
 * 끝 · 끊김 · 실패는 `done` 으로 알 수 있어 여기 없다.
 */
export interface SegmentWatch {
  /** 소리가 처음 났다 — `delayMs` = 요청(`play`)에서 첫 재생까지 */
  playing?(delayMs: number): void;
  /** 재생 중 버퍼링이 끝났다 — 소리가 멈춰 기다린 ms(`waiting` → `playing`) */
  stall?(ms: number): void;
}

export class SegmentPlayError extends Error {
  constructor(
    readonly kind: SegmentFailure,
    /** 틀려던 주소(절대 주소) — 화면이 그 주소의 까닭을 원천에 묻는다 */
    readonly url: string,
  ) {
    super(`음원을 틀 수 없습니다(${kind}).`);
    this.name = "SegmentPlayError";
  }
}

export interface SegmentPlayer {
  /**
   * 구간을 튼다. 앞의 재생은 멈춘다(그 재생의 `done` 은 false).
   * `onTick` 은 구간 안에서 지난 ms 를 알린다(듣기 원의 남은 시간). 틀 수 없으면 `done` 이 거절된다.
   */
  play(
    url: string,
    startMs: number,
    endMs: number,
    onTick?: (elapsedMs: number) => void,
    /** 지켜보는 손 — 없어도 된다(시험의 가짜 재생기는 부르지 않을 수 있다) */
    watch?: SegmentWatch,
  ): SegmentPlayback;
  stop(): void;
  /** 누름 안에서 불러 소리를 깨운다 — 폰 브라우저는 누름 밖의 첫 재생을 막는다. 한 번 깨면 다시 하지 않는다. */
  unlock(): void;
  /** 빠르기(수정안의 배속 — 원장님 2026-12-14) · 틀고 있는 것에도 바로. 없는 재생기(시험의 가짜)는 1배속 */
  setRate?(rate: number): void;
  /** 지금 빠르기 */
  rate?(): number;
}

/** 구간 끝을 이만큼 앞에서 끊는다 — 다음 문장의 첫소리가 새지 않게(재생기 시각은 수십 ms 늦게 온다) */
const END_GUARD_MS = 40;
/** 끝을 기다리는 타이머의 가장 긴 간격 — 원의 남은 시간도 이 간격으로 간다(배경 탭에서는 늦어진다 — 그때는 timeupdate) */
const TICK_MS = 50;
/** 음원 머리(길이 · 시각)를 이만큼 기다린다 */
export const LOAD_TIMEOUT_MS = 15_000;
/** 재생 중 시각이 이만큼 그대로면 받기가 끊긴 것으로 본다 */
export const STALL_MS = 8_000;
/**
 * 깨우기에 쓰는 소리 없는 짧은 음원(8kHz · 10ms) — 빈 요소의 `play()` 는 바로 거절돼 폰(iOS)에서 깨워지지 않고,
 * 지난 주소로 깨우면 실전의 창 지난 음원을 한 번 더 부른다(검토 S5).
 */
const SILENT =
  "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

export function createAudioSegmentPlayer(): SegmentPlayer {
  let audio: HTMLAudioElement | null = null;
  let unlocked = false;
  let speed = 1;
  // 깨우기의 멈춤은 그 뒤에 진짜 재생이 없었을 때만 — 늦게 풀린 깨우기가 막 시작한 문장을 끊었다(2026-12-11 실측)
  let plays = 0;
  /** 지금 재생을 끝내는 손 — 끝(true) · 멈춤(false) · 실패(거절) */
  let current: {
    finish: (value: boolean) => void;
    fail: (kind: SegmentFailure) => void;
  } | null = null;

  const element = () => {
    if (!audio) {
      audio = new Audio();
      audio.preload = "auto";
    }
    return audio;
  };

  return {
    unlock() {
      const a = element();
      if (unlocked || !a.paused) return;
      // 소리 없이 한 번 틀었다 멈춘다 — 이 요소가 «사람이 튼 것»으로 기억된다.
      const at = plays;
      const muted = a.muted;
      a.muted = true;
      // 빈 요소 · 실전 걸음 주소(창이 지나면 409)는 소리 없는 음원으로 — 회차 음원이 걸려 있으면 그것으로
      if (!a.src || a.src.startsWith("data:") || /\/exams\//.test(a.src))
        a.src = SILENT;
      void a
        .play()
        .then(() => {
          unlocked = true;
          if (plays !== at) return;
          a.pause();
          a.muted = muted;
        })
        .catch(() => {
          if (plays === at) a.muted = muted;
        });
    },
    stop() {
      audio?.pause();
      current?.finish(false);
    },
    setRate(rate) {
      speed = rate;
      if (audio) {
        audio.defaultPlaybackRate = rate;
        audio.playbackRate = rate;
      }
    },
    rate: () => speed,
    play(url, startMs, endMs, onTick, watch) {
      plays++;
      const requested = performance.now();
      const a = element();
      a.pause();
      current?.finish(false);
      const absolute = new URL(url, window.location.href).href;
      const done = new Promise<boolean>((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout> | null = null;
        let lastAt = -1;
        let lastMoved = 0;
        // 버퍼링이 시작된 때(지켜보는 손이 있을 때만 잰다)
        let waitingSince: number | null = null;
        const onWaiting = () => {
          if (current === own && waitingSince === null)
            waitingSince = performance.now();
        };
        const onPlaying = () => {
          if (current !== own || waitingSince === null) return;
          const ms = performance.now() - waitingSince;
          waitingSince = null;
          try {
            watch?.stall?.(ms);
          } catch {
            // 지켜보는 손의 잘못이 재생을 멈추지 않는다
          }
        };
        const cleanup = () => {
          if (timer) clearTimeout(timer);
          timer = null;
          a.removeEventListener("loadedmetadata", ready);
          a.removeEventListener("timeupdate", check);
          a.removeEventListener("error", onError);
          a.removeEventListener("stalled", check);
          a.removeEventListener("pause", check);
          a.removeEventListener("waiting", onWaiting);
          a.removeEventListener("playing", onPlaying);
          if (current === own) current = null;
        };
        const own = {
          finish(value: boolean) {
            cleanup();
            resolve(value);
          },
          fail(kind: SegmentFailure) {
            cleanup();
            a.pause();
            reject(new SegmentPlayError(kind, absolute));
          },
        };
        current = own;
        const onError = () => own.fail("error");
        // 끝은 타이머와 재생 시각 알림(timeupdate) 둘 다로 본다 — 배경 탭은 타이머를 1초 넘게 늦춘다(검토 S3)
        function check() {
          if (current !== own) return;
          const at = a.currentTime * 1000;
          onTick?.(Math.max(0, Math.min(endMs, at) - startMs));
          if (at >= endMs - END_GUARD_MS || a.ended) {
            a.pause();
            own.finish(true);
            return;
          }
          // 우리가 멈출 때는 늘 먼저 이 재생을 끝낸다(멈추기 · 다른 구간 · 끝) — 그래서 여기서 멈춰 있으면 밖에서 멈춘 것.
          // 앞 재생을 멈춘 늦은 pause 알림은 이 재생이 이미 돌 때 와서(`paused` 거짓) 걸리지 않는다
          if (a.paused) {
            own.fail("paused");
            return;
          }
          const now = Date.now();
          if (at !== lastAt) {
            lastAt = at;
            lastMoved = now;
          } else if (now - lastMoved >= STALL_MS) {
            own.fail("stalled");
            return;
          }
          if (timer) clearTimeout(timer);
          const left = (endMs - END_GUARD_MS - at) / (a.playbackRate || 1);
          timer = setTimeout(check, Math.max(10, Math.min(TICK_MS, left)));
        }
        const begin = () => {
          if (timer) clearTimeout(timer);
          timer = null;
          a.currentTime = startMs / 1000;
          a.defaultPlaybackRate = speed;
          a.playbackRate = speed;
          a.play().then(
            () => {
              if (current !== own) return;
              lastAt = a.currentTime * 1000;
              lastMoved = Date.now();
              a.addEventListener("timeupdate", check);
              a.addEventListener("stalled", check);
              a.addEventListener("pause", check);
              if (watch) {
                try {
                  watch.playing?.(performance.now() - requested);
                } catch {
                  // 지켜보는 손의 잘못이 재생을 멈추지 않는다
                }
                a.addEventListener("waiting", onWaiting);
                a.addEventListener("playing", onPlaying);
              }
              check();
            },
            () => {
              if (current === own) own.fail("blocked");
            },
          );
        };
        function ready() {
          a.removeEventListener("loadedmetadata", ready);
          if (current === own) begin();
        }
        a.addEventListener("error", onError);
        if (a.src !== absolute) a.src = absolute;
        a.muted = false;
        if (a.readyState >= 1) begin();
        else {
          a.addEventListener("loadedmetadata", ready);
          timer = setTimeout(() => own.fail("stalled"), LOAD_TIMEOUT_MS);
          a.load();
        }
      });
      return { done };
    },
  };
}
