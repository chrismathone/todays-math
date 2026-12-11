/**
 * 조각(문장 · 안내) 하나하나를 전사해 원고와 견주고, 흠 있는 조각은 같은 글로 다시 산다(«다시 녹음»).
 *
 * 왜: gpt-4o-mini-tts 는 짧은 문장을 되풀이하거나(«Thank you. Thank you.»), 문장 뒤에 쉼과 말을 덧붙이는 일이
 * 있다(2026-12-10 하 세트 첫 합성 — 조각 165개 가운데 17개). 문항 단위 전사는 그런 조각 뒤에서 받아 적기를
 * 멈춰 버려(2번 · 15번) 어느 문장이 탈인지 못 가린다 — 그래서 조각 단위로 본다.
 *
 *   npx tsx scripts/listening-practice/variants/qa-clips.ts --grade 고1 --round 2025-1 --level low                 # 계획(값 어림 · 예산)
 *   npx tsx scripts/listening-practice/variants/qa-clips.ts --grade 고1 --round 2025-1 --level low --yes [--max-takes 4] [--strict]
 *
 * 흠의 기준(`clipVerdict`): 영어 — 더함 + 빠짐 2낱말 이상 · 수 · 이름이 틀리게 들림 · 안쪽 멈춤 0.9초 넘음.
 * 한국어 안내 — 글자 오류율 10% 넘음 · 안쪽 멈춤 1.2초 넘음. 흠이면 다음 녹음을 사서 다시 보고,
 * `--max-takes`(0 ~ 4, 기본 4)까지 가도 흠이면 점수가 가장 낮은 녹음을 고르고 «사람이 들어 볼 조각»으로 남긴다.
 * 이름의 다른 철자(«Ann» → «Anne» · «Yujin» → «Eugene»)는 흠이 아니라 «표기 차이»로 따로 센다. 흠이 «이름이 다르게
 * 들림» 하나뿐이면 다시 녹음을 사기 **전에** 이름을 알려 주고 한 번 더 받아 적는다 — 맞으면 표기 차이(검토 S1).
 * 고른 녹음은 `{level}/retakes.json` 에 적는다 — 그 뒤 `synthesize.ts --level …` 로 다시 잇는다.
 * 조각 전사의 열쇠는 «조각 소리(PCM) + 모델 + 언어(+ 알려 준 글)»다 — MP3 바이트 · ffmpeg 판과 무관(검토 F1).
 * 사기 전에 예산 문(`lib/budget.ts`)을 지난다. 시범 회차는 `--pilot` 과 같이.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  clipCacheDir,
  NGSL_FORMS_CSV,
  NGSL_STATS_CSV,
  OPENAI_ENV_FILE,
  argValue,
  guardPilotRound,
  hasYes,
  levelDir,
  levelFromArgs,
  roundFromArgs,
  roundLabel,
  readKeyFromFile,
} from "./lib/paths";
import { speechRequests, trimmedSamples, type SpeechEntry } from "./synthesize";
import {
  estimateSpeechSeconds,
  hasSpeech,
  mapLimit,
  speechPcm,
  transcribe,
  writeFileAtomic,
} from "./lib/openai";
import { SAMPLE_RATE, samplesToMs } from "./lib/timeline";
import {
  OPENAI_TRANSCRIBE_MODEL,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
  estimateTtsUsd,
} from "./lib/voices";
import {
  clipVerdict,
  criticalNames,
  koreanCer,
  lineErrors,
  longestInnerSilenceMs,
  type SpellingVariant,
} from "./lib/transcriptCheck";
import { parseNgsl, werTokens } from "./lib/textMetrics";
import {
  TRANSCRIPT_KEY_VERSION,
  pcmToMp3,
  transcriptKey,
} from "./lib/transcriptUnits";
import { budgetGate, spendingGuard } from "./lib/budget";

/** `--max-takes` — 정수 0 ~ 4 만(기본 4). 아니면 거절한다 — 녹음 0개로 죽거나 위 상한 없이 사지 않게(검토 F7). */
export const MAX_TAKES_LIMIT = 4;
export function parseMaxTakes(text: string | null): number {
  if (text === null) return MAX_TAKES_LIMIT;
  if (!/^\d+$/.test(text) || Number(text) > MAX_TAKES_LIMIT)
    throw new Error(
      `--max-takes 는 0 ~ ${MAX_TAKES_LIMIT} 의 정수여야 합니다: «${text}»`,
    );
  return Number(text);
}

/** 계획 어림에 넣는 «아직 모르는 다시 녹음» 몫 — 처음 보는 조각의 이만큼이 한 번 더 산다(시범 · 갈래 11벌: 약 11%). */
export const RETAKE_PLAN_SHARE = 0.15;

/**
 * 녹음 하나를 본 뒤 — 다음 녹음을 그냥 볼지(`look` — 세트에 쓴 녹음 `kept` 앞), 멈출지(`stop` — 이 녹음이 흠 없음,
 * 또는 세트에 쓴 녹음이 이제 흠인데 앞에 흠 없는 녹음이 있음), 이름 알려 주기 · 다시 녹음으로 갈지(`retry`).
 */
export function afterTake(
  take: number,
  kept: number,
  takes: { defects: string[] }[],
): "look" | "stop" | "retry" {
  if (take < kept) return "look";
  if (!takes[takes.length - 1]?.defects.length) return "stop";
  if (takes.some((t) => !t.defects.length)) return "stop";
  return "retry";
}

/**
 * 고를 녹음 — 이름을 알려 주면 맞던 녹음 → 세트에 쓴 녹음(흠 없으면 — 바꾸면 다시 잇고 문항 전사를 다시 산다)
 * → 앞의 흠 없는 녹음 → 점수가 가장 낮은 녹음.
 */
export function chooseTake<
  T extends { take: number; defects: string[]; score: number },
>(takes: T[], kept: number, resolvedTake: number | null): T {
  if (resolvedTake !== null) return takes.find((t) => t.take === resolvedTake)!;
  const clean = takes.filter((t) => !t.defects.length);
  return (
    clean.find((t) => t.take === kept) ??
    clean[0] ??
    [...takes].sort((a, b) => a.score - b.score || a.take - b.take)[0]
  );
}

/** 조각 전사 파일 이름 — `{clipId}-t{take}[-hint]-{열쇠}.json`. */
export const clipTranscriptName = (
  clipId: string,
  take: number,
  key: string,
  hint = false,
) => `${clipId}-t${take}${hint ? "-hint" : ""}-${key}.json`;

/** 이름 알려 주기 글. */
export const hintPrompt = (names: string[]) =>
  `Names in this dialogue: ${names.join(", ")}.`;

/**
 * 문항 전사가 짚은 조각의 기록 — `transcript-check.json` 은 다시 돌리면 덮이므로 따로 쌓아 둔다
 * (다시 녹음한 뒤에도 «그 녹음은 흠이었다»를 잊지 않게).
 */
type FeedbackEntry = { take: number; reason: string; request: string };

/**
 * 쌓아 둔 되먹임이 지금 견줌 규칙으로도 그 조각의 일인가 — «빠짐 …» · «되풀이 …» 가 짚은 낱말이 지금 그 조각 글의
 * 견줌용 낱말(`werTokens`)에 없으면 옛 규칙이 지어낸 것이다(«되풀이 dollars» — 이제 수 뒤 «dollars» 는 지운다 ·
 * «빠짐 number» — 수 앞 «number» 도). 그런 기록이 세트에 쓴 녹음을 흠으로 만들어 다시 녹음을 사게 하지 않게
 * 버린다(표기 정규화 2026-12-11). 낱말을 짚지 않는 까닭(«덧붙음 3낱말» · «되풀이? …» · «다음 말 …»)은 그대로 둔다.
 */
export function feedbackStillApplies(reason: string, text: string): boolean {
  const words = /^(?:빠짐|되풀이) (.+)$/.exec(reason);
  if (!words) return true;
  const own = new Set(werTokens(text));
  return words[1].split(" ").every((word) => own.has(word));
}
function loadFeedbackLedger(dir: string): Map<string, FeedbackEntry[]> {
  const file = path.join(dir, "clip-feedback.json");
  if (!existsSync(file)) return new Map();
  return new Map(
    Object.entries(
      JSON.parse(readFileSync(file, "utf8")) as Record<string, FeedbackEntry[]>,
    ),
  );
}
function saveFeedbackLedger(
  dir: string,
  feedback: Map<string, FeedbackEntry[]>,
) {
  const unique = Object.fromEntries(
    [...feedback].map(([clipId, list]) => [
      clipId,
      list.filter(
        (f, i) =>
          list.findIndex(
            (g) =>
              g.take === f.take &&
              g.reason === f.reason &&
              g.request === f.request,
          ) === i,
      ),
    ]),
  );
  writeFileAtomic(
    path.join(dir, "clip-feedback.json"),
    `${JSON.stringify(unique, null, 2)}\n`,
  );
}

interface TakeResult {
  take: number;
  ms: number;
  innerSilenceMs: number;
  hypothesis: string;
  score: number;
  defects: string[];
  nameOnly: boolean;
  spellingVariants: SpellingVariant[];
}

interface Plan {
  missingFirstClips: number;
  transcribeSeconds: number;
  transcripts: number;
  retakes: number;
  retakeUsd: number;
  allowanceUsd: number;
}

async function main() {
  const ref = roundFromArgs();
  guardPilotRound(ref);
  const level = levelFromArgs();
  const yes = hasYes();
  const strict = process.argv.includes("--strict");
  const maxTakes = parseMaxTakes(argValue("--max-takes"));
  const dir = levelDir(ref, level);
  const transcriptDir = path.join(dir, "clip-transcripts");
  const { source, requests } = speechRequests(ref, level);
  const list = parseNgsl(
    readFileSync(NGSL_FORMS_CSV, "utf8"),
    readFileSync(NGSL_STATS_CSV, "utf8"),
  );
  const names = new Set(
    criticalNames(
      source.items.flatMap((item) => item.lines.map((line) => line.en)),
      list,
    ),
  );
  // 문항 단위 전사(`check-transcripts.ts`)가 짚은 조각 — 그 녹음 번호에 흠으로 더한다.
  const feedbackFile = path.join(dir, "transcript-check.json");
  const feedback = new Map<string, FeedbackEntry[]>();
  if (existsSync(feedbackFile)) {
    const checked = JSON.parse(readFileSync(feedbackFile, "utf8")) as {
      items: { feedback?: (FeedbackEntry & { clipId: string })[] }[];
    };
    for (const item of checked.items)
      for (const { clipId, ...f } of item.feedback ?? [])
        feedback.set(clipId, [...(feedback.get(clipId) ?? []), f]);
  }
  for (const [clipId, list] of loadFeedbackLedger(dir))
    feedback.set(clipId, [...(feedback.get(clipId) ?? []), ...list]);
  // 옛 규칙이 지어낸 되먹임은 버린다(장부에서도 — 아래 `keepFeedback` 이 다시 쓴다).
  const textById = new Map(
    requests.map((r) => [r.clip.clipId, r.request.input]),
  );
  for (const [clipId, list] of feedback) {
    const text = textById.get(clipId);
    if (text === undefined) continue;
    feedback.set(
      clipId,
      list.filter((f) => feedbackStillApplies(f.reason, text)),
    );
  }
  // 이름 알려 주기에 쓸 이름 — 원고의 표기 그대로(대문자 첫 글자).
  const hintNames = [
    ...new Set(
      source.items
        .flatMap((item) => item.lines.flatMap((line) => line.en.split(/\s+/)))
        .map((word) => word.replace(/[^A-Za-z']/g, "").replace(/'s$/, ""))
        .filter((word) => names.has(word.toLowerCase())),
    ),
  ];
  const started = Date.now();
  const spend = {
    ttsSeconds: 0,
    ttsChars: 0,
    transcribeSeconds: 0,
    retakesBought: 0,
  };
  // 새 다시 녹음을 열기 전마다 지금 든 값을 다시 본다(2차 검토 2S1) — 상한에 닿으면 새 녹음을 열지 않는다.
  const retakeOpen = yes
    ? spendingGuard({ ref, command: `qa-clips ${level}` })
    : null;
  const cappedClips: { clipId: string; why: string }[] = [];

  // 빠르기의 기준 — 첫 녹음(캐시)의 초당 글자 중앙값을 영어 말 · 한국어 안내로 따로.
  const firstPace = new Map<string, number>();
  for (const { clip, request } of requests) {
    const audio = await speechPcm(request, clipCacheDir(ref), null, 0);
    if (!audio) continue;
    const trimmed = trimmedSamples(audio.pcm);
    firstPace.set(
      clip.clipId,
      request.input.length / (trimmed.length / SAMPLE_RATE),
    );
  }
  const medianOf = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  };
  const medianCps = {
    en: medianOf(
      requests
        .filter((r) => !r.clip.narrator)
        .map((r) => firstPace.get(r.clip.clipId) ?? 0)
        .filter(Boolean),
    ),
    ko: medianOf(
      requests
        .filter((r) => r.clip.narrator)
        .map((r) => firstPace.get(r.clip.clipId) ?? 0)
        .filter(Boolean),
    ),
  };

  /** 받아 둔 전사 또는 산 전사. `key` 가 없고 받아 둔 것도 없으면 null(계획에 더한다). */
  const transcript = async (
    file: string,
    pcm: Int16Array,
    language: string,
    key: string | null,
    plan: Plan | null,
    prompt?: string,
  ): Promise<string | null> => {
    if (existsSync(file))
      return (JSON.parse(readFileSync(file, "utf8")) as { text: string }).text;
    const seconds = pcm.length / SAMPLE_RATE;
    if (!key) {
      if (plan) {
        plan.transcripts++;
        plan.transcribeSeconds += seconds;
      }
      return null;
    }
    const text = await transcribe(pcmToMp3(pcm), `${path.basename(file)}.mp3`, {
      key,
      model: OPENAI_TRANSCRIBE_MODEL,
      language,
      prompt,
      seconds,
      where: file,
    });
    spend.transcribeSeconds += seconds;
    writeFileAtomic(
      file,
      JSON.stringify(
        {
          model: OPENAI_TRANSCRIBE_MODEL,
          language,
          ...(prompt ? { prompt } : {}),
          seconds,
          key: TRANSCRIPT_KEY_VERSION,
          text,
        },
        null,
        2,
      ),
    );
    return text;
  };

  /**
   * 조각 하나 — 첫 녹음부터 흠이 없을 때까지. `key` 가 없으면 사지 않고, 사야 할 첫 자리에서 멈춰 계획에 더한다.
   * 늘 첫 녹음부터 다시 본다 — 받아 둔 녹음 · 전사는 캐시에서 나오므로 값이 들지 않고, 판정 규칙을 고친 뒤에도 고른
   * 녹음이 맞게 바뀐다. 다만 **세트에 쓴 녹음**(`retakes.json` — `kept`)이 지금 규칙으로도 흠이 없으면 그것을 그대로
   * 고른다 — 규칙이 느슨해져 앞 녹음이 흠 없게 되었다고 바꾸면 세트를 다시 잇고 문항 전사를 다시 사야 한다
   * (표기 정규화 2026-12-11). 세트에 쓴 녹음이 이제 흠이면 앞의 흠 없는 녹음으로 돌아가고, 없으면 예전처럼 더 본다.
   */
  const runClip = async (
    { clip, request, requestKey, take: kept }: SpeechEntry,
    key: string | null,
    plan: Plan | null,
  ) => {
    const takes: TakeResult[] = [];
    let nameHint: {
      take: number;
      hypothesis: string;
      resolved: boolean;
    } | null = null;
    const language = clip.narrator ? "ko" : "en";
    for (let take = 0; take <= maxTakes; take++) {
      if (
        take > 0 &&
        key &&
        retakeOpen &&
        !hasSpeech(request, clipCacheDir(ref), take)
      ) {
        const gate = retakeOpen();
        if (!gate.open) {
          cappedClips.push({ clipId: clip.clipId, why: gate.why ?? "" });
          break;
        }
      }
      const audio = await speechPcm(request, clipCacheDir(ref), key, take);
      if (!audio) {
        if (plan && take === 0) plan.missingFirstClips++;
        else if (plan) {
          const seconds = estimateSpeechSeconds(request);
          plan.retakes++;
          plan.retakeUsd += estimateTtsUsd(
            seconds,
            request.input.length + (request.instructions?.length ?? 0),
          );
          plan.transcripts++;
          plan.transcribeSeconds += seconds;
        }
        return null;
      }
      const trimmed = trimmedSamples(audio.pcm);
      const ms = samplesToMs(trimmed.length);
      if (!audio.cached) {
        spend.retakesBought++;
        spend.ttsChars +=
          request.input.length + (request.instructions?.length ?? 0);
        spend.ttsSeconds += ms / 1000;
      }
      const hypothesis = await transcript(
        path.join(
          transcriptDir,
          clipTranscriptName(
            clip.clipId,
            take,
            transcriptKey(trimmed, OPENAI_TRANSCRIBE_MODEL, language),
          ),
        ),
        trimmed,
        language,
        key,
        plan,
      );
      if (hypothesis === null) {
        // 처음 보는 조각 — 흠이면 다시 살 몫을 어림에 넣는다.
        if (plan && take === 0)
          plan.allowanceUsd +=
            RETAKE_PLAN_SHARE *
            (estimateTtsUsd(
              ms / 1000,
              request.input.length + (request.instructions?.length ?? 0),
            ) +
              (ms / 60_000) * OPENAI_TRANSCRIBE_USD_PER_MINUTE);
        return null;
      }
      const innerSilenceMs = longestInnerSilenceMs(trimmed, SAMPLE_RATE);
      const pace = {
        chars: request.input.length,
        cps: request.input.length / (ms / 1000),
        medianCps: clip.narrator ? medianCps.ko : medianCps.en,
      };
      const verdict = clip.narrator
        ? clipVerdict({
            kind: "ko",
            cer: koreanCer(request.input, hypothesis),
            innerSilenceMs,
            speed: request.speed,
            pace,
          })
        : clipVerdict({
            kind: "en",
            check: lineErrors([request.input], hypothesis, names),
            innerSilenceMs,
            speed: request.speed,
            pace,
          });
      for (const f of feedback.get(clip.clipId) ?? [])
        if (
          f.take === take &&
          f.request === requestKey &&
          !verdict.defects.includes(`문항 전사: ${f.reason}`)
        ) {
          verdict.defects.push(`문항 전사: ${f.reason}`);
          verdict.score += 6;
          verdict.nameOnly = false;
        }
      takes.push({ take, ms, innerSilenceMs, hypothesis, ...verdict });
      const next = afterTake(take, kept, takes);
      if (next === "look") continue;
      if (next === "stop") break;
      // 흠이 «이름이 다르게 들림» 하나뿐이면 — 다시 녹음을 사기 전에 이름을 알려 주고 한 번 더 받아 적는다.
      if (verdict.nameOnly && !clip.narrator) {
        const prompt = hintPrompt(hintNames);
        const text = await transcript(
          path.join(
            transcriptDir,
            clipTranscriptName(
              clip.clipId,
              take,
              transcriptKey(trimmed, OPENAI_TRANSCRIBE_MODEL, "en", prompt),
              true,
            ),
          ),
          trimmed,
          "en",
          key,
          plan,
          prompt,
        );
        if (text === null) return null;
        const resolved =
          lineErrors([request.input], text, names).criticalMisses.length === 0;
        if (resolved) {
          // 소리는 그 이름으로 들린다 — 전사기의 표기 차이. 이 녹음을 쓴다.
          nameHint = { take, hypothesis: text, resolved };
          break;
        }
        nameHint = { take, hypothesis: text, resolved };
      }
    }
    const best = chooseTake(
      takes,
      kept,
      nameHint?.resolved ? nameHint.take : null,
    );
    return {
      clipId: clip.clipId,
      text: request.input,
      narrator: clip.narrator,
      chosen: best,
      tried: takes.length,
      takes,
      nameHint: nameHint && nameHint.take === best.take ? nameHint : null,
    };
  };

  // 1) 계획 — 사지 않고 돈다. 사야 할 것과 어림 값 → 예산 문.
  const plan: Plan = {
    missingFirstClips: 0,
    transcribeSeconds: 0,
    transcripts: 0,
    retakes: 0,
    retakeUsd: 0,
    allowanceUsd: 0,
  };
  const planned = await mapLimit(requests, 4, (entry) =>
    runClip(entry, null, plan),
  );
  if (plan.missingFirstClips) {
    const message = `[${roundLabel(ref)} ${level}] 녹음 없는 조각 ${plan.missingFirstClips}개 — 먼저 synthesize.ts --yes 로 합성하세요.`;
    if (yes) throw new Error(message);
    console.log(message);
    return;
  }
  let results = planned;
  // 짚인 조각의 기록은 계획 단계를 지난 뒤에 쌓는다(계획만 찍을 때는 아무것도 쓰지 않는다) — 사다가 죽어도 남게 사기 전에.
  const keepFeedback = () => saveFeedbackLedger(dir, feedback);
  if (planned.some((r) => r === null)) {
    const transcribeUsd =
      (plan.transcribeSeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE;
    const planUsd = transcribeUsd + plan.retakeUsd + plan.allowanceUsd;
    console.log(
      `[${roundLabel(ref)} ${level}] 조각 ${requests.length}개 — 받아 둘 전사 ${plan.transcripts}개(${(plan.transcribeSeconds / 60).toFixed(1)}분 ≈ US$${transcribeUsd.toFixed(3)})` +
        ` · 이미 짚인 다시 녹음 ${plan.retakes}개(≈ US$${plan.retakeUsd.toFixed(3)}) · 아직 모르는 다시 녹음 몫 ≈ US$${plan.allowanceUsd.toFixed(3)}` +
        ` → 어림 US$${planUsd.toFixed(3)} (흠 조각은 많아야 ${maxTakes}번 더)`,
    );
    budgetGate({ ref, command: `qa-clips ${level}`, planUsd, yes });
    if (!yes) {
      console.log("계획만 출력했습니다. 하려면 --yes 를 붙이세요.");
      return;
    }
    keepFeedback();
    const key = readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY");
    results = await mapLimit(requests, 4, (entry) => runClip(entry, key, null));
  } else keepFeedback();

  const done = results.filter((r): r is NonNullable<typeof r> => r !== null);
  const requestKeyById = new Map(
    requests.map((r) => [r.clip.clipId, r.requestKey]),
  );
  const retakes = Object.fromEntries(
    done
      .filter((r) => r.chosen.take > 0)
      .map((r) => [
        r.clipId,
        { take: r.chosen.take, request: requestKeyById.get(r.clipId)! },
      ]),
  );
  writeFileAtomic(
    path.join(dir, "retakes.json"),
    `${JSON.stringify(retakes, null, 2)}\n`,
  );
  const stillDefective = done.filter(
    (r) => r.chosen.defects.length && !r.nameHint?.resolved,
  );
  const spellingOnly = done.filter(
    (r) => r.chosen.defects.length && r.nameHint?.resolved,
  );
  const spellingVariants = done.flatMap((r) =>
    r.chosen.spellingVariants.map((v) => ({ clipId: r.clipId, ...v })),
  );
  const firstTakeDefective = done.filter((r) => r.takes[0].defects.length);
  const usd =
    estimateTtsUsd(spend.ttsSeconds, spend.ttsChars) +
    (spend.transcribeSeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE;
  const report = {
    level,
    maxTakes,
    transcriptKey: TRANSCRIPT_KEY_VERSION,
    medianCps,
    clips: done.length,
    firstTakeDefective: firstTakeDefective.length,
    retakenClips: Object.keys(retakes).length,
    /** 이름의 다른 철자 — 흠 아님(사람이 듣는다). */
    spellingVariants,
    // `take` · `request` — 문항 전사 검사가 «세트에 쓴 그 녹음»일 때만 이 판정을 따른다(⑤).
    nameSpellingOnly: spellingOnly.map((r) => ({
      clipId: r.clipId,
      take: r.chosen.take,
      request: requestKeyById.get(r.clipId)!,
      text: r.text,
      plain: r.chosen.hypothesis,
      withNames: r.nameHint!.hypothesis,
    })),
    stillDefective: stillDefective.map((r) => ({
      clipId: r.clipId,
      text: r.text,
      defects: r.chosen.defects,
      hypothesis: r.chosen.hypothesis,
    })),
    /** 상한에 닿아 다시 녹음을 더 열지 않은 조각(2S1) — 그 조각은 지금까지 고른 녹음으로 남는다. */
    cappedRetakes: cappedClips,
    spend: { ...spend, estimatedUsd: Number(usd.toFixed(4)) },
    wallSeconds: Math.round((Date.now() - started) / 1000),
    results: done,
  };
  writeFileAtomic(
    path.join(dir, "clip-qa.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(
    `[${roundLabel(ref)} ${level}] 조각 ${done.length}개 · 첫 녹음에 흠 ${firstTakeDefective.length}개 · 다시 녹음을 고른 것 ${Object.keys(retakes).length}개` +
      ` · 끝까지 흠 ${stillDefective.length}개 · 이름 표기 차이 ${spellingVariants.length + spellingOnly.length}곳 따로(사람이 듣는다) · 이번에 든 값 ≈ US$${usd.toFixed(3)} · ${report.wallSeconds}초`,
  );
  for (const r of firstTakeDefective)
    console.log(
      `  ${r.clipId} [${r.takes.map((t) => `t${t.take}:${t.defects.join("/") || "ok"}`).join(" → ")}] ${r.text.slice(0, 50)}`,
    );
  for (const v of spellingVariants)
    console.log(`  ≈ ${v.clipId}: 이름 표기 ${v.name} ≈ ${v.heard}`);
  for (const r of spellingOnly)
    console.log(
      `  ≈ ${r.clipId}: 이름 표기 차이(이름을 알려 주면 맞음) | 그냥 ${r.chosen.hypothesis} | 알려 주면 ${r.nameHint!.hypothesis}`,
    );
  for (const r of stillDefective)
    console.log(
      `  ✗ ${r.clipId}: ${r.chosen.defects.join(", ")} | 원고 ${r.text} | 전사 ${r.chosen.hypothesis}`,
    );
  if (cappedClips.length)
    console.log(
      `\n상한에 닿아 다시 녹음을 더 열지 않은 조각 ${cappedClips.length}개(${cappedClips[0].why}) — 리드에게 묻고, 덮으려면 --over-cap-ok "<까닭>": ${cappedClips.map((c) => c.clipId).join(", ")}`,
    );
  if (strict && stillDefective.length) {
    console.log(
      `\n끝까지 흠 ${stillDefective.length}개 — 통과 기준(0개)을 못 넘었습니다.`,
    );
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("qa-clips.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
