/**
 * 세 세트의 결정적 검사 — 원본과의 겹침 · 난이도 사다리 · 정답 분포 · 원고 꼴.
 *
 *   npx tsx scripts/listening-practice/variants/metrics.ts --grade 고1 --round 2025-1            # 표를 찍고 `metrics.json` 을 쓴다
 *   npx tsx scripts/listening-practice/variants/metrics.ts --grade 고1 --round 2025-1 --strict   # 기준을 넘으면 실패(종료 코드 1)
 *   npx tsx scripts/listening-practice/variants/metrics.ts --grade 고1 --round 2025-1 --strict --before-synthesis   # 2단계(합성 전)
 *
 * `--strict` 는 «잴 것이 없음»도 실패로 낸다(검토 F6): 세 단계 원고 · 사다리 · 원본 대화 속도 · 단계마다 대화 속도.
 * 합성 전(2단계)에는 `--before-synthesis` 로 속도 기준(원본 대비 · 속도 사다리)만 뺀다.
 *
 * 한 담화 두 문항(`sharedWith`)은 담화를 한 번만 센다(원본도 담화를 앞 번호에 둔다 — `parseOriginalScript`).
 *
 * 원본 대본은 PDF 에서 그 자리에서 읽는다(파일로 남기지 않는다). 겹친 4-gram 글은 저장소 밖
 * `metrics.json` 에만 두고, 화면 · 보고서에는 수치만 낸다.
 *
 * `metrics.json` 의 `verdict` — 기준 밖 줄(`failures`) · 잴 것이 없던 줄(`unmeasured`) · 잰 입력의 지문(판마다 원고 ·
 * 차례표, 원본 잰 값). 검수 표지(`review-set.ts`)가 이것을 읽어 기준 밖 판을 «끝»으로 두지 않는다(3차 검토 3S3).
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  LEVELS,
  LEVEL_LABELS,
  NGSL_FORMS_CSV,
  NGSL_STATS_CSV,
  KR_VOCAB_PDF,
  levelDir,
  originalDir,
  originalStructureDir,
  roundFromArgs,
  roundLabel,
  variantRoot,
  type RoundRef,
  type VariantLevel,
} from "./lib/paths";
import { readOriginalScriptPdf } from "./lib/originalScript";
import { parseKrVocabList, type KrLevel } from "./lib/krVocab";
import { parseNgsl, englishTokens, type WordList } from "./lib/textMetrics";
import {
  ladderRow,
  overlapByItem,
  pct,
  type ItemText,
  type LadderRow,
} from "./lib/metrics";
import {
  sharedWithMap,
  spokenItemTexts,
  variantSourceSchema,
  type VariantSource,
} from "./lib/source";
import {
  answerDistribution,
  isAnswerBalanced,
  sameAnswerPositions,
} from "./lib/build";

/** 기준(보고서와 같은 값). */
export const THRESHOLDS = {
  /** 문항별 원본(같은 번호)과의 4-gram 겹침 상한. */
  sameNumber4gramMax: 0.1,
  /** 문항별 원본 전체와의 4-gram 겹침 상한. */
  wholeScript4gramMax: 0.15,
  lengthRatio: { low: [0.7, 0.8], mid: [0.9, 1.1], high: [1.2, 1.3] } as Record<
    VariantLevel,
    [number, number]
  >,
  /**
   * 대화 구간 속도(쉼 포함 wpm)의 원본 대비 비. 하는 «조금 느리게», 중은 «원본과 같게», 상은 «보통 이상».
   * 원본은 whisper 낱말 시각이 믿을 만한 문항만으로 잰 값이다(`originalTiming`).
   */
  dialogueWpmRatio: {
    low: [0.8, 0.97],
    mid: [0.93, 1.07],
    high: [1.05, 1.3],
  } as Record<VariantLevel, [number, number]>,
};

/** 원본 정답 차례 — 정답 PDF 에서 읽는다. */
function originalAnswers(ref: RoundRef): number[] {
  const text = execFileSync("pdftotext", [
    "-layout",
    path.join(originalDir(ref), "answer.pdf"),
    "-",
  ]).toString("utf8");
  const circled = "①②③④⑤";
  const answers = new Map<number, number>();
  for (const match of text.matchAll(/(\d{1,2})\s+([①②③④⑤])/g))
    answers.set(Number(match[1]), circled.indexOf(match[2]) + 1);
  return Array.from({ length: 20 }, (_, i) => answers.get(i + 1) ?? 0);
}

function loadSource(ref: RoundRef, level: VariantLevel): VariantSource | null {
  const file = path.join(levelDir(ref, level), "source.json");
  if (!existsSync(file)) return null;
  return variantSourceSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

interface TimelineFile {
  clips: {
    role: string;
    itemNumber: number | null;
    startMs: number;
    endMs: number;
  }[];
  spans: { number: number; dialogueStartMs: number; dialogueEndMs: number }[];
}

function timingFor(ref: RoundRef, level: VariantLevel, source: VariantSource) {
  const file = path.join(levelDir(ref, level), "timeline.json");
  if (!existsSync(file)) return undefined;
  const timeline = JSON.parse(readFileSync(file, "utf8")) as TimelineFile;
  const speechMs = timeline.clips
    .filter((clip) => clip.role === "line")
    .reduce((n, clip) => n + clip.endMs - clip.startMs, 0);
  // 한 담화 두 문항의 뒤 문항은 앞 문항과 같은 구간이다 — 한 번만 센다.
  const shared = sharedWithMap(source);
  const dialogueMs = timeline.spans
    .filter((span) => !shared.has(span.number))
    .reduce((n, s) => n + s.dialogueEndMs - s.dialogueStartMs, 0);
  const words = source.items.reduce(
    (n, item) =>
      n + item.lines.reduce((m, line) => m + englishTokens(line.en).length, 0),
    0,
  );
  return {
    speechSeconds: speechMs / 1000,
    dialogueSeconds: dialogueMs / 1000,
    timedWords: words,
  };
}

/**
 * 원본의 대화 속도. 새 회차는 영어로 받아 적어 대본에 맞댄 값(`structure.json` 의 `dialogue`)을 쓴다.
 * 시범(중2 2026-2)은 한국어 번호 · 발문 시각으로 잰 예전 값 — whisper 낱말 시각이 믿을 만한 문항(발문 끝 → 대화 시작 ≤ 4초)만.
 */
function originalTiming(
  ref: RoundRef,
  original: ReturnType<typeof readOriginalScriptPdf>,
) {
  const file = path.join(originalStructureDir(ref), "structure.json");
  if (!existsSync(file)) return undefined;
  const parsed = JSON.parse(readFileSync(file, "utf8")) as {
    dialogue?: { seconds: number; words: number; used: number[] };
    items?: unknown[];
  };
  if (parsed.dialogue)
    return parsed.dialogue.seconds > 0
      ? {
          dialogueSeconds: parsed.dialogue.seconds,
          words: parsed.dialogue.words,
          used: parsed.dialogue.used,
        }
      : undefined;
  const structure = parsed as unknown as {
    items: {
      number: number;
      promptStart: number;
      promptEnd: number | null;
      promptToNextWord: number | null;
      answerGap: number | null;
    }[];
    medians: { answerGap: number };
  };
  let seconds = 0;
  let words = 0;
  const used: number[] = [];
  structure.items.forEach((item, index) => {
    const next = structure.items[index + 1];
    if (
      !next ||
      next.number !== item.number + 1 ||
      item.promptEnd === null ||
      item.promptToNextWord === null ||
      item.promptToNextWord > 4
    )
      return;
    if (
      item.answerGap === null ||
      Math.abs(item.answerGap - structure.medians.answerGap) > 1.5
    )
      return;
    const start = item.promptEnd + item.promptToNextWord;
    const end = next.promptStart - item.answerGap;
    const script = original.find((o) => o.number === item.number);
    if (!script || end <= start) return;
    seconds += end - start;
    words += script.lines.reduce(
      (n, line) => n + englishTokens(line.en).length,
      0,
    );
    used.push(item.number);
  });
  return { dialogueSeconds: seconds, words, used };
}

/**
 * 번호마다 하 · 중 · 상의 어휘 무게. 한 문항은 50~80낱말이라 한두 낱말에도 흔들린다 — 막지 않고 알린다.
 * «거꾸로»는 교육과정 초등 800 밖 비율이 위 단계에서 더 낮은 곳(차이 1%p 넘게).
 */
export function numberLadder(
  itemsByLevel: Map<VariantLevel, ItemText[]>,
  list: WordList,
  kr: Map<string, KrLevel>,
) {
  if (LEVELS.some((level) => !itemsByLevel.has(level))) return [];
  const numbers = itemsByLevel.get("mid")!.map((item) => item.number);
  return numbers.map((number) => {
    const rows = LEVELS.map((level) =>
      ladderRow(
        level,
        itemsByLevel.get(level)!.filter((item) => item.number === number),
        list,
        kr,
      ),
    );
    const kb = rows.map((row) => row.krBeyondElementary);
    const reversed: string[] = [];
    if (kb[0] > kb[1] + 0.01) reversed.push("하 > 중");
    if (kb[1] > kb[2] + 0.01) reversed.push("중 > 상");
    return {
      number,
      words: rows.map((row) => row.totalWords),
      krBeyondElementary: kb,
      beyond1000: rows.map((row) => row.beyond1000),
      reversed,
    };
  });
}

const fileSha256 = (file: string) =>
  existsSync(file)
    ? createHash("sha256").update(readFileSync(file)).digest("hex")
    : null;

/** 표지가 견줄 «잰 입력»의 지문 — 원본 잰 값(`structure.json`) · 판마다 원고 · 차례표(없으면 null). */
export function metricsInputs(ref: RoundRef) {
  return {
    originalStructureSha256: fileSha256(
      path.join(originalStructureDir(ref), "structure.json"),
    ),
    levels: Object.fromEntries(
      LEVELS.map((level) => [
        level,
        {
          sourceSha256: fileSha256(
            path.join(levelDir(ref, level), "source.json"),
          ),
          timelineSha256: fileSha256(
            path.join(levelDir(ref, level), "timeline.json"),
          ),
        },
      ]),
    ) as Record<
      VariantLevel,
      { sourceSha256: string | null; timelineSha256: string | null }
    >,
  };
}

function metricsVerdict(
  ref: RoundRef,
  found: { beforeSynthesis: boolean; failures: string[]; unmeasured: string[] },
) {
  return {
    at: new Date().toISOString(),
    ...found,
    inputs: metricsInputs(ref),
  };
}

function main() {
  const ref = roundFromArgs();
  const strict = process.argv.includes("--strict");
  const beforeSynthesis = process.argv.includes("--before-synthesis");
  /** 잴 것이 없어 건너뛴 기준 — `--strict` 면 실패다. */
  const unmeasured: string[] = [];
  const list = parseNgsl(
    readFileSync(NGSL_FORMS_CSV, "utf8"),
    readFileSync(NGSL_STATS_CSV, "utf8"),
  );
  const kr = parseKrVocabList(
    execFileSync("pdftotext", ["-layout", KR_VOCAB_PDF, "-"], {
      stdio: ["ignore", "pipe", "ignore"],
    }).toString("utf8"),
  );
  const original = readOriginalScriptPdf(
    path.join(originalDir(ref), "script.pdf"),
  );
  const originalItems: ItemText[] = original.map((item) => ({
    number: item.number,
    lines: item.lines.map((line) => line.en),
  }));
  const origTiming = originalTiming(ref, original);
  const rows: LadderRow[] = [
    {
      ...ladderRow("원본", originalItems, list, kr),
      dialogueWpm: origTiming
        ? origTiming.words / (origTiming.dialogueSeconds / 60)
        : null,
    },
  ];
  const answersOriginal = originalAnswers(ref);
  const itemsByLevel = new Map<VariantLevel, ItemText[]>();
  const failures: string[] = [];
  const result: Record<string, unknown> = {
    round: roundLabel(ref),
    thresholds: THRESHOLDS,
    originalDialogueWpmItems: origTiming?.used ?? [],
  };
  for (const level of LEVELS) {
    const source = loadSource(ref, level);
    if (!source) {
      unmeasured.push(`${level} 원고(source.json)가 없음`);
      continue;
    }
    const items: ItemText[] = spokenItemTexts(source);
    itemsByLevel.set(level, items);
    const overlap = overlapByItem(items, original);
    const timing = timingFor(ref, level, source);
    rows.push(
      ladderRow(`${LEVEL_LABELS[level]}(${level})`, items, list, kr, timing),
    );
    const answers = source.items.map((item) => item.answer);
    const distribution = answerDistribution(answers);
    const balanced = isAnswerBalanced(answers);
    const sameAsOriginal = sameAnswerPositions(answers, answersOriginal);
    const [minRatio, maxRatio] = THRESHOLDS.lengthRatio[level];
    console.log(`\n### ${LEVEL_LABELS[level]}(${level}) — 문항별`);
    console.log(
      "| 번호 | 유형 | 낱말 | 원본 대비 길이 | 같은 번호 4-gram | 원본 전체 4-gram |",
    );
    console.log("|---:|---|---:|---:|---:|---:|");
    overlap.forEach((row) => {
      const item = source.items.find((i) => i.number === row.number)!;
      console.log(
        `| ${row.number} | ${item.type} | ${row.words} | ${pct(row.lengthRatio, 0)} | ${pct(row.sameNumber4gram)} | ${pct(row.wholeScript4gram)} |`,
      );
      if (row.sameNumber4gram > THRESHOLDS.sameNumber4gramMax)
        failures.push(
          `${level} ${row.number}번 같은 번호 4-gram ${pct(row.sameNumber4gram)}`,
        );
      if (row.wholeScript4gram > THRESHOLDS.wholeScript4gramMax)
        failures.push(
          `${level} ${row.number}번 원본 전체 4-gram ${pct(row.wholeScript4gram)}`,
        );
    });
    const totalWords = overlap.reduce((n, row) => n + row.words, 0);
    const originalWords = originalItems.reduce(
      (n, item) =>
        n + item.lines.reduce((m, l) => m + englishTokens(l).length, 0),
      0,
    );
    const setRatio = totalWords / originalWords;
    if (setRatio < minRatio - 0.005 || setRatio > maxRatio + 0.005)
      failures.push(
        `${level} 세트 길이 비 ${pct(setRatio)} (기준 ${pct(minRatio, 0)}~${pct(maxRatio, 0)})`,
      );
    if (!balanced)
      failures.push(`${level} 정답 분포 쏠림 ${distribution.join("/")}`);
    console.log(
      `세트 길이 ${totalWords}낱말 · 원본 대비 ${pct(setRatio)} · 정답 분포 ①~⑤ ${distribution.join(" / ")} · 원본과 같은 자리의 정답 ${sameAsOriginal}/20`,
    );
    result[level] = {
      overlap,
      totalWords,
      setLengthRatio: setRatio,
      answerDistribution: distribution,
      answerBalanced: balanced,
      sameAnswerPositionsAsOriginal: sameAsOriginal,
    };
  }
  console.log("\n### 난이도 사다리");
  console.log(
    "| 세트 | 낱말(합) | 문항당 낱말 | 문장당 낱말 | 교육과정 초등 800 밖 | 교육과정 중고 공통까지 밖 | NGSL 1000위 밖 | NGSL 2000위 밖 | 8글자 이상 | 말소리 속도(wpm) | 대화 구간 속도(wpm) |",
  );
  console.log("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
  for (const row of rows)
    console.log(
      `| ${row.label} | ${row.totalWords} | ${row.wordsPerItem.toFixed(1)} | ${row.wordsPerSentence.toFixed(2)} | ${pct(row.krBeyondElementary)} | ${pct(row.krBeyondMiddle)} | ${pct(row.beyond1000)} | ${pct(row.beyond2000)} | ${pct(row.longWordShare)} | ${row.speechWpm === null ? "—" : row.speechWpm.toFixed(0)} | ${row.dialogueWpm === null ? "—" : row.dialogueWpm.toFixed(0)} |`,
    );
  result.ladder = rows;
  const perNumber = numberLadder(itemsByLevel, list, kr);
  if (perNumber.length) {
    console.log("\n### 번호별 사다리(어휘) — 하 / 중 / 상");
    console.log(
      "| 번호 | 낱말 | 교육과정 초등 800 밖 | NGSL 1000위 밖 | 거꾸로 |",
    );
    console.log("|---:|---|---|---|---|");
    for (const row of perNumber)
      console.log(
        `| ${row.number} | ${row.words.join(" / ")} | ${row.krBeyondElementary.map((v) => pct(v, 0)).join(" / ")} | ${row.beyond1000.map((v) => pct(v, 0)).join(" / ")} | ${row.reversed.join(" · ")} |`,
      );
  }
  result.perNumber = perNumber;
  // 사다리가 오르는가 — 하 < 중 < 상 (문장 길이 · 교육과정 초등 800 밖 비율 · 대화 속도).
  const byLevel = new Map(
    LEVELS.map((level) => [
      level,
      rows.find((r) => r.label.endsWith(`(${level})`)),
    ]),
  );
  const originalRow = rows[0];
  const climbs: [string, (row: LadderRow) => number | null][] = [
    ["문장당 낱말", (row) => row.wordsPerSentence],
    ["교육과정 초등 800 밖", (row) => row.krBeyondElementary],
    ["대화 구간 속도", (row) => row.dialogueWpm],
  ];
  for (const [label, value] of climbs) {
    if (beforeSynthesis && label === "대화 구간 속도") continue;
    const values = LEVELS.map((level) =>
      byLevel.get(level) ? value(byLevel.get(level)!) : null,
    );
    if (values.some((v) => v === null)) {
      unmeasured.push(`사다리 ${label}: 세 단계 값이 다 있지 않음`);
      continue;
    }
    if (!(values[0]! < values[1]! && values[1]! < values[2]!))
      failures.push(
        `사다리 ${label}: 하 ${values[0]!.toFixed(3)} · 중 ${values[1]!.toFixed(3)} · 상 ${values[2]!.toFixed(3)} — 오르지 않음`,
      );
  }
  if (!beforeSynthesis && !originalRow.dialogueWpm) {
    console.log(
      "\n원본 대화 속도가 없습니다 — measure-original.ts 를 먼저(속도 «원본 대비» 기준을 건너뜀).",
    );
    unmeasured.push("원본 대화 속도(structure.json)가 없음");
  }
  if (!beforeSynthesis && originalRow.dialogueWpm)
    for (const level of LEVELS) {
      const row = byLevel.get(level);
      if (!row?.dialogueWpm) {
        if (byLevel.get(level))
          unmeasured.push(
            `${level} 대화 속도가 없음(timeline.json — 합성 전?)`,
          );
        continue;
      }
      const ratio = row.dialogueWpm / originalRow.dialogueWpm;
      const [lo, hi] = THRESHOLDS.dialogueWpmRatio[level];
      console.log(
        `${LEVEL_LABELS[level]} 대화 구간 속도 원본 대비 ${pct(ratio)} (기준 ${pct(lo, 0)}~${pct(hi, 0)})`,
      );
      if (ratio < lo || ratio > hi)
        failures.push(`${level} 대화 구간 속도 원본 대비 ${pct(ratio)}`);
    }
  result.verdict = metricsVerdict(ref, {
    beforeSynthesis,
    failures,
    unmeasured,
  });
  writeFileSync(
    path.join(variantRoot(ref), "metrics.json"),
    `${JSON.stringify(result, null, 2)}\n`,
  );
  if (unmeasured.length) {
    console.log(`\n잴 것이 없어 건너뛴 기준 ${unmeasured.length}:`);
    for (const line of unmeasured) console.log(`- ${line}`);
  }
  if (failures.length) {
    console.log(`\n기준을 넘은 것 ${failures.length}:`);
    for (const failure of failures) console.log(`- ${failure}`);
  } else console.log("\n기준을 넘은 것 없음.");
  if (strict && (failures.length || unmeasured.length)) process.exit(1);
}

// import 만으로는 돌지 않는다(시험이 `numberLadder` 를 부른다 — 검토 S8).
if (process.argv[1]?.endsWith("metrics.ts"))
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
