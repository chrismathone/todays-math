/**
 * 합성한 세트 음원을 전사 API 로 다시 받아 적어 원고와 견준다 — 문항마다 낱말 오류율(WER) ·
 * 틀리게 들린 수 · 이름 · 그 문장, 그리고 한국어 발문의 글자 오류율(CER).
 * 전사 없이도 도는 검사: 조각 안의 긴 멈춤(0.9초 넘게)과 말 빠르기 이상(중앙값의 0.55배 밑 · 1.6배 위).
 *
 *   npx tsx scripts/listening-practice/variants/check-transcripts.ts --grade 중2 --round 2026-2 --level low          # 전사 없는 검사 + 값 계획
 *   npx tsx scripts/listening-practice/variants/check-transcripts.ts --grade 중2 --round 2026-2 --level low --yes    # 전사(값 듦)
 *
 * 전사는 `{level}/transcripts/` 에 받아 둔다(같은 소리면 다시 사지 않는다).
 * 결과: `{level}/transcript-check.json`. 전사 모델은 원고를 미리 알려 주지 않는다(prompt 없음) — 이름을 맞혀 주지 않으려고.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  clipCacheDir,
  NGSL_FORMS_CSV,
  NGSL_STATS_CSV,
  OPENAI_ENV_FILE,
  hasYes,
  levelDir,
  levelFromArgs,
  roundFromArgs,
  roundLabel,
  readKeyFromFile,
} from "./lib/paths";
import { speechRequests } from "./synthesize";
import { speechPcm, transcribe, mapLimit } from "./lib/openai";
import { SAMPLE_RATE, samplesToMs, trimSilence } from "./lib/timeline";
import {
  OPENAI_TRANSCRIBE_MODEL,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
} from "./lib/voices";
import {
  itemFeedback,
  koreanCer,
  lineErrors,
  longestInnerSilenceMs,
} from "./lib/transcriptCheck";
import { nameTokens } from "./lib/metrics";
import { parseNgsl, werTokens } from "./lib/textMetrics";

interface TimelineFile {
  totalMs: number;
  clips: {
    clipId: string;
    role: string;
    itemNumber: number | null;
    lineIndex: number | null;
    startMs: number;
    endMs: number;
  }[];
}

export const INNER_SILENCE_FLAG_MS = 900;
export const CPS_LOW_FACTOR = 0.55;
export const CPS_HIGH_FACTOR = 1.6;
/** 문항 하나라도 이 값을 넘으면 «사람이 들어 볼 문항»으로 올린다. */
export const ITEM_WER_FLAG = 0.1;
export const PROMPT_CER_FLAG = 0.1;

function cutMp3(file: string, startMs: number, endMs: number): Buffer {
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

async function cachedTranscript(
  dir: string,
  audio: Buffer,
  label: string,
  language: string,
  key: string | null,
  seconds: number,
  model: string = OPENAI_TRANSCRIBE_MODEL,
): Promise<string | null> {
  const hash = createHash("sha256")
    .update(audio)
    .update(`${model}:${language}`)
    .digest("hex")
    .slice(0, 24);
  const suffix = model === OPENAI_TRANSCRIBE_MODEL ? "" : `-${model}`;
  const file = path.join(dir, `${label}${suffix}-${hash}.json`);
  if (existsSync(file))
    return (JSON.parse(readFileSync(file, "utf8")) as { text: string }).text;
  if (!key) return null;
  const text = await transcribe(audio, `${label}.mp3`, {
    key,
    model,
    language,
  });
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    file,
    JSON.stringify({ model, language, seconds, text }, null, 2),
  );
  return text;
}

/**
 * gpt-4o-transcribe 는 어떤 문항에서 첫 문장만 적고 멈춘다(2026-12-10 — 하 19 · 중 15 · 중 20; 문장 조각 검사는
 * 모두 통과한 소리). 원고 낱말의 이만큼 넘게 빠지면 «받아 적기가 멈춤»으로 보고 다른 전사 모델로 한 번 더 받아 적어
 * 오류가 적은 쪽을 쓴다(둘 다 남긴다).
 */
export const TRUNCATION_DELETE_SHARE = 0.3;
export const FALLBACK_TRANSCRIBE_MODEL = "gpt-4o-mini-transcribe";
export const FALLBACK_TRANSCRIBE_USD_PER_MINUTE = 0.003;

async function main() {
  const ref = roundFromArgs();
  const level = levelFromArgs();
  const yes = hasYes();
  const dir = levelDir(ref, level);
  const audioFile = path.join(dir, "audio.mp3");
  if (!existsSync(audioFile))
    throw new Error(
      `음원이 없습니다 — 먼저 synthesize.ts --grade … --round … --level ${level} --yes`,
    );
  const timeline = JSON.parse(
    readFileSync(path.join(dir, "timeline.json"), "utf8"),
  ) as TimelineFile;
  const { source, requests } = speechRequests(ref, level);
  const requestById = new Map(
    requests.map((entry) => [entry.clip.clipId, entry]),
  );

  // 1) 전사 없는 검사 — 조각 안의 멈춤 · 빠르기.
  const clipStats: {
    clipId: string;
    itemNumber: number | null;
    role: string;
    text: string;
    ms: number;
    cps: number;
    innerSilenceMs: number;
  }[] = [];
  for (const clip of timeline.clips) {
    const entry = requestById.get(clip.clipId);
    if (!entry)
      throw new Error(
        `차례표의 조각이 원고에 없습니다: ${clip.clipId} — 다시 합성하세요.`,
      );
    const cached = await speechPcm(
      entry.request,
      clipCacheDir(ref),
      null,
      entry.take,
    );
    if (!cached) throw new Error(`캐시에 조각이 없습니다: ${clip.clipId}`);
    const view = new Int16Array(
      cached.pcm.buffer,
      cached.pcm.byteOffset,
      Math.floor(cached.pcm.length / 2),
    );
    const { start, end } = trimSilence(view);
    const trimmed = view.subarray(start, end);
    const ms = samplesToMs(trimmed.length);
    clipStats.push({
      clipId: clip.clipId,
      itemNumber: clip.itemNumber,
      role: clip.role,
      text: entry.request.input,
      ms,
      cps: entry.request.input.length / (ms / 1000),
      innerSilenceMs: longestInnerSilenceMs(trimmed, SAMPLE_RATE),
    });
  }
  const lineCps = clipStats
    .filter((c) => c.role === "line")
    .map((c) => c.cps)
    .sort((a, b) => a - b);
  const medianCps = lineCps[Math.floor(lineCps.length / 2)];
  // 아주 짧은 말(«Hello?» 같은 12자 이하)은 빠르기가 들쭉날쭉해 빠르기 표지에서 뺀다.
  const flaggedClips = clipStats.filter(
    (c) =>
      c.innerSilenceMs > INNER_SILENCE_FLAG_MS ||
      (c.role === "line" &&
        c.text.length > 12 &&
        (c.cps < medianCps * CPS_LOW_FACTOR ||
          c.cps > medianCps * CPS_HIGH_FACTOR)),
  );

  // 2) 전사 단위 — 문항마다 대화 구간 하나(학생이 듣는 그대로) + 한국어 안내 조각.
  const units = source.items.flatMap((item) => {
    const lines = timeline.clips.filter(
      (c) => c.itemNumber === item.number && c.role === "line",
    );
    const prompts = timeline.clips.filter(
      (c) =>
        c.itemNumber === item.number &&
        (c.role === "prompt" || c.role === "group"),
    );
    // 한 담화 두 문항의 뒤 문항은 말이 없다 — 담화는 앞 문항에서 한 번 받아 적는다.
    const dialogue = lines.length
      ? [
          {
            kind: "dialogue" as const,
            itemNumber: item.number,
            label: `q${String(item.number).padStart(2, "0")}-dialogue`,
            startMs: Math.max(0, lines[0].startMs - 150),
            endMs: Math.min(
              timeline.totalMs,
              lines[lines.length - 1].endMs + 250,
            ),
            language: "en",
          },
        ]
      : [];
    return [
      ...dialogue,
      ...prompts.map((c) => ({
        kind: "prompt" as const,
        itemNumber: item.number,
        clipId: c.clipId,
        label: `q${String(item.number).padStart(2, "0")}-${c.role}`,
        startMs: Math.max(0, c.startMs - 100),
        endMs: Math.min(timeline.totalMs, c.endMs + 200),
        language: "ko",
      })),
    ];
  });
  const minutes = units.reduce((n, u) => n + (u.endMs - u.startMs), 0) / 60_000;
  const estimatedUsd = minutes * OPENAI_TRANSCRIBE_USD_PER_MINUTE;

  const key = yes ? readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY") : null;
  const transcriptDir = path.join(dir, "transcripts");
  const started = Date.now();
  const texts = await mapLimit(units, 4, async (unit) =>
    cachedTranscript(
      transcriptDir,
      cutMp3(audioFile, unit.startMs, unit.endMs),
      unit.label,
      unit.language,
      key,
      (unit.endMs - unit.startMs) / 1000,
    ),
  );
  const missing = texts.filter((t) => t === null).length;

  console.log(
    `[${roundLabel(ref)} ${level}] 전사 없는 검사: 조각 ${clipStats.length}개 · 말 빠르기 중앙값 ${medianCps.toFixed(1)}자/초`,
  );
  for (const c of flaggedClips)
    console.log(
      `  살펴볼 조각 ${c.clipId}: ${(c.ms / 1000).toFixed(2)}초 · ${c.cps.toFixed(1)}자/초 · 안쪽 멈춤 ${c.innerSilenceMs}ms | ${c.text.slice(0, 60)}`,
    );
  if (missing) {
    console.log(
      `[${roundLabel(ref)} ${level}] 전사 단위 ${units.length}개(${minutes.toFixed(1)}분) 가운데 받아 둔 것 없는 ${missing}개 · 어림 값 US$${estimatedUsd.toFixed(3)} (${OPENAI_TRANSCRIBE_MODEL})`,
    );
    console.log("계획만 출력했습니다. 전사하려면 --yes 를 붙이세요.");
    return;
  }

  const list = parseNgsl(
    readFileSync(NGSL_FORMS_CSV, "utf8"),
    readFileSync(NGSL_STATS_CSV, "utf8"),
  );
  let fallbackSeconds = 0;
  const items = [];
  for (const item of source.items.filter((i) => i.lines.length)) {
    const lines = item.lines.map((line) => line.en);
    const names = [...nameTokens(lines, list)].flatMap((name) =>
      werTokens(name),
    );
    const unitIndex = units.findIndex(
      (u) => u.kind === "dialogue" && u.itemNumber === item.number,
    );
    const unit = units[unitIndex];
    const primaryHypothesis = texts[unitIndex]!;
    const primary = lineErrors(lines, primaryHypothesis, names);
    let hypothesis = primaryHypothesis;
    let check = primary;
    let transcribedWith = OPENAI_TRANSCRIBE_MODEL;
    if (
      primary.refWords &&
      primary.deletions / primary.refWords > TRUNCATION_DELETE_SHARE
    ) {
      const seconds = (unit.endMs - unit.startMs) / 1000;
      const second = await cachedTranscript(
        transcriptDir,
        cutMp3(audioFile, unit.startMs, unit.endMs),
        unit.label,
        "en",
        key,
        seconds,
        FALLBACK_TRANSCRIBE_MODEL,
      );
      if (second !== null) {
        fallbackSeconds += seconds;
        const secondCheck = lineErrors(lines, second, names);
        if (secondCheck.wer < primary.wer) {
          hypothesis = second;
          check = secondCheck;
          transcribedWith = FALLBACK_TRANSCRIBE_MODEL;
        }
      }
    }
    const promptChecks = units
      .map((unit, index) => ({ unit, index }))
      .filter(
        ({ unit }) => unit.kind === "prompt" && unit.itemNumber === item.number,
      )
      .map(({ unit, index }) => {
        const reference = requestById.get((unit as { clipId: string }).clipId)!
          .request.input;
        return {
          label: unit.label,
          reference,
          hypothesis: texts[index]!,
          ...koreanCer(reference, texts[index]!),
        };
      });
    items.push({
      number: item.number,
      transcribedWith,
      primaryWer: Number(primary.wer.toFixed(4)),
      wer: Number(check.wer.toFixed(4)),
      refWords: check.refWords,
      substitutions: check.substitutions,
      deletions: check.deletions,
      insertions: check.insertions,
      criticalMisses: check.criticalMisses,
      linesWithErrors: check.lines
        .filter((line) => line.errors > 0)
        .map((line) => ({ ...line, en: lines[line.index] })),
      hypothesis,
      prompts: promptChecks,
      /** 조각 검사(`qa-clips.ts`)로 돌려줄 것 — 그때 들은 녹음 번호와 함께. */
      feedback: itemFeedback(lines, check).map((f) => {
        const clipId = `q${item.number}-l${f.lineIndex}`;
        const entry = requestById.get(clipId)!;
        return {
          clipId,
          take: entry.take,
          request: entry.requestKey,
          reason: f.reason,
        };
      }),
    });
  }
  const totals = items.reduce(
    (acc, item) => ({
      refWords: acc.refWords + item.refWords,
      errors:
        acc.errors + item.substitutions + item.deletions + item.insertions,
      critical: acc.critical + item.criticalMisses.length,
    }),
    { refWords: 0, errors: 0, critical: 0 },
  );
  const promptAll = items.flatMap((item) => item.prompts);
  const promptTotals = promptAll.reduce(
    (acc, p) => ({
      chars: acc.chars + p.refChars,
      distance: acc.distance + p.distance,
    }),
    { chars: 0, distance: 0 },
  );
  const report = {
    level,
    model: OPENAI_TRANSCRIBE_MODEL,
    flags: {
      innerSilenceMs: INNER_SILENCE_FLAG_MS,
      cpsBand: [CPS_LOW_FACTOR, CPS_HIGH_FACTOR],
      itemWer: ITEM_WER_FLAG,
      promptCer: PROMPT_CER_FLAG,
    },
    medianCps,
    flaggedClips,
    setWer: totals.refWords ? totals.errors / totals.refWords : 0,
    criticalMisses: totals.critical,
    promptCer: promptTotals.chars
      ? promptTotals.distance / promptTotals.chars
      : 0,
    fallback: {
      model: FALLBACK_TRANSCRIBE_MODEL,
      items: items
        .filter((i) => i.transcribedWith !== OPENAI_TRANSCRIBE_MODEL)
        .map((i) => i.number),
      minutes: Number((fallbackSeconds / 60).toFixed(2)),
    },
    transcribedMinutes: Number(minutes.toFixed(2)),
    estimatedUsd: Number(
      (
        estimatedUsd +
        (fallbackSeconds / 60) * FALLBACK_TRANSCRIBE_USD_PER_MINUTE
      ).toFixed(4),
    ),
    wallSeconds: Math.round((Date.now() - started) / 1000),
    items,
  };
  writeFileSync(
    path.join(dir, "transcript-check.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );

  console.log(
    `[${roundLabel(ref)} ${level}] 세트 WER ${(report.setWer * 100).toFixed(1)}% · 틀리게 들린 수 · 이름 ${report.criticalMisses}곳 · 발문 CER ${(report.promptCer * 100).toFixed(1)}% · 전사 ${minutes.toFixed(1)}분 ≈ US$${estimatedUsd.toFixed(3)}`,
  );
  if (report.fallback.items.length)
    console.log(
      `  받아 적기가 멈춰 ${FALLBACK_TRANSCRIBE_MODEL} 로 다시 받아 적은 문항: ${report.fallback.items.join(", ")}`,
    );
  console.log("| 번호 | WER | 바뀜 | 빠짐 | 더함 | 수 · 이름 | 발문 CER |");
  console.log("|---:|---:|---:|---:|---:|---|---:|");
  for (const item of items) {
    const cer = item.prompts.length
      ? Math.max(...item.prompts.map((p) => p.cer))
      : 0;
    console.log(
      `| ${item.number} | ${(item.wer * 100).toFixed(1)}% | ${item.substitutions} | ${item.deletions} | ${item.insertions} | ${
        item.criticalMisses.map((m) => `${m.ref}→${m.hyp ?? "∅"}`).join(", ") ||
        "—"
      } | ${(cer * 100).toFixed(1)}% |`,
    );
  }
  for (const item of items.filter(
    (i) => i.wer > ITEM_WER_FLAG || i.criticalMisses.length,
  )) {
    console.log(`\n#${item.number} 들어 볼 곳`);
    for (const line of item.linesWithErrors)
      console.log(
        `  [${line.index}] ${line.en}\n      바뀜 ${line.substitutions.map((s) => `${s.ref}→${s.hyp}`).join(", ") || "—"} · 빠짐 ${line.deletions.join(", ") || "—"} · 더함 ${line.insertions.join(", ") || "—"}`,
      );
  }
  for (const p of promptAll.filter((p) => p.cer > PROMPT_CER_FLAG))
    console.log(
      `\n발문 ${p.label} CER ${(p.cer * 100).toFixed(1)}%\n  원고 ${p.reference}\n  전사 ${p.hypothesis}`,
    );
}

if (process.argv[1]?.endsWith("check-transcripts.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
