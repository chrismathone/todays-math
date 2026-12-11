import { describe, expect, it } from "vitest";
import {
  chunkKind,
  chunkSound,
  SPEECH_MAX_F0_HZ,
  SPEECH_MIN_DELTA_DB,
  SPEECH_MIN_SPREAD_ST,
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
    expect(sound.f0SpreadSt).toBeGreaterThan(SPEECH_MIN_SPREAD_ST);
    expect(chunkKind(sound)).toBe("speech");
  });
  it("평평한 순음은 신호음이다(크기 변화가 없다)", () => {
    const sound = chunkSound(
      make((t) => 0.3 * Math.sin(2 * Math.PI * 300 * t)),
    );
    expect(sound.deltaDb).toBeLessThan(SPEECH_MIN_DELTA_DB);
    expect(chunkKind(sound)).toBe("tone");
  });
  it("크기가 출렁여도 한 높이에 머물면 신호음이다(차임 · 벨 — 중2/2026-1 16 꼴)", () => {
    const sound = chunkSound(voice(() => 200, syllables));
    expect(sound.deltaDb).toBeGreaterThan(SPEECH_MIN_DELTA_DB);
    expect(sound.f0SpreadSt).toBeLessThan(SPEECH_MIN_SPREAD_ST);
    expect(chunkKind(sound)).toBe("tone");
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
  it("높이 범위 문턱은 1초 이상 덩이에만 건다 — 한 높이의 짧은 말(«Oh.» 꼴)은 말소리다(7차 검토 7S1)", () => {
    const short = chunkSound(voice(() => 200, syllables).subarray(0, RATE / 2));
    expect(short.lenMs).toBe(500);
    expect(short.f0SpreadSt).toBeLessThan(SPEECH_MIN_SPREAD_ST);
    expect(chunkKind(short)).toBe("speech");
    // 1초 이상이면 전처럼 신호음(차임 · 벨).
    expect(
      chunkKind(chunkSound(voice(() => 200, syllables).subarray(0, RATE))),
    ).toBe("tone");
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
  it("문턱 — 하나라도 넘지 못하면 말소리가 아니다(24회차 말 덩이의 가장 가까운 값: 크기 변화 0.68 · 유성 0.47 · 높이 302Hz · 범위 2.48 반음)", () => {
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
    expect(chunkKind({ ...base, f0SpreadSt: SPEECH_MIN_SPREAD_ST })).toBe(
      "speech",
    );
    expect(chunkKind({ ...base, f0SpreadSt: 1.49 })).toBe("tone");
    expect(chunkKind({ ...base, f0SpreadSt: null })).toBe("tone");
    // 범위 문턱은 1초 이상만 — 0.99초 덩이는 범위가 좁아도 말소리.
    expect(chunkKind({ ...base, lenMs: 990, f0SpreadSt: 1.49 })).toBe("speech");
    expect(chunkKind({ ...base, lenMs: 990, f0SpreadSt: null })).toBe("speech");
    // 범위 밖 창이 절반이면 신호음.
    expect(chunkKind({ ...base, aboveRangeShare: 0.49 })).toBe("speech");
    expect(chunkKind({ ...base, aboveRangeShare: 0.5 })).toBe("tone");
    expect(
      chunkKind({ ...base, aboveRangeShare: 1, f0Hz: null, f0SpreadSt: null }),
    ).toBe("tone");
    expect(chunkKind({ ...base, f0Hz: SPEECH_MAX_F0_HZ })).toBe("speech");
    expect(chunkKind({ ...base, f0Hz: 401 })).toBe("tone");
  });
});
