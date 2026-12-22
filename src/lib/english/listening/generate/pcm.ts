/**
 * AI 듣기 — 소리 조각(PCM 24kHz · 16비트 · 한 갈래)을 다루는 순수 함수.
 *
 * 🔴 이어 붙이기는 전부 여기서 한다 — 운영(Vercel)에는 ffmpeg 가 없다. MP3 로 줄이는 부호기도 저장소에 없어서 결과는 WAV 다
 * (1분 ≈ 2.9MB). 지금 있는 음원 저장 길은 «표준 WAV(머리 44바이트 · PCM16)»를 그대로 받는다(`media/inspect.ts`).
 * 24kHz 면 1ms = 24표본이라 문장 시각이 표본 자리로 딱 떨어진다 — 고친 문장만 다시 살 때 앞 음원에서 문장을 그대로 잘라 쓴다.
 */
export const SPEECH_SAMPLE_RATE = 24_000;
export const SAMPLES_PER_MS = SPEECH_SAMPLE_RATE / 1000;
const WAV_HEADER_BYTES = 44;

export const msToSamples = (ms: number) => Math.round(ms * SAMPLES_PER_MS);

/** 16비트 작은 쪽 먼저 바이트 → 표본. 홀수 바이트가 남으면 끝을 버린다. */
export function pcmFromBytes(bytes: Uint8Array): Int16Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pcm = new Int16Array(Math.floor(bytes.byteLength / 2));
  for (let i = 0; i < pcm.length; i++) pcm[i] = view.getInt16(i * 2, true);
  return pcm;
}

/** 표본 → 저장 길이 받는 표준 WAV(머리 44바이트 · 덧붙은 조각 없음). */
export function wavFromPcm(pcm: Int16Array): Buffer {
  const wav = Buffer.alloc(WAV_HEADER_BYTES + pcm.length * 2);
  wav.write("RIFF", 0, "latin1");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8, "latin1");
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SPEECH_SAMPLE_RATE, 24);
  wav.writeUInt32LE(SPEECH_SAMPLE_RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36, "latin1");
  wav.writeUInt32LE(pcm.length * 2, 40);
  for (let i = 0; i < pcm.length; i++)
    wav.writeInt16LE(pcm[i], WAV_HEADER_BYTES + i * 2);
  return wav;
}

/**
 * WAV → 표본. 24kHz · 한 갈래 · PCM16 이 아니면 던진다(다시 뽑기는 하지 않는다 — 공급자에게 그 꼴로 달라고 한다).
 * 공급자의 WAV 는 덧붙은 조각이 있거나 길이 칸이 «모름»(0 · 0xFFFFFFFF)일 수 있어 조각을 차례로 훑는다.
 */
export function pcmFromWav(bytes: Uint8Array): Int16Array {
  const wav = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    wav.length < 12 ||
    wav.toString("latin1", 0, 4) !== "RIFF" ||
    wav.toString("latin1", 8, 12) !== "WAVE"
  )
    throw new Error("WAV 가 아닙니다.");
  let at = 12;
  let formatOk = false;
  while (at + 8 <= wav.length) {
    const id = wav.toString("latin1", at, at + 4);
    const size = wav.readUInt32LE(at + 4);
    const body = at + 8;
    if (id === "fmt ") {
      if (body + 16 > wav.length) break;
      const format = wav.readUInt16LE(body);
      formatOk =
        (format === 1 || format === 0xfffe) &&
        wav.readUInt16LE(body + 2) === 1 &&
        wav.readUInt32LE(body + 4) === SPEECH_SAMPLE_RATE &&
        wav.readUInt16LE(body + 14) === 16;
      if (!formatOk)
        throw new Error("24kHz · 한 갈래 · 16비트 WAV 가 아닙니다.");
    }
    if (id === "data") {
      if (!formatOk) break;
      const end =
        size === 0 || size === 0xffffffff
          ? wav.length
          : Math.min(wav.length, body + size);
      return pcmFromBytes(wav.subarray(body, end));
    }
    at = body + size + (size % 2);
  }
  throw new Error("WAV 에 소리 조각이 없습니다.");
}

/**
 * 앞뒤 무음을 깎는다 — 문장 구간이 말에 붙게. 문턱을 넘는 첫 · 끝 표본에서 `marginMs` 만 남긴다.
 * 다 무음이면 빈 조각 — 부르는 쪽이 «소리가 없다»로 거절한다.
 */
export function trimSilence(
  pcm: Int16Array,
  { threshold = 300, marginMs = 40 } = {},
): Int16Array {
  let first = 0;
  while (first < pcm.length && Math.abs(pcm[first]) <= threshold) first++;
  if (first === pcm.length) return new Int16Array(0);
  let last = pcm.length - 1;
  while (Math.abs(pcm[last]) <= threshold) last--;
  const margin = msToSamples(marginMs);
  return pcm.slice(
    Math.max(0, first - margin),
    Math.min(pcm.length, last + 1 + margin),
  );
}

/** 말 구간의 목표 크기 — 72세트의 말소리와 같은 자리(말 구간 RMS 약 -19 dBFS · `variants/lib/chime.ts` 의 잰 값). */
export const SPEECH_LEVEL_DB = -19;
/** 봉우리의 끝 — 이보다 크게 키우지 않는다(소리가 찌그러진다). */
const PEAK_LIMIT = 32_767 * 0.89;

/**
 * 소리 크기를 맞춘다 — 목소리마다 크기가 달라 한 대화 안에서 말이 커졌다 작아졌다 한다(견줌에서 남자와 안내가 9dB 벌어졌다).
 * 20ms 토막 가운데 말이 있는 것만 재고, 봉우리가 넘치지 않는 데까지만 키운다.
 */
export function levelSpeech(
  pcm: Int16Array,
  targetDb = SPEECH_LEVEL_DB,
): Int16Array {
  const frame = msToSamples(20);
  let energy = 0;
  let counted = 0;
  let peak = 0;
  for (let at = 0; at < pcm.length; at += frame) {
    let sum = 0;
    const end = Math.min(pcm.length, at + frame);
    for (let i = at; i < end; i++) {
      sum += pcm[i] * pcm[i];
      peak = Math.max(peak, Math.abs(pcm[i]));
    }
    if (Math.sqrt(sum / (end - at)) < 300) continue;
    energy += sum;
    counted += end - at;
  }
  if (!counted) return pcm;
  const rms = Math.sqrt(energy / counted);
  const gain = Math.min(
    (32_768 * 10 ** (targetDb / 20)) / rms,
    PEAK_LIMIT / peak,
  );
  return pcm.map((sample) => Math.round(sample * gain));
}

const STRETCH_WINDOW = msToSamples(30);
const STRETCH_HOP = STRETCH_WINDOW / 2;
const STRETCH_SEARCH = msToSamples(12);

/**
 * 높낮이는 그대로 두고 길이만 바꾼다(WSOLA). `factor` 1.2 면 1.2배 길게 = 느리게.
 * 읽어 주는 모델이 빠르기 값을 안 들어서(견줌 2026-12-22) 학년 · 난이도의 빠르기를 여기서 맞춘다.
 * 30ms 창을 반씩 겹치며, 앞 창과 물결이 가장 잘 이어지는 자리를 ±12ms 안에서 찾아 놓는다.
 */
export function stretchSpeech(pcm: Int16Array, factor: number): Int16Array {
  if (!Number.isFinite(factor) || factor <= 0)
    throw new Error("늘이는 배수가 올바르지 않습니다.");
  if (Math.abs(factor - 1) < 0.02 || pcm.length < STRETCH_WINDOW * 2)
    return pcm;
  const length = Math.round(pcm.length * factor);
  const out = new Float32Array(length + STRETCH_WINDOW);
  const window = Float32Array.from(
    { length: STRETCH_WINDOW },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / STRETCH_WINDOW),
  );
  const last = pcm.length - STRETCH_WINDOW;
  const likeness = (a: number, b: number, step: number) => {
    let cross = 0;
    let energy = 1;
    for (let i = 0; i < STRETCH_WINDOW; i += step) {
      const y = pcm[b + i];
      cross += (pcm[a + i] ?? 0) * y;
      energy += y * y;
    }
    return cross / Math.sqrt(energy);
  };
  const best = (
    next: number,
    from: number,
    to: number,
    stride: number,
    step: number,
  ) => {
    let at = Math.min(last, Math.max(0, from));
    let score = -Infinity;
    for (let b = at; b <= Math.min(last, to); b += stride) {
      const value = likeness(next, b, step);
      if (value > score) [at, score] = [b, value];
    }
    return at;
  };
  let previous = 0;
  for (let at = 0; at < length; at += STRETCH_HOP) {
    let source = 0;
    if (at > 0) {
      const ideal = Math.round(at / factor);
      const next = previous + STRETCH_HOP;
      const rough = best(
        next,
        ideal - STRETCH_SEARCH,
        ideal + STRETCH_SEARCH,
        4,
        4,
      );
      source = best(next, rough - 3, rough + 3, 1, 2);
    }
    for (let i = 0; i < STRETCH_WINDOW; i++) {
      // 첫 창의 앞 절반은 겹칠 짝이 없다 — 그대로 둔다
      const weight = at === 0 && i < STRETCH_HOP ? 1 : window[i];
      out[at + i] += pcm[source + i] * weight;
    }
    previous = source;
  }
  return Int16Array.from(out.subarray(0, length), (value) =>
    Math.max(-32_768, Math.min(32_767, Math.round(value))),
  );
}

/** 조각 길이를 1ms 단위로 맞춘다(끝에 무음을 채운다) — 문장 시각이 표본 자리와 어긋나지 않게. */
export function padToMs(pcm: Int16Array): Int16Array {
  const extra = pcm.length % SAMPLES_PER_MS;
  if (extra === 0) return pcm;
  const padded = new Int16Array(pcm.length + SAMPLES_PER_MS - extra);
  padded.set(pcm);
  return padded;
}

export interface SpeechPiece {
  pcm: Int16Array;
  /** 이 조각 뒤에 두는 쉼. */
  gapAfterMs: number;
}
/** 조각을 쉼과 함께 잇고 조각마다 시각을 매긴다. 조각은 `padToMs` 를 지난 것이어야 한다. */
export function joinSpeech(pieces: readonly SpeechPiece[]): {
  pcm: Int16Array;
  spans: { startMs: number; endMs: number }[];
  durationMs: number;
} {
  let total = 0;
  const spans = pieces.map(({ pcm, gapAfterMs }) => {
    if (pcm.length === 0 || pcm.length % SAMPLES_PER_MS !== 0)
      throw new Error("1ms 단위로 맞춘 소리 조각이 필요합니다.");
    const start = total;
    const end = start + pcm.length;
    total = end + msToSamples(gapAfterMs);
    return { start, end };
  });
  const joined = new Int16Array(total);
  pieces.forEach(({ pcm }, i) => joined.set(pcm, spans[i].start));
  return {
    pcm: joined,
    spans: spans.map(({ start, end }) => ({
      startMs: start / SAMPLES_PER_MS,
      endMs: end / SAMPLES_PER_MS,
    })),
    durationMs: total / SAMPLES_PER_MS,
  };
}
