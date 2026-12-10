/**
 * 회차 음원 하나에서 문항 · 문장 구간(`startMs` ~ `endMs`)만 트는 재생기.
 * 음원 파일은 자르지 않는다(계약 — 시각은 회차 음원 안의 ms). 화면은 이 접점만 알고, 시험은 가짜 재생기를 넣는다.
 */
export interface SegmentPlayback {
  /** 구간을 끝까지 들었으면 true · 멈췄으면(`stop` · 다른 구간) false */
  done: Promise<boolean>;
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
  ): SegmentPlayback;
  stop(): void;
  /** 누름 안에서 불러 소리를 깨운다 — 폰 브라우저는 누름 밖의 첫 재생을 막는다. */
  unlock(): void;
}

/** 구간 끝을 이만큼 앞에서 끊는다 — 다음 문장의 첫소리가 새지 않게(재생기 시각은 수십 ms 늦게 온다) */
const END_GUARD_MS = 40;
const POLL_MS = 50;

export function createAudioSegmentPlayer(): SegmentPlayer {
  let audio: HTMLAudioElement | null = null;
  let finish: ((value: boolean) => void) | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  // 깨우기의 멈춤은 그 뒤에 진짜 재생이 없었을 때만 — 늦게 풀린 깨우기가 막 시작한 문장을 끊었다(2026-12-11 실측)
  let plays = 0;

  const element = () => {
    if (!audio) {
      audio = new Audio();
      audio.preload = "auto";
    }
    return audio;
  };
  const settle = (value: boolean) => {
    if (timer) clearInterval(timer);
    timer = null;
    const f = finish;
    finish = null;
    f?.(value);
  };

  return {
    unlock() {
      const a = element();
      if (!a.paused) return;
      // 소리 없이 한 번 틀었다 멈춘다 — 이 요소가 «사람이 튼 것»으로 기억된다.
      const at = plays;
      const muted = a.muted;
      a.muted = true;
      void a
        .play()
        .then(() => {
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
      settle(false);
    },
    play(url, startMs, endMs, onTick) {
      plays++;
      const a = element();
      a.pause();
      settle(false);
      const done = new Promise<boolean>((resolve, reject) => {
        finish = resolve;
        const absolute = new URL(url, window.location.href).href;
        if (a.src !== absolute) a.src = absolute;
        a.muted = false;
        const begin = () => {
          a.currentTime = startMs / 1000;
          a.play().then(
            () => {
              timer = setInterval(() => {
                const at = a.currentTime * 1000;
                onTick?.(Math.max(0, Math.min(endMs, at) - startMs));
                if (at >= endMs - END_GUARD_MS || a.ended) {
                  a.pause();
                  settle(true);
                }
              }, POLL_MS);
            },
            (reason: unknown) => {
              finish = null;
              reject(reason);
            },
          );
        };
        if (a.readyState >= 1) begin();
        else {
          const ready = () => {
            a.removeEventListener("loadedmetadata", ready);
            begin();
          };
          a.addEventListener("loadedmetadata", ready);
          a.load();
        }
      });
      return { done };
    },
  };
}
