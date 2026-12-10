/**
 * 조각(문장 · 안내) 하나하나를 전사해 원고와 견주고, 흠 있는 조각은 같은 글로 다시 산다(«다시 녹음»).
 *
 * 왜: gpt-4o-mini-tts 는 짧은 문장을 되풀이하거나(«Thank you. Thank you.»), 문장 뒤에 쉼과 말을 덧붙이는 일이
 * 있다(2026-12-10 하 세트 첫 합성 — 조각 165개 가운데 17개). 문항 단위 전사는 그런 조각 뒤에서 받아 적기를
 * 멈춰 버려(2번 · 15번) 어느 문장이 탈인지 못 가린다 — 그래서 조각 단위로 본다.
 *
 *   npx tsx scripts/listening-practice/variants/qa-clips.ts --grade 중2 --round 2026-2 --level low                 # 계획(값 어림)
 *   npx tsx scripts/listening-practice/variants/qa-clips.ts --grade 중2 --round 2026-2 --level low --yes [--max-takes 4]
 *
 * 흠의 기준(`clipVerdict`): 영어 — 더함 + 빠짐 2낱말 이상 · 수 · 이름이 틀리게 들림 · 안쪽 멈춤 0.9초 넘음.
 * 한국어 안내 — 글자 오류율 10% 넘음 · 안쪽 멈춤 1.2초 넘음. 흠이면 다음 녹음을 사서 다시 보고,
 * `--max-takes` 까지 가도 흠이면 점수가 가장 낮은 녹음을 고르고 «사람이 들어 볼 조각»으로 남긴다.
 * 고른 녹음은 `{level}/retakes.json` 에 적는다 — 그 뒤 `synthesize.ts --level … --yes` 로 다시 잇는다.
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
  argValue,
  hasYes,
  levelDir,
  levelFromArgs,
  roundFromArgs,
  roundLabel,
  readKeyFromFile,
} from "./lib/paths";
import { speechRequests } from "./synthesize";
import { mapLimit, speechPcm, transcribe } from "./lib/openai";
import { SAMPLE_RATE, samplesToMs, trimSilence } from "./lib/timeline";
import {
  OPENAI_TRANSCRIBE_MODEL,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
  estimateTtsUsd,
} from "./lib/voices";
import {
  clipVerdict,
  koreanCer,
  lineErrors,
  longestInnerSilenceMs,
} from "./lib/transcriptCheck";
import { nameTokens } from "./lib/metrics";
import { parseNgsl, werTokens } from "./lib/textMetrics";

/**
 * 문항 전사가 짚은 조각의 기록 — `transcript-check.json` 은 다시 돌리면 덮이므로 따로 쌓아 둔다
 * (다시 녹음한 뒤에도 «그 녹음은 흠이었다»를 잊지 않게).
 */
type FeedbackEntry = { take: number; reason: string; request: string };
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
  writeFileSync(
    path.join(dir, "clip-feedback.json"),
    `${JSON.stringify(unique, null, 2)}\n`,
  );
}

function pcmToMp3(pcm: Int16Array): Buffer {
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

async function main() {
  const ref = roundFromArgs();
  const level = levelFromArgs();
  const yes = hasYes();
  const maxTakes = Number(argValue("--max-takes") ?? 4);
  const dir = levelDir(ref, level);
  const transcriptDir = path.join(dir, "clip-transcripts");
  const { source, requests } = speechRequests(ref, level);
  const list = parseNgsl(
    readFileSync(NGSL_FORMS_CSV, "utf8"),
    readFileSync(NGSL_STATS_CSV, "utf8"),
  );
  const names = new Set(
    [
      ...nameTokens(
        source.items.flatMap((item) => item.lines.map((line) => line.en)),
        list,
      ),
    ].flatMap((name) => werTokens(name)),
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
  saveFeedbackLedger(dir, feedback);
  const key = yes ? readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY") : null;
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
  const plan = { missingClips: 0, missingTranscripts: 0, transcribeSeconds: 0 };

  // 빠르기의 기준 — 첫 녹음(캐시)의 초당 글자 중앙값을 영어 말 · 한국어 안내로 따로.
  const firstPace = new Map<string, number>();
  for (const { clip, request } of requests) {
    const audio = await speechPcm(request, clipCacheDir(ref), null, 0);
    if (!audio) continue;
    const view = new Int16Array(
      audio.pcm.buffer,
      audio.pcm.byteOffset,
      Math.floor(audio.pcm.length / 2),
    );
    const { start, end } = trimSilence(view);
    firstPace.set(
      clip.clipId,
      request.input.length / ((end - start) / SAMPLE_RATE),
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
  // 늘 첫 녹음부터 다시 본다 — 받아 둔 녹음 · 전사는 캐시에서 나오므로 값이 들지 않고, 판정 규칙을 고친 뒤에도 고른 녹음이 맞게 바뀐다.
  const results = await mapLimit(
    requests,
    4,
    async ({ clip, request, requestKey }) => {
      const startTake = 0;
      const takes: {
        take: number;
        ms: number;
        innerSilenceMs: number;
        hypothesis: string;
        score: number;
        defects: string[];
      }[] = [];
      for (let take = startTake; take <= maxTakes; take++) {
        const audio = await speechPcm(request, clipCacheDir(ref), key, take);
        if (!audio) {
          plan.missingClips++;
          return null;
        }
        if (!audio.cached) {
          spend.retakesBought++;
          spend.ttsChars +=
            request.input.length + (request.instructions?.length ?? 0);
        }
        const view = new Int16Array(
          audio.pcm.buffer,
          audio.pcm.byteOffset,
          Math.floor(audio.pcm.length / 2),
        );
        const { start, end } = trimSilence(view);
        const trimmed = view.subarray(start, end);
        const ms = samplesToMs(trimmed.length);
        if (!audio.cached) spend.ttsSeconds += ms / 1000;
        const mp3 = pcmToMp3(trimmed);
        const language = clip.narrator ? "ko" : "en";
        const hash = createHash("sha256")
          .update(mp3)
          .update(`${OPENAI_TRANSCRIBE_MODEL}:${language}`)
          .digest("hex")
          .slice(0, 24);
        const file = path.join(
          transcriptDir,
          `${clip.clipId}-t${take}-${hash}.json`,
        );
        let hypothesis: string;
        if (existsSync(file))
          hypothesis = (
            JSON.parse(readFileSync(file, "utf8")) as { text: string }
          ).text;
        else if (!key) {
          plan.missingTranscripts++;
          plan.transcribeSeconds += ms / 1000;
          return null;
        } else {
          hypothesis = await transcribe(mp3, `${clip.clipId}.mp3`, {
            key,
            model: OPENAI_TRANSCRIBE_MODEL,
            language,
          });
          spend.transcribeSeconds += ms / 1000;
          mkdirSync(transcriptDir, { recursive: true });
          writeFileSync(
            file,
            JSON.stringify(
              {
                model: OPENAI_TRANSCRIBE_MODEL,
                language,
                seconds: ms / 1000,
                text: hypothesis,
              },
              null,
              2,
            ),
          );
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
          }
        takes.push({ take, ms, innerSilenceMs, hypothesis, ...verdict });
        if (!verdict.defects.length) break;
      }
      const best = [...takes].sort(
        (a, b) => a.score - b.score || a.take - b.take,
      )[0];
      // 끝까지 남은 흠이 «이름 표기»뿐이면, 그 세트의 이름을 알려 주고 한 번 더 받아 적는다.
      // 그때 맞으면 소리는 그 이름으로 들린다는 뜻(전사기의 표기 차이) — `nameHint` 에 남긴다.
      let nameHint: { hypothesis: string; resolved: boolean } | null = null;
      const nameOnly =
        best.defects.length > 0 &&
        best.defects.every((d) => d.startsWith("수 · 이름")) &&
        !/→/.test(best.defects.join(" ").replace(/[a-z']+→[a-z'∅]+/g, "")) &&
        !/\d/.test(best.defects.join(" "));
      if (nameOnly) {
        const audio = (await speechPcm(
          request,
          clipCacheDir(ref),
          null,
          best.take,
        ))!;
        const view = new Int16Array(
          audio.pcm.buffer,
          audio.pcm.byteOffset,
          Math.floor(audio.pcm.length / 2),
        );
        const { start, end } = trimSilence(view);
        const mp3 = pcmToMp3(view.subarray(start, end));
        const prompt = `Names in this dialogue: ${hintNames.join(", ")}.`;
        const hash = createHash("sha256")
          .update(mp3)
          .update(`${OPENAI_TRANSCRIBE_MODEL}:en:${prompt}`)
          .digest("hex")
          .slice(0, 24);
        const file = path.join(
          transcriptDir,
          `${clip.clipId}-t${best.take}-hint-${hash}.json`,
        );
        let text: string | null = null;
        if (existsSync(file))
          text = (JSON.parse(readFileSync(file, "utf8")) as { text: string })
            .text;
        else if (key) {
          text = await transcribe(mp3, `${clip.clipId}.mp3`, {
            key,
            model: OPENAI_TRANSCRIBE_MODEL,
            language: "en",
            prompt,
          });
          spend.transcribeSeconds += best.ms / 1000;
          writeFileSync(
            file,
            JSON.stringify(
              {
                model: OPENAI_TRANSCRIBE_MODEL,
                language: "en",
                prompt,
                seconds: best.ms / 1000,
                text,
              },
              null,
              2,
            ),
          );
        }
        if (text !== null)
          nameHint = {
            hypothesis: text,
            resolved:
              lineErrors([request.input], text, names).criticalMisses.length ===
              0,
          };
      }
      return {
        clipId: clip.clipId,
        text: request.input,
        narrator: clip.narrator,
        chosen: best,
        tried: takes.length,
        takes,
        nameHint,
      };
    },
  );

  if (plan.missingClips || plan.missingTranscripts) {
    console.log(
      `[${roundLabel(ref)} ${level}] 조각 ${requests.length}개 — 녹음 없는 것 ${plan.missingClips}개(먼저 synthesize.ts) · 전사 없는 것 ${plan.missingTranscripts}개` +
        ` · 전사 어림 ${(plan.transcribeSeconds / 60).toFixed(1)}분 ≈ US$${((plan.transcribeSeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE).toFixed(3)}` +
        ` (흠 있는 조각을 다시 사는 값은 따로 — 조각마다 많아야 ${maxTakes}번)`,
    );
    console.log("계획만 출력했습니다. 하려면 --yes 를 붙이세요.");
    return;
  }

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
  writeFileSync(
    path.join(dir, "retakes.json"),
    `${JSON.stringify(retakes, null, 2)}\n`,
  );
  const stillDefective = done.filter(
    (r) => r.chosen.defects.length && !r.nameHint?.resolved,
  );
  const spellingOnly = done.filter(
    (r) => r.chosen.defects.length && r.nameHint?.resolved,
  );
  const firstTakeDefective = done.filter((r) => r.takes[0].defects.length);
  const usd =
    estimateTtsUsd(spend.ttsSeconds, spend.ttsChars) +
    (spend.transcribeSeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE;
  const report = {
    level,
    maxTakes,
    medianCps,
    clips: done.length,
    firstTakeDefective: firstTakeDefective.length,
    retakenClips: Object.keys(retakes).length,
    nameSpellingOnly: spellingOnly.map((r) => ({
      clipId: r.clipId,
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
    spend: { ...spend, estimatedUsd: Number(usd.toFixed(4)) },
    wallSeconds: Math.round((Date.now() - started) / 1000),
    results: done,
  };
  writeFileSync(
    path.join(dir, "clip-qa.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(
    `[${roundLabel(ref)} ${level}] 조각 ${done.length}개 · 첫 녹음에 흠 ${firstTakeDefective.length}개 · 다시 녹음을 고른 것 ${Object.keys(retakes).length}개` +
      ` · 끝까지 흠 ${stillDefective.length}개(이름 표기 차이 ${spellingOnly.length}개 따로) · 이번에 든 값 ≈ US$${usd.toFixed(3)} · ${report.wallSeconds}초`,
  );
  for (const r of firstTakeDefective)
    console.log(
      `  ${r.clipId} [${r.takes.map((t) => `t${t.take}:${t.defects.join("/") || "ok"}`).join(" → ")}] ${r.text.slice(0, 50)}`,
    );
  for (const r of spellingOnly)
    console.log(
      `  ≈ ${r.clipId}: 이름 표기 차이(이름을 알려 주면 맞음) | 그냥 ${r.chosen.hypothesis} | 알려 주면 ${r.nameHint!.hypothesis}`,
    );
  for (const r of stillDefective)
    console.log(
      `  ✗ ${r.clipId}: ${r.chosen.defects.join(", ")} | 원고 ${r.text} | 전사 ${r.chosen.hypothesis}`,
    );
}

if (process.argv[1]?.endsWith("qa-clips.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
