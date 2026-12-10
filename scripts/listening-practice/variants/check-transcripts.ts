/**
 * 합성한 세트 음원을 전사 API 로 다시 받아 적어 원고와 견준다 — 문항마다 낱말 오류율(WER) ·
 * 틀리게 들린 수 · 이름 · 그 문장, 그리고 한국어 발문(묶음 안내 · 한 담화 두 문항의 뒤 문항 발문까지)의 글자 오류율(CER).
 * 전사 없이도 도는 검사: 조각 안의 긴 멈춤(0.9초 넘게)과 말 빠르기 이상(중앙값의 0.55배 밑 · 1.6배 위).
 *
 *   npx tsx scripts/listening-practice/variants/check-transcripts.ts --grade 고1 --round 2025-1 --level low          # 전사 없는 검사 + 값 계획 · 예산
 *   npx tsx scripts/listening-practice/variants/check-transcripts.ts --grade 고1 --round 2025-1 --level low --yes    # 전사(값 듦)
 *   … --strict    # 통과 기준(세트 WER ≤ 1% · 수 · 이름 놓침 0 · 발문 CER ≤ 10% · feedback 0)을 못 넘으면 종료 코드 1
 *
 * 전사는 `{level}/transcripts/` 에 받아 둔다. 열쇠는 «그 단위가 내는 소리(PCM) + 모델 + 언어»다(`lib/transcriptUnits.ts`)
 * — 대본을 고치면 소리가 바뀐 문항만 다시 사고, 앞이 바뀌어 뒤로 밀린 문항은 받아 둔 전사를 쓴다(검토 F1).
 * 결과: `{level}/transcript-check.json`. 전사 모델은 원고를 미리 알려 주지 않는다(prompt 없음) — 이름을 맞혀 주지 않으려고.
 * 사기 전에 예산 문(`lib/budget.ts`)을 지난다. 시범 회차는 `--pilot` 과 같이.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  clipCacheDir,
  NGSL_FORMS_CSV,
  NGSL_STATS_CSV,
  OPENAI_ENV_FILE,
  guardPilotRound,
  hasYes,
  levelDir,
  levelFromArgs,
  roundFromArgs,
  roundLabel,
  readKeyFromFile,
} from "./lib/paths";
import {
  placeCachedClips,
  speechRequests,
  timelineClipsForFile,
} from "./synthesize";
import { transcribe, mapLimit, writeFileAtomic } from "./lib/openai";
import { SAMPLE_RATE, samplesToMs } from "./lib/timeline";
import {
  OPENAI_TRANSCRIBE_MODEL,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
} from "./lib/voices";
import {
  criticalNames,
  itemFeedback,
  koreanCer,
  lineErrors,
  longestInnerSilenceMs,
  type ItemTranscriptCheck,
} from "./lib/transcriptCheck";
import { parseNgsl, type WordList } from "./lib/textMetrics";
import {
  TRANSCRIPT_KEY_VERSION,
  pcmToMp3,
  transcriptKey,
  transcriptUnits,
  unitPcm,
  type TranscriptUnit,
} from "./lib/transcriptUnits";
import { budgetGate } from "./lib/budget";
import type { VariantSource } from "./lib/source";

export const INNER_SILENCE_FLAG_MS = 900;
export const CPS_LOW_FACTOR = 0.55;
export const CPS_HIGH_FACTOR = 1.6;
/** 문항 하나라도 이 값을 넘으면 «사람이 들어 볼 문항»으로 올린다. */
export const ITEM_WER_FLAG = 0.1;
export const PROMPT_CER_FLAG = 0.1;
/** `--strict` 의 통과 기준(README 6단계). */
export const STRICT = { setWer: 0.01, promptCer: 0.1 } as const;

/**
 * gpt-4o-transcribe 는 어떤 문항에서 첫 문장만 적고 멈춘다(2026-12-10 — 하 19 · 중 15 · 중 20; 문장 조각 검사는
 * 모두 통과한 소리). 원고 낱말의 이만큼 넘게 빠지면 «받아 적기가 멈춤»으로 보고 다른 전사 모델로 한 번 더 받아 적어
 * 오류가 적은 쪽을 쓴다(둘 다 남긴다).
 */
export const TRUNCATION_DELETE_SHARE = 0.3;
export const FALLBACK_TRANSCRIBE_MODEL = "gpt-4o-mini-transcribe";
export const FALLBACK_TRANSCRIBE_USD_PER_MINUTE = 0.003;
/** 계획 어림에 넣는 다시 받아 적기 몫(기본 전사가 아직 없는 대화 단위 분의 이만큼을 작은 모델로). */
export const FALLBACK_PLAN_SHARE = 0.25;

export interface TranscriptPlanEntry {
  dialogue: boolean;
  seconds: number;
  primaryCached: boolean;
  fallbackCached: boolean;
  /** 기본 전사를 받아 둔 대화 단위에서만 부른다 — 그 전사로 «멈춘 받아 적기»인지 가린다(값 0). */
  fallbackNeeded: () => boolean;
}

/**
 * 살 것의 어림(순수 — 2차 검토 2F3 a). 기본 전사가 없는 단위는 기본 모델 값 + 다시 받아 적기 몫(어림),
 * 기본 전사를 받아 둔 대화 단위는 그 전사로 지금 가려서 다시 받아 적을 것만 작은 모델 값으로 센다.
 * 그래서 «기본은 다 받아 두고 다시 받아 적기만 남은» 때도 계획이 0 이 아니고 예산 문을 지난다.
 */
export function transcriptPlan(entries: TranscriptPlanEntry[]) {
  let primarySeconds = 0;
  let fallbackSeconds = 0;
  let allowanceSeconds = 0;
  let primaryMissing = 0;
  let fallbackMissing = 0;
  for (const entry of entries) {
    if (!entry.primaryCached) {
      primaryMissing++;
      primarySeconds += entry.seconds;
      if (entry.dialogue && !entry.fallbackCached)
        allowanceSeconds += entry.seconds;
      continue;
    }
    if (entry.dialogue && !entry.fallbackCached && entry.fallbackNeeded()) {
      fallbackMissing++;
      fallbackSeconds += entry.seconds;
    }
  }
  const primaryUsd = (primarySeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE;
  const fallbackUsd =
    ((fallbackSeconds + allowanceSeconds * FALLBACK_PLAN_SHARE) / 60) *
    FALLBACK_TRANSCRIBE_USD_PER_MINUTE;
  return {
    primaryMissing,
    primaryMinutes: primarySeconds / 60,
    fallbackMissing,
    fallbackMinutes: fallbackSeconds / 60,
    allowanceMinutes: (allowanceSeconds / 60) * FALLBACK_PLAN_SHARE,
    planUsd: primaryUsd + fallbackUsd,
  };
}

/** 받아 둔 전사 파일 이름 — `{label}{-모델}-{열쇠}.json`(기본 모델은 꼬리 없음). */
export function transcriptFileName(
  label: string,
  model: string,
  key: string,
): string {
  const suffix = model === OPENAI_TRANSCRIBE_MODEL ? "" : `-${model}`;
  return `${label}${suffix}-${key}.json`;
}

export const needsFallback = (check: ItemTranscriptCheck) =>
  check.refWords > 0 &&
  check.deletions / check.refWords > TRUNCATION_DELETE_SHARE;

/** 대화 문항의 견줌. 한 담화 두 문항의 뒤 문항(말 없음)은 `dialogue: null` · 발문만. */
export interface ItemCheckRow {
  number: number;
  sharedWith: number | null;
  dialogue: {
    transcribedWith: string;
    primaryWer: number;
    wer: number;
    refWords: number;
    substitutions: number;
    deletions: number;
    insertions: number;
    criticalMisses: ItemTranscriptCheck["criticalMisses"];
    spellingVariants: ItemTranscriptCheck["spellingVariants"];
    linesWithErrors: (ItemTranscriptCheck["lines"][number] & { en: string })[];
    hypothesis: string;
  } | null;
  prompts: {
    label: string;
    reference: string;
    hypothesis: string;
    refChars: number;
    distance: number;
    cer: number;
    latinMixed: boolean;
  }[];
  feedback: { lineIndex: number; reason: string }[];
}

/**
 * 문항마다 견준다(순수 — 시험이 부른다). 발문 견줌은 문항 고리가 아니라 전사 단위 전부에 돈다 — 한 담화 두 문항의
 * 뒤 문항(20) 발문도 산 만큼 견준다(검토 F4). 대화 견줌은 말이 있는 문항만.
 */
export function compareItems(options: {
  source: VariantSource;
  units: TranscriptUnit[];
  /** 단위 label → 받아 적은 글(기본 모델). */
  primary: (unit: TranscriptUnit) => string;
  /** 대화 단위의 다시 받아 적은 글(작은 모델) — 없으면 null. */
  fallback: (unit: TranscriptUnit) => string | null;
  /** 발문 조각 id → 원고(읽은 글). */
  promptReference: (clipId: string) => string;
  list: WordList;
  /**
   * 문항의 문장 가운데 조각 검사가 **세트에 쓴 그 녹음**을 이름을 알려 주고 받아 적어 풀었던 문장 번호(⑤ —
   * `resolvedNameLines`). 그 문장의 이름 놓침은 표기 차이로 센다.
   */
  resolvedLines?: (itemNumber: number) => ReadonlySet<number>;
}): ItemCheckRow[] {
  const { source, units } = options;
  return source.items.map((item) => {
    const prompts = units
      .filter((u) => u.kind === "prompt" && u.itemNumber === item.number)
      .map((unit) => {
        const reference = options.promptReference(unit.clipId!);
        const hypothesis = options.primary(unit);
        return {
          label: unit.label,
          reference,
          hypothesis,
          ...koreanCer(reference, hypothesis),
        };
      });
    const dialogueUnit = units.find(
      (u) => u.kind === "dialogue" && u.itemNumber === item.number,
    );
    if (!item.lines.length || !dialogueUnit)
      return {
        number: item.number,
        sharedWith: item.sharedWith ?? null,
        dialogue: null,
        prompts,
        feedback: [],
      };
    const lines = item.lines.map((line) => line.en);
    const names = criticalNames(lines, options.list);
    const resolved = { resolvedLines: options.resolvedLines?.(item.number) };
    const primaryText = options.primary(dialogueUnit);
    const primary = lineErrors(lines, primaryText, names, resolved);
    let hypothesis = primaryText;
    let check = primary;
    let transcribedWith = OPENAI_TRANSCRIBE_MODEL;
    if (needsFallback(primary)) {
      const second = options.fallback(dialogueUnit);
      if (second !== null) {
        const secondCheck = lineErrors(lines, second, names, resolved);
        if (secondCheck.wer < primary.wer) {
          hypothesis = second;
          check = secondCheck;
          transcribedWith = FALLBACK_TRANSCRIBE_MODEL;
        }
      }
    }
    return {
      number: item.number,
      sharedWith: null,
      dialogue: {
        transcribedWith,
        primaryWer: Number(primary.wer.toFixed(4)),
        wer: Number(check.wer.toFixed(4)),
        refWords: check.refWords,
        substitutions: check.substitutions,
        deletions: check.deletions,
        insertions: check.insertions,
        criticalMisses: check.criticalMisses,
        spellingVariants: check.spellingVariants,
        linesWithErrors: check.lines
          .filter((line) => line.errors > 0)
          .map((line) => ({ ...line, en: lines[line.index] })),
        hypothesis,
      },
      prompts,
      feedback: itemFeedback(lines, check),
    };
  });
}

/**
 * 조각 검사(`clip-qa.json` 의 `nameSpellingOnly`)가 이름을 알려 주고 받아 적어 풀었던 문장 — 문항 번호 → 문장 번호(⑤).
 * 그 조각이 **세트에 쓴 녹음 · 같은 원고**일 때만(`take` · `request` 가 맞을 때 — 옛 결과 파일에는 둘이 없어 안 쓴다).
 * 조각 id 는 `q{번호}-l{문장}`(발문 조각은 문장이 아니라 빠진다).
 */
export function resolvedNameLines(
  clipQa: {
    nameSpellingOnly?: { clipId: string; take?: number; request?: string }[];
  } | null,
  inSet: (clipId: string) => { take: number; requestKey: string } | undefined,
): Map<number, Set<number>> {
  const out = new Map<number, Set<number>>();
  for (const entry of clipQa?.nameSpellingOnly ?? []) {
    const at = /^q(\d+)-l(\d+)$/.exec(entry.clipId);
    const used = inSet(entry.clipId);
    if (!at || !used || entry.take === undefined || entry.request === undefined)
      continue;
    if (used.take !== entry.take || used.requestKey !== entry.request) continue;
    const number = Number(at[1]);
    out.set(number, (out.get(number) ?? new Set()).add(Number(at[2])));
  }
  return out;
}

/** 세트 합계와 `--strict` 판정(순수). */
export function summarize(rows: ItemCheckRow[]) {
  const dialogues = rows.flatMap((row) => (row.dialogue ? [row.dialogue] : []));
  const refWords = dialogues.reduce((n, d) => n + d.refWords, 0);
  const errors = dialogues.reduce(
    (n, d) => n + d.substitutions + d.deletions + d.insertions,
    0,
  );
  const critical = dialogues.reduce((n, d) => n + d.criticalMisses.length, 0);
  const spelling = dialogues.reduce((n, d) => n + d.spellingVariants.length, 0);
  const prompts = rows.flatMap((row) => row.prompts);
  const chars = prompts.reduce((n, p) => n + p.refChars, 0);
  const distance = prompts.reduce((n, p) => n + p.distance, 0);
  const feedback = rows.reduce((n, row) => n + row.feedback.length, 0);
  const setWer = refWords ? errors / refWords : 0;
  const promptCer = chars ? distance / chars : 0;
  const failures: string[] = [];
  if (setWer > STRICT.setWer)
    failures.push(
      `세트 WER ${(setWer * 100).toFixed(2)}% > ${STRICT.setWer * 100}%`,
    );
  if (critical) failures.push(`틀리게 들린 수 · 이름 ${critical}곳`);
  if (promptCer > STRICT.promptCer)
    failures.push(
      `발문 CER ${(promptCer * 100).toFixed(1)}% > ${STRICT.promptCer * 100}%`,
    );
  if (feedback) failures.push(`조각으로 돌려줄 흠(feedback) ${feedback}개`);
  return {
    setWer,
    criticalMisses: critical,
    spellingVariants: spelling,
    promptCer,
    promptsCompared: prompts.length,
    feedback,
    failures,
  };
}

async function main() {
  const ref = roundFromArgs();
  guardPilotRound(ref);
  const level = levelFromArgs();
  const yes = hasYes();
  const strict = process.argv.includes("--strict");
  const dir = levelDir(ref, level);
  const audioFile = path.join(dir, "audio.mp3");
  const timelineFile = path.join(dir, "timeline.json");
  if (!existsSync(audioFile) || !existsSync(timelineFile))
    throw new Error(
      `음원이 없습니다 — 먼저 synthesize.ts --grade … --round … --level ${level} --yes`,
    );
  const { source, steps, requests } = speechRequests(ref, level);
  const requestById = new Map(
    requests.map((entry) => [entry.clip.clipId, entry]),
  );
  // 지금 원고 · 고른 녹음으로 지은 시각이 세트 음원의 차례표와 같아야 한다 — 다르면 음원이 낡았다.
  const placed = await placeCachedClips(steps, requests, clipCacheDir(ref));
  if (!placed.timeline)
    throw new Error(`캐시에 조각이 없습니다: ${placed.missing.join(", ")}`);
  const timeline = placed.timeline;
  const onFile = JSON.parse(readFileSync(timelineFile, "utf8")) as {
    clips: unknown[];
  };
  if (
    JSON.stringify(onFile.clips) !==
    JSON.stringify(timelineClipsForFile(timeline))
  )
    throw new Error(
      "세트 음원(timeline.json)이 지금 원고 · 고른 녹음과 다릅니다 — synthesize.ts 로 다시 이은 뒤 돌리세요.",
    );
  const pcmOf = (id: string) => placed.pcmById.get(id)!;

  // 1) 전사 없는 검사 — 조각 안의 멈춤 · 빠르기.
  const clipStats = timeline.clips.map((clip) => {
    const trimmed = pcmOf(clip.clipId);
    const ms = samplesToMs(trimmed.length);
    return {
      clipId: clip.clipId,
      itemNumber: clip.itemNumber ?? null,
      role: clip.role,
      text: clip.text,
      ms,
      cps: clip.text.length / (ms / 1000),
      innerSilenceMs: longestInnerSilenceMs(trimmed, SAMPLE_RATE),
    };
  });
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
  console.log(
    `[${roundLabel(ref)} ${level}] 전사 없는 검사: 조각 ${clipStats.length}개 · 말 빠르기 중앙값 ${medianCps.toFixed(1)}자/초`,
  );
  for (const c of flaggedClips)
    console.log(
      `  살펴볼 조각 ${c.clipId}: ${(c.ms / 1000).toFixed(2)}초 · ${c.cps.toFixed(1)}자/초 · 안쪽 멈춤 ${c.innerSilenceMs}ms | ${c.text.slice(0, 60)}`,
    );

  // 2) 전사 단위 — 열쇠는 그 단위의 소리.
  const transcriptDir = path.join(dir, "transcripts");
  const units = transcriptUnits(source, timeline).map((unit) => {
    const pcm = unitPcm(unit, timeline, pcmOf);
    return {
      unit,
      pcm,
      seconds: pcm.length / SAMPLE_RATE,
      file: (model: string) =>
        path.join(
          transcriptDir,
          transcriptFileName(
            unit.label,
            model,
            transcriptKey(pcm, model, unit.language),
          ),
        ),
    };
  });
  const read = (file: string) =>
    existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as { text: string }).text
      : null;
  // 낱말 목록은 기본 전사를 받아 둔 단위가 있을 때만 읽는다(계획의 다시 받아 적기 가리기 · 비교).
  let wordList: WordList | null = null;
  const words = () =>
    (wordList ??= parseNgsl(
      readFileSync(NGSL_FORMS_CSV, "utf8"),
      readFileSync(NGSL_STATS_CSV, "utf8"),
    ));
  // 조각 검사가 이름을 알려 주고 풀었던 문장(⑤) — 세트에 쓴 녹음일 때만.
  const clipQaFile = path.join(dir, "clip-qa.json");
  const resolvedByItem = resolvedNameLines(
    existsSync(clipQaFile)
      ? (JSON.parse(readFileSync(clipQaFile, "utf8")) as Parameters<
          typeof resolvedNameLines
        >[0])
      : null,
    (clipId) => requestById.get(clipId),
  );
  const resolvedLines = (itemNumber: number) =>
    resolvedByItem.get(itemNumber) ?? new Set<number>();
  const dialogueCheck = (entry: (typeof units)[number], hypothesis: string) => {
    const item = source.items.find((i) => i.number === entry.unit.itemNumber)!;
    const lines = item.lines.map((line) => line.en);
    return lineErrors(lines, hypothesis, criticalNames(lines, words()), {
      resolvedLines: resolvedLines(item.number),
    });
  };
  const plan = transcriptPlan(
    units.map((entry) => ({
      dialogue: entry.unit.kind === "dialogue",
      seconds: entry.seconds,
      primaryCached: existsSync(entry.file(OPENAI_TRANSCRIBE_MODEL)),
      fallbackCached: existsSync(entry.file(FALLBACK_TRANSCRIBE_MODEL)),
      fallbackNeeded: () =>
        needsFallback(
          dialogueCheck(entry, read(entry.file(OPENAI_TRANSCRIBE_MODEL))!),
        ),
    })),
  );
  const totalMinutes = units.reduce((n, u) => n + u.seconds, 0) / 60;
  console.log(
    `[${roundLabel(ref)} ${level}] 전사 단위 ${units.length}개(${totalMinutes.toFixed(1)}분) 가운데 받아 둔 것 없는 ${plan.primaryMissing}개(${plan.primaryMinutes.toFixed(1)}분)` +
      ` · 다시 받아 적을 것 ${plan.fallbackMissing}개(${plan.fallbackMinutes.toFixed(1)}분)` +
      ` · 어림 값 US$${plan.planUsd.toFixed(3)} (${OPENAI_TRANSCRIBE_MODEL} · 멈춘 받아 적기를 다시 적는 몫 포함)`,
  );
  // 문은 늘 지난다 — 다시 받아 적기만 남았을 때도(2차 검토 2F3 a).
  budgetGate({
    ref,
    command: `check-transcripts ${level}`,
    planUsd: plan.planUsd,
    yes,
  });
  if (plan.planUsd > 0 && !yes) {
    console.log("계획만 출력했습니다. 전사하려면 --yes 를 붙이세요.");
    return;
  }
  const key =
    yes && plan.planUsd > 0
      ? readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY")
      : null;
  const started = Date.now();
  let boughtSeconds = 0;
  let fallbackSeconds = 0;
  const buy = async (
    entry: (typeof units)[number],
    model: string,
  ): Promise<string | null> => {
    const file = entry.file(model);
    const cached = read(file);
    if (cached !== null) return cached;
    if (!key) return null;
    const text = await transcribe(
      pcmToMp3(entry.pcm),
      `${entry.unit.label}.mp3`,
      {
        key,
        model,
        language: entry.unit.language,
        seconds: entry.seconds,
        where: file,
      },
    );
    writeFileAtomic(
      file,
      JSON.stringify(
        {
          model,
          language: entry.unit.language,
          seconds: entry.seconds,
          key: TRANSCRIPT_KEY_VERSION,
          text,
        },
        null,
        2,
      ),
    );
    if (model === OPENAI_TRANSCRIBE_MODEL) boughtSeconds += entry.seconds;
    else fallbackSeconds += entry.seconds;
    return text;
  };
  const primaryTexts = await mapLimit(units, 4, (entry) =>
    buy(entry, OPENAI_TRANSCRIBE_MODEL),
  );
  const primaryByLabel = new Map(
    units.map((entry, index) => [entry.unit.label, primaryTexts[index]!]),
  );
  const list = words();
  // 멈춘 받아 적기 — 작은 모델로 한 번 더(받아 둔 것이 있으면 그것).
  const fallbackByLabel = new Map<string, string | null>();
  for (const entry of units) {
    if (entry.unit.kind !== "dialogue") continue;
    const check = dialogueCheck(entry, primaryByLabel.get(entry.unit.label)!);
    if (needsFallback(check))
      fallbackByLabel.set(
        entry.unit.label,
        await buy(entry, FALLBACK_TRANSCRIBE_MODEL),
      );
  }
  const rows = compareItems({
    source,
    units: units.map((u) => u.unit),
    primary: (unit) => primaryByLabel.get(unit.label)!,
    fallback: (unit) => fallbackByLabel.get(unit.label) ?? null,
    promptReference: (clipId) => requestById.get(clipId)!.request.input,
    list,
    resolvedLines,
  });
  const totals = summarize(rows);
  const fallbackItems = rows
    .filter(
      (row) =>
        row.dialogue &&
        row.dialogue.transcribedWith !== OPENAI_TRANSCRIBE_MODEL,
    )
    .map((row) => row.number);
  const fallbackMinutesUsed =
    units
      .filter(
        (u) =>
          u.unit.kind === "dialogue" &&
          fallbackByLabel.get(u.unit.label) != null,
      )
      .reduce((n, u) => n + u.seconds, 0) / 60;
  const report = {
    level,
    model: OPENAI_TRANSCRIBE_MODEL,
    transcriptKey: TRANSCRIPT_KEY_VERSION,
    flags: {
      innerSilenceMs: INNER_SILENCE_FLAG_MS,
      cpsBand: [CPS_LOW_FACTOR, CPS_HIGH_FACTOR],
      itemWer: ITEM_WER_FLAG,
      promptCer: PROMPT_CER_FLAG,
    },
    medianCps,
    flaggedClips,
    setWer: totals.setWer,
    criticalMisses: totals.criticalMisses,
    spellingVariants: totals.spellingVariants,
    promptCer: totals.promptCer,
    promptsCompared: totals.promptsCompared,
    strictFailures: totals.failures,
    fallback: {
      model: FALLBACK_TRANSCRIBE_MODEL,
      items: fallbackItems,
      minutes: Number(fallbackMinutesUsed.toFixed(2)),
    },
    transcribedMinutes: Number(totalMinutes.toFixed(2)),
    /** 이 세트를 처음부터 한 번 받아 적는 값(다시 받아 적기 포함 — 세트 값 어림에 쓴다). */
    estimatedUsd: Number(
      (
        totalMinutes * OPENAI_TRANSCRIBE_USD_PER_MINUTE +
        fallbackMinutesUsed * FALLBACK_TRANSCRIBE_USD_PER_MINUTE
      ).toFixed(4),
    ),
    /** 이번에 산 값. */
    boughtThisRunUsd: Number(
      (
        (boughtSeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE +
        (fallbackSeconds / 60) * FALLBACK_TRANSCRIBE_USD_PER_MINUTE
      ).toFixed(4),
    ),
    wallSeconds: Math.round((Date.now() - started) / 1000),
    // 칸은 예전 꼴 그대로 문항 줄에 펼친다(갈래 도구가 `items[].criticalMisses` 를 읽는다). 말 없는 문항은 `promptOnly`.
    items: rows.map((row) => ({
      number: row.number,
      ...(row.dialogue ?? {
        promptOnly: true,
        sharedWith: row.sharedWith,
        criticalMisses: [],
        spellingVariants: [],
      }),
      prompts: row.prompts,
      /** 조각 검사(`qa-clips.ts`)로 돌려줄 것 — 그때 들은 녹음 번호와 함께. */
      feedback: row.feedback.map((f) => {
        const clipId = `q${row.number}-l${f.lineIndex}`;
        const entry = requestById.get(clipId)!;
        return {
          clipId,
          take: entry.take,
          request: entry.requestKey,
          reason: f.reason,
        };
      }),
    })),
  };
  writeFileAtomic(
    path.join(dir, "transcript-check.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );

  console.log(
    `[${roundLabel(ref)} ${level}] 세트 WER ${(report.setWer * 100).toFixed(1)}% · 틀리게 들린 수 · 이름 ${report.criticalMisses}곳 · 이름 표기 차이 ${report.spellingVariants}곳(사람이 듣는다) · 발문 ${report.promptsCompared}개 CER ${(report.promptCer * 100).toFixed(1)}% · 이번에 산 값 ≈ US$${report.boughtThisRunUsd.toFixed(3)}`,
  );
  if (fallbackItems.length)
    console.log(
      `  받아 적기가 멈춰 ${FALLBACK_TRANSCRIBE_MODEL} 로 다시 받아 적은 문항: ${fallbackItems.join(", ")}`,
    );
  console.log(
    "| 번호 | WER | 바뀜 | 빠짐 | 더함 | 수 · 이름 | 표기 차이 | 발문 CER |",
  );
  console.log("|---:|---:|---:|---:|---:|---|---|---:|");
  for (const row of rows) {
    const cer = row.prompts.length
      ? Math.max(...row.prompts.map((p) => p.cer))
      : 0;
    const d = row.dialogue;
    console.log(
      d
        ? `| ${row.number} | ${(d.wer * 100).toFixed(1)}% | ${d.substitutions} | ${d.deletions} | ${d.insertions} | ${
            d.criticalMisses
              .map((m) => `${m.ref}→${m.hyp ?? "∅"}`)
              .join(", ") || "—"
          } | ${d.spellingVariants.map((v) => `${v.name}≈${v.heard}`).join(", ") || "—"} | ${(cer * 100).toFixed(1)}% |`
        : `| ${row.number} | (${row.sharedWith}번 담화 · 발문만) | | | | | | ${(cer * 100).toFixed(1)}% |`,
    );
  }
  for (const row of rows.filter(
    (r) =>
      r.dialogue &&
      (r.dialogue.wer > ITEM_WER_FLAG || r.dialogue.criticalMisses.length),
  )) {
    console.log(`\n#${row.number} 들어 볼 곳`);
    for (const line of row.dialogue!.linesWithErrors)
      console.log(
        `  [${line.index}] ${line.en}\n      바뀜 ${line.substitutions.map((s) => `${s.ref}→${s.hyp}`).join(", ") || "—"} · 빠짐 ${line.deletions.join(", ") || "—"} · 더함 ${line.insertions.join(", ") || "—"}`,
      );
  }
  for (const p of rows
    .flatMap((row) => row.prompts)
    .filter((p) => p.cer > PROMPT_CER_FLAG))
    console.log(
      `\n발문 ${p.label} CER ${(p.cer * 100).toFixed(1)}%\n  원고 ${p.reference}\n  전사 ${p.hypothesis}`,
    );
  if (totals.failures.length) {
    console.log(`\n통과 기준을 못 넘은 것: ${totals.failures.join(" · ")}`);
    if (strict) process.exit(1);
  } else
    console.log("\n통과 기준 안(세트 WER · 수 · 이름 · 발문 CER · feedback).");
}

if (process.argv[1]?.endsWith("check-transcripts.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
