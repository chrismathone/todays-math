// @vitest-environment node
import { describe, expect, it } from "vitest";
import { inspectListeningMedia } from "@/lib/english/listening/media/inspect";
import {
  SAMPLES_PER_MS,
  SPEECH_SAMPLE_RATE,
  joinSpeech,
  levelSpeech,
  padToMs,
  pcmFromBytes,
  pcmFromWav,
  stretchSpeech,
  trimSilence,
  wavFromPcm,
} from "@/lib/english/listening/generate/pcm";

const tone = (ms: number, hz = 200, amplitude = 8000) =>
  Int16Array.from({ length: ms * SAMPLES_PER_MS }, (_, i) =>
    Math.round(
      amplitude * Math.sin((2 * Math.PI * hz * i) / SPEECH_SAMPLE_RATE),
    ),
  );
const silence = (ms: number) => new Int16Array(ms * SAMPLES_PER_MS);
const concat = (...parts: Int16Array[]) => {
  const out = new Int16Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};
/** 0 을 아래에서 위로 지나는 수로 잰 높낮이. */
const pitch = (pcm: Int16Array) => {
  let up = 0;
  for (let i = 1; i < pcm.length; i++) if (pcm[i - 1] < 0 && pcm[i] >= 0) up++;
  return up / (pcm.length / SPEECH_SAMPLE_RATE);
};
const rmsDb = (pcm: Int16Array) =>
  20 *
  Math.log10(
    Math.sqrt(pcm.reduce((sum, v) => sum + v * v, 0) / pcm.length) / 32768,
  );

describe("WAV", () => {
  it("만든 WAV 를 지금 있는 음원 검사기가 그대로 받는다", () => {
    const wav = wavFromPcm(tone(1000));
    expect(inspectListeningMedia(wav, wav.length, "audio/wav", 60_000)).toEqual(
      { playable: true, durationMs: 1000 },
    );
  });
  it("쓰고 읽으면 표본이 그대로다", () => {
    const pcm = Int16Array.from([0, 1, -1, 32767, -32768, 300]);
    expect(pcmFromWav(wavFromPcm(pcm))).toEqual(pcm);
  });
  it("덧붙은 조각이 있고 길이 칸이 «모름»인 공급자 WAV 도 읽는다", () => {
    const plain = wavFromPcm(Int16Array.from([5, 6, 7]));
    const extra = Buffer.from("LIST\x03\x00\x00\x00abc\x00", "latin1");
    const wav = Buffer.concat([
      plain.subarray(0, 36),
      extra,
      plain.subarray(36),
    ]);
    wav.writeUInt32LE(0xffffffff, 36 + extra.length + 4);
    expect([...pcmFromWav(wav)]).toEqual([5, 6, 7]);
  });
  it("다른 표본 속도 · 두 갈래는 거절한다", () => {
    const wav = wavFromPcm(tone(10));
    wav.writeUInt32LE(44_100, 24);
    expect(() => pcmFromWav(wav)).toThrow(/24kHz/);
    const stereo = wavFromPcm(tone(10));
    stereo.writeUInt16LE(2, 22);
    expect(() => pcmFromWav(stereo)).toThrow(/24kHz/);
    expect(() => pcmFromWav(Buffer.from("ID3"))).toThrow(/WAV/);
  });
  it("홀수 자리에서 시작하는 바이트도 읽는다", () => {
    const shifted = Uint8Array.from([9, 1, 0, 2, 0, 7]).subarray(1);
    expect([...pcmFromBytes(shifted)]).toEqual([1, 2]);
  });
});

describe("무음 깎기 · 크기 맞추기", () => {
  it("말 앞뒤로 40ms 만 남긴다", () => {
    const trimmed = trimSilence(
      concat(silence(500), tone(200, 200), silence(700)),
    );
    expect(trimmed.length / SAMPLES_PER_MS).toBeGreaterThan(275);
    expect(trimmed.length / SAMPLES_PER_MS).toBeLessThanOrEqual(281);
  });
  it("소리가 없으면 빈 조각이다", () => {
    expect(trimSilence(silence(300))).toHaveLength(0);
  });
  it("작은 목소리와 큰 목소리가 같은 크기가 되고, 봉우리는 넘치지 않는다", () => {
    const quiet = levelSpeech(tone(500, 200, 1000));
    const loud = levelSpeech(tone(500, 200, 20_000));
    expect(rmsDb(quiet)).toBeCloseTo(-19, 0);
    expect(rmsDb(loud)).toBeCloseTo(-19, 0);
    const spiky = tone(500, 200, 1000);
    spiky[100] = 30_000;
    expect(Math.max(...levelSpeech(spiky))).toBeLessThanOrEqual(30_000);
  });
});

describe("빠르기 맞추기", () => {
  it.each([1.3, 1.1, 0.85])("%s 배로 늘여도 높낮이는 그대로다", (factor) => {
    const source = tone(1000, 220);
    const stretched = stretchSpeech(source, factor);
    expect(stretched.length).toBe(Math.round(source.length * factor));
    expect(Math.abs(pitch(stretched) - 220)).toBeLessThan(6);
    // 창을 겹친 자리가 비거나 커지지 않는다(양 끝의 창 하나씩은 뺀다)
    const inner = stretched.subarray(720, stretched.length - 720);
    expect(Math.abs(rmsDb(inner) - rmsDb(source))).toBeLessThan(1);
  });
  it("거의 같은 배수는 손대지 않고, 잘못된 배수는 거절한다", () => {
    const source = tone(100);
    expect(stretchSpeech(source, 1.01)).toBe(source);
    expect(() => stretchSpeech(source, 0)).toThrow();
    expect(() => stretchSpeech(source, Number.NaN)).toThrow();
  });
});

describe("이어 붙이기", () => {
  it("시각이 표본 자리로 딱 떨어지고, 그 자리를 자르면 조각이 그대로 나온다", () => {
    const first = padToMs(tone(123).subarray(0, 123 * SAMPLES_PER_MS - 5));
    const second = padToMs(tone(80, 300));
    const joined = joinSpeech([
      { pcm: first, gapAfterMs: 450 },
      { pcm: second, gapAfterMs: 500 },
    ]);
    expect(joined.spans).toEqual([
      { startMs: 0, endMs: 123 },
      { startMs: 573, endMs: 653 },
    ]);
    expect(joined.durationMs).toBe(1153);
    expect(joined.pcm).toHaveLength(1153 * SAMPLES_PER_MS);
    const { startMs, endMs } = joined.spans[1];
    expect(
      joined.pcm.slice(startMs * SAMPLES_PER_MS, endMs * SAMPLES_PER_MS),
    ).toEqual(second);
    expect(
      joined.pcm
        .slice(123 * SAMPLES_PER_MS, 573 * SAMPLES_PER_MS)
        .every((v) => v === 0),
    ).toBe(true);
  });
  it("1ms 단위가 아니거나 빈 조각은 거절한다", () => {
    expect(() =>
      joinSpeech([{ pcm: new Int16Array(25), gapAfterMs: 0 }]),
    ).toThrow();
    expect(() =>
      joinSpeech([{ pcm: new Int16Array(0), gapAfterMs: 0 }]),
    ).toThrow();
  });
});
