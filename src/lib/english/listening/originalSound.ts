/**
 * 듣기평가 연습(D-166) — 소리 덩이 하나가 말소리인가 · 신호음인가 · 잡음인가(리드 결정 2026-12-11 · 6차 검토 6S3 뒤).
 *
 * 문항 음원 안 «문장 밖 덩이»(`originalEdges.ts` `orphanChunks`) 가운데 **말소리 꼴만** 확인 목록에 넣는다 — 원고에 없는 말이
 * 문항 음원에 섞였을 수 있어 사람이 듣기 전에는 싣지 않는다. 신호음(벨 · 차임 · 순음) · 잡음은 장면 소리라 넣지 않는다.
 *
 * 재는 것(16kHz 모노 표본):
 *  - `deltaDb` — 10ms 칸 소리 크기(dB)의 이웃 칸 차이의 중앙값. 말소리는 음절마다 크기가 오르내린다(24회차 말 덩이 0.68 ~ 2.4dB).
 *    순음 · 차임의 지속음은 평평하다(0.05dB).
 *  - 소리 높이 — 40ms 창(10ms 걸음 · −35dB 넘는 창만)의 정규 자기상관 최고점(50 ~ 1,000Hz)이 0.6 넘으면 유성. 주기가 1kHz 보다
 *    짧으면(가장 이른 봉우리가 범위 끝 이하) 높이를 «잴 수 없음»으로 두고 `aboveRangeShare` 로 센다(7S2). `voicedShare` 는 유성
 *    창의 몫(전체 창 대비), `f0Hz` 는 유성 창 높이의 중앙값, `f0SpreadSt` 는 높이의 사분위 범위(반음).
 *    말소리는 높이가 70 ~ 400Hz 에 있다(24회차 말 덩이 118 ~ 302Hz). 높이 범위는 재어 적기만 한다 — 한 높이로 끈 실제 말을 신호음으로
 *    읽고 아는 신호음은 하나도 가르지 않아 걷었다(8S2). 높이는 50Hz 고역 통과 뒤의 소리로 잰다(직류 · 낮은 소리가 섞인 말 — 8S1).
 *    중2/2026-1 16 의 2.6초 덩이는 100Hz 아래가 에너지의 91%(0 ~ 50Hz 54% · 50 ~ 100Hz 37% · 1kHz 위 3.5%)인 낮은 소리다 —
 *    상관이 20ms 안에 0 아래로 잘 안 내려가 유성 창이 거의 없어 잡음이다(8F1 · 범위 밖 몫 0).
 * 🔴 순수 함수 — 음원을 읽지 않는다(표본을 받는다).
 */

export type ChunkKind = "speech" | "tone" | "noise";

export interface ChunkSound {
  lenMs: number;
  deltaDb: number;
  voicedShare: number;
  /** 유성 창 가운데 주기가 높이 재기 범위(1kHz)보다 짧은 창의 몫 — 그 창은 높이를 «잴 수 없음»으로 둔다(7차 검토 7S2). */
  aboveRangeShare: number;
  f0Hz: number | null;
  f0SpreadSt: number | null;
}

/** 유성 창이 이 몫 아래면 잡음이다. */
export const SPEECH_MIN_VOICED = 0.3;
/** 크기 변화가 이 아래면 평평한 지속음(신호음)이다. */
export const SPEECH_MIN_DELTA_DB = 0.3;
/** 범위 밖 창이 이 몫 이상이면 주기가 1kHz 보다 짧은 소리(신호음)다. */
export const SPEECH_MAX_ABOVE_RANGE = 0.5;
/** 높이 중앙값이 이 위(Hz)면 말소리 높이가 아니다(신호음). */
export const SPEECH_MAX_F0_HZ = 400;

/** 40ms 창의 정규 자기상관 최고점이 이 위면 유성 창이다. */
export const VOICED_R = 0.6;
/**
 * 범위 끝(1ms) 안의 봉우리 상관이 이 위면 주기가 1kHz 보다 짧은 소리다 — 최고점의 95% 에 못 미쳐도(3.37kHz 순음은 첫 봉우리가
 * 0.95 · 넷째 주기가 1.0) 범위 안의 배수를 높이로 읽지 않게.
 */
export const ABOVE_RANGE_R = 0.8;
/** 최고점의 이 몫에 닿는 가장 이른 봉우리를 주기로 본다. */
export const VOICE_PEAK_SHARE = 0.95;

const RATE = 16_000;
const CELL = RATE / 100; // 10ms
const WINDOW = RATE / 25; // 40ms
const MIN_LAG = RATE / 1_000;
const MAX_LAG = RATE / 50;

/**
 * 높이를 재기 전에 이 아래(Hz) 소리를 걷는다(2차 버터워스 고역 통과) — 직류 · 15Hz 같은 낮은 성분이 섞이면 창의 상관이 0 아래로
 * 안 내려가 말소리 창을 유성에서 뺐다(8차 검토 8S1). 가장 낮은 말 높이(70Hz)는 1.5dB 남짓만 준다. 크기 변화(`deltaDb`)는 원래 소리로 잰다.
 */
export const PITCH_HIGHPASS_HZ = 50;

/** 2차 버터워스 고역 통과 — 첫 표본을 앞서 이어진 값으로 보아 덩이 머리에 계단이 생기지 않게. */
function highpass(samples: Float32Array, cutoffHz: number): Float32Array {
  const w = (2 * Math.PI * cutoffHz) / RATE;
  const alpha = Math.sin(w) / Math.SQRT2;
  const cos = Math.cos(w);
  const a0 = 1 + alpha;
  const b0 = (1 + cos) / 2 / a0;
  const b1 = -(1 + cos) / a0;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha) / a0;
  const out = new Float32Array(samples.length);
  const first = samples[0] ?? 0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i] - first;
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    out[i] = y;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
  }
  return out;
}

const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
};
const decibel = (sum: number, n: number) => 10 * Math.log10(sum / n + 1e-12);
const round = (value: number, digits: number) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * 창 하나의 정규 자기상관(`rs[i]` = 자리 i+1 표본, 1 ~ 20ms)을 읽는다 — 유성이 아니면 `"unvoiced"`, 주기가 높이 재기 범위(1kHz)보다
 * 짧으면 `"aboveRange"`, 아니면 주기(표본 수). 🔴 상관이 20ms 안에 한 번도 0 아래로 안 내려가는 창은 유성이 아니다 — 고역 통과 뒤에도
 * 그런 창은 50Hz 아래 소리뿐이다(8차 검토 8S1 · 이 갈래를 시험이 지킨다).
 */
export function readWindow(
  rs: readonly number[],
): "unvoiced" | "aboveRange" | number {
  const best = Math.max(...rs.slice(MIN_LAG - 1));
  // 주기의 배수(두 배 · 세 배 늦은 자리)도 상관이 거의 같다 — 최고점의 95% 에 닿는 가장 이른 봉우리를 주기로(옥타브 아래로 떨어지지 않게).
  // 봉우리는 상관이 처음 0 아래로 내려간 뒤부터 찾는다(짧은 자리의 상관은 소리가 매끄러워 늘 높다).
  const dip = rs.findIndex((r) => r <= 0);
  const k = rs.findIndex(
    (r, i) =>
      dip >= 0 &&
      i > dip &&
      r >= best * VOICE_PEAK_SHARE &&
      r >= (rs[i - 1] ?? -1) &&
      r >= (rs[i + 1] ?? -1),
  );
  if (best <= VOICED_R || k < 0) return "unvoiced";
  // 가장 이른 봉우리가 범위 끝(1kHz) 이하 자리면 높이를 잴 수 없다 — 범위 끝 · 그 약수를 높이로 적지 않는다.
  // 범위 끝(1ms) 이하 자리에 봉우리가 있으면 — 높이 봉우리(최고점의 95%)든 그만 못해도 상관이 `ABOVE_RANGE_R` 넘든 — 잴 수 없다.
  const short = rs.some(
    (r, i) =>
      i > dip &&
      i + 1 <= MIN_LAG &&
      r >= Math.min(ABOVE_RANGE_R, best * VOICE_PEAK_SHARE) &&
      r >= rs[i - 1] &&
      r >= rs[i + 1],
  );
  return short ? "aboveRange" : k + 1;
}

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
  let voiced = 0;
  let above = 0;
  const filtered = highpass(samples, PITCH_HIGHPASS_HZ);
  for (let i = 0; i + WINDOW <= filtered.length; i += CELL) {
    windows++;
    const w = filtered.subarray(i, i + WINDOW);
    let energy = 0;
    for (const v of w) energy += v * v;
    if (decibel(energy, WINDOW) < -35) continue;
    // 1 ~ 범위 끝 아래 자리까지 재서, 주기가 범위보다 짧은 소리를 범위 안의 배수(약수 높이)로 읽지 않게 한다(7S2).
    const rs: number[] = [];
    for (let lag = 1; lag <= MAX_LAG; lag++) {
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
    const read = readWindow(rs);
    if (read === "unvoiced") continue;
    voiced++;
    if (read === "aboveRange") above++;
    else pitches.push(RATE / read);
  }
  const semitones = pitches
    .map((f) => 12 * Math.log2(f / 100))
    .sort((a, b) => a - b);
  const quartile = (q: number) => semitones[Math.floor(semitones.length * q)];
  const aboveRangeShare = voiced ? round(above / voiced, 2) : 0;
  // 범위 밖 창이 절반 이상인 덩이의 범위 안 높이는 그 소리 주기의 배수(범위 끝의 약수 높이)다 — 덩이 높이를 «잴 수 없음»으로.
  const measurable = aboveRangeShare < SPEECH_MAX_ABOVE_RANGE;
  return {
    lenMs: levels.length * 10,
    deltaDb: steps.length ? round(median(steps), 2) : 0,
    voicedShare: windows ? round(voiced / windows, 2) : 0,
    aboveRangeShare,
    f0Hz: measurable && pitches.length ? Math.round(median(pitches)) : null,
    f0SpreadSt:
      measurable && semitones.length > 4
        ? round(quartile(0.75) - quartile(0.25), 2)
        : null,
  };
}

/**
 * 말소리 · 신호음 · 잡음 가르기 — 차례대로: 유성 몫이 작으면 잡음 · 범위 밖(주기 1kHz 미만) 창이 절반 이상이면 신호음 · 높이가 없으면
 * 잡음 · 평평하거나 높으면 신호음 · 나머지가 말소리. 높이 범위(`f0SpreadSt`)는 재어 적기만 하고 가르지 않는다(8차 검토 8S2).
 */
export function chunkKind(sound: ChunkSound): ChunkKind {
  if (sound.voicedShare < SPEECH_MIN_VOICED) return "noise";
  if (sound.aboveRangeShare >= SPEECH_MAX_ABOVE_RANGE) return "tone";
  if (sound.f0Hz === null) return "noise";
  if (sound.deltaDb < SPEECH_MIN_DELTA_DB || sound.f0Hz > SPEECH_MAX_F0_HZ)
    return "tone";
  return "speech";
}
