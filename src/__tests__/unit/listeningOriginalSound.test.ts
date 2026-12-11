import { describe, expect, it } from "vitest";
import {
  chunkKind,
  chunkSound,
  readWindow,
  SPEECH_MAX_F0_HZ,
  SPEECH_MIN_DELTA_DB,
  SPEECH_MIN_VOICED,
  type ChunkSound,
} from "@/lib/english/listening/originalSound";

// 소리는 모두 지어낸 것이다(16kHz · 1.2초).
const RATE = 16_000;
const make = (fn: (t: number, i: number) => number, seconds = 1.2) =>
  Float32Array.from({ length: Math.round(RATE * seconds) }, (_, i) =>
    fn(i / RATE, i),
  );
/** 음절처럼 초당 네 번 오르내리는 크기(0.15 ~ 1). */
const syllables = (t: number) =>
  0.15 + 0.85 * Math.abs(Math.sin(Math.PI * 4 * t));
/** 높이가 f0(t) 로 움직이는 배음 셋 — 위상을 쌓아 끊김 없이. */
function voice(f0: (t: number) => number, amp: (t: number) => number) {
  let phase = 0;
  return make((t) => {
    phase += (2 * Math.PI * f0(t)) / RATE;
    return (
      0.3 *
      amp(t) *
      (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase))
    );
  });
}

describe("소리 덩이 가르기 — 말소리 · 신호음 · 잡음(리드 결정 · 6S3 뒤)", () => {
  it("높이가 오르내리고 크기가 음절처럼 출렁이는 소리는 말소리다", () => {
    const sound = chunkSound(
      voice((t) => 140 + 80 * Math.sin(2 * Math.PI * 1.5 * t), syllables),
    );
    expect(sound.deltaDb).toBeGreaterThan(SPEECH_MIN_DELTA_DB);
    expect(sound.f0SpreadSt).toBeGreaterThan(1.5);
    expect(chunkKind(sound)).toBe("speech");
  });
  it("평평한 순음은 신호음이다(크기 변화가 없다)", () => {
    const sound = chunkSound(
      make((t) => 0.3 * Math.sin(2 * Math.PI * 300 * t)),
    );
    expect(sound.deltaDb).toBeLessThan(SPEECH_MIN_DELTA_DB);
    expect(chunkKind(sound)).toBe("tone");
  });
  it("한 높이에 머무는 소리도 높이 범위만으로는 신호음이라 하지 않는다 — 1초 넘는 덩이도(8차 검토 8S2 · 범위 문턱을 걷었다)", () => {
    // 한 높이로 길게 끈 말(«Hello?» · 안내 말) 꼴 — 실제 1.2초 문장 18개가 범위 문턱 하나로 신호음이 됐었다.
    for (const seconds of [0.5, 1, 2]) {
      const sound = chunkSound(
        voice(() => 200, syllables).subarray(0, RATE * seconds),
      );
      expect(sound.f0SpreadSt).toBeLessThan(1.5);
      expect(chunkKind(sound)).toBe("speech");
    }
  });
  it("높이가 오르내려도 말소리 높이보다 높으면 신호음이다", () => {
    const sound = chunkSound(
      voice((t) => 700 + 200 * Math.sin(2 * Math.PI * 1.5 * t), syllables),
    );
    expect(sound.f0Hz).toBeGreaterThan(SPEECH_MAX_F0_HZ);
    expect(chunkKind(sound)).toBe("tone");
  });
  it("유성 창이 거의 없는 소리는 잡음이다", () => {
    let seed = 7;
    const noise = make(() => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return 0.3 * (seed / 1_073_741_824 - 1);
    });
    const sound = chunkSound(noise);
    expect(sound.voicedShare).toBeLessThan(SPEECH_MIN_VOICED);
    expect(chunkKind(sound)).toBe("noise");
  });
  it("높이는 주기의 배수(옥타브 아래)로 떨어지지 않는다 · 잡음이 섞여 상관이 0.6 아래인 창은 유성이 아니다", () => {
    expect(
      chunkSound(make((t) => 0.3 * Math.sin(2 * Math.PI * 200 * t))),
    ).toMatchObject({
      f0Hz: 200,
      f0SpreadSt: 0,
      voicedShare: 1,
    });
    // 잡음이 조금 섞이면 세 배 늦은 자리의 상관이 우연히 더 높을 수 있다 — 그래도 200Hz.
    let light = 7;
    const hum = make((t) => {
      light = (light * 1_103_515_245 + 12_345) % 2_147_483_648;
      return (
        0.2 * Math.sin(2 * Math.PI * 200 * t) +
        0.06 * (light / 1_073_741_824 - 1)
      );
    });
    expect(chunkSound(hum).f0Hz).toBe(200);
    let seed = 7;
    const noisy = make((t) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return (
        0.2 * Math.sin(2 * Math.PI * 200 * t) +
        0.24 * (seed / 1_073_741_824 - 1)
      );
    });
    expect(chunkSound(noisy).voicedShare).toBeLessThan(SPEECH_MIN_VOICED);
  });
  it("−35dB 아래 창은 높이를 재지 않는다 — 말 뒤 아주 작은 순음이 높이를 끌어올리지 않는다", () => {
    const loud = voice(
      (t) => 140 + 80 * Math.sin(2 * Math.PI * 1.5 * t),
      syllables,
    );
    const faint = make((t) => 0.003 * Math.sin(2 * Math.PI * 900 * t), 1.2);
    const both = new Float32Array(loud.length + faint.length);
    both.set(loud);
    both.set(faint, loud.length);
    const sound = chunkSound(both);
    expect(sound.voicedShare).toBeLessThan(0.6);
    expect(sound.f0Hz).toBeLessThan(SPEECH_MAX_F0_HZ);
  });
  it("주기가 높이 재기 범위(1kHz)보다 짧은 소리는 높이를 «잴 수 없음»으로 둔다 — 범위 끝 · 그 약수를 높이로 적지 않는다(7차 검토 7S2)", () => {
    // 3.37kHz 순음 — 전에는 842Hz(4분의 1)로 적혔다.
    const high = chunkSound(
      make((t) => 0.3 * Math.sin(2 * Math.PI * 3_370 * t)),
    );
    expect(high).toMatchObject({
      f0Hz: null,
      f0SpreadSt: null,
      aboveRangeShare: 1,
    });
    expect(chunkKind(high)).toBe("tone");
    // 1kHz(주기가 범위 끝과 같다) — 전에는 1,000Hz 로 적혔다.
    const edge = chunkSound(
      make((t) => 0.3 * Math.sin(2 * Math.PI * 1_000 * t)),
    );
    expect(edge).toMatchObject({ f0Hz: null, aboveRangeShare: 1 });
    // 잡음이 섞여 범위 끝 봉우리의 상관이 0.8 아래여도(최고점의 95% 이상이면) 잴 수 없음.
    let seed = 11;
    const noisyEdge = chunkSound(
      make((t) => {
        seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
        return (
          0.3 * Math.sin(2 * Math.PI * 1_000 * t) +
          0.24 * (seed / 1_073_741_824 - 1)
        );
      }),
    );
    expect(noisyEdge.voicedShare).toBeGreaterThan(0.5);
    expect(noisyEdge.f0Hz).toBeNull();
    // 크기가 출렁여도(친 소리 · 차임) 범위 밖이 절반 넘으면 신호음.
    const struck = chunkSound(
      make((t) => 0.3 * syllables(t) * Math.sin(2 * Math.PI * 2_400 * t)),
    );
    expect(struck.deltaDb).toBeGreaterThan(SPEECH_MIN_DELTA_DB);
    expect(struck.f0Hz).toBeNull();
    expect(chunkKind(struck)).toBe("tone");
    // 말소리는 범위 밖 창이 없다.
    expect(
      chunkSound(
        voice((t) => 140 + 80 * Math.sin(2 * Math.PI * 1.5 * t), syllables),
      ).aboveRangeShare,
    ).toBe(0);
  });
  it("문턱 — 하나라도 넘지 못하면 말소리가 아니다(24회차 말 덩이의 가장 가까운 값: 크기 변화 0.68 · 유성 0.47 · 높이 302Hz)", () => {
    const base: ChunkSound = {
      lenMs: 1_000,
      deltaDb: 0.68,
      voicedShare: 0.47,
      aboveRangeShare: 0,
      f0Hz: 302,
      f0SpreadSt: 2.48,
    };
    expect(chunkKind(base)).toBe("speech");
    expect(chunkKind({ ...base, voicedShare: SPEECH_MIN_VOICED })).toBe(
      "speech",
    );
    expect(chunkKind({ ...base, voicedShare: 0.29 })).toBe("noise");
    expect(chunkKind({ ...base, f0Hz: null, f0SpreadSt: null })).toBe("noise");
    expect(chunkKind({ ...base, deltaDb: SPEECH_MIN_DELTA_DB })).toBe("speech");
    expect(chunkKind({ ...base, deltaDb: 0.29 })).toBe("tone");
    // 높이 범위는 가르지 않는다(8S2) — 길이와 상관없이 좁거나 없어도 말소리.
    for (const lenMs of [990, 1_000, 2_600])
      for (const f0SpreadSt of [0, 0.57, null])
        expect(chunkKind({ ...base, lenMs, f0SpreadSt })).toBe("speech");
    // 범위 밖 창이 절반이면 신호음.
    expect(chunkKind({ ...base, aboveRangeShare: 0.49 })).toBe("speech");
    expect(chunkKind({ ...base, aboveRangeShare: 0.5 })).toBe("tone");
    expect(
      chunkKind({ ...base, aboveRangeShare: 1, f0Hz: null, f0SpreadSt: null }),
    ).toBe("tone");
    expect(chunkKind({ ...base, f0Hz: SPEECH_MAX_F0_HZ })).toBe("speech");
    expect(chunkKind({ ...base, f0Hz: 401 })).toBe("tone");
  });
  it("직류 · 아주 낮은 소리가 섞인 말소리도 말소리다 — 상관이 0 아래로 안 내려가는 창을 유성에서 빼지 않게(8차 검토 8S1)", () => {
    const speech = voice(
      (t) => 150 + 60 * Math.sin(2 * Math.PI * 1.5 * t),
      syllables,
    );
    const mixes: Array<[string, (t: number) => number]> = [
      ["직류 0.06", () => 0.06],
      ["직류 0.1", () => 0.1],
      ["15Hz 0.1", (t) => 0.1 * Math.sin(2 * Math.PI * 15 * t)],
      ["5Hz 0.15", (t) => 0.15 * Math.sin(2 * Math.PI * 5 * t)],
    ];
    const clean = chunkSound(speech);
    for (const [, low] of mixes) {
      const mixed = speech.map((v, i) => v + low(i / RATE));
      const sound = chunkSound(mixed);
      expect(sound.voicedShare).toBeGreaterThanOrEqual(clean.voicedShare - 0.1);
      expect(chunkKind(sound)).toBe("speech");
    }
    // 낮은 소리만 있는 덩이는 여전히 잡음이다(중2/2026-1 16 꼴 — 100Hz 아래 9할).
    let seed = 3;
    let low = 0;
    const rumble = make((t) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      low = 0.97 * low + 0.03 * (seed / 1_073_741_824 - 1);
      return 2 * low * syllables(t);
    });
    expect(chunkKind(chunkSound(rumble))).toBe("noise");
  });
  it("창의 상관이 20ms 안에 한 번도 0 아래로 내려가지 않으면 유성이 아니다 — 봉우리가 높아도(8차 검토 8S1)", () => {
    const lags = Array.from({ length: 320 }, (_, i) => i + 1);
    // 100표본(160Hz) 주기의 봉우리 — 0 아래로 내려가면 유성 · 주기 100.
    expect(
      readWindow(lags.map((l) => 0.95 * Math.cos((2 * Math.PI * l) / 100))),
    ).toBe(100);
    // 같은 봉우리가 0.45 위에서만 오르내리면(천천히 움직이는 소리) 유성이 아니다.
    expect(
      readWindow(
        lags.map((l) => 0.7 + 0.25 * Math.cos((2 * Math.PI * l) / 100)),
      ),
    ).toBe("unvoiced");
    // 범위 끝(1ms) 안 봉우리 — 잴 수 없음.
    expect(readWindow(lags.map((l) => Math.cos((2 * Math.PI * l) / 5)))).toBe(
      "aboveRange",
    );
  });
});
