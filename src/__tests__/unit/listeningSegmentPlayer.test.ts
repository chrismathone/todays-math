/**
 * 듣기평가 연습의 구간 재생기 — 회차 음원 하나에서 `startMs` ~ `endMs` 만 튼다.
 * jsdom 에는 재생이 없어 가짜 음원 요소를 넣는다(시각은 시험이 민다).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createAudioSegmentPlayer } from "@/components/learn/english-listening/practice/segmentPlayer";

class FakeAudio {
  static last: FakeAudio | null = null;
  src = "";
  preload = "";
  muted = false;
  paused = true;
  ended = false;
  readyState = 4;
  currentTime = 0;
  pauses = 0;
  private plays: (() => void)[] = [];
  constructor() {
    FakeAudio.last = this;
  }
  play() {
    this.paused = false;
    return new Promise<void>((resolve) => this.plays.push(resolve));
  }
  /** 브라우저가 재생 약속을 푼다(소리가 실제로 나기 시작) */
  resolvePlays() {
    for (const p of this.plays.splice(0)) p();
  }
  pause() {
    this.paused = true;
    this.pauses++;
  }
  load() {}
  addEventListener() {}
  removeEventListener() {}
}

beforeEach(() => {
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
});
