/**
 * 시작 신호음 — 우리가 만든 소리(사인파 세 음의 짧은 차임). 원본의 시그널 음악을 쓰지 않는다(저작권).
 *
 * 원장님 승인(2026-12-11): «시작 신호음만» — 세트 맨 앞(원본에 시작 시그널이 있는 자리)에만 넣는다.
 * 소리는 코드의 수식으로만 만든다(외부 파일 · 난수 없음) — 같은 입력이면 같은 바이트다.
 * ffmpeg 의 사인파 필터 대신 여기서 표본을 직접 계산한다: 판(버전)마다 출력이 갈릴 걱정이 없고 시험으로 바이트를 잴 수 있다.
 *
 * 크기: 합성 말소리는 봉우리 약 -5 dBFS · 말 구간 RMS 약 -19 dBFS(중2 2026-2 조각 60개, 2026-12-11)다.
 * 차임은 봉우리 -12 dBFS 로 말보다 조금 작게 둔다.
 */
import { SAMPLE_RATE, SAMPLES_PER_MS } from "./timeline";

export const START_CHIME = {
  /** 도 · 미 · 솔(C5 · E5 · G5) — 오르는 세 음. */
  frequencies: [523.25, 659.25, 783.99],
  /** 음마다 시작(ms). */
  noteStartsMs: [0, 220, 440],
  /** 소리가 차오르는 시간(ms) — 딸깍 소리를 막는다. */
  attackMs: 12,
  /** 음마다 줄어드는 빠르기(지수, ms). */
  decayMs: 380,
  /** 배음(2배 진동수)의 크기 — 종소리 느낌을 조금. */
  overtone: 0.2,
  /** 끝을 0 으로 내리는 꼬리(ms, 코사인). */
  fadeOutMs: 200,
  /** 전체 길이(ms). */
  totalMs: 1300,
  /** 봉우리 크기(16비트 최대의 비) — 0.25 ≈ -12 dBFS. */
  peak: 0.25,
  /** 차임 뒤 첫 안내까지의 쉼(ms). */
  gapAfterMs: 1000,
} as const;

export const START_CHIME_SAMPLES = Math.round(
  START_CHIME.totalMs * SAMPLES_PER_MS,
);

/** 차임 PCM(16비트 · 모노 · 24kHz). */
export function startChimePcm(): Int16Array {
  const c = START_CHIME;
  const length = START_CHIME_SAMPLES;
  const raw = new Float64Array(length);
  const fadeSamples = Math.round(c.fadeOutMs * SAMPLES_PER_MS);
  for (let i = 0; i < length; i++) {
    let value = 0;
    c.frequencies.forEach((frequency, note) => {
      const t = i / SAMPLE_RATE - c.noteStartsMs[note] / 1000;
      if (t < 0) return;
      const attack = Math.min(1, t / (c.attackMs / 1000));
      const envelope = attack * Math.exp(-t / (c.decayMs / 1000));
      value +=
        envelope *
        (Math.sin(2 * Math.PI * frequency * t) +
          c.overtone *
            Math.exp(-t / (c.decayMs / 2000)) *
            Math.sin(4 * Math.PI * frequency * t));
    });
    const fromEnd = length - 1 - i;
    if (fromEnd < fadeSamples)
      value *= 0.5 - 0.5 * Math.cos((Math.PI * fromEnd) / fadeSamples);
    raw[i] = value;
  }
  let max = 0;
  for (const value of raw) max = Math.max(max, Math.abs(value));
  const scale = (c.peak * 32767) / max;
  const out = new Int16Array(length);
  for (let i = 0; i < length; i++) out[i] = Math.round(raw[i] * scale);
  return out;
}

/** PCM16 모노 → WAV 바이트(사람이 들어 볼 파일). */
export function wavBytes(pcm: Int16Array, sampleRate = SAMPLE_RATE): Buffer {
  const data = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}
