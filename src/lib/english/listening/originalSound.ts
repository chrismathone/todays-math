/**
 * 듣기평가 연습(D-166) — 소리 덩이 하나가 말소리인가 · 신호음인가 · 잡음인가(리드 결정 2026-12-11 · 6차 검토 6S3 뒤).
 *
 * 문항 음원 안 «문장 밖 덩이»(`originalEdges.ts` `orphanChunks`) 가운데 **말소리 꼴만** 확인 목록에 넣는다 — 원고에 없는 말이
 * 문항 음원에 섞였을 수 있어 사람이 듣기 전에는 싣지 않는다. 신호음(벨 · 차임 · 순음) · 잡음은 장면 소리라 넣지 않는다.
 *
 * 재는 것(16kHz 모노 표본):
 *  - `deltaDb` — 10ms 칸 소리 크기(dB)의 이웃 칸 차이의 중앙값. 말소리는 음절마다 크기가 오르내린다(24회차 말 덩이 0.68 ~ 2.4dB).
 *    순음 · 차임의 지속음은 평평하다(0.05dB).
 *  - 소리 높이 — 40ms 창(10ms 걸음 · −35dB 넘는 창만)의 정규 자기상관 최고점(50 ~ 1,000Hz)이 0.6 넘으면 유성. `voicedShare` 는 유성
 *    창의 몫(전체 창 대비), `f0Hz` 는 유성 창 높이의 중앙값, `f0SpreadSt` 는 높이의 사분위 범위(반음).
 *    말소리는 높이가 70 ~ 400Hz 에서 오르내린다(24회차 말 덩이 118 ~ 302Hz · 2.5 ~ 13 반음). 차임은 한 높이에 머문다
 *    (중2/2026-1 16 의 2.6초 덩이 — 800Hz 남짓 · 0.5 반음 아래).
 * 🔴 순수 함수 — 음원을 읽지 않는다(표본을 받는다).
 */

export type ChunkKind = "speech" | "tone" | "noise";

export interface ChunkSound {
  lenMs: number;
  deltaDb: number;
  voicedShare: number;
  f0Hz: number | null;
  f0SpreadSt: number | null;
}

/** 유성 창이 이 몫 아래면 잡음이다. */
export const SPEECH_MIN_VOICED = 0.3;
/** 크기 변화가 이 아래면 평평한 지속음(신호음)이다. */
export const SPEECH_MIN_DELTA_DB = 0.3;
/** 높이의 사분위 범위가 이 아래(반음)면 한 높이에 머무는 소리(신호음)다. */
export const SPEECH_MIN_SPREAD_ST = 1.5;
/** 높이 중앙값이 이 위(Hz)면 말소리 높이가 아니다(신호음). */
export const SPEECH_MAX_F0_HZ = 400;

/** 40ms 창의 정규 자기상관 최고점이 이 위면 유성 창이다. */
export const VOICED_R = 0.6;
/** 최고점의 이 몫에 닿는 가장 이른 봉우리를 주기로 본다. */
export const VOICE_PEAK_SHARE = 0.95;

const RATE = 16_000;
const CELL = RATE / 100; // 10ms
const WINDOW = RATE / 25; // 40ms
const MIN_LAG = RATE / 1_000;
const MAX_LAG = RATE / 50;

const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
};
const decibel = (sum: number, n: number) => 10 * Math.log10(sum / n + 1e-12);
const round = (value: number, digits: number) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

/** 16kHz 모노 표본(−1 ~ 1)의 덩이 소리 꼴. */
export function chunkSound(samples: Float32Array): ChunkSound {
  const levels: number[] = [];
  for (let i = 0; i + CELL <= samples.length; i += CELL) {
    let sum = 0;
    for (let j = 0; j < CELL; j++) sum += samples[i + j] ** 2;
    levels.push(decibel(sum, CELL));
  }
  const steps = levels.slice(1).map((v, i) => Math.abs(v - levels[i]));
  const pitches: number[] = [];
  let windows = 0;
  for (let i = 0; i + WINDOW <= samples.length; i += CELL) {
    windows++;
    const w = samples.subarray(i, i + WINDOW);
    let energy = 0;
    for (const v of w) energy += v * v;
    if (decibel(energy, WINDOW) < -35) continue;
    const rs: number[] = [];
    for (let lag = MIN_LAG; lag <= MAX_LAG; lag++) {
      let c = 0;
      let a = 0;
      let b = 0;
      for (let j = 0; j + lag < WINDOW; j++) {
        c += w[j] * w[j + lag];
        a += w[j] * w[j];
        b += w[j + lag] * w[j + lag];
      }
      rs.push(c / Math.sqrt(a * b + 1e-12));
    }
    const best = Math.max(...rs);
    // 주기의 배수(두 배 · 세 배 늦은 자리)도 상관이 거의 같다 — 최고점의 95% 에 닿는 가장 이른 봉우리를 주기로(옥타브 아래로 떨어지지 않게).
    const k = rs.findIndex(
      (r, i) =>
        r >= best * VOICE_PEAK_SHARE &&
        r >= (rs[i - 1] ?? -1) &&
        r >= (rs[i + 1] ?? -1),
    );
    if (best > VOICED_R) pitches.push(RATE / (MIN_LAG + k));
  }
  const semitones = pitches
    .map((f) => 12 * Math.log2(f / 100))
    .sort((a, b) => a - b);
  const quartile = (q: number) => semitones[Math.floor(semitones.length * q)];
  return {
    lenMs: levels.length * 10,
    deltaDb: steps.length ? round(median(steps), 2) : 0,
    voicedShare: windows ? round(pitches.length / windows, 2) : 0,
    f0Hz: pitches.length ? Math.round(median(pitches)) : null,
    f0SpreadSt:
      semitones.length > 4 ? round(quartile(0.75) - quartile(0.25), 2) : null,
  };
}

/** 말소리 · 신호음 · 잡음 가르기 — 차례대로: 유성 몫이 작으면 잡음, 평평하거나 한 높이거나 높으면 신호음, 나머지가 말소리. */
export function chunkKind(sound: ChunkSound): ChunkKind {
  if (sound.voicedShare < SPEECH_MIN_VOICED || sound.f0Hz === null)
    return "noise";
  if (
    sound.deltaDb < SPEECH_MIN_DELTA_DB ||
    (sound.f0SpreadSt ?? 0) < SPEECH_MIN_SPREAD_ST ||
    sound.f0Hz > SPEECH_MAX_F0_HZ
  )
    return "tone";
  return "speech";
}
