/**
 * 듣기평가 연습의 구간 재생기 — 회차 음원 하나에서 `startMs` ~ `endMs` 만 튼다.
 * jsdom 에는 재생이 없어 가짜 음원 요소를 넣는다(시각은 시험이 민다).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createAudioSegmentPlayer,
  SegmentPlayError,
} from "@/components/learn/english-listening/practice/segmentPlayer";

class FakeAudio {
  static last: FakeAudio | null = null;
  /** 새 요소의 준비 단계 — 0 이면 음원 머리(metadata)를 기다린다 */
  static startReady = 4;
  src = "";
  preload = "";
  muted = false;
  paused = true;
  ended = false;
  readyState = FakeAudio.startReady;
  currentTime = 0;
  pauses = 0;
  playCalls: string[] = [];
  private plays: { resolve: () => void; reject: (e: unknown) => void }[] = [];
  private listeners = new Map<string, Set<() => void>>();
  constructor() {
    FakeAudio.last = this;
  }
  play() {
    this.paused = false;
    this.playCalls.push(this.src);
    return new Promise<void>((resolve, reject) =>
      this.plays.push({ resolve, reject }),
    );
  }
  /** 브라우저가 재생 약속을 푼다(소리가 실제로 나기 시작) */
  resolvePlays() {
    for (const p of this.plays.splice(0)) p.resolve();
  }
  /** 브라우저가 재생을 거절한다(누름 밖의 첫 재생) */
  rejectPlays() {
    this.paused = true;
    for (const p of this.plays.splice(0))
      p.reject(new DOMException("blocked", "NotAllowedError"));
  }
  pause() {
    this.paused = true;
    this.pauses++;
  }
  load() {}
  addEventListener(type: string, fn: () => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: () => void) {
    this.listeners.get(type)?.delete(fn);
  }
  emit(type: string) {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn();
  }
}

beforeEach(() => {
  FakeAudio.startReady = 4;
  vi.useFakeTimers();
  vi.stubGlobal("Audio", FakeAudio);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("createAudioSegmentPlayer", () => {
  it("구간 처음으로 옮겨 틀고, 끝 조금 앞에서 멈추며 true", async () => {
    const player = createAudioSegmentPlayer();
    const ticks: number[] = [];
    const { done } = player.play("/a.mp3", 7000, 9000, (ms) => ticks.push(ms));
    const audio = FakeAudio.last!;
    expect(audio.currentTime).toBe(7);
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 8;
    await vi.advanceTimersByTimeAsync(60);
    expect(ticks.at(-1)).toBe(1000);
    audio.currentTime = 8.97;
    await vi.advanceTimersByTimeAsync(60);
    await expect(done).resolves.toBe(true);
    expect(audio.paused).toBe(true);
  });

  it("깨우기(unlock) 바로 뒤의 재생을 깨우기의 늦은 멈춤이 끊지 않는다", async () => {
    const player = createAudioSegmentPlayer();
    player.unlock();
    const { done } = player.play("/a.mp3", 0, 2000);
    const audio = FakeAudio.last!;
    // 깨우기의 재생 약속과 진짜 재생 약속이 함께 풀린다
    audio.resolvePlays();
    await Promise.resolve();
    await Promise.resolve();
    expect(audio.paused).toBe(false);
    expect(audio.muted).toBe(false);
    audio.currentTime = 2;
    await vi.advanceTimersByTimeAsync(60);
    await expect(done).resolves.toBe(true);
  });

  it("다른 구간을 틀면 앞 재생은 false · 멈추기도 false", async () => {
    const player = createAudioSegmentPlayer();
    const first = player.play("/a.mp3", 0, 2000);
    const second = player.play("/a.mp3", 2000, 4000);
    await expect(first.done).resolves.toBe(false);
    player.stop();
    await expect(second.done).resolves.toBe(false);
  });

  it("구간 끝은 재생 시각 알림(timeupdate)으로도 잡는다 — 배경 탭에서 타이머가 늦어도 다음 문장이 새지 않게(S3)", async () => {
    const player = createAudioSegmentPlayer();
    const { done } = player.play("/a.mp3", 0, 2000);
    const audio = FakeAudio.last!;
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 1.99;
    audio.emit("timeupdate");
    await expect(done).resolves.toBe(true);
    expect(audio.paused).toBe(true);
  });

  it("음원 오류(404 · 409 · 끊김)면 재생은 거절된다 — 까닭은 «error» · 주소를 싣는다(B2)", async () => {
    FakeAudio.startReady = 0;
    const player = createAudioSegmentPlayer();
    const { done } = player.play("/a.mp3", 0, 2000);
    const failed = done.catch((e: unknown) => e);
    FakeAudio.last!.emit("error");
    const reason = await failed;
    expect(reason).toBeInstanceOf(SegmentPlayError);
    expect(reason).toMatchObject({ kind: "error" });
    expect((reason as SegmentPlayError).url).toContain("/a.mp3");
  });

  it("재생 중 오류도 거절 · 소리를 받다 멈춘 채 진행이 없으면 «stalled» 로 거절(B2)", async () => {
    const player = createAudioSegmentPlayer();
    const first = player.play("/a.mp3", 0, 4000);
    const audio = FakeAudio.last!;
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 1;
    audio.emit("error");
    await expect(first.done).rejects.toMatchObject({ kind: "error" });

    const second = player.play("/a.mp3", 0, 4000);
    const failed = second.done.catch((e: unknown) => e);
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 1;
    audio.emit("stalled");
    // 시각이 그대로인 채 8초 — 받기가 끊겼다
    await vi.advanceTimersByTimeAsync(8_100);
    expect(await failed).toMatchObject({ kind: "stalled" });
    expect(audio.paused).toBe(true);
  });

  it("밖에서 멈추면(이어폰 빼기 · 잠금 화면 — 우리가 안 멈춘 pause) «paused» 로 거절(2차 F2-1)", async () => {
    const player = createAudioSegmentPlayer();
    const { done } = player.play("/a.mp3", 0, 4000);
    const failed = done.catch((e: unknown) => e);
    const audio = FakeAudio.last!;
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 1.5;
    await vi.advanceTimersByTimeAsync(60);
    audio.paused = true;
    audio.emit("pause");
    expect(await failed).toMatchObject({ kind: "paused" });
  });

  it("멈춤 알림(pause)이 안 와도 요소가 멈춘 채면 «paused» 로 거절", async () => {
    const player = createAudioSegmentPlayer();
    const { done } = player.play("/a.mp3", 0, 4000);
    const failed = done.catch((e: unknown) => e);
    const audio = FakeAudio.last!;
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 1;
    audio.paused = true;
    await vi.advanceTimersByTimeAsync(60);
    expect(await failed).toMatchObject({ kind: "paused" });
  });

  it("우리가 멈춘 것(멈추기 · 다른 구간 · 파일 끝)과 지난 재생의 늦은 pause 는 거절이 아니다", async () => {
    const player = createAudioSegmentPlayer();
    const first = player.play("/a.mp3", 0, 4000);
    const audio = FakeAudio.last!;
    audio.resolvePlays();
    await Promise.resolve();
    // 다른 구간 — 앞 재생의 pause 알림은 새 재생이 이미 돌 때 온다
    const second = player.play("/a.mp3", 4000, 8000);
    await expect(first.done).resolves.toBe(false);
    audio.resolvePlays();
    await Promise.resolve();
    audio.emit("pause");
    audio.currentTime = 4.5;
    await vi.advanceTimersByTimeAsync(60);
    player.stop();
    audio.emit("pause");
    await expect(second.done).resolves.toBe(false);
    // 파일 끝 — 브라우저는 끝에서 pause 를 먼저 알린다
    const third = player.play("/a.mp3", 8000, 9000);
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 8.5;
    audio.ended = true;
    audio.paused = true;
    audio.emit("pause");
    await expect(third.done).resolves.toBe(true);
  });

  it("음원 머리(metadata)가 끝내 안 오면 «stalled» 로 거절", async () => {
    FakeAudio.startReady = 0;
    const player = createAudioSegmentPlayer();
    const { done } = player.play("/a.mp3", 0, 2000);
    const failed = done.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(15_100);
    expect(await failed).toMatchObject({ kind: "stalled" });
  });

  it("누름 밖의 재생이 막히면 «blocked» 로 거절", async () => {
    const player = createAudioSegmentPlayer();
    const { done } = player.play("/a.mp3", 0, 2000);
    const failed = done.catch((e: unknown) => e);
    FakeAudio.last!.rejectPlays();
    expect(await failed).toMatchObject({ kind: "blocked" });
  });

  it("깨우기는 한 번 — 빈 요소는 소리 없는 짧은 음원으로 깨우고, 지난 걸음의 주소를 다시 부르지 않는다(S5)", async () => {
    const player = createAudioSegmentPlayer();
    player.unlock();
    const audio = FakeAudio.last!;
    // 처음 요소에는 주소가 없다 — 빈 요소의 play() 는 바로 거절돼 깨워지지 않는다
    expect(audio.playCalls).toHaveLength(1);
    expect(audio.playCalls[0]).toMatch(/^data:audio\/wav;base64,/);
    audio.resolvePlays();
    await Promise.resolve();
    await Promise.resolve();
    const step = player.play("/exam/0/audio", 0, 2000);
    audio.resolvePlays();
    await Promise.resolve();
    audio.currentTime = 2;
    audio.emit("timeupdate");
    await expect(step.done).resolves.toBe(true);
    const calls = audio.playCalls.length;
    // 다음 걸음의 «듣기 시작» — 깨우기가 지난 걸음 주소를 또 틀지 않는다(창 지난 409)
    player.unlock();
    expect(audio.playCalls).toHaveLength(calls);
  });

  it("지켜보는 손(학생 신호) — 첫 재생까지의 지연 · 재생 중 버퍼링(waiting → playing)의 ms · 끝난 뒤에는 부르지 않는다", async () => {
    const player = createAudioSegmentPlayer();
    const playing = vi.fn();
    const stall = vi.fn();
    const { done } = player.play("/a.mp3", 0, 2000, undefined, {
      playing,
      stall,
    });
    const audio = FakeAudio.last!;
    // 재생 약속이 풀리기 전의 waiting 은 «늦은 시작»이지 버퍼링이 아니다
    audio.emit("waiting");
    await vi.advanceTimersByTimeAsync(300);
    audio.resolvePlays();
    await Promise.resolve();
    expect(playing).toHaveBeenCalledTimes(1);
    expect(playing.mock.calls[0]![0]).toBeGreaterThanOrEqual(300);
    audio.emit("playing");
    expect(stall).not.toHaveBeenCalled();
    audio.currentTime = 0.5;
    audio.emit("waiting");
    await vi.advanceTimersByTimeAsync(700);
    audio.currentTime = 0.6;
    audio.emit("playing");
    expect(stall).toHaveBeenCalledTimes(1);
    expect(stall.mock.calls[0]![0]).toBeGreaterThanOrEqual(700);
    audio.currentTime = 2;
    await vi.advanceTimersByTimeAsync(60);
    await expect(done).resolves.toBe(true);
    audio.emit("waiting");
    audio.emit("playing");
    expect(stall).toHaveBeenCalledTimes(1);
    expect(playing).toHaveBeenCalledTimes(1);
  });
});
