"use client";

/**
 * «듣기 문항»의 재생 — 소리는 하나, 구간은 문항이나 문장(2026-12-22).
 * 음원은 묶음 전체 한 벌이라 시각으로 잘라 듣는다. 본문(대본 · 보기 · 음원)은 고른 묶음만 읽어 두고 다시 쓴다.
 * 지금 자리는 따로 둔 저장소로 알린다 — 재생하는 동안 목록이 다시 그려지지 않는다.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  EnglishItemRef,
  EnglishItemRow,
} from "@/contracts/englishItem.contract";
import type { ListeningPracticeItem } from "@/contracts/listeningPractice.contract";
import { itemKey } from "./itemsModel";
import {
  PracticeRequestError,
  practiceErrorText,
  type PreviewSet,
  type TeacherPracticeSource,
} from "./source";

export const RATES = [
  [0.8, "느리게"],
  [1, "보통"],
  [1.2, "빠르게"],
] as const;

function createPosition() {
  let ms = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => ms,
    set(next: number) {
      if (next === ms) return;
      ms = next;
      listeners.forEach((l) => l());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
export type PositionStore = ReturnType<typeof createPosition>;
/** 지금 자리(문항의 처음부터 ms). 고른 문항이 재생하는 문항이 아니면 0 */
export const usePosition = (store: PositionStore, mine: boolean) =>
  useSyncExternalStore(
    store.subscribe,
    () => (mine ? store.get() : 0),
    () => 0,
  );

export function useItemPlayer(source: TeacherPracticeSource) {
  const audio = useRef<HTMLAudioElement>(null);
  const position = useMemo(createPosition, []);
  const bodies = useRef(new Map<string, Promise<PreviewSet>>());
  /** 마지막으로 누른 것 — 늦게 온 앞의 답은 버린다 */
  const wanted = useRef(0);
  /** 지금 구간 — 음원 안의 ms */
  const span = useRef<{ start: number; from: number; to: number } | null>(null);
  const rateRef = useRef(1);
  const [rate, setRateState] = useState(1);
  const [track, setTrack] = useState<{
    key: string;
    state: "loading" | "playing" | "paused";
  } | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(
    null,
  );

  const body = useCallback(
    (ref: EnglishItemRef): Promise<PreviewSet> => {
      const id = `${ref.setId}@${ref.version}`;
      const have = bodies.current.get(id);
      if (have) return have;
      const load = source.previewSet(ref.setId).catch((cause: unknown) => {
        // 만든 자료의 본문 길은 연습 세트보다 늦게 열린다 — «세트가 없다»고 말하지 않는다
        if (
          ref.store === "listening_set" &&
          cause instanceof PracticeRequestError &&
          cause.status === 404
        )
          throw new PracticeRequestError(
            "만든 자료의 대본과 음원은 아직 여기서 열 수 없습니다.",
            404,
            cause.code,
          );
        throw cause;
      });
      bodies.current.set(id, load);
      // 못 읽은 것은 남기지 않는다 — 다시 누르면 다시 읽는다
      load.catch(() => bodies.current.delete(id));
      return load;
    },
    [source],
  );
  const itemBody = useCallback(
    async (ref: EnglishItemRef): Promise<ListeningPracticeItem> => {
      const item = (await body(ref)).set.items.find(
        (i) => i.itemId === ref.itemId,
      );
      if (!item) throw new Error("no item");
      return item;
    },
    [body],
  );

  const pause = useCallback(() => {
    wanted.current += 1;
    audio.current?.pause();
    setTrack((t) => (t ? { ...t, state: "paused" } : t));
  }, []);

  /** 문항(또는 그 안의 한 문장)을 튼다. `from` 은 문항의 처음부터 ms */
  const play = useCallback(
    async (
      row: Pick<EnglishItemRow, "ref">,
      { sentence, from = 0 }: { sentence?: number; from?: number } = {},
    ) => {
      const key = itemKey(row);
      const turn = ++wanted.current;
      audio.current?.pause();
      setError(null);
      setTrack({ key, state: "loading" });
      try {
        const item = await itemBody(row.ref);
        const el = audio.current;
        if (turn !== wanted.current || !el) return;
        const url = source.audioUrl(row.ref.setId, item.audio.assetId);
        if (!url) {
          setTrack(null);
          setError({ key, message: "음원이 없는 문항입니다." });
          return;
        }
        const line =
          sentence === undefined ? null : (item.sentences[sentence] ?? null);
        const start = item.audio.startMs;
        const at = line ? line.startMs : start + from;
        span.current = { start, from: at, to: line?.endMs ?? item.audio.endMs };
        if (el.getAttribute("src") !== url) el.src = url;
        el.currentTime = at / 1000;
        el.playbackRate = rateRef.current;
        position.set(at - start);
        setTrack({ key, state: "playing" });
        await el.play();
      } catch (cause) {
        if (turn !== wanted.current) return;
        setTrack(null);
        setError({
          key,
          message:
            cause instanceof DOMException
              ? "음원을 재생하지 못했습니다."
              : practiceErrorText(cause),
        });
      }
    },
    [itemBody, position, source],
  );

  const toggle = useCallback(
    (row: Pick<EnglishItemRow, "ref">) => {
      if (track?.key === itemKey(row) && track.state !== "paused") pause();
      else if (track?.key === itemKey(row) && span.current) {
        // 멈춘 자리에서 잇는다 — 문항의 끝이었으면 처음부터
        const { start, to } = span.current;
        const at = position.get();
        void play(row, { from: start + at >= to - 100 ? 0 : at });
      } else void play(row);
    },
    [track, pause, play, position],
  );

  const seek = useCallback(
    (row: Pick<EnglishItemRow, "ref">, ms: number) => {
      const el = audio.current;
      if (track?.key !== itemKey(row) || !span.current || !el) {
        void play(row, { from: ms });
        return;
      }
      position.set(ms);
      el.currentTime = (span.current.start + ms) / 1000;
    },
    [track, play, position],
  );
  const setRate = useCallback((next: number) => {
    rateRef.current = next;
    setRateState(next);
    if (audio.current) audio.current.playbackRate = next;
  }, []);

  const tick = useCallback(() => {
    const el = audio.current;
    const part = span.current;
    if (!el || !part || el.paused) return;
    const now = el.currentTime * 1000;
    if (now >= part.to) {
      pause();
      position.set(part.to - part.start);
    } else position.set(Math.max(0, now - part.start));
  }, [pause, position]);
  // 구간의 끝을 화면 갱신마다 본다 — `timeupdate` 는 1초에 네 번이라 다음 말의 첫 소리가 샌다
  const playing = track?.state === "playing";
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function loop() {
      tick();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, tick]);
  useEffect(() => {
    const el = audio.current;
    return () => el?.pause();
  }, []);

  return {
    track,
    error,
    rate,
    position,
    body,
    itemBody,
    play,
    pause,
    toggle,
    seek,
    setRate,
    /** 화면에 하나만 둔다 */
    audioProps: {
      ref: audio,
      preload: "none" as const,
      onTimeUpdate: tick,
      onEnded: pause,
      onError: () => {
        if (!track) return;
        setTrack(null);
        setError({ key: track.key, message: "음원을 재생하지 못했습니다." });
      },
    },
  };
}
export type ItemPlayer = ReturnType<typeof useItemPlayer>;
