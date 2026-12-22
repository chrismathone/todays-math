/**
 * 은행 음원의 뒷일 — 합성(`synthesize.ts --bank`) 다음에 돌린다. 유료 전사는 쓰지 않는다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-audio.ts --grade 중2 --bank 1 --level mid                    # 조각 검사(값 0)
 *   npx tsx scripts/listening-practice/variants/bank-audio.ts --grade 중2 --bank 1 --level mid --retake q3-l2 --yes # 그 조각만 다시 녹음(값 듦)
 *   npx tsx scripts/listening-practice/variants/bank-audio.ts --grade 중2 --bank 1 --level mid --export <폴더>      # 문항마다 mp3 하나 + 이은 것 하나
 *   npx tsx scripts/listening-practice/variants/bank-audio.ts --grade 중2 --bank 1 --level mid --listen 2,6,9       # Codex Astra 가 그 문항을 듣는다(구독)
 *
 * 조각 검사는 글 없이 소리만으로 볼 수 있는 것 둘이다 — 안쪽 멈춤 · 글 길이에 견준 말 길이(되풀이하거나 빠뜨린 조각이
 * 여기서 드러난다). 기준은 `qa-clips.ts` 와 같은 `CLIP_LIMITS` 다. 낱말이 바뀐 것은 듣는 쪽(`--listen`)만 잡는다.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  openAiEnvFile,
  argValue,
  clipCacheDir,
  hasYes,
  levelDir,
  levelFromArgs,
  openAiKeyName,
  parseBankRef,
  readKeyFromFile,
  type BankRef,
  type VariantLevel,
} from "./lib/paths";
import {
  NARRATOR_TAKES,
  loadNarratorTakes,
  loadRetakes,
  mixSetAudio,
  placeCachedClips,
  speechRequests,
  type RetakeEntry,
  type SpeechEntry,
} from "./synthesize";
import { startChimePcm, wavBytes } from "./lib/chime";
import { budgetGate } from "./lib/budget";
import { CliPool } from "./lib/cliPool";
import {
  estimateSpeechSeconds,
  hasSpeech,
  speechPcm,
  writeFileAtomic,
} from "./lib/openai";
import { sharedWithMap } from "./lib/source";
import { werTokens } from "./lib/textMetrics";
import { SAMPLES_PER_MS, SAMPLE_RATE, itemSpans } from "./lib/timeline";
import { CLIP_LIMITS, longestInnerSilenceMs } from "./lib/transcriptCheck";
import { pcmToMp3 } from "./lib/transcriptUnits";
import { estimateTtsUsd } from "./lib/voices";

/**
 * 말이 늘어진 조각의 문턱(가운데 값의 몇 배보다 느린가) — 변형의 0.60 보다 높다. 중2 시범에서 Astra 가 «문장을 두 번 말한다»고
 * 짚은 조각이 0.61 이었고 그다음으로 느린 멀쩡한 조각은 0.70 이었다(2026-12-22). 짧은 말(12자 미만)은 원래 흔들려 0.5 —
 * 찌그러진 소리가 붙은 «Number two.» 가 0.38, 멀쩡한 번호는 0.69 ~ 0.72.
 */
export const BANK_SLOW_RATIO = { line: 0.66, short: 0.5, shortMinChars: 8 };

/** 글 없이 소리만으로 보는 흠. `medianCps` 는 같은 갈래(영어 말 · 한국어 안내)의 초당 글자 가운데 값. */
export function soundDefects(clip: {
  narrator: boolean;
  chars: number;
  seconds: number;
  innerSilenceMs: number;
  speed: number;
  medianCps: number;
}): string[] {
  const defects: string[] = [];
  const limit =
    (clip.narrator
      ? CLIP_LIMITS.koInnerSilenceMs
      : CLIP_LIMITS.enInnerSilenceMs) / clip.speed;
  if (clip.innerSilenceMs > limit)
    defects.push(`멈춤 ${clip.innerSilenceMs}ms`);
  const ratio = clip.chars / clip.seconds / clip.medianCps;
  const short = clip.chars < CLIP_LIMITS.cpsMinChars;
  if (clip.chars >= BANK_SLOW_RATIO.shortMinChars && clip.medianCps > 0) {
    if (ratio < (short ? BANK_SLOW_RATIO.short : BANK_SLOW_RATIO.line))
      defects.push(`너무 김 ×${ratio.toFixed(2)}`);
    if (!short && ratio > CLIP_LIMITS.cpsRatio[1])
      defects.push(`너무 짧음 ×${ratio.toFixed(2)}`);
  }
  return defects;
}

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/** 조각마다 길이와 소리의 흠. 스무 개나 되는 짧은 «N번.» 은 안내 목소리의 가운데 값에 넣지 않는다. */
export function soundRows(
  requests: SpeechEntry[],
  pcmOf: (clipId: string) => Int16Array,
) {
  const rows = requests.map(({ clip, request }) => {
    const pcm = pcmOf(clip.clipId);
    const seconds = pcm.length / SAMPLE_RATE;
    return {
      clip,
      text: request.input,
      seconds,
      cps: request.input.length / seconds,
      speed: request.speed ?? 1,
      innerSilenceMs: longestInnerSilenceMs(pcm, SAMPLE_RATE),
    };
  });
  const medianOf = (narrator: boolean) =>
    median(
      rows
        .filter((r) => r.clip.narrator === narrator && r.clip.role !== "number")
        .map((r) => r.cps),
    );
  const medians = { ko: medianOf(true), en: medianOf(false) };
  return rows.map((row) => ({
    ...row,
    defects: soundDefects({
      narrator: row.clip.narrator,
      chars: row.text.length,
      seconds: row.seconds,
      innerSilenceMs: row.innerSilenceMs,
      speed: row.speed,
      medianCps: row.clip.narrator ? medians.ko : medians.en,
    }),
  }));
}

/** 조각을 다시 산다 — 고른 녹음을 `retakes.json`(안내 목소리는 공용 파일)에 적는다. 잇기는 `synthesize.ts`. */
export async function buyRetakes(
  ref: BankRef,
  level: VariantLevel,
  wanted: SpeechEntry[],
  options: { yes: boolean; maxTake?: number },
): Promise<boolean> {
  const cache = clipCacheDir(ref);
  const next = wanted.map((r) => {
    let take = r.take + 1;
    while (hasSpeech(r.request, r.cacheDir ?? cache, take)) take++;
    return { ...r, take };
  });
  if (next.some((r) => r.take > (options.maxTake ?? 4)))
    throw new Error("한 조각은 네 번까지만 다시 녹음합니다.");
  const planUsd = next.reduce(
    (n, { request }) =>
      n +
      estimateTtsUsd(
        estimateSpeechSeconds(request),
        request.input.length + (request.instructions?.length ?? 0),
      ),
    0,
  );
  budgetGate({
    ref,
    command: `bank-audio ${level}`,
    planUsd,
    yes: options.yes,
  });
  if (!options.yes) return false;
  const key = readKeyFromFile(openAiEnvFile(ref), openAiKeyName(ref));
  for (const r of next)
    await speechPcm(r.request, r.cacheDir ?? cache, key, r.take);
  // 산 뒤에 읽고 바로 적는다 — 묶음 여럿을 같이 돌릴 때 서로의 기록을 덮지 않게.
  const retakes: Record<string, RetakeEntry> = loadRetakes(ref, level);
  const narrator = loadNarratorTakes();
  for (const r of next) {
    if (r.cacheDir) narrator[r.requestKey] = r.take;
    else retakes[r.clip.clipId] = { take: r.take, request: r.requestKey };
  }
  writeFileAtomic(NARRATOR_TAKES, `${JSON.stringify(narrator, null, 2)}\n`);
  writeFileAtomic(
    path.join(levelDir(ref, level), "retakes.json"),
    `${JSON.stringify(retakes, null, 2)}\n`,
  );
  return true;
}

export const LISTEN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["heardWith", "files"],
  properties: {
    heardWith: { type: "string" },
    files: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["file", "english", "oddSounds"],
        properties: {
          file: { type: "string" },
          english: { type: "string" },
          oddSounds: { type: "string" },
        },
      },
    },
  },
} as const;

async function main() {
  const ref = parseBankRef(argValue("--grade"), argValue("--bank"));
  const level = levelFromArgs();
  const cache = clipCacheDir(ref);
  const { source, steps, requests } = speechRequests(ref, level);

  const retake = argValue("--retake")?.split(",");
  if (retake) {
    const wanted = requests.filter((r) => retake.includes(r.clip.clipId));
    if (wanted.length !== retake.length)
      throw new Error("--retake 에 모르는 조각이 있습니다.");
    if (!(await buyRetakes(ref, level, wanted, { yes: hasYes() }))) return;
    console.log(
      `다시 녹음 ${wanted.length}개 — synthesize.ts --bank ${ref.bank} --level ${level} 로 다시 이으세요.`,
    );
    return;
  }

  const placed = await placeCachedClips(steps, requests, cache);
  if (!placed.timeline)
    throw new Error(
      `아직 합성하지 않은 조각 ${placed.missing.length}개 — synthesize.ts 를 먼저.`,
    );
  const pcmOf = (id: string) => placed.pcmById.get(id)!;
  const audio = mixSetAudio(placed.timeline, pcmOf, startChimePcm());
  const spans = itemSpans(placed.timeline, sharedWithMap(source));
  const cut = (startMs: number, endMs: number) =>
    audio.subarray(startMs * SAMPLES_PER_MS, endMs * SAMPLES_PER_MS);

  const listen = argValue("--listen")?.split(",").map(Number);
  if (listen) {
    const dir = mkdtempSync(path.join(tmpdir(), "listening-bank-hear-"));
    try {
      for (const number of listen) {
        const span = spans.find((s) => s.number === number);
        if (!span) throw new Error(`${number}번이 없습니다.`);
        writeFileSync(
          path.join(dir, `q${number}.wav`),
          wavBytes(
            new Int16Array(cut(span.dialogueStartMs, span.dialogueEndMs)),
          ),
        );
      }
      const pool = new CliPool(1);
      const answer = JSON.parse(
        await pool.codex(
          [
            `폴더 ${dir} 의 소리 파일 ${listen.map((n) => `q${n}.wav`).join(", ")} 를 하나씩 직접 들으세요(도구가 돌려주는 소리를 귀로 듣는 것입니다. 받아쓰기 프로그램이나 외부 서비스는 쓰지 마세요).`,
            "소리를 듣지 못하면 짐작하지 말고 heardWith 에 «못 들음»과 까닭을 적고 files 를 비우세요.",
            "파일마다 english 에 들린 영어를 처음부터 끝까지 들린 그대로 적으세요. 되풀이된 말 · 잘린 말도 들린 대로 적습니다. oddSounds 에는 말이 되풀이되거나 끊기거나 목소리가 갑자기 바뀌거나 잡음이 나는 곳을 적고, 없으면 빈 글로 두세요.",
          ].join("\n"),
          LISTEN_SCHEMA,
          {
            model: "gpt-6.3-astra",
            extra: ["--enable", "file_backed_tool_audio"],
          },
        ),
      ) as {
        heardWith: string;
        files: { file: string; english: string; oddSounds: string }[];
      };
      console.log(`들은 길: ${answer.heardWith}`);
      const [call] = pool.calls;
      console.log(
        `문항 ${listen.length}개 · ${Math.round(call.seconds)}초 · 넣은 글 ${call.inputTokens ?? "?"}토큰 · 답 ${call.outputTokens}토큰`,
      );
      for (const number of listen) {
        const heard = answer.files.find((f) => f.file.includes(`q${number}.`));
        const own = werTokens(
          source.items[number - 1].lines.map((l) => l.en).join(" "),
        );
        const got = werTokens(heard?.english ?? "");
        const same = own.join(" ") === got.join(" ");
        console.log(
          `${number}번 · 원고 ${own.length}낱말 · 들은 것 ${got.length}낱말 · ${same ? "같음" : "다름"}${heard?.oddSounds ? ` · 이상한 소리: ${heard.oddSounds}` : ""}`,
        );
        if (!same)
          console.log(`  원고: ${own.join(" ")}\n  들음: ${got.join(" ")}`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    return;
  }

  const target = argValue("--export");
  if (target) {
    mkdirSync(target, { recursive: true });
    for (const span of spans)
      writeFileAtomic(
        path.join(target, `${String(span.number).padStart(2, "0")}.mp3`),
        pcmToMp3(new Int16Array(cut(span.startMs, span.endMs)), "96k"),
      );
    writeFileAtomic(path.join(target, "이어서.mp3"), pcmToMp3(audio, "96k"));
    console.log(`문항 ${spans.length}개와 이은 것 하나: ${target}`);
    return;
  }

  const rows = soundRows(requests, pcmOf);
  const flagged = rows.filter((row) => row.defects.length);
  for (const row of flagged)
    console.log(
      `- ${row.clip.clipId}: ${row.defects.join(" · ")} — ${row.text}`,
    );
  const words = source.items.reduce(
    (n, item) =>
      n + item.lines.reduce((m, l) => m + l.en.split(/\s+/).length, 0),
    0,
  );
  const speech = rows
    .filter((r) => !r.clip.narrator)
    .reduce((n, r) => n + r.seconds, 0);
  console.log(
    `조각 ${rows.length}개 · 흠 ${flagged.length}개 · 말 빠르기 1분에 ${Math.round(words / (speech / 60))}낱말`,
  );
}

if (process.argv[1]?.endsWith("bank-audio.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
