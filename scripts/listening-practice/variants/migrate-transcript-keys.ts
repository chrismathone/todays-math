/**
 * 일회 옮김 — 옛 열쇠(MP3 바이트)로 받아 둔 전사를 새 열쇠(소리 PCM — `lib/transcriptUnits.ts`)로 다시 이름 붙인다
 * (검토 F1). 값이 들지 않는다(파일만).
 *
 *   npx tsx scripts/listening-practice/variants/migrate-transcript-keys.ts                       # 계획 — 모든 회차
 *   npx tsx scripts/listening-practice/variants/migrate-transcript-keys.ts --grade 고1 --round 2025-1 [--level low]
 *   npx tsx scripts/listening-practice/variants/migrate-transcript-keys.ts --apply                # 쓴다
 *
 * «같은 소리일 때만» 옮긴다:
 *   · 문항 전사(`transcripts/`): 지금 `audio.mp3` 에서 옛 창(그 음원의 `timeline.json`)을 옛 길(같은 ffmpeg 인자)로 잘라
 *     낸 MP3 의 옛 열쇠가 그 파일 이름과 같아야 한다(= 그 전사를 산 MP3 가 바로 이것). 그 MP3 를 풀어 새 열쇠의 소리(지금
 *     원고 · 캐시의 조각 PCM + 쉼)와 맞대 — 창 길이가 같고 창 안 조각마다 상관이 문턱을 넘을 때만 옮긴다. 원고를 고친 뒤
 *     아직 다시 잇지 않은 세트도 고치지 않은 문항은 옮긴다(다시 이어도 그 문항의 소리는 같다).
 *   · 조각 전사(`clip-transcripts/`): 지금 원고의 그 조각 · 그 녹음 번호의 캐시 PCM 을 옛 길로 MP3 로 만들어 옛 열쇠가
 *     이름과 같으면(= 같은 PCM 에서 만든 같은 바이트) 옮긴다. 알려 주기 전사는 파일에 적힌 알려 준 글로 견준다.
 *   · 다르면(옛 음원 · 옛 녹음 · ffmpeg 판이 바뀜) 그대로 둔다 — 그 전사는 지금 소리의 것이 아니다.
 * 옮김은 «새 이름의 사본»을 쓴다 — 옛 파일은 그대로 남아(아직 옛 도구로 도는 갈래도 쓴다), 사본에는 `migratedFrom`
 * 이 붙어 값 셈(`lib/cost.ts`)에서 빠진다. 여러 번 돌려도 같다(이미 있으면 건너뜀). `--apply` 면 기록을
 * `_shared/transcript-key-migration.json` 에 더한다.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  DATA_ROOT,
  GRADES,
  LEVELS,
  SHARED_DIR,
  clipCacheDir,
  levelDir,
  levelFromArgs,
  parseRoundRef,
  roundFromArgs,
  roundLabel,
  type RoundRef,
  type VariantLevel,
} from "./lib/paths";
import { placeCachedClips, speechRequests, trimmedSamples } from "./synthesize";
import { speechPcm, writeFileAtomic } from "./lib/openai";
import { SAMPLES_PER_MS, SAMPLE_RATE, placeTimeline } from "./lib/timeline";
import {
  TRANSCRIPT_KEY_VERSION,
  transcriptKey,
  transcriptUnits,
  unitPcm,
  type TranscriptUnit,
} from "./lib/transcriptUnits";
import { transcriptFileName } from "./check-transcripts";
import { clipTranscriptName } from "./qa-clips";

/** 옛 열쇠: sha256(MP3 바이트 + «모델:언어[:알려 준 글]») 앞 24자. */
export function legacyKey(
  mp3: Buffer,
  model: string,
  language: string,
  prompt?: string,
) {
  return createHash("sha256")
    .update(mp3)
    .update(prompt ? `${model}:${language}:${prompt}` : `${model}:${language}`)
    .digest("hex")
    .slice(0, 24);
}

/** 옛 `check-transcripts` 의 잘라 내기(인자 그대로). */
export function legacyCutMp3(
  file: string,
  startMs: number,
  endMs: number,
): Buffer {
  return execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      file,
      "-ss",
      (startMs / 1000).toFixed(3),
      "-to",
      (endMs / 1000).toFixed(3),
      "-ac",
      "1",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "64k",
      "-f",
      "mp3",
      "pipe:1",
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );
}

/** 옛 `qa-clips` 의 PCM → MP3(인자 그대로). */
export function legacyPcmToMp3(pcm: Int16Array): Buffer {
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
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "64k",
      "-f",
      "mp3",
      "pipe:1",
    ],
    {
      input: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength),
      maxBuffer: 32 * 1024 * 1024,
    },
  );
}

function decodeMp3(mp3: Buffer): Int16Array {
  const raw = execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      "pipe:0",
      "-f",
      "s16le",
      "-ar",
      String(SAMPLE_RATE),
      "-ac",
      "1",
      "pipe:1",
    ],
    { input: mp3, maxBuffer: 128 * 1024 * 1024 },
  );
  return new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
}

/** 같은 소리라고 볼 상관의 문턱 — 다른 녹음 · 밀린 쉼은 0 가까이, 같은 소리(MP3 두 번)는 0.97 넘게(실측 · 보고서). */
export const SAME_SOUND_CORRELATION = 0.9;

/**
 * 두 소리의 가장 좋은 자리(±`maxLagSamples`)에서의 정규 상관. 먼저 8배로 솎아 자리를 찾고, 제 해상도로 다듬는다.
 * `b` 가 `a` 보다 `lag` 만큼 늦다(`b[i + lag] ≈ a[i]`).
 */
export function bestCorrelation(
  a: Int16Array,
  b: Int16Array,
  maxLagSamples = 3000,
): { correlation: number; lag: number } {
  const corrAt = (
    x: Float64Array | Int16Array,
    y: Float64Array | Int16Array,
    lag: number,
    step = 1,
  ) => {
    let dot = 0;
    let xx = 0;
    let yy = 0;
    const from = Math.max(0, -lag);
    const to = Math.min(x.length, y.length - lag);
    for (let i = from; i < to; i += step) {
      const p = x[i];
      const q = y[i + lag];
      dot += p * q;
      xx += p * p;
      yy += q * q;
    }
    return xx > 0 && yy > 0 ? dot / Math.sqrt(xx * yy) : 0;
  };
  const factor = 8;
  const decimate = (x: Int16Array) => {
    const out = new Float64Array(Math.floor(x.length / factor));
    for (let i = 0; i < out.length; i++) {
      let sum = 0;
      for (let k = 0; k < factor; k++) sum += x[i * factor + k];
      out[i] = sum / factor;
    }
    return out;
  };
  const da = decimate(a);
  const db = decimate(b);
  let coarseLag = 0;
  let coarseBest = -Infinity;
  const coarseMax = Math.ceil(maxLagSamples / factor);
  for (let lag = -coarseMax; lag <= coarseMax; lag++) {
    const c = corrAt(da, db, lag);
    if (c > coarseBest) {
      coarseBest = c;
      coarseLag = lag;
    }
  }
  let best = { correlation: -Infinity, lag: 0 };
  for (
    let lag = coarseLag * factor - factor;
    lag <= coarseLag * factor + factor;
    lag++
  ) {
    const c = corrAt(a, b, lag);
    if (c > best.correlation) best = { correlation: c, lag };
  }
  return best;
}

/** `u[from..to)` 와 `d[from+lag..to+lag)` 의 정규 상관 — 단위 안 조각 하나가 같은 소리인지. */
export function segmentCorrelation(
  u: Int16Array,
  d: Int16Array,
  lag: number,
  from: number,
  to: number,
): number {
  let dot = 0;
  let uu = 0;
  let dd = 0;
  for (let i = Math.max(from, -lag); i < Math.min(to, d.length - lag); i++) {
    const p = u[i];
    const q = d[i + lag];
    dot += p * q;
    uu += p * p;
    dd += q * q;
  }
  return uu > 0 && dd > 0 ? dot / Math.sqrt(uu * dd) : 0;
}

type Verdict = "moved" | "already" | "different" | "unreadable";
interface LevelResult {
  round: string;
  level: VariantLevel;
  item: Record<Verdict, number>;
  clip: Record<Verdict, number>;
  note: string | null;
  correlations: number[];
  moved: { dir: string; from: string; to: string; correlation?: number }[];
}

const OLD_ITEM =
  /^(q\d{2}-(?:dialogue|prompt|group))(?:-(gpt-4o-mini-transcribe))?-([0-9a-f]{24})\.json$/;
const OLD_CLIP = /^(.+)-t(\d+)(-hint)?-([0-9a-f]{24})\.json$/;

export interface Record_ {
  model: string;
  language: string;
  prompt?: string;
  seconds?: number;
  text: string;
  key?: string;
  migratedFrom?: string;
}

/** 옮긴 사본의 글 — 새 열쇠 표지와 원래 파일 이름(`migratedFrom`). 값 셈(`lib/cost.ts`)은 이 표지가 있는 파일을 세지 않는다. */
export function migratedCopyJson(record: Record_, oldName: string): string {
  return JSON.stringify(
    { ...record, key: TRANSCRIPT_KEY_VERSION, migratedFrom: oldName },
    null,
    2,
  );
}

function readRecord(file: string): Record_ | null {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Record_;
  } catch {
    return null;
  }
}

/** 세트 음원의 차례표 파일(`timeline.json`)에서 옮김이 읽는 칸. */
export interface TimelineOnFile {
  totalMs: number;
  clips: {
    clipId: string;
    role: string;
    itemNumber: number | null;
    startMs: number;
    endMs: number;
  }[];
}

/**
 * 옛 도구가 문항 전사 단위를 잘라 낸 창(ms) — 그 음원 자신의 차례표에서, 옛 도구가 정한 그대로(대화 앞 150 · 뒤 250,
 * 발문 앞 100 · 뒤 200). 차례표에 그 단위의 조각이 없으면 null.
 */
export function legacyItemWindow(
  unit: Pick<TranscriptUnit, "kind" | "itemNumber" | "clipId">,
  onFile: TimelineOnFile,
): { startMs: number; endMs: number } | null {
  const old = onFile.clips.filter((c) =>
    unit.kind === "dialogue"
      ? c.itemNumber === unit.itemNumber && c.role === "line"
      : c.clipId === unit.clipId,
  );
  if (!old.length) return null;
  const [lead, tail] = unit.kind === "dialogue" ? [150, 250] : [100, 200];
  return {
    startMs: Math.max(0, old[0].startMs - lead),
    endMs: Math.min(onFile.totalMs, old[old.length - 1].endMs + tail),
  };
}

export async function migrateLevel(
  ref: RoundRef,
  level: VariantLevel,
  apply: boolean,
): Promise<LevelResult | null> {
  const dir = levelDir(ref, level);
  if (!existsSync(path.join(dir, "source.json"))) return null;
  const zero = (): Record<Verdict, number> => ({
    moved: 0,
    already: 0,
    different: 0,
    unreadable: 0,
  });
  const result: LevelResult = {
    round: roundLabel(ref),
    level,
    item: zero(),
    clip: zero(),
    note: null,
    correlations: [],
    moved: [],
  };
  const { source, steps, requests } = speechRequests(ref, level);
  const cacheDir = clipCacheDir(ref);
  const write = (
    folder: string,
    oldName: string,
    newName: string,
    record: Record_,
  ) => {
    if (apply)
      writeFileAtomic(
        path.join(folder, newName),
        migratedCopyJson(record, oldName),
      );
  };

  // 1) 문항 전사.
  const itemDir = path.join(dir, "transcripts");
  const itemFiles = existsSync(itemDir)
    ? readdirSync(itemDir).filter((n) => n.endsWith(".json"))
    : [];
  const oldItems = new Map<string, Record_>();
  for (const name of itemFiles) {
    const record = readRecord(path.join(itemDir, name));
    if (!record) {
      result.item.unreadable++;
      continue;
    }
    if (!record.key && OLD_ITEM.test(name)) oldItems.set(name, record);
  }
  if (oldItems.size) {
    const audioFile = path.join(dir, "audio.mp3");
    const timelineFile = path.join(dir, "timeline.json");
    if (!existsSync(audioFile) || !existsSync(timelineFile)) {
      result.note = "세트 음원이 없음 — 문항 전사는 옮기지 않음";
      result.item.different += oldItems.size;
    } else {
      // 옛 창은 그 음원 자신의 차례표(`timeline.json`)에서 — 원고를 고친 뒤 아직 다시 잇지 않은 세트도 고치지 않은 문항은 옮긴다.
      const onFile = JSON.parse(
        readFileSync(timelineFile, "utf8"),
      ) as TimelineOnFile;
      // 새 열쇠의 소리는 지금 원고 · 캐시로 짓는다. 캐시에 없는 조각(고친 문장)은 자리만 채운다 — 그 조각이 든 단위는 건너뛴다.
      const placed = await placeCachedClips(steps, requests, cacheDir);
      const timeline =
        placed.timeline ??
        placeTimeline(steps, (id) => placed.pcmById.get(id)?.length ?? 1);
      if (placed.missing.length)
        result.note = `원고를 고친 뒤 다시 잇기 전(캐시에 없는 조각 ${placed.missing.length}) — 그 조각이 든 문항만 빼고 옮김`;
      const pcmOf = (id: string) => placed.pcmById.get(id)!;
      const matched = new Set<string>();
      for (const unit of transcriptUnits(source, timeline)) {
        const inside = timeline.clips.filter(
          (c) =>
            c.endSample > unit.startSample && c.startSample < unit.endSample,
        );
        if (inside.some((c) => !placed.pcmById.has(c.clipId))) continue;
        // 옛 창(ms) — 옛 도구가 timeline.json 의 ms 로 정한 그대로.
        const window = legacyItemWindow(unit, onFile);
        if (!window) continue;
        const { startMs, endMs } = window;
        const candidates = [...oldItems.keys()].filter(
          (name) => OLD_ITEM.exec(name)![1] === unit.label,
        );
        if (!candidates.length) continue;
        const mp3 = legacyCutMp3(audioFile, startMs, endMs);
        const pcm = unitPcm(unit, timeline, pcmOf);
        let sound: { correlation: number; sameLength: boolean } | null = null;
        for (const name of candidates) {
          const record = oldItems.get(name)!;
          if (
            legacyKey(mp3, record.model, record.language) !==
            OLD_ITEM.exec(name)![3]
          )
            continue;
          matched.add(name);
          if (!sound) {
            // 창 길이가 같고(ms 반올림 둘만큼) · 창 안 조각마다 상관이 문턱을 넘어야 «같은 소리»다 —
            // 고친 조각이 하나라도 섞이면 그 조각에서 떨어진다.
            const decoded = decodeMp3(mp3);
            const { lag } = bestCorrelation(pcm, decoded);
            const perClip = inside.map((c) =>
              segmentCorrelation(
                pcm,
                decoded,
                lag,
                Math.max(0, c.startSample - unit.startSample),
                Math.min(pcm.length, c.endSample - unit.startSample),
              ),
            );
            sound = {
              correlation: Math.min(...perClip),
              sameLength:
                Math.abs((endMs - startMs) * SAMPLES_PER_MS - pcm.length) <=
                2 * SAMPLES_PER_MS,
            };
          }
          result.correlations.push(Number(sound.correlation.toFixed(4)));
          if (!sound.sameLength || sound.correlation < SAME_SOUND_CORRELATION) {
            result.item.different++;
            continue;
          }
          const newName = transcriptFileName(
            unit.label,
            record.model,
            transcriptKey(pcm, record.model, record.language),
          );
          if (existsSync(path.join(itemDir, newName))) {
            result.item.already++;
            continue;
          }
          write(itemDir, name, newName, record);
          result.item.moved++;
          result.moved.push({
            dir: itemDir,
            from: name,
            to: newName,
            correlation: Number(sound.correlation.toFixed(4)),
          });
        }
      }
      for (const name of oldItems.keys())
        if (!matched.has(name)) result.item.different++;
    }
  }

  // 2) 조각 전사.
  const clipDir = path.join(dir, "clip-transcripts");
  const clipFiles = existsSync(clipDir)
    ? readdirSync(clipDir).filter((n) => n.endsWith(".json"))
    : [];
  const requestById = new Map(requests.map((r) => [r.clip.clipId, r]));
  const mp3Cache = new Map<string, { mp3: Buffer; pcm: Int16Array } | null>();
  for (const name of clipFiles) {
    const record = readRecord(path.join(clipDir, name));
    if (!record) {
      result.clip.unreadable++;
      continue;
    }
    if (record.key) continue;
    const match = OLD_CLIP.exec(name);
    if (!match) continue;
    const [, clipId, takeText, hint, hash] = match;
    const take = Number(takeText);
    const entry = requestById.get(clipId);
    const cacheKey = `${clipId}#${take}`;
    if (!mp3Cache.has(cacheKey)) {
      const audio = entry
        ? await speechPcm(entry.request, cacheDir, null, take)
        : null;
      if (!audio) mp3Cache.set(cacheKey, null);
      else {
        const pcm = trimmedSamples(audio.pcm);
        mp3Cache.set(cacheKey, { mp3: legacyPcmToMp3(pcm), pcm });
      }
    }
    const sound = mp3Cache.get(cacheKey);
    if (
      !sound ||
      legacyKey(
        sound.mp3,
        record.model,
        record.language,
        hint ? record.prompt : undefined,
      ) !== hash
    ) {
      result.clip.different++;
      continue;
    }
    const newName = clipTranscriptName(
      clipId,
      take,
      transcriptKey(
        sound.pcm,
        record.model,
        record.language,
        hint ? record.prompt : undefined,
      ),
      Boolean(hint),
    );
    if (existsSync(path.join(clipDir, newName))) {
      result.clip.already++;
      continue;
    }
    write(clipDir, name, newName, record);
    result.clip.moved++;
    result.moved.push({ dir: clipDir, from: name, to: newName });
  }
  return result;
}

function targets(): { ref: RoundRef; levels: VariantLevel[] }[] {
  if (process.argv.includes("--grade")) {
    const ref = roundFromArgs();
    return [
      {
        ref,
        levels: process.argv.includes("--level")
          ? [levelFromArgs()]
          : [...LEVELS],
      },
    ];
  }
  const out: { ref: RoundRef; levels: VariantLevel[] }[] = [];
  for (const grade of GRADES) {
    const gradeDir = path.join(DATA_ROOT, "listening-variants", grade);
    if (!existsSync(gradeDir)) continue;
    for (const name of readdirSync(gradeDir).sort()) {
      try {
        out.push({ ref: parseRoundRef(grade, name), levels: [...LEVELS] });
      } catch {
        /* 회차 폴더가 아님 */
      }
    }
  }
  return out;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const results: LevelResult[] = [];
  console.log(
    "| 세트 | 문항 전사 옮김 · 이미 · 다름 | 조각 전사 옮김 · 이미 · 다름 | 상관(최소) | 메모 |",
  );
  console.log("|---|---|---|---:|---|");
  for (const { ref, levels } of targets())
    for (const level of levels) {
      let result: LevelResult | null;
      try {
        result = await migrateLevel(ref, level, apply);
      } catch (error) {
        console.log(
          `| ${roundLabel(ref)} ${level} | — | — | — | 건너뜀: ${error instanceof Error ? error.message.slice(0, 80) : error} |`,
        );
        continue;
      }
      if (!result) continue;
      results.push(result);
      const min = result.correlations.length
        ? Math.min(...result.correlations).toFixed(3)
        : "—";
      console.log(
        `| ${result.round} ${level} | ${result.item.moved} · ${result.item.already} · ${result.item.different} | ${result.clip.moved} · ${result.clip.already} · ${result.clip.different} | ${min} | ${result.note ?? ""} |`,
      );
    }
  const sum = (pick: (r: LevelResult) => number) =>
    results.reduce((n, r) => n + pick(r), 0);
  const correlations = results
    .flatMap((r) => r.correlations)
    .sort((a, b) => a - b);
  console.log(
    `\n합계 — 문항 전사: 옮김 ${sum((r) => r.item.moved)} · 이미 ${sum((r) => r.item.already)} · 지금 소리와 다름(그대로) ${sum((r) => r.item.different)} · 못 읽음 ${sum((r) => r.item.unreadable)}` +
      `\n       조각 전사: 옮김 ${sum((r) => r.clip.moved)} · 이미 ${sum((r) => r.clip.already)} · 지금 소리와 다름(그대로) ${sum((r) => r.clip.different)} · 못 읽음 ${sum((r) => r.clip.unreadable)}` +
      `\n       맞댄 상관: ${correlations.length}개 · 최소 ${correlations[0]?.toFixed(4) ?? "—"} · 문턱 ${SAME_SOUND_CORRELATION} 밑 ${correlations.filter((c) => c < SAME_SOUND_CORRELATION).length}개`,
  );
  if (!apply) {
    console.log(
      "\n계획만 출력했습니다. 쓰려면 --apply(옛 파일은 그대로 두고 새 이름의 사본을 씁니다).",
    );
    return;
  }
  const logFile = path.join(SHARED_DIR, "transcript-key-migration.json");
  const previous = existsSync(logFile)
    ? (JSON.parse(readFileSync(logFile, "utf8")) as unknown[])
    : [];
  writeFileAtomic(
    logFile,
    `${JSON.stringify([...previous, { at: new Date().toISOString(), key: TRANSCRIPT_KEY_VERSION, results }], null, 2)}\n`,
  );
  console.log(`기록: ${logFile}`);
}

if (process.argv[1]?.endsWith("migrate-transcript-keys.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
