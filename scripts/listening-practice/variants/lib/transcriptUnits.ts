/**
 * 전사 단위와 그 캐시 열쇠(검토 F1).
 *
 * 예전 열쇠는 «세트 음원(MP3)에서 잘라 낸 MP3 바이트»였다. MP3 는 1,152표본 틀로 나뉘어, 앞 조각이 몇 ms 만
 * 바뀌어도 뒤 문항의 잘라 낸 바이트가 모두 달라졌다 — 앞의 녹음 하나를 다시 사면 뒤 문항 전사를 전부 다시 샀다
 * (시범: 문항 전사 값 4.8 ~ 7.9배). 게다가 MP3 꼬리표(ffmpeg 판)가 바이트에 들어 판을 올리면 열쇠가 모두 바뀌었다.
 *
 * 새 열쇠는 «그 단위가 내는 소리»다: 단위 창(첫 조각 시작 − 앞 여백 → 끝 조각 끝 + 뒤 여백) 안의 PCM 을
 * 조각 캐시 PCM 과 차례표의 쉼 길이로 다시 짓고(세트 안의 자리와 무관), 그 표본 + 모델 + 언어(+ 알려 준 글)를 해시한다.
 * 그래서 대본을 고치면 소리가 바뀐 단위만 새로 사고, 앞이 바뀌어 뒤로 밀린 단위는 받아 둔 전사를 그대로 쓴다.
 * MP3 는 보낼 때만 만든다(`-fflags +bitexact -map_metadata -1` — 판 꼬리표 없이).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import type { VariantSource } from "./source";
import { SAMPLE_RATE, SAMPLES_PER_MS, type Timeline } from "./timeline";

/** 열쇠의 판 — 해시에 넣고, 받아 둔 전사 파일에도 적는다. */
export const TRANSCRIPT_KEY_VERSION = "pcm1";

/** 단위 창의 앞뒤 여백(ms) — 예전 잘라 내기와 같은 값(앞뒤는 늘 쉼이다 — 차례표의 가장 짧은 쉼이 1,000ms). */
export const UNIT_PAD_MS = {
  dialogue: { lead: 150, tail: 250 },
  prompt: { lead: 100, tail: 200 },
} as const;

export interface TranscriptUnit {
  kind: "dialogue" | "prompt";
  itemNumber: number;
  /** 파일 이름 머리 «q07-dialogue» · «q19-group» · «q20-prompt». */
  label: string;
  /** 발문 단위의 조각(견줄 원고). 대화 단위는 null. */
  clipId: string | null;
  language: "en" | "ko";
  startSample: number;
  endSample: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 문항마다 대화 구간 하나(학생이 듣는 그대로) + 한국어 안내 조각(발문 · 묶음 안내).
 * 한 담화 두 문항의 뒤 문항은 말이 없다 — 담화는 앞 문항에서 한 번 받아 적고, 뒤 문항은 발문만.
 */
export function transcriptUnits(
  source: VariantSource,
  timeline: Timeline,
): TranscriptUnit[] {
  const clamp = (sample: number) =>
    Math.min(timeline.totalSamples, Math.max(0, sample));
  return source.items.flatMap((item) => {
    const lines = timeline.clips.filter(
      (c) => c.itemNumber === item.number && c.role === "line",
    );
    const prompts = timeline.clips.filter(
      (c) =>
        c.itemNumber === item.number &&
        (c.role === "prompt" || c.role === "group"),
    );
    const dialogue: TranscriptUnit[] = lines.length
      ? [
          {
            kind: "dialogue",
            itemNumber: item.number,
            label: `q${pad(item.number)}-dialogue`,
            clipId: null,
            language: "en",
            startSample: clamp(
              lines[0].startSample - UNIT_PAD_MS.dialogue.lead * SAMPLES_PER_MS,
            ),
            endSample: clamp(
              lines[lines.length - 1].endSample +
                UNIT_PAD_MS.dialogue.tail * SAMPLES_PER_MS,
            ),
          },
        ]
      : [];
    return [
      ...dialogue,
      ...prompts.map((c): TranscriptUnit => ({
        kind: "prompt",
        itemNumber: item.number,
        label: `q${pad(item.number)}-${c.role}`,
        clipId: c.clipId,
        language: "ko",
        startSample: clamp(
          c.startSample - UNIT_PAD_MS.prompt.lead * SAMPLES_PER_MS,
        ),
        endSample: clamp(
          c.endSample + UNIT_PAD_MS.prompt.tail * SAMPLES_PER_MS,
        ),
      })),
    ];
  });
}

/**
 * 단위 창의 소리 — 세트 음원의 같은 자리와 표본까지 같다(창에 걸친 조각을 그 자리에 놓고 나머지는 쉼).
 * 시작 신호음은 처음 안내 앞이라 어느 창에도 걸리지 않는다 — 걸리면 던진다.
 */
export function unitPcm(
  unit: Pick<TranscriptUnit, "startSample" | "endSample">,
  timeline: Timeline,
  pcmById: (clipId: string) => Int16Array,
): Int16Array {
  const out = new Int16Array(unit.endSample - unit.startSample);
  for (const signal of timeline.signals)
    if (
      signal.startSample < unit.endSample &&
      signal.endSample > unit.startSample
    )
      throw new Error("전사 단위가 시작 신호음에 걸립니다.");
  for (const clip of timeline.clips) {
    if (
      clip.endSample <= unit.startSample ||
      clip.startSample >= unit.endSample
    )
      continue;
    const pcm = pcmById(clip.clipId);
    const from = Math.max(clip.startSample, unit.startSample);
    const to = Math.min(clip.endSample, unit.endSample);
    out.set(
      pcm.subarray(from - clip.startSample, to - clip.startSample),
      from - unit.startSample,
    );
  }
  return out;
}

/** 전사 캐시 열쇠(24자) — 소리 표본 + 모델 + 언어 + 알려 준 글. 자리 · MP3 바이트 · ffmpeg 판과 무관하다. */
export function transcriptKey(
  pcm: Int16Array,
  model: string,
  language: string,
  prompt = "",
): string {
  return createHash("sha256")
    .update(
      `${TRANSCRIPT_KEY_VERSION}\n${SAMPLE_RATE}\n${model}\n${language}\n${prompt}\n`,
    )
    .update(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength))
    .digest("hex")
    .slice(0, 24);
}

/** 보낼 MP3(모노 64kbps — 사람이 들을 것은 `bitrate` 로 올린다) — 판 꼬리표 · 메타데이터 없이(같은 표본 · 같은 판이면 같은 바이트). */
export function pcmToMp3(pcm: Int16Array, bitrate = "64k"): Buffer {
  return execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-f",
      "s16le",
      "-ar",
      String(SAMPLE_RATE),
      "-ac",
      "1",
      "-i",
      "pipe:0",
      "-map_metadata",
      "-1",
      "-fflags",
      "+bitexact",
      "-flags:a",
      "+bitexact",
      "-id3v2_version",
      "0",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      bitrate,
      "-f",
      "mp3",
      "pipe:1",
    ],
    {
      input: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength),
      maxBuffer: 64 * 1024 * 1024,
    },
  );
}

export const pcmSeconds = (pcm: Int16Array) => pcm.length / SAMPLE_RATE;
