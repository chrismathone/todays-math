/**
 * 듣기평가 연습(D-166) — 회차 하나의 대본 문장을 전사 단어 시각에 맞대어 문장 구간을 얻고(드라이런),
 * 표본 문항의 문장 구간을 잘라 **따로 다시 전사해** 대본과 맞댄다(귀로 듣는 대신).
 *
 * 🔴 사람(리드)만 실행 · `--verify` 의 다시 전사는 유료 API 다 — `--call` 이 없으면 자르기까지만 한다.
 * 🔴 운영 DB · 저장소에 아무것도 넣지 않는다. 결과는 `--out` 폴더(저장소 밖)에만.
 *
 *   npx tsx scripts/listening-practice/align-round.mts \
 *     --round /Users/bagsoseon/todays-math-data/listening-originals/중2/2026-2 \
 *     --asr /Users/bagsoseon/todays-math-data/listening-practice-work/asr/중2-2026-2.whisper-1.json \
 *     --out /Users/bagsoseon/todays-math-data/listening-practice-work/align/중2-2026-2 \
 *     [--verify 1,5,9,13,17] [--call] [--env /Users/bagsoseon/orca/todays-math/.env]
 *
 * 내는 것: `questions.json`(문항별 발문 · 문장 · 구간 · 상태) · `summary.json` · (`--verify`) `verify.json`.
 */
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ListeningAsrWord } from "@/lib/english/listening/sentenceAlign";
import {
  args,
  audioSeconds,
  cutClip,
  MAIN_ENV,
  pdfText,
  readEnvKey,
  whisper,
  WHISPER_USD_PER_MINUTE,
} from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

// tsx 는 .ts 를 cjs 로 옮겨 이름 내보내기가 default 아래에 있을 수 있다(markup-bench.mts 와 같은 처리).
type ScriptModule = typeof import("@/lib/english/listening/nationalScript");
type AlignModule = typeof import("@/lib/english/listening/sentenceAlign");
const scriptModule =
  (await import("@/lib/english/listening/nationalScript")) as ScriptModule & {
    default?: ScriptModule;
  };
const alignModule =
  (await import("@/lib/english/listening/sentenceAlign")) as AlignModule & {
    default?: AlignModule;
  };
const parseNationalListeningScript =
  scriptModule.parseNationalListeningScript ??
  scriptModule.default!.parseNationalListeningScript;
const alignScriptToWords =
  alignModule.alignScriptToWords ?? alignModule.default!.alignScriptToWords;
const normalizeListeningTokens =
  alignModule.normalizeListeningTokens ??
  alignModule.default!.normalizeListeningTokens;

const options = args();
const round = String(options.round ?? "");
const asrPath = String(options.asr ?? "");
if (!round || !asrPath || !options.out) {
  console.error("--round · --asr · --out 이 필요합니다.");
  process.exit(2);
}
// 저장소 안 · 원본 폴더 안이면 쓰기 전에 거절한다(검토 R3).
const out = checkedOutPath(String(options.out));
mkdirSync(out, { recursive: true });
const manifest = JSON.parse(
  readFileSync(path.join(round, "manifest.json"), "utf8"),
) as {
  grade: string;
  year: number;
  round: number;
  checks?: { answer?: { answerKey?: Record<string, string> } };
};
const audio = path.join(round, "audio.mp3");
const durationMs = Math.round(audioSeconds(audio) * 1000);
const questions = parseNationalListeningScript(
  pdfText(path.join(round, "script.pdf")),
);
const asr = JSON.parse(readFileSync(asrPath, "utf8")) as {
  words: ListeningAsrWord[];
  elapsedMs: number;
  calls: number;
  seconds: number;
};

// 회차 전체를 한 번에 맞춘다 — 문항 사이 한국어 발문(영어로 옮겨 적힌 잡음)은 정렬이 건너뛴다.
// 묶음 지문을 같이 쓰는 문항(고등 19-20)은 한 번만 맞추고 같은 구간을 나눠 쓴다.
const unitOf = (question: (typeof questions)[number]) =>
  question.shared
    ? `g${question.shared.from}-${question.shared.to}`
    : `q${question.number}`;
const seen = new Set<string>();
const flat = questions.flatMap((question) => {
  const unit = unitOf(question);
  if (seen.has(unit)) return [];
  seen.add(unit);
  return question.sentences.map((sentence) => ({ ...sentence, unit }));
});
const started = Date.now();
const aligned = alignScriptToWords(flat, asr.words, {
  window: { startMs: 0, endMs: durationMs },
});
const alignMs = Date.now() - started;
const byQuestion = questions.map((question) => {
  const sentences = aligned.sentences
    .filter((_, index) => flat[index].unit === unitOf(question))
    .map((sentence, index) => ({ ...sentence, index }));
  return {
    number: question.number,
    promptKo: question.promptKo,
    shared: question.shared ?? null,
    answer:
      manifest.checks?.answer?.answerKey?.[String(question.number)] ?? null,
    // 문항 음원 = 첫 문장 시작 ~ 끝 문장 끝(한국어 발문 읽기는 화면 글로 대신한다).
    audio: sentences.length
      ? {
          startMs: sentences[0].startMs,
          endMs: sentences[sentences.length - 1].endMs,
        }
      : null,
    sentences,
  };
});
const summary = {
  grade: manifest.grade,
  year: manifest.year,
  round: manifest.round,
  durationMs,
  questions: questions.length,
  ...aligned.summary,
  alignMs,
  transcription: {
    calls: asr.calls,
    elapsedMs: asr.elapsedMs,
    seconds: asr.seconds,
  },
  perQuestion: byQuestion.map((question) => ({
    number: question.number,
    sentences: question.sentences.length,
    aligned: question.sentences.filter((s) => s.status === "aligned").length,
    review: question.sentences.filter((s) => s.status === "review").length,
    unaligned: question.sentences.filter((s) => s.status === "unaligned")
      .length,
  })),
};
writeFileSync(
  path.join(out, "questions.json"),
  JSON.stringify(byQuestion, null, 1),
);
writeFileSync(path.join(out, "summary.json"), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ ...summary, perQuestion: undefined }, null, 1));

/** 대본 낱말이 다시 전사한 글에 차례대로 몇 개 있나(최장 공통 부분열) · 대본에 없는 낱말이 몇 개 붙었나. */
function compare(script: string[], heard: string[]) {
  const table = Array.from({ length: script.length + 1 }, () =>
    new Array<number>(heard.length + 1).fill(0),
  );
  for (let i = 1; i <= script.length; i += 1)
    for (let j = 1; j <= heard.length; j += 1)
      table[i][j] =
        script[i - 1] === heard[j - 1]
          ? table[i - 1][j - 1] + 1
          : Math.max(table[i - 1][j], table[i][j - 1]);
  const common = table[script.length][heard.length];
  return {
    common,
    missing: script.length - common,
    extra: heard.length - common,
  };
}

if (typeof options.verify === "string") {
  const numbers = options.verify.split(",").map(Number);
  // 부르기 전에 호출 수 · 길이 · 값 어림을 먼저 찍는다(검토 S5) — 문장 하나가 호출 하나다.
  const targets = numbers.flatMap((number) => {
    const question = byQuestion.find((item) => item.number === number);
    return !question || (question.shared && question.shared.from !== number)
      ? []
      : question.sentences;
  });
  const plannedSeconds =
    targets.reduce((sum, s) => sum + (s.endMs - s.startMs), 0) / 1000;
  console.log(
    JSON.stringify(
      {
        verifyPlan: {
          questions: numbers,
          calls: targets.length,
          seconds: Number(plannedSeconds.toFixed(1)),
          costUsdEstimate: Number(
            ((plannedSeconds / 60) * WHISPER_USD_PER_MINUTE).toFixed(4),
          ),
          call: options.call === true,
        },
      },
      null,
      2,
    ),
  );
  if (options.call !== true)
    console.log("--call 이 없어 다시 전사는 부르지 않습니다(자르기까지만).");
  const scratch = mkdtempSync(path.join(os.tmpdir(), "listening-verify-"));
  const key =
    options.call === true
      ? readEnvKey("OPENAI_API_KEY", String(options.env ?? MAIN_ENV))
      : "";
  let calls = 0;
  let billedSeconds = 0;
  const verifyStarted = Date.now();
  try {
    const rows = [];
    for (const number of numbers) {
      const question = byQuestion.find((item) => item.number === number);
      if (!question || (question.shared && question.shared.from !== number))
        continue;
      for (const sentence of question.sentences) {
        const clip = path.join(scratch, `q${number}-s${sentence.index}.mp3`);
        cutClip(audio, sentence.startMs, sentence.endMs, clip);
        const row = {
          number,
          index: sentence.index,
          status: sentence.status,
          startMs: sentence.startMs,
          endMs: sentence.endMs,
          script: sentence.en,
          heard: null as string | null,
          common: 0,
          missing: 0,
          extra: 0,
          scriptTokens: normalizeListeningTokens(sentence.en).length,
        };
        if (key) {
          const result = await whisper(clip, { key });
          calls += result.calls;
          billedSeconds += (sentence.endMs - sentence.startMs) / 1000;
          row.heard = result.response.text.trim();
          Object.assign(
            row,
            compare(
              normalizeListeningTokens(sentence.en),
              normalizeListeningTokens(row.heard),
            ),
          );
        }
        rows.push(row);
      }
    }
    const verify = {
      numbers,
      calls,
      elapsedMs: Date.now() - verifyStarted,
      billedSeconds: Math.round(billedSeconds),
      costUsdEstimate: Number(
        ((billedSeconds / 60) * WHISPER_USD_PER_MINUTE).toFixed(4),
      ),
      sentences: rows.length,
      exact: rows.filter(
        (row) => row.heard !== null && row.missing === 0 && row.extra === 0,
      ).length,
      withMissing: rows.filter((row) => row.missing > 0).length,
      withExtra: rows.filter((row) => row.extra > 0).length,
      rows,
    };
    writeFileSync(
      path.join(out, "verify.json"),
      JSON.stringify(verify, null, 1),
    );
    console.log(JSON.stringify({ ...verify, rows: undefined }, null, 1));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
