/**
 * 원본의 대화 속도 · 쉼을 잰다 — metrics 의 «속도 — 원본 대비» 기준이 이 값(`_original-structure/structure.json` 의
 * `dialogue`)을 쓴다.
 *
 * 기본(값 0): listen-core 가 맞춘 원본 연습 세트(`listening-original-sets/{학년}/{해-회}/set.json`)의 문장 시각으로
 * 잰다(`lib/originalSetTiming.ts`). `review.json` 에 걸린 문항은 뺀다. 확인이 덜 끝난 회차는 `set.pending.json` 을 읽는다.
 *
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1 [--strict]
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1 --from-original-set <폴더>
 *
 * whisper 길(값 듦 — 원본 세트가 없을 때만): 원본 음원을 영어로 받아 적어(whisper-1 · `language=en` · 낱말 시각) 문항마다
 * 대본의 앞 · 뒤 다섯 낱말을 맞대 대화 구간을 찾는다(`alignDialogueSpans`). whisper 는 긴 파일에서 대화 몇 개를
 * 통째로 건너뛰기도 한다(중3 2025-1 은 4문항만 찾아 기준 10 에 못 미쳤다).
 *
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1 --whisper             # 계획(값 · 예산)
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1 --whisper --yes       # 전사(값 듦)
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1 --analyze [--strict]   # 받아 둔 전사로
 *
 * 받아 둔 전사가 있으면 `--whisper --yes` 는 사지 않는다(다시 사려면 `--force`). 살 때마다 장부
 * `_original-structure/whisper-runs.json` 에 한 줄 — 값은 `lib/cost.ts` 가 장부로 센다(검토 F3).
 * 언어를 정하지 않으면 whisper 가 첫 30초(한국어 안내)로 한국어를 고르고 영어 대화를 한국어로 **옮겨** 적는다
 * (고3 2025-1) — 그래서 영어로 받아 적는다. 전사 API 상한(25MB)을 넘는 원본(고등 모두)은 임시 사본을 줄여 보낸다.
 * `--strict`: 속도에 쓴 문항이 10 밑이면 종료 코드 1.
 *
 * 시범(중2 2026-2)은 언어를 정하지 않은 첫 판(`whisper-1.words.json` — 번호 · 발문의 한국어 시각)으로 쟀다 —
 * 그 파일이 있으면 `--analyze` 가 예전 짜임 표(`summarizeOriginalStructure`)도 같이 낸다. 시범 회차는 `--pilot` 과 같이.
 *
 * 🔴 원본은 읽기만 한다. 전사 글(원본 대본)은 저장소 밖 `_original-structure/` 에만 둔다 —
 *    저장소 보고서에는 수치만 옮긴다.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  DATA_ROOT,
  OPENAI_ENV_FILE,
  argValue,
  guardPilotRound,
  hasYes,
  originalDir,
  originalStructureDir,
  readKeyFromFile,
  roundFromArgs,
  roundLabel,
  roundName,
  type RoundRef,
} from "./lib/paths";
import {
  alignDialogueSpans,
  dialogueWpmFromSpans,
  summarizeOriginalStructure,
  type WhisperWord,
} from "./lib/originalStructure";
import { readOriginalScriptPdf } from "./lib/originalScript";
import {
  dialogueTimingFromOriginalSet,
  type OriginalSetItem,
  type OriginalSetReview,
} from "./lib/originalSetTiming";
import {
  WHISPER_LEDGER,
  WHISPER_USD_PER_MINUTE,
  legacyWhisperRun,
  withLegacyRun,
} from "./lib/cost";
import { writeFileAtomic } from "./lib/openai";
import { budgetGate } from "./lib/budget";

/** 속도에 쓴 문항이 이만큼은 돼야 한다(README 0단계). */
export const MIN_MEASURED_ITEMS = 10;

const files = (ref: RoundRef) => ({
  audio: path.join(originalDir(ref), "audio.mp3"),
  dir: originalStructureDir(ref),
  /** 시범의 첫 판(언어를 정하지 않음). */
  words: path.join(originalStructureDir(ref), "whisper-1.words.json"),
  /** 영어로 받아 적은 판 — 새 회차는 이것 하나. */
  english: path.join(originalStructureDir(ref), "whisper-1.en.words.json"),
  summary: path.join(originalStructureDir(ref), "structure.json"),
});

/** listen-core 의 원본 연습 세트 폴더. */
export const originalSetDir = (ref: RoundRef) =>
  path.join(DATA_ROOT, "listening-original-sets", ref.grade, roundName(ref));

function durationSeconds(file: string): number {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=nw=1:nk=1",
    file,
  ]).toString();
  return Number(out.trim());
}

/** 전사 API 의 파일 상한은 25MB(26,214,400바이트)다 — 넉넉히 24MB 를 넘으면 줄인 사본을 보낸다. */
export const WHISPER_UPLOAD_LIMIT_BYTES = 24_000_000;
export const needsSmallerUpload = (bytes: number) =>
  bytes > WHISPER_UPLOAD_LIMIT_BYTES;

/**
 * 보낼 음원 — 상한 안이면 원본 그대로, 넘으면 임시 폴더에 모노 64kbps 사본을 만든다(시각은 같다).
 * 고등 원본은 모두 31 ~ 35MB 라 상한을 넘는다(2026-12-11). 원본은 건드리지 않는다.
 */
function uploadableAudio(audio: string): { file: string; cleanup: () => void } {
  if (!needsSmallerUpload(statSync(audio).size))
    return { file: audio, cleanup: () => {} };
  const dir = mkdtempSync(path.join(tmpdir(), "listening-measure-"));
  const file = path.join(dir, "audio-mono-64k.mp3");
  execFileSync("ffmpeg", [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    audio,
    "-ac",
    "1",
    "-b:a",
    "64k",
    file,
  ]);
  return { file, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

async function transcribeOriginal(ref: RoundRef, seconds: number) {
  const { audio, dir, english } = files(ref);
  // 옛 구매를 사기 전에 장부로 옮겨 둔다 — 사다가 죽어도 앞의 값이 셈에 남게.
  if (legacyWhisperRun(dir, path.basename(english)))
    writeFileAtomic(
      path.join(dir, WHISPER_LEDGER),
      `${JSON.stringify(withLegacyRun(dir, path.basename(english)), null, 2)}\n`,
    );
  const key = readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY");
  const upload = uploadableAudio(audio);
  const bytes = (() => {
    try {
      return readFileSync(upload.file);
    } finally {
      upload.cleanup();
    }
  })();
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: "audio/mpeg" }), "audio.mp3");
  form.append("model", "whisper-1");
  // 언어를 정하지 않으면 영어 대화를 한국어로 옮겨 적는다(위 머리말) — 영어로 정한다.
  form.append("language", "en");
  form.append("response_format", "verbose_json");
  // 구간 시각은 30초 창에 붙어 어긋난다(첫 측정에서 확인) — 낱말 시각으로 잰다.
  form.append("timestamp_granularities[]", "word");
  form.append("timestamp_granularities[]", "segment");
  const response = await fetch(
    "https://api.openai.com/v1/audio/transcriptions",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    },
  );
  const text = await response.text();
  // 값은 응답이 온 순간 들었다 — 본문이 이상해도 장부에 적는다.
  mkdirSync(dir, { recursive: true });
  if (response.ok)
    writeFileAtomic(
      path.join(dir, WHISPER_LEDGER),
      `${JSON.stringify(
        [
          ...withLegacyRun(dir, path.basename(english)),
          {
            at: new Date().toISOString(),
            file: path.basename(english),
            seconds: Math.round(seconds * 100) / 100,
          },
        ],
        null,
        2,
      )}\n`,
    );
  if (!response.ok)
    throw new Error(`전사 실패 ${response.status}: ${text.slice(0, 300)}`);
  writeFileAtomic(english, text);
  console.log(`전사를 받아 두었습니다: ${english}`);
}

/** `structure.json` 에 `dialogue` 를 쓴다 — 다른 방법으로 잰 앞의 값은 `dialogueBefore` 로 남긴다. */
function writeDialogue(
  ref: RoundRef,
  extra: Record<string, unknown>,
  dialogue: { method: string } & Record<string, unknown>,
) {
  const { summary } = files(ref);
  const previous = existsSync(summary)
    ? (JSON.parse(readFileSync(summary, "utf8")) as Record<string, unknown>)
    : {};
  const before = previous.dialogue as { method?: string } | undefined;
  const next: Record<string, unknown> = {
    ...previous,
    round: roundLabel(ref),
    ...extra,
    dialogue,
  };
  if (before && before.method !== dialogue.method) next.dialogueBefore = before;
  mkdirSync(path.dirname(summary), { recursive: true });
  writeFileAtomic(summary, `${JSON.stringify(next, null, 2)}\n`);
}

function finishStrict(measured: number) {
  if (measured >= MIN_MEASURED_ITEMS) return;
  console.log(
    `속도에 쓴 문항 ${measured} < ${MIN_MEASURED_ITEMS} — 통과 기준을 못 넘었습니다.`,
  );
  if (process.argv.includes("--strict")) process.exit(1);
}

async function main() {
  const ref = roundFromArgs();
  guardPilotRound(ref);
  const { audio, words, english } = files(ref);
  const whisper = process.argv.includes("--whisper");
  const analyze = process.argv.includes("--analyze");

  if (analyze) {
    const seconds = durationSeconds(audio);
    const read = (file: string) =>
      (JSON.parse(readFileSync(file, "utf8")) as { words: WhisperWord[] })
        .words;
    if (!existsSync(english) && !existsSync(words))
      throw new Error(
        "받아 둔 whisper 전사가 없습니다 — --whisper --yes 로 먼저 전사하세요(기본 길은 원본 세트로 잽니다).",
      );
    const extra: Record<string, unknown> = {
      durationSeconds: Math.round(seconds * 100) / 100,
    };
    // 시범의 첫 판(한국어 번호 · 발문 시각) — 있으면 예전 표도 같이.
    if (existsSync(words))
      Object.assign(extra, summarizeOriginalStructure(read(words), seconds));
    if (!existsSync(english)) {
      const { summary } = files(ref);
      const previous = existsSync(summary)
        ? JSON.parse(readFileSync(summary, "utf8"))
        : {};
      writeFileAtomic(
        summary,
        `${JSON.stringify({ ...previous, round: roundLabel(ref), ...extra }, null, 2)}\n`,
      );
      return;
    }
    const script = readOriginalScriptPdf(
      path.join(originalDir(ref), "script.pdf"),
    );
    const spans = alignDialogueSpans(read(english), script);
    const dialogue = dialogueWpmFromSpans(spans);
    writeDialogue(ref, extra, {
      method: "whisper-1 language=en · 대본 맞대기",
      ...dialogue,
      spans,
    });
    console.log(
      `[${roundLabel(ref)}] 원본 대본 ${script.length}문항(말 있는 것) 가운데 대화 구간을 찾은 것 ${spans.length} · 속도에 쓴 것 ${dialogue.used.length} · 원본 대화 속도 ${dialogue.wpm === null ? "—" : dialogue.wpm.toFixed(0)} wpm`,
    );
    finishStrict(dialogue.used.length);
    return;
  }

  if (whisper) {
    const seconds = durationSeconds(audio);
    const have = existsSync(english);
    const force = process.argv.includes("--force");
    const planUsd =
      have && !force ? 0 : (seconds / 60) * WHISPER_USD_PER_MINUTE;
    console.log(
      `[${roundLabel(ref)}] 원본 음원 ${seconds.toFixed(1)}초 · whisper-1 전사 ${
        have && !force
          ? "받아 둔 것이 있어 사지 않습니다(다시 사려면 --force)"
          : `어림 US$${planUsd.toFixed(3)}`
      }`,
    );
    if (!planUsd) return;
    budgetGate({
      ref,
      command: "measure-original --whisper",
      planUsd,
      yes: hasYes(),
    });
    if (!hasYes()) {
      console.log("계획만 출력했습니다. 전사하려면 --yes 를 붙이세요.");
      return;
    }
    await transcribeOriginal(ref, seconds);
    return;
  }

  // 기본 — 원본 세트의 문장 시각(값 0).
  const setDir = argValue("--from-original-set") ?? originalSetDir(ref);
  // 확인이 덜 끝난 세트는 `set.pending.json` 으로 있다 — 문장 시각은 같고, 걸린 문항은 `review.json` 으로 뺀다.
  const setFile = [
    path.join(setDir, "set.json"),
    path.join(setDir, "set.pending.json"),
  ].find((file) => existsSync(file));
  if (!setFile)
    throw new Error(
      `원본 세트가 없습니다: ${setDir}/set.json — listen-core 의 build-original-sets 로 만들거나, whisper 길(--whisper)을 쓰세요.`,
    );
  const set = JSON.parse(readFileSync(setFile, "utf8")) as {
    items: OriginalSetItem[];
  };
  const reviewFile = path.join(setDir, "review.json");
  const review = existsSync(reviewFile)
    ? (JSON.parse(readFileSync(reviewFile, "utf8")) as OriginalSetReview)
    : null;
  const measured = dialogueTimingFromOriginalSet(set.items, review);
  const seconds = existsSync(audio) ? durationSeconds(audio) : null;
  writeDialogue(
    ref,
    seconds === null
      ? {}
      : { durationSeconds: Math.round(seconds * 100) / 100 },
    { ...measured, source: setFile },
  );
  console.log(
    `[${roundLabel(ref)}] 원본 세트${setFile.endsWith("set.pending.json") ? "(확인 대기 — set.pending.json)" : ""} 문장 시각 · 쓴 문항 ${measured.used.length}(${measured.used.join(",")}) · ${measured.words}낱말 / ${measured.seconds.toFixed(1)}초 = ${measured.wpm === null ? "—" : measured.wpm.toFixed(1)} wpm`,
  );
  if (measured.excluded.length)
    console.log(
      `  뺀 문항: ${measured.excluded.map((e) => `${e.number}(${e.reason})`).join(" · ")}`,
    );
  const p = measured.pauses;
  console.log(
    `  쉼(참고): 말 사이 ${p.turnGapMedianMs ?? "—"}ms(맞춤이 틈을 둔 ${p.turnPairsMeasured}/${p.turnPairs}곳) · 대화 사이 ${p.betweenDialoguesMedianMs ?? "—"}ms(발문 · 답 시간 포함)`,
  );
  finishStrict(measured.used.length);
}

if (process.argv[1]?.endsWith("measure-original.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
