/**
 * 듣기평가 연습 변형본(D-166) 제작 도구 — 검토(2026-12-11 `variants-tool-review.md`)의 고침을 지키는 시험.
 * F1 전사 열쇠 · B1 예산 문 · F4 · F5 · F7 · F8(살아남은 변이 M3 · M4 · M6 · M7 · M11 · M12 · M13 · M14 · M19 · M20)
 * · 숫자 · 이름 표기 · S6 묶음 크기 · 원본 세트로 속도 재기 · 그림 붙이기.
 * 원본 글은 쓰지 않는다(지어낸 글 · 가짜 소리만). 값이 드는 호출은 없다.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  buildSpeechRequests,
  mixSetAudio,
  placeCachedClips,
  START_SIGNAL,
  timelineClipsForFile,
  trimmedSamples,
} from "../../../scripts/listening-practice/variants/synthesize";
import {
  OPENAI_TRANSCRIBE_MODEL,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
} from "../../../scripts/listening-practice/variants/lib/voices";
import {
  ORIGINAL_TIMING,
  SAMPLES_PER_MS,
  itemSpans,
  placeTimeline,
  planSetAudio,
  samplesToMs,
  sharedStemNumbers,
  type ClipStep,
  type PlanStep,
  type Timeline,
} from "../../../scripts/listening-practice/variants/lib/timeline";
import {
  START_CHIME,
  START_CHIME_SAMPLES,
  startChimePcm,
} from "../../../scripts/listening-practice/variants/lib/chime";
import {
  RETRY_LEDGER,
  WHISPER_LEDGER,
  checkCap,
  readRetryLedger,
  originalWhisper,
  transcribeSpend,
  withLegacyRun,
} from "../../../scripts/listening-practice/variants/lib/cost";
import {
  NoRetryError,
  mapLimit,
  speechCacheKey,
  speechCachePath,
  transcribe,
  withRetry,
  type SpeechRequest,
} from "../../../scripts/listening-practice/variants/lib/openai";
import {
  afterTake,
  chooseTake,
  feedbackStillApplies,
  parseMaxTakes,
} from "../../../scripts/listening-practice/variants/qa-clips";
import {
  FALLBACK_PLAN_SHARE,
  FALLBACK_TRANSCRIBE_USD_PER_MINUTE,
  compareItems,
  resolvedNameLines,
  summarize,
  transcriptFileName,
  transcriptPlan,
  type TranscriptPlanEntry,
} from "../../../scripts/listening-practice/variants/check-transcripts";
import {
  pcmToMp3,
  transcriptKey,
  transcriptUnits,
  unitPcm,
} from "../../../scripts/listening-practice/variants/lib/transcriptUnits";
import {
  DEFAULT_BUDGET,
  budgetGate,
  budgetVerdict,
  TOTAL_RECHECK_MS,
  overCapReason,
  parseBudget,
  spendingGuard,
} from "../../../scripts/listening-practice/variants/lib/budget";
import {
  DATA_ROOT,
  OPENAI_ENV_FILE,
  clipCacheDir,
  levelDir,
  variantRoot,
  PILOT_ROUND,
  argValue,
  guardPilotRound,
  parseRoundRef,
} from "../../../scripts/listening-practice/variants/lib/paths";
import {
  werTokens,
  type WordList,
} from "../../../scripts/listening-practice/variants/lib/textMetrics";
import {
  clipVerdict,
  criticalNames,
  isNameSpelling,
  itemFeedback,
  koreanCer,
  lineErrors,
} from "../../../scripts/listening-practice/variants/lib/transcriptCheck";
import {
  sharedWithMap,
  variantSourceSchema,
  type VariantSource,
} from "../../../scripts/listening-practice/variants/lib/source";
import { toPracticeSet } from "../../../scripts/listening-practice/variants/lib/build";
import {
  PRACTICE_IMAGE_MAX_BYTES,
  attachImages,
  pendingImages,
  briefSha256,
  imageBriefs,
  imageOverLimit,
  pngSize,
  recordImageBrief,
  shrinkToLimits,
  variantImageKey,
} from "../../../scripts/listening-practice/variants/lib/images";
import {
  LIST_TIME_SLACK_MS,
  listRowRefusal,
} from "../../../scripts/listening-practice/variants/record-image";
import { dialogueTimingFromOriginalSet } from "../../../scripts/listening-practice/variants/lib/originalSetTiming";
import {
  bestCorrelation,
  legacyCutMp3,
  legacyItemWindow,
  legacyKey,
  legacyPcmToMp3,
  migrateLevel,
  migratedCopyJson,
  segmentCorrelation,
  type TimelineOnFile,
} from "../../../scripts/listening-practice/variants/migrate-transcript-keys";
import {
  mapSolveEntries,
  metricsLinesFor,
  metricsStale,
  readMetricsVerdict,
  recordedSourceSha256,
  reviewSet,
  solveEntriesFor,
  solveFileLevel,
  sourceChangedSinceSynthesis,
  type MetricsVerdict,
  type ReviewInput,
} from "../../../scripts/listening-practice/variants/lib/review";
import {
  clipForName,
  groupHumanListen,
  type HumanListenSource,
} from "../../../scripts/listening-practice/variants/lib/humanListen";
import {
  solveSheet,
  sheetSide,
  solveSheetDigests,
  stampSolveJson,
  type StampSheet,
} from "../../../scripts/listening-practice/variants/solve-sheet";
import {
  acceptMetrics,
  acceptedMetricsLines,
  judgeWithFiles,
  reviewFiles,
  reviewLevel,
  runReviews,
} from "../../../scripts/listening-practice/variants/review-set";
import { listeningPracticeSetSchema } from "@/contracts/listeningPractice.contract";

/* ───────────── 지어낸 원고 · 가짜 소리 ───────────── */

const REF = { grade: "중2", year: 2026, round: 1 } as const;

/**
 * 이 파일의 시험은 모두 임시 데이터 자리에서 돈다(2F4) — import 보다 먼저 덮어, 기본 경로를 쓰는 함수(다시 함 장부 ·
 * 예산 장부 · 키 파일)가 진짜 데이터 · 진짜 키에 닿지 않게. 끝나면 걷는다(같은 일꾼에서 도는 다른 시험 파일을 위해).
 */
const SAFE_ROOT = vi.hoisted(() => {
  const root = `${(process.env.TMPDIR ?? "/tmp").replace(/\/+$/, "")}/variants-tools-${process.pid}-${Date.now()}`;
  process.env.LISTENING_VARIANTS_TEST_ROOT = root;
  return root;
});
afterAll(() => {
  delete process.env.LISTENING_VARIANTS_TEST_ROOT;
  rmSync(SAFE_ROOT, { recursive: true, force: true });
});
it("이 파일의 데이터 · 키 자리는 임시 폴더다", () => {
  expect(DATA_ROOT).toBe(SAFE_ROOT);
  expect(OPENAI_ENV_FILE.startsWith(SAFE_ROOT)).toBe(true);
  expect(RETRY_LEDGER.startsWith(SAFE_ROOT)).toBe(true);
});

function makeSource(): VariantSource {
  const items = Array.from({ length: 20 }, (_, index) => {
    const number = index + 1;
    const base = {
      number,
      type: "detail" as const,
      function: "시험용",
      stemKo: "대화를 듣고, 알맞은 것을 고르시오.",
      choices: ["가", "나", "다", "라", "마"].map((text) => ({
        kind: "text" as const,
        text,
      })),
      answer: (index % 5) + 1,
      lines: [
        { who: "a", en: `Hello, item ${number}.`, ko: `안녕, ${number}번.` },
        { who: "b", en: "Thanks. See you later.", ko: "고마워. 나중에 봐." },
      ],
      evidence: "둘째 말",
      distractorNotes: ["가", "나", "다", "라", "마"],
    };
    if (number === 1)
      return {
        ...base,
        type: "visual" as const,
        choices: [1, 2, 3, 4, 5].map((c) => ({
          kind: "image" as const,
          image: {
            key: `pending/test/q01-c${c}.png`,
            width: 300,
            height: 300,
            alt: `그림 ${c}`,
            draw: "A simple flat illustration for a test. No text.",
          },
        })),
        imageContrast: "그림마다 하나씩 다르다.",
      };
    if (number === 19)
      return {
        ...base,
        groupIntroKo: "19번과 20번. 대화를 듣고, 알맞은 것을 고르시오.",
      };
    return base;
  });
  return variantSourceSchema.parse({
    level: "low",
    speechSpeed: 1,
    turnPauseMs: 500,
    cast: {
      a: { speaker: "M", role: "man", label: "남자" },
      b: { speaker: "W", role: "woman", label: "여자" },
    },
    items,
  });
}

/** 19 · 20 이 한 담화를 같이 쓰는 원고. */
function makePassageSource(): VariantSource {
  const raw = JSON.parse(JSON.stringify(makeSource()));
  raw.items[18] = {
    ...raw.items[18],
    groupIntroKo: "19번과 20번. 다음을 듣고, 물음에 답하시오.",
    stemKo: "남자가 무엇을 말하는지 고르시오.",
    lines: [
      {
        who: "a",
        en: "Hello, listeners. Today I talk about bridges.",
        ko: "안녕하세요.",
      },
      {
        who: "a",
        en: "First, stone bridges. Second, rope bridges.",
        ko: "첫째.",
      },
    ],
  };
  raw.items[19] = {
    ...raw.items[19],
    stemKo: "언급된 다리가 아닌 것을 고르시오.",
    sharedWith: 19,
    lines: [],
  };
  return variantSourceSchema.parse(raw);
}

/** 글(과 목소리)에서 정해지는 가짜 소리 — 길이도 글마다 다르다(0.1 ~ 0.3초). */
function fakePcm(seed: string): Int16Array {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const n = 2400 + ((h >>> 0) % 4800);
  const out = new Int16Array(n);
  let x = h >>> 0 || 1;
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    out[i] = ((x >>> 0) % 20000) - 10000 || 1;
  }
  return out;
}

/** 원고 → 차례표 · 조각 소리(가짜). `override` 로 조각 하나의 소리를 바꾼다(다시 녹음). */
function assemble(
  source: VariantSource,
  override: Record<string, Int16Array> = {},
) {
  const { steps, requests } = buildSpeechRequests(source, {}, "중2");
  const pcm = new Map(
    requests.map((r) => [
      r.clip.clipId,
      override[r.clip.clipId] ??
        fakePcm(`${r.request.input}|${r.request.voice}|${r.request.speed}`),
    ]),
  );
  const pcmOf = (id: string) => pcm.get(id)!;
  const timeline = placeTimeline(steps, (id) => pcmOf(id).length);
  return { steps, requests, timeline, pcmOf };
}

const stepNames = (steps: PlanStep[]) =>
  steps.map((s) =>
    s.kind === "clip"
      ? s.clipId
      : s.kind === "silence"
        ? `쉼 ${s.ms}`
        : "신호음",
  );

const WORDS = [
  "hello",
  "today",
  "first",
  "second",
  "thanks",
  "see",
  "are",
  "you",
  "ready",
  "look",
  "i",
];
const LIST: WordList = {
  formToLemma: new Map(WORDS.map((w) => [w, w])),
  lemmaRank: new Map(WORDS.map((w, i) => [w, i + 1])),
};

/* ───────────── F8 — 신호음 (M3 · M4) ───────────── */

describe("시작 신호음 — 합성 요청과 음원", () => {
  it("합성 요청의 차례표 첫 단계가 신호음 · 그 뒤 쉼 · 처음 안내 (M3)", () => {
    const { steps, requests } = buildSpeechRequests(makeSource(), {}, "중2");
    expect(steps[0]).toEqual({ kind: "signal", samples: START_CHIME_SAMPLES });
    expect(steps[1]).toEqual({ kind: "silence", ms: START_CHIME.gapAfterMs });
    expect(START_SIGNAL.samples).toBe(START_CHIME_SAMPLES);
    expect(requests[0].clip.clipId).toBe("intro");
  });
  it("세트 음원의 맨 앞은 차임 그대로 · 처음 안내는 신호음 + 쉼 뒤 (M4)", () => {
    const { timeline, pcmOf } = assemble(makeSource());
    const chime = startChimePcm();
    const audio = mixSetAudio(timeline, pcmOf, chime);
    expect(audio.length).toBe(timeline.totalSamples);
    expect([...audio.subarray(0, chime.length)]).toEqual([...chime]);
    expect(chime.some((v) => Math.abs(v) > 1000)).toBe(true);
    const intro = timeline.clips[0];
    expect(intro.clipId).toBe("intro");
    expect(intro.startSample).toBe(
      START_CHIME_SAMPLES + Math.round(START_CHIME.gapAfterMs * SAMPLES_PER_MS),
    );
    expect([...audio.subarray(intro.startSample, intro.endSample)]).toEqual([
      ...pcmOf("intro"),
    ]);
    expect(() => mixSetAudio(timeline, pcmOf, chime.subarray(1))).toThrow();
  });
});

/* ───────────── F8 — 한 담화 두 문항의 쉼 (M6 · M7) ───────────── */

describe("한 담화 두 문항 — 쉼까지", () => {
  it("담화 → 1초 → 19 발문 → 답 시간 → 20 발문 → 답 시간 → 끝 안내", () => {
    const steps = planSetAudio(makePassageSource());
    const names = stepNames(steps);
    const at = names.indexOf("q19-l1");
    const gap = `쉼 ${ORIGINAL_TIMING.answerGapMs}`;
    expect(names.slice(at + 1, at + 7)).toEqual([
      `쉼 ${ORIGINAL_TIMING.promptToDialogueMs}`,
      "q19-prompt",
      gap,
      "q20-prompt",
      gap,
      "outro",
    ]);
  });
  it("답 시간은 문항마다 하나 — 스무 번", () => {
    for (const source of [makeSource(), makePassageSource()]) {
      const gaps = planSetAudio(source).filter(
        (s) => s.kind === "silence" && s.ms === ORIGINAL_TIMING.answerGapMs,
      );
      expect(gaps).toHaveLength(20);
    }
  });
});

/* ───────────── F8 — 문항 구간 꼬리 (M11) ───────────── */

describe("itemSpans — 꼬리는 다음 문항 앞에서 자른다", () => {
  const clip = (
    clipId: string,
    role: ClipStep["role"],
    itemNumber: number,
    startMs: number,
    endMs: number,
  ) => ({
    kind: "clip" as const,
    clipId,
    role,
    text: "x",
    narrator: role !== "line",
    itemNumber,
    lineIndex: role === "line" ? 0 : undefined,
    startSample: startMs * SAMPLES_PER_MS,
    endSample: endMs * SAMPLES_PER_MS,
  });
  it("다음 문항이 꼬리 안에서 시작하면 거기서 끊고, 멀면 꼬리만큼", () => {
    const timeline: Timeline = {
      signals: [],
      clips: [
        clip("q1-prompt", "prompt", 1, 0, 1000),
        clip("q1-l0", "line", 1, 1500, 3000),
        clip("q2-prompt", "prompt", 2, 3200, 4000),
        clip("q2-l0", "line", 2, 4500, 6000),
      ],
      totalSamples: 20_000 * SAMPLES_PER_MS,
    };
    const spans = itemSpans(timeline);
    expect(spans[0].endMs).toBe(3200);
    expect(spans[1].endMs).toBe(6000 + ORIGINAL_TIMING.itemTailMs);
  });
});

/* ───────────── F8 — 값 상한 · 캐시 열쇠 · 다시 녹음 수 (M12 · M13 · M14 · M20) ───────────── */

describe("cost-report 상한 — checkCap (M12)", () => {
  it("넘으면 over · 같으면 안 · 없으면 판정 안 함 · 숫자가 아니면 거절", () => {
    expect(checkCap(2.5, "2")).toEqual({ cap: 2, over: true });
    expect(checkCap(2, "2")).toEqual({ cap: 2, over: false });
    expect(checkCap(1, "2")).toEqual({ cap: 2, over: false });
    expect(checkCap(100, null)).toBeNull();
    expect(() => checkCap(1, "abc")).toThrow();
    expect(() => checkCap(1, "0")).toThrow();
  });
});

describe("조각 캐시 열쇠 — speechCacheKey (M13 · M14)", () => {
  const base: SpeechRequest = {
    model: "gpt-4o-mini-tts",
    voice: "cedar",
    input: "Hello, item 3.",
    instructions: "Speak clearly.",
    speed: 1,
  };
  it("같은 요청 · 같은 녹음 번호면 같다", () => {
    expect(speechCacheKey({ ...base })).toBe(speechCacheKey(base, 0));
  });
  it("녹음 번호 · 빠르기 · 지시문 · 목소리 · 글 · 모델이 다르면 다르다", () => {
    const keys = [
      speechCacheKey(base, 0),
      speechCacheKey(base, 1),
      speechCacheKey(base, 2),
      speechCacheKey({ ...base, speed: 0.9 }),
      speechCacheKey({ ...base, instructions: "Speak slowly." }),
      speechCacheKey({ ...base, voice: "marin" }),
      speechCacheKey({ ...base, input: "Hello, item 4." }),
      speechCacheKey({ ...base, model: "tts-1" }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("qa-clips --max-takes (M20 · F7)", () => {
  it("기본 4 · 0 ~ 4 의 정수만", () => {
    expect(parseMaxTakes(null)).toBe(4);
    expect(parseMaxTakes("0")).toBe(0);
    expect(parseMaxTakes("2")).toBe(2);
    for (const bad of ["5", "100", "-1", "2.5", "", "abc", "1e1"])
      expect(() => parseMaxTakes(bad)).toThrow();
  });
});

/* ───────────── F1 · 3번 — 전사 열쇠는 소리로 · 고친 문항만 다시 ───────────── */

describe("전사 단위 · 열쇠 (F1)", () => {
  it("단위 소리 = 세트 음원의 같은 자리(표본까지)", () => {
    const source = makePassageSource();
    const { timeline, pcmOf } = assemble(source);
    const audio = mixSetAudio(timeline, pcmOf, startChimePcm());
    const units = transcriptUnits(source, timeline);
    for (const unit of units)
      expect([...unitPcm(unit, timeline, pcmOf)]).toEqual([
        ...audio.subarray(unit.startSample, unit.endSample),
      ]);
  });
  it("한 문장을 고치면 그 문항의 대화 열쇠만 바뀐다 — 뒤 문항들이 밀려도", () => {
    const keys = (
      source: VariantSource,
      override?: Record<string, Int16Array>,
    ) => {
      const { timeline, pcmOf } = assemble(source, override);
      return new Map(
        transcriptUnits(source, timeline).map((u) => [
          u.label,
          transcriptKey(
            unitPcm(u, timeline, pcmOf),
            "gpt-4o-transcribe",
            u.language,
          ),
        ]),
      );
    };
    const source = makeSource();
    const before = keys(source);
    const edited = JSON.parse(JSON.stringify(source));
    edited.items[4].lines[1].en =
      "Thanks a lot. See you tomorrow morning, then.";
    const after = keys(variantSourceSchema.parse(edited));
    const changed = [...before.keys()].filter(
      (label) => before.get(label) !== after.get(label),
    );
    expect(changed).toEqual(["q05-dialogue"]);
    // 뒤 문항이 실제로 밀렸는지(자리와 무관함을 보인다).
    const shift =
      assemble(variantSourceSchema.parse(edited)).timeline.totalSamples -
      assemble(source).timeline.totalSamples;
    expect(shift).not.toBe(0);
    // 다시 녹음(같은 글 · 다른 소리)도 그 문항만.
    const retaken = keys(source, { "q7-l0": fakePcm("다른 녹음") });
    expect(
      [...before.keys()].filter(
        (label) => before.get(label) !== retaken.get(label),
      ),
    ).toEqual(["q07-dialogue"]);
  });
  it("열쇠는 모델 · 언어 · 알려 준 글마다 다르다", () => {
    const pcm = fakePcm("x");
    const keys = [
      transcriptKey(pcm, "gpt-4o-transcribe", "en"),
      transcriptKey(pcm, "gpt-4o-mini-transcribe", "en"),
      transcriptKey(pcm, "gpt-4o-transcribe", "ko"),
      transcriptKey(
        pcm,
        "gpt-4o-transcribe",
        "en",
        "Names in this dialogue: Yujin.",
      ),
      transcriptKey(pcm.subarray(1), "gpt-4o-transcribe", "en"),
    ];
    expect(new Set(keys).size).toBe(keys.length);
    expect(transcriptKey(new Int16Array(pcm), "gpt-4o-transcribe", "en")).toBe(
      keys[0],
    );
  });
  const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
  it.skipIf(!hasFfmpeg)(
    "보낼 MP3 는 같은 소리면 같은 바이트 · 판 꼬리표 없음",
    () => {
      const pcm = fakePcm("mp3");
      const a = pcmToMp3(pcm);
      const b = pcmToMp3(new Int16Array(pcm));
      expect(a.equals(b)).toBe(true);
      expect(a.includes(Buffer.from("Lavf"))).toBe(false);
    },
  );
});

describe("옮김 도구 — 같은 소리 맞대기", () => {
  it("밀린 같은 소리는 상관 ≈ 1 · 다른 소리는 낮다", () => {
    const a = fakePcm("one");
    const shifted = new Int16Array(a.length + 120);
    shifted.set(a, 120);
    const same = bestCorrelation(a, shifted);
    expect(same.correlation).toBeGreaterThan(0.99);
    expect(same.lag).toBe(120);
    expect(bestCorrelation(a, fakePcm("two")).correlation).toBeLessThan(0.3);
  });
});

/* ───────────── F4 · M19 — 담화 뒤 문항의 발문도 견준다 ───────────── */

describe("compareItems — 한 담화 두 문항", () => {
  it("20번은 대화 없이 발문만 견준다 · 틀리게 읽힌 20 발문이 잡힌다", () => {
    const source = makePassageSource();
    const { timeline, requests } = assemble(source);
    const units = transcriptUnits(source, timeline);
    const text = new Map(requests.map((r) => [r.clip.clipId, r.request.input]));
    const rows = compareItems({
      source,
      units,
      primary: (unit) =>
        unit.kind === "dialogue"
          ? source.items[unit.itemNumber - 1].lines.map((l) => l.en).join(" ")
          : unit.clipId === "q20-prompt"
            ? "이십 번. 고르시오."
            : text.get(unit.clipId!)!,
      fallback: () => null,
      promptReference: (clipId) => text.get(clipId)!,
      list: LIST,
    });
    expect(rows).toHaveLength(20);
    expect(rows[19].dialogue).toBeNull();
    expect(rows[19].sharedWith).toBe(19);
    expect(rows[19].prompts.map((p) => p.label)).toEqual(["q20-prompt"]);
    expect(rows[19].prompts[0].cer).toBeGreaterThan(0.1);
    expect(rows[18].dialogue?.wer).toBe(0);
    expect(rows[18].prompts.map((p) => p.label).sort()).toEqual([
      "q19-group",
      "q19-prompt",
    ]);
    const summary = summarize(rows);
    expect(summary.setWer).toBe(0);
    expect(summary.promptsCompared).toBe(
      units.filter((u) => u.kind === "prompt").length,
    );
  });
});

/* ───────────── B1 — 예산 문 ───────────── */

describe("값 셈 — 옮김 사본은 값 0", () => {
  it("옮김이 만든 사본(migratedFrom)이 있어도 회차의 전사 값은 옮기기 전과 같다", () => {
    const root = mkdtempSync(path.join(tmpdir(), "variants-cost-"));
    try {
      const originals: [string, string, Record<string, unknown>][] = [
        [
          "low/transcripts",
          "q01-dialogue-aaaaaaaaaaaaaaaaaaaaaaaa.json",
          {
            model: "gpt-4o-transcribe",
            language: "en",
            seconds: 24.78,
            text: "Hello there.",
          },
        ],
        [
          "low/transcripts",
          "q01-prompt-bbbbbbbbbbbbbbbbbbbbbbbb.json",
          {
            model: "gpt-4o-transcribe",
            language: "ko",
            text: "알맞은 것을 고르시오.",
          },
        ],
        [
          "mid/clip-transcripts",
          "q2-l0-t0-cccccccccccccccccccccccc.json",
          {
            model: "gpt-4o-mini-transcribe",
            language: "en",
            seconds: 3.1,
            text: "See you.",
          },
        ],
      ];
      for (const [folder, name, record] of originals) {
        mkdirSync(path.join(root, folder), { recursive: true });
        writeFileSync(path.join(root, folder, name), JSON.stringify(record));
      }
      const before = transcribeSpend(REF, root);
      expect(before.calls).toBe(3);
      expect(before.usd).toBeGreaterThan(0);
      // 옮김 도구가 쓰는 그대로 새 이름의 사본을 둔다(옛 파일은 남는다).
      originals.forEach(([folder, name, record], index) =>
        writeFileSync(
          path.join(
            root,
            folder,
            `copy-${index}-dddddddddddddddddddddddd.json`,
          ),
          migratedCopyJson(record as never, name),
        ),
      );
      const after = transcribeSpend(REF, root);
      expect(after.usd).toBe(before.usd);
      expect(after.calls).toBe(before.calls);
      expect(after.minutes).toBe(before.minutes);
      expect(after.migratedCopies).toBe(3);
      // 옛 파일을 지우면 사본이 그 값을 센다(2S3) — 든 값이 사라지지 않는다.
      for (const [folder, name] of originals)
        rmSync(path.join(root, folder, name));
      const orphaned = transcribeSpend(REF, root);
      expect(orphaned.usd).toBeCloseTo(before.usd, 10);
      expect(orphaned.calls).toBe(before.calls);
      expect(orphaned.migratedCopies).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("예산 문", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "budget-test-"));
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });
  it("budget.json — 없으면 기본(전체 50 · 회차 2.0) · 숫자가 아니면 거절", () => {
    expect(parseBudget(null)).toEqual({ roundCapUsd: 2.0, totalCapUsd: 50 });
    expect(DEFAULT_BUDGET).toEqual({ roundCapUsd: 2.0, totalCapUsd: 50 });
    expect(parseBudget('{"roundCapUsd": 3, "note": "x"}')).toEqual({
      roundCapUsd: 3,
      totalCapUsd: 50,
    });
    expect(() => parseBudget('{"totalCapUsd": "50"}')).toThrow();
    expect(() => parseBudget('{"roundCapUsd": 0}')).toThrow();
  });
  it("회차 든 값 + 계획 · 전체 든 값 + 계획을 각각 견준다 · 계획 0 은 막지 않는다", () => {
    const caps = { roundCapUsd: 2, totalCapUsd: 50 };
    expect(
      budgetVerdict({ roundSpentUsd: 1, totalSpentUsd: 10, planUsd: 0.9, caps })
        .over,
    ).toEqual([]);
    expect(
      budgetVerdict({ roundSpentUsd: 1, totalSpentUsd: 10, planUsd: 1.1, caps })
        .over,
    ).toHaveLength(1);
    expect(
      budgetVerdict({
        roundSpentUsd: 0,
        totalSpentUsd: 49.9,
        planUsd: 0.2,
        caps,
      }).over,
    ).toHaveLength(1);
    expect(
      budgetVerdict({
        roundSpentUsd: 1.9,
        totalSpentUsd: 49.9,
        planUsd: 0.2,
        caps,
      }).over,
    ).toHaveLength(2);
    expect(
      budgetVerdict({ roundSpentUsd: 5, totalSpentUsd: 60, planUsd: 0, caps })
        .over,
    ).toEqual([]);
  });
  it("--yes 로 넘으면 사기 전에 던진다 · 계획만이면 찍기만 · --over-cap-ok 까닭은 장부에", () => {
    const overridesFile = path.join(dir, "overrides.jsonl");
    const gate = (argv: string[], yes: boolean, planUsd = 1.5) =>
      budgetGate({
        ref: REF,
        command: "시험",
        planUsd,
        yes,
        argv,
        spent: { roundUsd: 1, totalUsd: 10 },
        budget: DEFAULT_BUDGET,
        overridesFile,
      });
    expect(() => gate([], true, 0.5)).not.toThrow();
    expect(() => gate([], true)).toThrow(/예산 문/);
    expect(() => gate([], false)).not.toThrow();
    expect(() => gate(["--round-cap", "3"], true)).not.toThrow();
    expect(() => gate(["--over-cap-ok"], true)).toThrow();
    expect(() =>
      gate(["--over-cap-ok", "리드 승인 — 시험"], true),
    ).not.toThrow();
    const lines = readFileSync(overridesFile, "utf8").trim().split("\n");
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({
      reason: "리드 승인 — 시험",
      round: "중2 2026-1",
    });
  });
});

/* ───────────── 2F3 · 2F4 · 2S2 — 예산 문의 구멍 · 문을 부르는 줄 ───────────── */

describe("예산 문 — 셀 수 없는 값 · 빈 까닭 · 문항 전사 계획(2F3)", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());
  const caps = { roundCapUsd: 2, totalCapUsd: 50 };
  it("든 값 · 계획 · 상한이 NaN · 무한 · 음수면 계획과 상관없이 «넘음»", () => {
    for (const bad of [Number.NaN, Infinity, -0.5]) {
      const verdict = (over: Partial<Parameters<typeof budgetVerdict>[0]>) =>
        budgetVerdict({
          roundSpentUsd: 0,
          totalSpentUsd: 0,
          planUsd: 0.1,
          caps,
          ...over,
        }).over.some((line) => line.startsWith("셀 수 없는 값"));
      expect(verdict({ roundSpentUsd: bad })).toBe(true);
      expect(verdict({ totalSpentUsd: bad, planUsd: 0 })).toBe(true);
      expect(verdict({ planUsd: bad })).toBe(true);
      expect(verdict({ caps: { ...caps, roundCapUsd: bad } })).toBe(true);
      expect(verdict({ caps: { ...caps, totalCapUsd: bad } })).toBe(true);
    }
    expect(() =>
      budgetGate({
        ref: REF,
        command: "시험",
        planUsd: 0.1,
        yes: true,
        argv: [],
        spent: { roundUsd: Number.NaN, totalUsd: 0 },
        budget: DEFAULT_BUDGET,
      }),
    ).toThrow(/셀 수 없는 값/);
  });
  it("사는 도중의 문 — 회차는 부를 때마다 · 전체는 30초마다 · 닿으면 닫힘 · 덮으면 열림(2S1)", () => {
    let round = 1.9;
    let total = 10;
    let clock = 0;
    let totalReads = 0;
    const guard = spendingGuard({
      ref: REF,
      argv: [],
      budget: DEFAULT_BUDGET,
      roundSpent: () => round,
      totalSpent: () => {
        totalReads++;
        return total;
      },
      now: () => clock,
    });
    expect(guard()).toEqual({ open: true, why: null });
    round = 2.0; // 회차 상한 2.0 에 닿음
    expect(guard()).toMatchObject({
      open: false,
      why: expect.stringMatching(/회차/),
    });
    round = 1.0;
    total = 50;
    expect(guard().open).toBe(true); // 전체는 30초 안이라 옛 값
    expect(totalReads).toBe(1);
    clock = TOTAL_RECHECK_MS;
    expect(guard()).toMatchObject({
      open: false,
      why: expect.stringMatching(/전체/),
    });
    expect(totalReads).toBe(2);
    round = Number.NaN;
    total = 0;
    clock *= 2;
    expect(guard().open).toBe(false);
    const override = spendingGuard({
      ref: REF,
      argv: ["--over-cap-ok", "리드 승인 — 시험"],
      budget: DEFAULT_BUDGET,
      roundSpent: () => 99,
      totalSpent: () => 99,
    });
    expect(override().open).toBe(true);
  });
  it("--over-cap-ok 의 까닭이 빈칸뿐이면 거절", () => {
    expect(() => overCapReason(["--over-cap-ok", "   "])).toThrow(/까닭/);
    expect(overCapReason(["--over-cap-ok", " 리드 승인 "])).toBe("리드 승인");
    expect(overCapReason([])).toBeNull();
  });
  it("기본 전사를 다 받아 두고 다시 받아 적기만 남아도 계획에 값이 있다", () => {
    const entry = (
      over: Partial<TranscriptPlanEntry> = {},
    ): TranscriptPlanEntry => ({
      dialogue: true,
      seconds: 60,
      primaryCached: true,
      fallbackCached: false,
      fallbackNeeded: () => false,
      ...over,
    });
    expect(transcriptPlan([entry()]).planUsd).toBe(0);
    const onlyFallback = transcriptPlan([
      entry({ fallbackNeeded: () => true }),
      entry({ fallbackNeeded: () => true, fallbackCached: true }),
      entry({ dialogue: false, fallbackNeeded: () => true }),
    ]);
    expect(onlyFallback.fallbackMissing).toBe(1);
    expect(onlyFallback.planUsd).toBeCloseTo(
      FALLBACK_TRANSCRIBE_USD_PER_MINUTE,
      10,
    );
    // 기본 전사가 없는 대화 단위 — 기본 값 + 다시 받아 적기 몫(그 전사로 가리지 않는다).
    const fresh = transcriptPlan([
      entry({
        primaryCached: false,
        fallbackNeeded: () => {
          throw new Error("기본 전사 없이 부르지 않는다");
        },
      }),
    ]);
    expect(FALLBACK_PLAN_SHARE).toBeGreaterThan(0);
    expect(fresh.planUsd).toBeCloseTo(
      OPENAI_TRANSCRIBE_USD_PER_MINUTE +
        FALLBACK_PLAN_SHARE * FALLBACK_TRANSCRIBE_USD_PER_MINUTE,
      10,
    );
  });
});

describe("원본 전사 장부 — 한 번씩 · 다시 사기 전 옛 구매(F3 · 2S2)", () => {
  let dir: string;
  const NAME = "whisper-1.en.words.json";
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "whisper-ledger-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  it("장부에 있는 파일은 한 번만 센다", () => {
    writeFileSync(path.join(dir, NAME), JSON.stringify({ duration: 999 }));
    writeFileSync(
      path.join(dir, WHISPER_LEDGER),
      JSON.stringify([{ at: "x", file: NAME, seconds: 60 }]),
    );
    expect(originalWhisper(REF, dir)).toEqual({ runs: 1, minutes: 1 });
  });
  it("장부 없는 옛 파일 위에 다시 살 때 — 옛 구매를 먼저 장부로 옮겨 값이 빠지지 않는다", () => {
    writeFileSync(
      path.join(dir, "structure.json"),
      JSON.stringify({ durationSeconds: 90 }),
    );
    writeFileSync(path.join(dir, NAME), JSON.stringify({ duration: 120 }));
    expect(originalWhisper(REF, dir)).toEqual({ runs: 1, minutes: 2 });
    const ledger = withLegacyRun(dir, NAME);
    expect(ledger).toMatchObject([{ file: NAME, seconds: 120, legacy: true }]);
    writeFileSync(path.join(dir, WHISPER_LEDGER), JSON.stringify(ledger));
    expect(originalWhisper(REF, dir)).toEqual({ runs: 1, minutes: 2 });
    // 다시 산 뒤 = 옛 줄 + 새 줄.
    writeFileSync(
      path.join(dir, WHISPER_LEDGER),
      JSON.stringify([...ledger, { at: "y", file: NAME, seconds: 120 }]),
    );
    expect(originalWhisper(REF, dir)).toEqual({ runs: 2, minutes: 4 });
    expect(withLegacyRun(dir, NAME)).toHaveLength(2);
    expect(withLegacyRun(dir, "whisper-1.words.json")).toHaveLength(2);
  });
});

/**
 * 값이 드는 명령 넷을 통째로 돌린다 — 데이터 자리를 임시 폴더로 덮고(`LISTENING_VARIANTS_TEST_ROOT`) 키 파일은 두지 않는다.
 * 문이 있으면 «예산 문에서 멈췄습니다»로 끝나고, 문을 부르는 줄이 빠지면 키를 읽다가 «키 파일 없음»으로 끝난다
 * (어느 쪽이든 아무것도 사지 않는다 — 키가 없다). 든 값은 그 자리의 장부 · 캐시에서 센다(배선까지 본다 — N6 · N7).
 */
describe("예산 문 — 명령째로(시험 자리 · 키 파일 없음 — 2F4)", () => {
  const TSX = path.resolve("node_modules/.bin/tsx");
  const SCRIPTS = path.resolve("scripts/listening-practice/variants");
  const STOPPED = /예산 문에서 멈췄습니다/;
  const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
  const source = makeSource();
  const { steps, requests } = buildSpeechRequests(source, {}, "중2");
  let root: string;
  let roundDir: string;
  const cacheDir = () => path.join(roundDir, "_clip-cache");
  const writeJson = (file: string, value: unknown) => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(value));
  };
  const tone = () => {
    const pcm = new Int16Array(24_000);
    for (let i = 2_400; i < pcm.length - 2_400; i++)
      pcm[i] = Math.round(3_000 * Math.sin(i / 7));
    return Buffer.from(pcm.buffer);
  };
  const run = (script: string, args: string[]) =>
    spawnSync(
      TSX,
      [
        path.join(SCRIPTS, script),
        "--grade",
        "중2",
        "--round",
        "2026-1",
        ...args,
      ],
      {
        env: { ...process.env, LISTENING_VARIANTS_TEST_ROOT: root },
        encoding: "utf8",
        timeout: 120_000,
      },
    );
  const budget = (caps: { roundCapUsd: number; totalCapUsd: number }) =>
    writeJson(
      path.join(root, "listening-variants", "_shared", "budget.json"),
      caps,
    );
  const retry = (round: string | null, usd: number) =>
    writeFileSync(
      path.join(root, "listening-variants", "_shared", "retry-ledger.jsonl"),
      `${JSON.stringify({ at: "2026-12-11T00:00:00Z", round, kind: "speech", reason: "시험", usd })}\n`,
    );
  beforeAll(() => {
    // 덮기가 먹지 않으면 진짜 데이터 · 진짜 키로 돌 수 있다 — 그때는 아무 명령도 돌리지 않고 멈춘다.
    const probe = spawnSync(
      TSX,
      [
        "-e",
        `import(${JSON.stringify(path.join(SCRIPTS, "lib/paths.ts"))}).then((m) => { const x = m.DATA_ROOT ? m : m.default; console.log(JSON.stringify([x.DATA_ROOT, x.OPENAI_ENV_FILE, x.ELEVENLABS_ENV_FILE])); })`,
      ],
      {
        env: { ...process.env, LISTENING_VARIANTS_TEST_ROOT: "/덮은-자리" },
        encoding: "utf8",
      },
    );
    expect(JSON.parse(probe.stdout.trim())).toEqual([
      "/덮은-자리",
      "/덮은-자리/keys/openai.env",
      "/덮은-자리/keys/elevenlabs.env",
    ]);
  }, 60_000);
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "variants-gate-"));
    roundDir = path.join(root, "listening-variants", "중2", "2026-1");
    writeJson(path.join(roundDir, "low", "source.json"), source);
    mkdirSync(cacheDir(), { recursive: true });
    for (const { request, take } of requests)
      writeFileSync(speechCachePath(request, cacheDir(), take), tone());
    mkdirSync(path.join(root, "wordlists"), { recursive: true });
    writeFileSync(
      path.join(root, "wordlists", "ngsl-1.2-lemmatized-research.csv"),
      "hello,hellos\n",
    );
    writeFileSync(
      path.join(root, "wordlists", "ngsl-1.2-stats.csv"),
      "lemma,rank\nhello,1\n",
    );
    // 회차 상한 1.0 · 이 회차의 다시 함 장부 1.5 — 든 값을 세면 넘고, 안 세면(0) 계획만으로는 안 넘는다.
    budget({ roundCapUsd: 1, totalCapUsd: 1_000 });
    retry("중2/2026-1", 1.5);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  /** 문항 전사 검사가 읽는 세트 음원 자리(차례표는 캐시의 조각으로 지은 것과 같게). */
  const placeSet = async () => {
    const placed = await placeCachedClips(steps, requests, cacheDir());
    const timeline = placed.timeline!;
    writeJson(path.join(roundDir, "low", "timeline.json"), {
      clips: timelineClipsForFile(timeline),
    });
    writeFileSync(path.join(roundDir, "low", "audio.mp3"), Buffer.from([0]));
    return { timeline, pcmOf: (id: string) => placed.pcmById.get(id)! };
  };

  it("합성 — 회차 든 값(장부)으로 상한을 넘으면 사기 전에 멈춘다", () => {
    const missing = speechCachePath(requests[3].request, cacheDir(), 0);
    rmSync(missing);
    const result = run("synthesize.ts", ["--level", "low", "--yes"]);
    expect(result.stderr).toMatch(STOPPED);
    expect(result.status).toBe(1);
    expect(existsSync(missing)).toBe(false);
    expect(existsSync(path.join(roundDir, "low", "set.json"))).toBe(false);
  }, 120_000);
  it("합성 — 전체 든 값(회차에 안 묶인 장부)으로 넘어도 멈춘다", () => {
    budget({ roundCapUsd: 1_000, totalCapUsd: 1 });
    retry(null, 1.5);
    rmSync(speechCachePath(requests[3].request, cacheDir(), 0));
    const result = run("synthesize.ts", ["--level", "low", "--yes"]);
    expect(result.stderr).toMatch(STOPPED);
    expect(result.stdout).toMatch(/전체 US\$1\.5/);
  }, 120_000);
  it("조각 검사 — 받아 둘 전사가 있으면 문을 지난다", () => {
    const result = run("qa-clips.ts", ["--level", "low", "--yes"]);
    expect(result.stderr).toMatch(STOPPED);
    // 계획에 «아직 모르는 다시 녹음 몫»이 0 이 아니다(N41 — 몫을 0 으로 두면 어림이 늘 모자란다).
    const share = /아직 모르는 다시 녹음 몫 ≈ US\$([0-9.]+)/.exec(
      result.stdout,
    );
    expect(Number(share?.[1])).toBeGreaterThan(0);
    expect(
      existsSync(path.join(roundDir, "low", "clip-transcripts")) &&
        readdirSync(path.join(roundDir, "low", "clip-transcripts")).length,
    ).toBeFalsy();
  }, 120_000);
  it("문항 전사 검사 — 받아 둔 전사가 없으면 문을 지난다", async () => {
    await placeSet();
    const result = run("check-transcripts.ts", ["--level", "low", "--yes"]);
    expect(result.stderr).toMatch(STOPPED);
  }, 120_000);
  it("문항 전사 검사 — 기본 전사를 다 받아 두고 다시 받아 적기만 남아도 문을 지난다(2F3 a)", async () => {
    const { timeline, pcmOf } = await placeSet();
    const dir = path.join(roundDir, "low", "transcripts");
    mkdirSync(dir, { recursive: true });
    const units = transcriptUnits(source, timeline);
    for (const unit of units) {
      const pcm = unitPcm(unit, timeline, pcmOf);
      const key = transcriptKey(pcm, OPENAI_TRANSCRIBE_MODEL, unit.language);
      // 대화는 첫 말만 적고 멈춘 전사(다시 받아 적을 것) · 발문은 아무 글.
      writeFileSync(
        path.join(
          dir,
          transcriptFileName(unit.label, OPENAI_TRANSCRIBE_MODEL, key),
        ),
        JSON.stringify({
          text: unit.kind === "dialogue" ? "Hello." : "고르시오.",
        }),
      );
    }
    const result = run("check-transcripts.ts", ["--level", "low", "--yes"]);
    expect(result.stdout).toMatch(/받아 둔 것 없는 0개/);
    expect(result.stdout).toMatch(/다시 받아 적을 것 [1-9]/);
    expect(result.stderr).toMatch(STOPPED);
  }, 120_000);
  describe.skipIf(!hasFfmpeg)("원본 재기 --whisper", () => {
    const originalAudio = () =>
      path.join(root, "listening-originals", "중2", "2026-1", "audio.mp3");
    const structureDir = () => path.join(roundDir, "_original-structure");
    beforeEach(() => {
      mkdirSync(path.dirname(originalAudio()), { recursive: true });
      const made = spawnSync("ffmpeg", [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=24000:cl=mono",
        "-t",
        "3",
        originalAudio(),
      ]);
      expect(made.status).toBe(0);
    });
    it("살 것이 있으면 문을 지난다", () => {
      const result = run("measure-original.ts", ["--whisper", "--yes"]);
      expect(result.stderr).toMatch(STOPPED);
    }, 120_000);
    it("받아 둔 전사가 있으면 사지 않는다(--force 없이)", () => {
      budget({ roundCapUsd: 1_000, totalCapUsd: 1_000 });
      writeJson(path.join(structureDir(), "whisper-1.en.words.json"), {
        duration: 3,
      });
      const result = run("measure-original.ts", ["--whisper", "--yes"]);
      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(/받아 둔 것이 있어 사지 않습니다/);
    }, 120_000);
    it("장부 없는 옛 전사 위의 --force — 키를 읽기 전에 옛 구매를 장부로 옮긴다", () => {
      budget({ roundCapUsd: 1_000, totalCapUsd: 1_000 });
      writeJson(path.join(structureDir(), "whisper-1.en.words.json"), {
        duration: 3,
      });
      const result = run("measure-original.ts", [
        "--whisper",
        "--force",
        "--yes",
      ]);
      // 키 파일이 없으니 사지 못하고 끝난다 — 그 전에 옛 줄이 장부에 있어야 한다.
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(/openai\.env/);
      expect(
        JSON.parse(
          readFileSync(path.join(structureDir(), WHISPER_LEDGER), "utf8"),
        ),
      ).toMatchObject([
        { file: "whisper-1.en.words.json", seconds: 3, legacy: true },
      ]);
    }, 120_000);
  });
});

/* ───────────── F5 · F2 · S5 — 인자 ───────────── */

describe("인자 — 겹침 · 빈 값 · 학년 · 시범 회차", () => {
  it("같은 인자가 두 번이면 · 값이 없거나 다른 인자면 거절", () => {
    expect(argValue("--level", ["--level", "low"])).toBe("low");
    expect(argValue("--level", [])).toBeNull();
    expect(() =>
      argValue("--level", ["--level", "low", "--level", "mid"]),
    ).toThrow();
    expect(() => argValue("--level", ["--level"])).toThrow();
    expect(() => argValue("--level", ["--level", "--yes"])).toThrow();
  });
  it("학년은 NFC 로 맞추고 목록 밖(toString 같은 이름)은 거절", () => {
    expect(parseRoundRef("중2".normalize("NFD"), "2026-1").grade).toBe("중2");
    expect(() => parseRoundRef("toString", "2026-1")).toThrow();
    expect(() => parseRoundRef("constructor", "2026-1")).toThrow();
  });
  it("시범 회차는 --pilot 과 같이만", () => {
    expect(() => guardPilotRound(PILOT_ROUND, ["node", "x"])).toThrow();
    expect(() =>
      guardPilotRound(PILOT_ROUND, ["node", "x", "--pilot"]),
    ).not.toThrow();
    expect(() => guardPilotRound(REF, ["node", "x"])).not.toThrow();
  });
});

/* ───────────── 5번 — 숫자 표기 · 이름 표기 ───────────── */

describe("숫자 표기는 견주기 전에 한 꼴로", () => {
  it("퍼센트 · 백 · 천 · 서수", () => {
    expect(werTokens("It was 20% off.")).toEqual([
      "it",
      "was",
      "20",
      "percent",
      "off",
    ]);
    expect(werTokens("twenty per cent")).toEqual(["20", "percent"]);
    expect(werTokens("three hundred dollars")).toEqual(werTokens("$300"));
    expect(werTokens("a hundred and twenty")).toEqual(["120"]);
    expect(werTokens("two thousand twenty six")).toEqual(["2026"]);
    expect(werTokens("the twenty-first")).toEqual(werTokens("the 21st"));
    // 곱하는 말 없이 이어진 수(시각)는 합치지 않는다.
    expect(werTokens("two twenty")).toEqual(["2", "20"]);
    expect(
      lineErrors(["It costs three hundred dollars."], "It costs $300.")
        .criticalMisses,
    ).toEqual([]);
  });
  it("한국어 번호 — 한자 수 · 番 · 本 · 아라비아 숫자", () => {
    for (const heard of [
      "20番. 고르시오.",
      "20本。고르시오.",
      "二十번. 고르시오.",
      "이십 번 고르시오",
    ])
      expect(koreanCer("이십 번. 고르시오.", heard).distance).toBe(0);
    expect(koreanCer("십구 번.", "十九번.").distance).toBe(0);
    expect(koreanCer("십구 번.", "십팔 번.").distance).toBeGreaterThan(0);
  });
});

describe("이름 표기 차이는 흠이 아니라 따로", () => {
  it("뼈대가 같은 로마자 갈래는 같은 이름 · 다른 이름은 다르다", () => {
    for (const [name, heard] of [
      ["yujin", "eugene"],
      ["minjae", "minje"],
      ["jina", "gina"],
      ["haeun", "hyeun"],
      ["gangneung", "gengnong"],
      ["jun", "june"],
      ["ann", "anne"],
    ])
      expect(isNameSpelling(name, heard), `${name}/${heard}`).toBe(true);
    for (const [name, heard] of [
      ["tom", "tim"],
      ["emma", "anna"],
      ["mina", "nina"],
      ["jake", "jack"],
    ])
      expect(isNameSpelling(name, heard), `${name}/${heard}`).toBe(false);
  });
  it("lineErrors — 표기 차이는 spellingVariants 로 · 원고의 다른 이름으로 들리면 criticalMisses 로", () => {
    const spelled = lineErrors(
      ["Yujin, are you ready?"],
      "Eugene, are you ready?",
      ["yujin"],
    );
    expect(spelled.criticalMisses).toEqual([]);
    expect(spelled.spellingVariants).toEqual([
      { name: "yujin", heard: "eugene", kind: "name" },
    ]);
    // 이름 자리의 낱말 하나가 다르면 표기 차이(사람이 듣는다 — 표기 정규화 ②).
    const elsewhere = lineErrors(
      ["Emma, are you ready?"],
      "Anna, are you ready?",
      ["emma"],
    );
    expect(elsewhere.criticalMisses).toEqual([]);
    expect(elsewhere.spellingVariants).toEqual([
      { name: "emma", heard: "anna", kind: "name" },
    ]);
    // 원고에 Anna 가 따로 있으면 다른 사람이다 — 흠.
    const wrong = lineErrors(["Emma, are you ready?"], "Anna, are you ready?", [
      "emma",
      "anna",
    ]);
    expect(wrong.criticalMisses.map((m) => m.ref)).toEqual(["emma"]);
  });
  it("이음말(Hmm · Wow)은 반드시 맞아야 할 이름이 아니다", () => {
    expect(
      criticalNames(["Hmm, Yujin. Look!", "Wow, Minjae!"], LIST).sort(),
    ).toEqual(["minjae", "yujin"]);
  });
  it("clipVerdict — 흠이 이름 하나뿐이면 nameOnly(이름 알려 주기 먼저)", () => {
    const only = clipVerdict({
      kind: "en",
      check: lineErrors(["Emma, are you ready?"], "Anna, are you ready?", [
        "emma",
        "anna",
      ]),
      innerSilenceMs: 0,
    });
    expect(only.defects).toHaveLength(1);
    expect(only.nameOnly).toBe(true);
    const more = clipVerdict({
      kind: "en",
      check: lineErrors(["Emma, are you ready?"], "Anna, are you ready?", [
        "emma",
        "anna",
      ]),
      innerSilenceMs: 5000,
    });
    expect(more.nameOnly).toBe(false);
    // 이름이 빠진 것도 이름 하나뿐인 흠이다(짧은 이름 · 긴 문장 — 짧은 문장은 빠짐도 흠).
    const dropped = clipVerdict({
      kind: "en",
      check: lineErrors(
        ["Ken, are you ready for the trip today?"],
        "Are you ready for the trip today?",
        ["ken"],
      ),
      innerSilenceMs: 0,
    });
    expect(dropped.nameOnly).toBe(true);
  });
});

/* ───────────── 표기 정규화(2026-12-11) — 갈래 1 ~ 4 의 «표지 끝»을 막던 전사기 표기 ───────────── */

describe("표기 정규화 — 수 · 호칭 · 이름 자리 · 감탄사 · 조각 판정 따르기", () => {
  const same = (a: string, b: string) =>
    expect(werTokens(b), `${a} / ${b}`).toEqual(werTokens(a));
  it("④ 수의 표기 — 쉼표에서 끊어 읽기 · 수 둘 · number · dollars · 점 시각 · 낱자리 수", () => {
    same(
      "We have openings at one, two thirty, three, and three thirty.",
      "We have openings at 1, 2:30, 3, and 3:30.",
    );
    expect(werTokens("one, two thirty, three")).toEqual(["1", "2", "30", "3"]);
    same(
      "Essays should be between three hundred and five hundred words long.",
      "Essays should be between 300 and 500 words long.",
    );
    expect(werTokens("three hundred and five hundred")).toEqual([
      "300",
      "and",
      "500",
    ]);
    expect(werTokens("two thousand and twenty")).toEqual(["2020"]);
    same("Number one.", "1.");
    same("Number one.", "#1");
    same("I wrote 50 dollars instead of 15.", "I wrote $50 instead of $15.");
    same(
      "It's twelve dollars. If you add cleaning, it's eighteen.",
      "It's $12. If you add cleaning, it's $18.",
    );
    same("It runs from ten to twelve thirty.", "It runs from 10 to 12.30.");
    same("The 12th, please.", "The twelfth, please.");
    same("It's 4-7-2-1.", "It's 4721.");
    // 바꾸지 않는 것 — 낱말로서의 number · dollars, 한 자리 소수.
    expect(werTokens("the number of people")).toEqual([
      "the",
      "number",
      "of",
      "people",
    ]);
    expect(werTokens("a few dollars")).toEqual(["a", "few", "dollars"]);
    expect(werTokens("2.5 km")).toEqual(["2.5", "km"]);
    // 다른 수는 계속 다르다.
    expect(werTokens("2:13")).not.toEqual(werTokens("two thirty"));
    const check = lineErrors(["It's 4-7-2-1."], "It's 4712.", []);
    expect(check.criticalMisses).toEqual([{ ref: "4721", hyp: "4712" }]);
  });

  it("① 호칭 · ③ 감탄사 · ② 이름 자리의 한 낱말 — 표기 차이(사람이 듣는다) · 옆 낱말은 그대로 센다", () => {
    const title = lineErrors(
      ["Ms. Rivera, could you look at this?"],
      "Miss Rivera, could you look at this?",
      ["ms", "rivera"],
    );
    expect(title.criticalMisses).toEqual([]);
    expect(title.spellingVariants).toEqual([
      { name: "ms", heard: "miss", kind: "title" },
    ]);
    const ha = lineErrors(["Ha, I get that a lot."], "Huh, I get that a lot.", [
      "ha",
    ]);
    expect(ha.criticalMisses).toEqual([]);
    expect(ha.spellingVariants).toEqual([
      { name: "ha", heard: "huh", kind: "interjection" },
    ]);
    const ben = lineErrors(
      ["Ben, where are you going?"],
      "Then where are you going?",
      ["ben"],
    );
    expect(ben.criticalMisses).toEqual([]);
    expect(ben.spellingVariants).toEqual([
      { name: "ben", heard: "then", kind: "name" },
    ]);
    // 이름 자리 하나만 — 옆 낱말의 바뀜은 그대로 바뀜이다.
    const mina = lineErrors(
      ["Mina plays the main character."],
      "Nina plays the name character.",
      ["mina"],
    );
    expect(mina.criticalMisses).toEqual([]);
    expect(mina.spellingVariants.map((v) => v.name)).toEqual(["mina"]);
    expect(mina.substitutions).toBe(1);
    expect(mina.lines[0].substitutions).toEqual([{ ref: "main", hyp: "name" }]);
    // 이름이 두 낱말로 들려도 이름 자리는 한 낱말 — 더해진 낱말은 더함으로 센다.
    const sumi = lineErrors(
      ["Sumi, are you going to the fair?"],
      "Sue me, are you going to the fair?",
      ["sumi"],
    );
    expect(sumi.criticalMisses).toEqual([]);
    expect(sumi.insertions).toBe(1);
    // 표기 차이로 보지 않는 것 — 원고의 다른 이름 · 수 · 빠짐.
    expect(
      lineErrors(["Mina, where is Jun?"], "Jun, where is Jun?", ["mina", "jun"])
        .criticalMisses,
    ).toEqual([{ ref: "mina", hyp: "jun" }]);
    expect(
      lineErrors(["Ken, you look happy."], "You look happy.", ["ken"])
        .criticalMisses,
    ).toEqual([{ ref: "ken", hyp: null }]);
    // «Ha ha» ↔ «Haha» 는 붙여 쓴 한 낱말 — 흠도 표기 차이도 아니다.
    const haha = lineErrors(
      ["Ha ha. No, I found it."],
      "Haha, no, I found it.",
      ["ha"],
    );
    expect(haha.criticalMisses).toEqual([]);
    expect(haha.substitutions + haha.deletions + haha.insertions).toBe(0);
  });

  it("원고에 그대로 있는 낱말 짝은 이름으로 붙이지 않는다 — «free day» ≠ Friday · «am I» ≠ Amy (반례는 계속 잡힌다)", () => {
    const names = ["mia", "friday", "amy"];
    const line = "That's the only free day she has left.";
    const heardRight = lineErrors([line], line, names);
    expect(heardRight.spellingVariants).toEqual([]);
    expect(heardRight.wer).toBe(0);
    expect(
      clipVerdict({ kind: "en", check: heardRight, innerSilenceMs: 0 }).defects,
    ).toEqual([]);
    const amI = lineErrors(["What am I?"], "What am I?", names);
    expect(amI.wer).toBe(0);
    expect(
      clipVerdict({ kind: "en", check: amI, innerSilenceMs: 0 }).defects,
    ).toEqual([]);
    // 원고의 낱말 하나도 이름으로 바꾸지 않는다 — «free» 를 성 «Fry» 로.
    expect(
      lineErrors(["Mr. Fry, the tour is free."], "Mr. Fry, the tour is free.", [
        "mr",
        "fry",
      ]).wer,
    ).toBe(0);
    // 반례 — 전사가 정말 «Friday» 면 다른 낱말이다: 조각 흠 · 문항 전사 feedback 으로 잡힌다.
    const heardFriday = lineErrors(
      [line],
      "That's the only Friday she has left.",
      names,
    );
    expect(heardFriday.spellingVariants).toEqual([]);
    expect(heardFriday.wer).toBeGreaterThan(0);
    expect(
      clipVerdict({ kind: "en", check: heardFriday, innerSilenceMs: 0 }).defects
        .length,
    ).toBeGreaterThan(0);
    expect(itemFeedback([line], heardFriday).length).toBeGreaterThan(0);
    // 이름 쪽은 그대로 — 원고에 없는 짝 «Ji hun» 은 Jihoon 으로 붙인다.
    expect(
      lineErrors(["Jihoon, look!"], "Ji hun, look!", ["jihoon"])
        .spellingVariants,
    ).toEqual([{ name: "jihoon", heard: "ji hun", kind: "name" }]);
  });

  it("⑤ 조각 검사가 이름을 알려 주고 풀었던 문장 — 세트에 쓴 그 녹음일 때만 문항 전사의 이름 놓침을 표기 차이로", () => {
    const inSet = (clipId: string) =>
      ({
        "q3-l0": { take: 1, requestKey: "r-a" },
        "q3-l2": { take: 0, requestKey: "r-b" },
        "q4-l1": { take: 0, requestKey: "r-c" },
      })[clipId];
    const resolved = resolvedNameLines(
      {
        nameSpellingOnly: [
          { clipId: "q3-l0", take: 1, request: "r-a" },
          { clipId: "q3-l2", take: 1, request: "r-b" },
          { clipId: "q4-l1", take: 0, request: "r-old" },
          { clipId: "q5-l0" },
          { clipId: "q3-prompt", take: 0, request: "r-a" },
        ],
      },
      inSet,
    );
    expect([...resolved]).toEqual([[3, new Set([0])]]);
    expect(resolvedNameLines(null, inSet).size).toBe(0);
    // 그 문장의 이름이 빠져도 표기 차이 · 다른 문장 · 수는 그대로 흠.
    const lines = ["Ken, you look happy.", "Ken, it's 4-7-2-1."];
    const check = lineErrors(lines, "You look happy. It's 4712.", ["ken"], {
      resolvedLines: new Set([0]),
    });
    expect(check.spellingVariants).toEqual([
      { name: "ken", heard: "∅", kind: "name" },
    ]);
    expect(check.criticalMisses).toEqual([
      { ref: "ken", hyp: null },
      { ref: "4721", hyp: "4712" },
    ]);
    // compareItems 가 문항마다 넘긴다.
    const source = JSON.parse(JSON.stringify(makePassageSource()));
    source.items[0].lines[0].en = "Mina, are you ready?";
    const { timeline } = assemble(makePassageSource());
    const units = transcriptUnits(makePassageSource(), timeline);
    const rows = (resolvedLines?: (n: number) => ReadonlySet<number>) =>
      compareItems({
        source,
        units,
        primary: (unit) =>
          unit.kind === "dialogue"
            ? source.items[unit.itemNumber - 1].lines
                .map((l: { en: string }) => l.en)
                .join(" ")
                .replace("Mina, ", "")
            : "",
        fallback: () => null,
        promptReference: () => "",
        list: LIST,
        resolvedLines,
      });
    expect(rows()[0].dialogue?.criticalMisses).toEqual([
      { ref: "mina", hyp: null },
    ]);
    const after = rows((n) => (n === 1 ? new Set([0]) : new Set()));
    expect(after[0].dialogue?.criticalMisses).toEqual([]);
    expect(after[0].dialogue?.spellingVariants).toEqual([
      { name: "mina", heard: "∅", kind: "name" },
    ]);
  });

  it("쌓아 둔 되먹임 — 짚은 낱말이 지금 규칙의 낱말이 아니면 옛 규칙의 거짓 경보로 버린다", () => {
    const dollars = "It's twelve dollars. If you add cleaning, it's eighteen.";
    expect(feedbackStillApplies("되풀이 dollars", dollars)).toBe(false);
    expect(feedbackStillApplies("빠짐 number", "Number one.")).toBe(false);
    // 지금도 그 조각의 낱말이면 남긴다 · 낱말을 짚지 않는 까닭도 남긴다.
    expect(feedbackStillApplies("빠짐 want", "I want to go home.")).toBe(true);
    expect(feedbackStillApplies("되풀이 hello", "Hello? Hello?")).toBe(true);
    expect(feedbackStillApplies("덧붙음 3낱말", "Okay.")).toBe(true);
    expect(feedbackStillApplies("되풀이? yes", "Sure.")).toBe(true);
    expect(feedbackStillApplies("다음 말 덧붙음? yes", "Sure.")).toBe(true);
  });
  it("조각 검사 — 세트에 쓴 녹음이 지금 규칙으로도 흠이 없으면 그대로 고른다(앞 녹음이 흠 없게 되어도)", () => {
    const t = (take: number, defects: string[] = [], score = 0) => ({
      take,
      defects,
      score,
    });
    // 세트에 쓴 녹음(1) 앞은 이름 알려 주기 · 다시 녹음 없이 그냥 본다.
    expect(afterTake(0, 1, [t(0)])).toBe("look");
    expect(afterTake(1, 1, [t(0), t(1)])).toBe("stop");
    expect(chooseTake([t(0), t(1, [], 2)], 1, null).take).toBe(1);
    // 세트에 쓴 녹음이 이제 흠이면 앞의 흠 없는 녹음으로 — 새로 사지 않는다.
    expect(afterTake(1, 1, [t(0), t(1, ["멈춤"])])).toBe("stop");
    expect(chooseTake([t(0), t(1, ["멈춤"])], 1, null).take).toBe(0);
    // 흠 없는 녹음이 없으면 예전처럼 — 이름 알려 주기 · 다시 녹음.
    expect(afterTake(1, 1, [t(0, ["x"]), t(1, ["y"])])).toBe("retry");
    expect(afterTake(0, 0, [t(0, ["x"])])).toBe("retry");
    expect(chooseTake([t(0, ["x"], 5), t(1, ["y"], 2)], 1, null).take).toBe(1);
    // 이름을 알려 주면 맞던 녹음이 먼저.
    expect(chooseTake([t(0, ["x"], 1), t(1, ["y"], 5)], 0, 1).take).toBe(1);
    // 세트에 쓴 기록이 없으면(0) 첫 흠 없는 녹음.
    expect(chooseTake([t(0, ["x"]), t(1), t(2)], 0, null).take).toBe(1);
  });
});

/* ───────────── S6 — 묶음 크기 ───────────── */

describe("묶음(발문을 나눠 쓰는 문항) 크기 — groupSize", () => {
  it("같은 발문이 이어져도 묶음은 두 문항(기본)까지만 번호만 읽는다", () => {
    const raw = JSON.parse(JSON.stringify(makeSource()));
    raw.items[14].groupIntroKo =
      "15번과 16번. 대화를 듣고, 알맞은 것을 고르시오.";
    const source = variantSourceSchema.parse(raw);
    const shared = sharedStemNumbers(source);
    expect([...shared].sort((a, b) => a - b)).toEqual([15, 16, 19, 20]);
    const prompt = (n: number) =>
      planSetAudio(source).find(
        (s): s is ClipStep => s.kind === "clip" && s.clipId === `q${n}-prompt`,
      )!.text;
    expect(prompt(16)).toBe("십육 번.");
    expect(prompt(17)).toBe("십칠 번. 대화를 듣고, 알맞은 것을 고르시오.");
  });
  it("묶음 뒤 문항의 발문이 다르거나 · groupSize 가 안내 없는 문항에 있으면 거절", () => {
    const raw = JSON.parse(JSON.stringify(makeSource()));
    raw.items[19].stemKo = "다른 발문을 고르시오.";
    expect(variantSourceSchema.safeParse(raw).success).toBe(false);
    const raw2 = JSON.parse(JSON.stringify(makeSource()));
    raw2.items[5].groupSize = 2;
    expect(variantSourceSchema.safeParse(raw2).success).toBe(false);
    const raw3 = JSON.parse(JSON.stringify(makeSource()));
    raw3.items[17].groupIntroKo =
      "18번부터 20번까지. 대화를 듣고, 알맞은 것을 고르시오.";
    raw3.items[17].groupSize = 3;
    delete raw3.items[18].groupIntroKo;
    const three = variantSourceSchema.parse(raw3);
    expect([...sharedStemNumbers(three)].sort((a, b) => a - b)).toEqual([
      18, 19, 20,
    ]);
  });
});

/* ───────────── 6번 — 원본 세트의 문장 시각으로 속도 ───────────── */

describe("dialogueTimingFromOriginalSet", () => {
  const s = (startMs: number, endMs: number, en: string) => ({
    startMs,
    endMs,
    en,
  });
  const items = [
    {
      number: 1,
      sentences: [
        s(0, 2000, "we will meet at the park"),
        s(2000, 4000, "see you there then"),
        s(4000, 9000, "okay bye"),
      ],
    },
    {
      number: 2,
      sentences: [
        s(10000, 12000, "do you like the new song"),
        s(12500, 14000, "yes it is great"),
        s(14000, 15000, "me too"),
      ],
    },
    // 한 담화 두 문항의 뒤 문항(같은 문장 시각).
    {
      number: 3,
      sentences: [
        s(10000, 12000, "do you like the new song"),
        s(12500, 14000, "yes it is great"),
        s(14000, 15000, "me too"),
      ],
    },
    {
      number: 4,
      sentences: [
        s(20000, 22000, "one two three four"),
        s(22000, 24000, "five six"),
      ],
    },
    { number: 5, sentences: [s(30000, 31000, "hello")] },
  ];
  it("첫 문장 시작 → 마지막 문장 시작 · 마지막 문장 낱말 뺌 · 확인 목록 · 뒤 문항 · 한 문장 뺌", () => {
    const result = dialogueTimingFromOriginalSet(items, {
      issues: [],
      review: [{ number: 4, reason: "sentence_review" }],
    });
    expect(result.used).toEqual([1, 2]);
    // 1번: 6 + 4 낱말 / 4초 · 2번: 6 + 4 낱말 / 4초(마지막 문장 «okay bye» · «me too» 는 뺀다).
    expect(result.words).toBe(20);
    expect(result.seconds).toBe(8);
    expect(result.wpm).toBeCloseTo(150, 6);
    expect(result.excluded.map((e) => e.number)).toEqual([3, 4, 5]);
    expect(result.pauses).toMatchObject({
      turnGapMedianMs: 500,
      turnPairsMeasured: 1,
      turnPairsContiguous: 3,
      turnPairs: 4,
      betweenDialoguesMedianMs: 5000,
    });
  });
  it("issues 에 걸린 문항도 뺀다 · 확인 목록이 없으면 다 쓴다", () => {
    expect(
      dialogueTimingFromOriginalSet(items, { issues: [{ number: 1 }] }).used,
    ).toEqual([2, 4]);
    expect(dialogueTimingFromOriginalSet(items, null).used).toEqual([1, 2, 4]);
  });
});

/* ───────────── 그림 붙이기 ───────────── */

function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  bytes.set(
    [..."IHDR"].map((c) => c.charCodeAt(0)),
    12,
  );
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

/** 그림 짝 — manifest 가 지금 원고의 설명 지문과 다 맞는 경우. */
function paired(source: VariantSource) {
  const briefs = imageBriefs(source);
  return { briefs, manifest: Object.fromEntries(briefs) };
}

describe("그림 붙이기 — 자리 열쇠 → 정식 열쇠", () => {
  const set = () => {
    const source = makeSource();
    const spans = itemSpans(
      placeTimeline(planSetAudio(source), () => 24_000),
      sharedWithMap(source),
    );
    return { source, set: toPracticeSet(source, spans, REF) };
  };
  it("PNG 머리에서 크기를 읽는다 · PNG 가 아니면 null", () => {
    expect(pngSize(pngHeader(640, 360))).toEqual({ width: 640, height: 360 });
    expect(pngSize(new Uint8Array(40))).toBeNull();
    // 머리 표지는 맞아도 첫 덩이가 IHDR 이 아니면 크기를 읽지 않는다(N37).
    const notHeader = pngHeader(640, 360);
    notHeader.set(
      [..."IDAT"].map((c) => c.charCodeAt(0)),
      12,
    );
    expect(pngSize(notHeader)).toBeNull();
  });
  it("다 있으면 정식 열쇠 · 실제 크기로 · 두 번 돌려도 같다", () => {
    const { set: original } = set();
    const first = attachImages(
      original,
      REF,
      "low",
      () => ({ width: 320, height: 300 }),
      paired(makeSource()),
    );
    expect(first.missing).toEqual([]);
    expect(first.slots).toBe(5);
    expect(first.changed).toBe(5);
    const choice = first.set.items[0].choices[2];
    expect(choice.kind === "image" && choice.image.key).toBe(
      "listening-variant/middle2/2026-1/low/q01-c3.png",
    );
    expect(choice.kind === "image" && choice.image.width).toBe(320);
    expect(variantImageKey(REF, "high", 15, "stem")).toBe(
      "listening-variant/middle2/2026-1/high/q15-stem.png",
    );
    expect(listeningPracticeSetSchema.parse(first.set)).toEqual(first.set);
    const again = attachImages(
      first.set,
      REF,
      "low",
      () => ({ width: 320, height: 300 }),
      paired(makeSource()),
    );
    expect(again.changed).toBe(0);
    expect(again.set).toEqual(first.set);
    // 원래 세트는 건드리지 않는다.
    const before = original.items[0].choices[0];
    expect(before.kind === "image" && before.image.key).toBe(
      "pending/test/q01-c1.png",
    );
  });
  it("하나라도 없으면 하나도 안 바꾼다(빈 그림 수만)", () => {
    const { set: original } = set();
    const result = attachImages(
      original,
      REF,
      "low",
      (name) => (name === "q01-c4.png" ? null : { width: 300, height: 300 }),
      paired(makeSource()),
    );
    expect(result.missing).toEqual(["q01-c4.png"]);
    expect(result.changed).toBe(0);
    expect(result.set).toBe(original);
  });
  it("빈 그림 목록 — 열쇠 · 파일 자리 · 크기 · alt · 그림 설명 · 문맥", () => {
    const { source } = set();
    const list = pendingImages(
      source,
      REF,
      "low",
      "/data/images",
      (name) => name === "q01-c2.png",
      paired(source).manifest,
    );
    expect(list.map((e) => e.slot)).toEqual(["c1", "c3", "c4", "c5"]);
    expect(list[0]).toMatchObject({
      set: "중2 2026-1 low",
      item: 1,
      key: "listening-variant/middle2/2026-1/low/q01-c1.png",
      pendingKey: "pending/test/q01-c1.png",
      file: "/data/images/q01-c1.png",
      width: 300,
      height: 300,
      alt: "그림 1",
      brief: "A simple flat illustration for a test. No text.",
      contrast: "그림마다 하나씩 다르다.",
    });
    expect(list[0].context).toContain("1번 보기 1");
    expect(list[0].briefSha256).toBe(imageBriefs(source).get("q01-c1.png"));
    expect(list[0].status).toBe("missing");
  });
  it("그림 짝 — 보기 둘의 차례를 바꾸면 붙지 않고 목록에 다시 나온다", () => {
    const before = makeSource();
    const manifest = paired(before).manifest; // 그릴 때의 설명 지문
    const swapped = JSON.parse(JSON.stringify(before));
    const [c1, c2] = swapped.items[0].choices;
    swapped.items[0].choices[0] = c2;
    swapped.items[0].choices[1] = c1;
    const source = variantSourceSchema.parse(swapped);
    const spans = itemSpans(
      placeTimeline(planSetAudio(source), () => 24_000),
      sharedWithMap(source),
    );
    const built = toPracticeSet(source, spans, REF);
    const size = () => ({ width: 300, height: 300 });
    const result = attachImages(built, REF, "low", size, {
      briefs: imageBriefs(source),
      manifest,
    });
    expect(result.mismatched).toEqual(["q01-c1.png", "q01-c2.png"]);
    expect(result.changed).toBe(0);
    expect(result.set).toBe(built);
    const list = pendingImages(source, REF, "low", "/d", () => true, manifest);
    expect(list.map((e) => [e.slot, e.status])).toEqual([
      ["c1", "brief_changed"],
      ["c2", "brief_changed"],
    ]);
  });
  it("그림 짝 — manifest 에 적히지 않은 그림은 붙지 않는다", () => {
    const { set: original, source } = set();
    const { briefs, manifest } = paired(source);
    delete manifest["q01-c3.png"];
    const result = attachImages(
      original,
      REF,
      "low",
      () => ({ width: 300, height: 300 }),
      { briefs, manifest },
    );
    expect(result.mismatched).toEqual(["q01-c3.png"]);
    expect(result.changed).toBe(0);
    const list = pendingImages(source, REF, "low", "/d", () => true, manifest);
    expect(list.map((e) => e.status)).toEqual(["unrecorded"]);
  });
  it("명령째로 — 목록 → record-image --from → attach-images 가 붙인다 · 짝이 없으면 안 붙인다(시험 자리)", () => {
    const TSX = path.resolve("node_modules/.bin/tsx");
    const dirOf = path.resolve("scripts/listening-practice/variants");
    const root = mkdtempSync(path.join(tmpdir(), "variants-images-"));
    try {
      const run = (script: string, ...args: string[]) =>
        spawnSync(TSX, [path.join(dirOf, script), ...args], {
          env: { ...process.env, LISTENING_VARIANTS_TEST_ROOT: root },
          encoding: "utf8",
          timeout: 120_000,
        });
      const R = ["--grade", "중2", "--round", "2026-1", "--level", "low"];
      const { source, set: built } = set();
      const low = path.join(root, "listening-variants", "중2", "2026-1", "low");
      mkdirSync(path.join(low, "images"), { recursive: true });
      writeFileSync(path.join(low, "source.json"), JSON.stringify(source));
      writeFileSync(path.join(low, "set.json"), JSON.stringify(built));
      const list = path.join(root, "목록.json");
      expect(
        run(
          "attach-images.ts",
          "--list-pending",
          "--json",
          ...R.slice(0, 4),
          "--out",
          list,
        ).status,
      ).toBe(0);
      const pending = JSON.parse(readFileSync(list, "utf8")) as {
        file: string;
        status: string;
      }[];
      expect(pending).toHaveLength(5);
      expect(new Set(pending.map((e) => e.status))).toEqual(
        new Set(["missing"]),
      );
      // 그림이 왔다 — 파일만 두고 적지 않으면 붙지 않는다.
      for (const entry of pending)
        writeFileSync(entry.file, pngHeader(320, 300));
      const unpaired = run("attach-images.ts", ...R);
      expect(unpaired.stdout).toMatch(/그림이 원고와 어긋남 5/);
      expect(readFileSync(path.join(low, "set.json"), "utf8")).toBe(
        JSON.stringify(built),
      );
      // 맡길 때의 목록으로 적으면 붙는다.
      const recorded = run("record-image.ts", "--from", list);
      expect(recorded.stdout).toMatch(/적은 그림 5장/);
      expect(
        Object.keys(
          JSON.parse(
            readFileSync(path.join(low, "images", "manifest.json"), "utf8"),
          ),
        ),
      ).toHaveLength(5);
      const attached = run("attach-images.ts", ...R);
      expect(attached.stdout).toMatch(/정식 열쇠로 붙였습니다/);
      const after = JSON.parse(
        readFileSync(path.join(low, "set.json"), "utf8"),
      );
      expect(after.items[0].choices[0].image.key).toBe(
        "listening-variant/middle2/2026-1/low/q01-c1.png",
      );
      expect(JSON.parse(readFileSync(list, "utf8"))).toEqual(pending);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);
  it("설명 지문은 draw · alt 에만 달린다 · manifest 적기는 이름과 지문을 검사한다", () => {
    const base = { draw: "A cat on a mat.", alt: "고양이" };
    const hash = briefSha256(base);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(briefSha256({ ...base, alt: "개" })).not.toBe(hash);
    expect(briefSha256({ ...base, draw: "A dog." })).not.toBe(hash);
    expect(briefSha256({ ...base, key: "x", width: 1 } as never)).toBe(hash);
    expect(
      recordImageBrief({ "q01-c1.png": "a".repeat(64) }, "q02-stem.png", hash),
    ).toEqual({
      "q01-c1.png": "a".repeat(64),
      "q02-stem.png": hash,
    });
    expect(() => recordImageBrief({}, "q02-c6.png", hash)).toThrow(/이름/);
    expect(() => recordImageBrief({}, "../q02-c1.png", hash)).toThrow(/이름/);
    expect(() => recordImageBrief({}, "q02-c1.png", "ABC")).toThrow(/지문/);
  });
});

/* ───────────── S4 — 실패 뒤 새 일 · 다시 하지 않을 오류 ───────────── */

describe("mapLimit · withRetry", () => {
  it("하나가 실패하면 새 일은 시작하지 않고 돌던 일을 기다린 뒤 던진다", async () => {
    const started: number[] = [];
    const finished: number[] = [];
    await expect(
      mapLimit([0, 1, 2, 3, 4, 5], 2, async (v) => {
        started.push(v);
        if (v === 0) throw new Error("boom");
        await new Promise((r) => setTimeout(r, 20));
        finished.push(v);
        return v;
      }),
    ).rejects.toThrow("boom");
    expect(started).toEqual([0, 1]);
    expect(finished).toEqual([1]);
  });
  it("NoRetryError 는 다시 하지 않는다", async () => {
    let calls = 0;
    await expect(
      withRetry("시험", async () => {
        calls++;
        throw new NoRetryError("값을 또 낸다");
      }),
    ).rejects.toThrow("값을 또 낸다");
    expect(calls).toBe(1);
  });
  describe("전사 사기 — 값이 든 실패(S4)", () => {
    const where = () =>
      path.join(
        DATA_ROOT,
        "listening-variants",
        "중2",
        "2026-1",
        "low",
        "transcripts",
        "q01.json",
      );
    const options = () => ({
      key: "시험-키-아님",
      model: "gpt-4o-transcribe",
      language: "en",
      seconds: 60,
      where: where().normalize("NFD"),
    });
    beforeEach(() => {
      rmSync(RETRY_LEDGER, { force: true });
      vi.spyOn(console, "warn").mockImplementation(() => {});
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });
    it("200 을 읽지 못하면 다시 하지 않는다(두 번 내지 않음) · 장부에 그 회차로 적는다", async () => {
      const fetchMock = vi.fn(
        async () => new Response("not json", { status: 200 }),
      );
      vi.stubGlobal("fetch", fetchMock);
      await expect(
        transcribe(Buffer.from([1]), "q01.mp3", options()),
      ).rejects.toThrow(/읽지 못했습니다/);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(readRetryLedger()).toMatchObject([
        { round: "중2/2026-1", kind: "transcribe", usd: 0.006 },
      ]);
    });
    it("시간 초과는 장부에 적고 다시 한다", async () => {
      let calls = 0;
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => {
          calls++;
          if (calls === 1)
            throw Object.assign(new Error("시간 초과"), {
              name: "TimeoutError",
            });
          return new Response(JSON.stringify({ text: "Hello." }), {
            status: 200,
          });
        }),
      );
      await expect(
        transcribe(Buffer.from([1]), "q01.mp3", options()),
      ).resolves.toBe("Hello.");
      expect(calls).toBe(2);
      expect(readRetryLedger()).toMatchObject([
        {
          round: "중2/2026-1",
          kind: "transcribe",
          reason: "전사 시간 초과",
          usd: 0.006,
        },
      ]);
    }, 15_000);
  });
});

/* ───────────── 옮김 — 단위 안 조각 하나가 바뀌면 ───────────── */

describe("옮김 도구 — 조각마다 상관", () => {
  it("단위 안 조각 하나가 다른 녹음이면 그 조각의 상관이 떨어진다", () => {
    const a = fakePcm("앞 조각");
    const b = fakePcm("뒤 조각");
    const unit = new Int16Array(a.length + 2400 + b.length);
    unit.set(a, 0);
    unit.set(b, a.length + 2400);
    const heard = new Int16Array(unit.length + 300);
    heard.set(unit, 300);
    const { lag } = bestCorrelation(unit, heard);
    expect(lag).toBe(300);
    expect(segmentCorrelation(unit, heard, lag, 0, a.length)).toBeGreaterThan(
      0.99,
    );
    // 뒤 조각을 같은 길이의 다른 녹음으로.
    const other = fakePcm("다른 녹음");
    const swapped = new Int16Array(heard);
    swapped.set(other.subarray(0, b.length), 300 + a.length + 2400);
    expect(segmentCorrelation(unit, swapped, lag, 0, a.length)).toBeGreaterThan(
      0.99,
    );
    expect(
      segmentCorrelation(unit, swapped, lag, a.length + 2400, unit.length),
    ).toBeLessThan(0.3);
  });
});

/**
 * 옮김 도구를 통째로(이 파일의 임시 데이터 자리에서 · 값 0) — 같은 소리만 옮기고(N18 · N19), 새 이름이 이미 있으면
 * 덮지 않는다(N20 · N21). 덮으면 새 도구가 산 전사가 «사본» 표지로 바뀌어 값이 셈에서 빠진다.
 */
describe.skipIf(spawnSync("ffmpeg", ["-version"]).status !== 0)(
  "옮김 도구 — 같은 소리만 · 이미 있으면 덮지 않는다",
  () => {
    const source = makeSource();
    const { steps, requests } = buildSpeechRequests(source, {}, "중2");
    const low = () => levelDir(REF, "low");
    /** 조각마다 다른 낮은 소리(MP3 64k 를 지나도 상관이 남는다) · 앞뒤 무음. */
    const clipPcm = (k: number) => {
      const pcm = new Int16Array(24_000 * 0.8);
      const f1 = 180 + 23 * (k % 17);
      const f2 = 410 + 31 * (k % 13);
      for (let i = 2_400; i < pcm.length - 2_400; i++)
        pcm[i] = Math.round(
          3_000 * Math.sin((2 * Math.PI * f1 * i) / 24_000) +
            2_000 * Math.sin((2 * Math.PI * f2 * i) / 24_000),
        );
      return Buffer.from(pcm.buffer);
    };
    const record = (text: string) => ({
      model: "gpt-4o-transcribe",
      language: "en",
      seconds: 3,
      text,
    });
    let onFile: TimelineOnFile;
    let units: ReturnType<typeof transcriptUnits>;
    beforeEach(async () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      rmSync(variantRoot(REF), { recursive: true, force: true });
      mkdirSync(low(), { recursive: true });
      writeFileSync(path.join(low(), "source.json"), JSON.stringify(source));
      mkdirSync(clipCacheDir(REF), { recursive: true });
      requests.forEach(({ request, take }, k) =>
        writeFileSync(
          speechCachePath(request, clipCacheDir(REF), take),
          clipPcm(k),
        ),
      );
      const placed = await placeCachedClips(steps, requests, clipCacheDir(REF));
      const timeline = placed.timeline!;
      const pcmOf = (id: string) => placed.pcmById.get(id)!;
      writeFileSync(
        path.join(low(), "audio.mp3"),
        pcmToMp3(mixSetAudio(timeline, pcmOf, startChimePcm())),
      );
      onFile = {
        totalMs: samplesToMs(timeline.totalSamples),
        clips: timelineClipsForFile(timeline),
      };
      writeFileSync(path.join(low(), "timeline.json"), JSON.stringify(onFile));
      units = transcriptUnits(source, timeline);
    });
    afterEach(() => {
      vi.restoreAllMocks();
      rmSync(variantRoot(REF), { recursive: true, force: true });
    });
    /** 옛 도구가 그 문항 대화 단위를 받아 둔 이름(세트 음원을 옛 창으로 자른 MP3 의 열쇠). */
    const oldItem = (label: string, text: string) => {
      const unit = units.find((u) => u.label === label)!;
      const window = legacyItemWindow(unit, onFile)!;
      const mp3 = legacyCutMp3(
        path.join(low(), "audio.mp3"),
        window.startMs,
        window.endMs,
      );
      const name = `${label}-${legacyKey(mp3, "gpt-4o-transcribe", unit.language)}.json`;
      mkdirSync(path.join(low(), "transcripts"), { recursive: true });
      writeFileSync(
        path.join(low(), "transcripts", name),
        JSON.stringify({ ...record(text), language: unit.language }),
      );
      return name;
    };
    it("같은 소리면 새 이름 사본(migratedFrom) · 다시 돌리면 «이미» · 이미 있는 새 이름은 덮지 않는다", async () => {
      const name = oldItem("q01-dialogue", "Hello there.");
      const first = await migrateLevel(REF, "low", true);
      expect(first!.item.moved).toBe(1);
      expect(Math.min(...first!.correlations)).toBeGreaterThan(0.9);
      const copy = path.join(low(), "transcripts", first!.moved[0].to);
      expect(JSON.parse(readFileSync(copy, "utf8"))).toMatchObject({
        text: "Hello there.",
        migratedFrom: name,
        key: "pcm1",
      });
      // 새 도구가 그 자리에서 산 전사(표지 없음)가 있으면 그대로 둔다.
      const bought = JSON.stringify({ ...record("산 것"), key: "pcm1" });
      writeFileSync(copy, bought);
      const again = await migrateLevel(REF, "low", true);
      expect(again!.item).toMatchObject({ moved: 0, already: 1 });
      expect(readFileSync(copy, "utf8")).toBe(bought);
    }, 60_000);
    it("고친 조각이 든 문항은 옮기지 않는다 — 소리가 다르다(조각마다 상관)", async () => {
      oldItem("q01-dialogue", "Hello there.");
      // 1번 대화의 둘째 말 조각을 같은 길이의 다른 소리로(원고는 그대로 · 캐시만 다른 녹음).
      const line = requests.find(
        (r) =>
          r.clip.itemNumber === 1 &&
          r.clip.role === "line" &&
          r.clip.lineIndex === 1,
      )!;
      writeFileSync(
        speechCachePath(line.request, clipCacheDir(REF), line.take),
        clipPcm(999),
      );
      const result = await migrateLevel(REF, "low", true);
      expect(result!.item.moved).toBe(0);
      expect(result!.item.different).toBe(1);
      expect(Math.min(...result!.correlations)).toBeLessThan(0.5);
      expect(readdirSync(path.join(low(), "transcripts"))).toHaveLength(1);
    }, 60_000);
    it("조각 전사 — 옛 이름을 새 이름으로 · 이미 있는 새 이름은 덮지 않는다", async () => {
      const { clip, request, take } = requests.find(
        (r) => r.clip.role === "line",
      )!;
      const pcm = trimmedSamples(
        readFileSync(speechCachePath(request, clipCacheDir(REF), take)),
      );
      const oldName = `${clip.clipId}-t${take}-${legacyKey(legacyPcmToMp3(pcm), "gpt-4o-transcribe", "en")}.json`;
      const dir = path.join(low(), "clip-transcripts");
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, oldName), JSON.stringify(record("Hi.")));
      const first = await migrateLevel(REF, "low", true);
      expect(first!.clip.moved).toBe(1);
      const copy = path.join(dir, first!.moved[0].to);
      expect(JSON.parse(readFileSync(copy, "utf8")).migratedFrom).toBe(oldName);
      const bought = JSON.stringify({ ...record("산 것"), key: "pcm1" });
      writeFileSync(copy, bought);
      const again = await migrateLevel(REF, "low", true);
      expect(again!.clip).toMatchObject({ moved: 0, already: 1 });
      expect(readFileSync(copy, "utf8")).toBe(bought);
    }, 60_000);
  },
);

/* ───────────── 검수 끝 표지 — review.json ───────────── */

describe("검수 끝 표지 — 싣는 바이트 전부의 지문(files)", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "variants-review-files-"));
    mkdirSync(path.join(dir, "images"));
    mkdirSync(path.join(dir, "transcripts"));
    writeFileSync(path.join(dir, "set.json"), '{"items":[]}');
    writeFileSync(path.join(dir, "audio.mp3"), Buffer.from([1, 2, 3]));
    writeFileSync(
      path.join(dir, "images", "q01-stem.png"),
      Buffer.from([9, 9]),
    );
    // 작업 파일 — 표지에 들지 않는다.
    for (const name of [
      "cost.json",
      "timeline.json",
      "clip-qa.json",
      "solve-low.md",
      "review.json",
      "source.json",
    ])
      writeFileSync(path.join(dir, name), "{}");
    writeFileSync(path.join(dir, "transcripts", "q01-dialogue-x.json"), "{}");
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  it("set.json · audio.mp3 · images/ 아래만 — 세트 폴더 기준 POSIX 경로 · 소문자 hex sha256", () => {
    const files = reviewFiles(dir);
    expect(Object.keys(files)).toEqual([
      "audio.mp3",
      "images/q01-stem.png",
      "set.json",
    ]);
    expect(files["audio.mp3"]).toBe(
      "039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81",
    );
    for (const value of Object.values(files))
      expect(value).toMatch(/^[0-9a-f]{64}$/);
  });
  it("음원만 · 그림만 바꾸거나 그림을 더하면 files 가 달라진다", () => {
    const before = reviewFiles(dir);
    writeFileSync(path.join(dir, "audio.mp3"), Buffer.from([1, 2, 4]));
    const audio = reviewFiles(dir);
    expect(audio["audio.mp3"]).not.toBe(before["audio.mp3"]);
    expect(audio["set.json"]).toBe(before["set.json"]);
    writeFileSync(
      path.join(dir, "images", "q01-stem.png"),
      Buffer.from([9, 8]),
    );
    const image = reviewFiles(dir);
    expect(image["images/q01-stem.png"]).not.toBe(audio["images/q01-stem.png"]);
    mkdirSync(path.join(dir, "images", "sub"));
    writeFileSync(
      path.join(dir, "images", "sub", "q02-c1.png"),
      Buffer.from([7]),
    );
    const added = reviewFiles(dir);
    expect(Object.keys(added)).toEqual([
      "audio.mp3",
      "images/q01-stem.png",
      "images/sub/q02-c1.png",
      "set.json",
    ]);
    // 작업 파일을 바꿔도 그대로.
    writeFileSync(path.join(dir, "cost.json"), '{"x":1}');
    writeFileSync(path.join(dir, "timeline.json"), '{"x":1}');
    expect(reviewFiles(dir)).toEqual(added);
    // 숨김 파일(Finder 의 .DS_Store 등 — 이름이 «.» 로 시작)은 넣지 않는다 — 그 하나로 표지가 낡지 않게.
    writeFileSync(path.join(dir, "images", ".DS_Store"), Buffer.from([0]));
    writeFileSync(
      path.join(dir, "images", "sub", "._q02-c1.png"),
      Buffer.from([0]),
    );
    expect(reviewFiles(dir)).toEqual(added);
  });
  it("판정하는 동안 바이트가 바뀌면 stable 이 거짓 — 표지를 쓰지 않는다", async () => {
    const calm = await judgeWithFiles(dir, () => "판정");
    expect(calm).toMatchObject({ result: "판정", stable: true });
    expect(calm.files).toEqual(reviewFiles(dir));
    const raced = await judgeWithFiles(dir, () => {
      writeFileSync(path.join(dir, "audio.mp3"), Buffer.from([5]));
      return "판정";
    });
    expect(raced.stable).toBe(false);
    const work = await judgeWithFiles(dir, () => {
      writeFileSync(path.join(dir, "timeline.json"), '{"y":2}');
      return "판정";
    });
    expect(work.stable).toBe(true);
  });
  it("안 쓰는 그림 · 숨김 파일이 더 있어도 싣는 쪽이 읽는 파일마다 지도와 맞는다", () => {
    writeFileSync(path.join(dir, "images", "q09-c1.png"), Buffer.from([4])); // 안 쓰는 그림
    writeFileSync(path.join(dir, "images", ".DS_Store"), Buffer.from([0]));
    writeFileSync(path.join(dir, "images", "manifest.json"), "{}");
    const files = reviewFiles(dir);
    // 싣는 쪽: 읽는 파일마다 files[경로] 가 있고 그 바이트의 sha256 과 같다(통째 견주기 없음).
    const sha = (rel: string) =>
      createHash("sha256")
        .update(readFileSync(path.join(dir, ...rel.split("/"))))
        .digest("hex");
    for (const rel of ["set.json", "audio.mp3", "images/q01-stem.png"])
      expect(files[rel]).toBe(sha(rel));
    expect(files["images/.DS_Store"]).toBeUndefined();
  });
  it("없는 것은 빠진다 — 합성 전 판은 빈 꼴", () => {
    rmSync(path.join(dir, "audio.mp3"));
    rmSync(path.join(dir, "images"), { recursive: true });
    expect(Object.keys(reviewFiles(dir))).toEqual(["set.json"]);
    rmSync(path.join(dir, "set.json"));
    expect(reviewFiles(dir)).toEqual({});
  });
});

describe("검수 표지 쓰기 — 지문 · 바쁜 판 · 종료 코드(§6.1 · N38)", () => {
  const low = () => levelDir(REF, "low");
  const sha = (rel: string) =>
    createHash("sha256")
      .update(readFileSync(path.join(low(), ...rel.split("/"))))
      .digest("hex");
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    rmSync(variantRoot(REF), { recursive: true, force: true });
    mkdirSync(path.join(low(), "images"), { recursive: true });
    writeFileSync(
      path.join(low(), "source.json"),
      JSON.stringify(makeSource()),
    );
    writeFileSync(path.join(low(), "set.json"), '{"세트": 1}');
    writeFileSync(path.join(low(), "audio.mp3"), Buffer.from([1, 2, 3]));
    writeFileSync(path.join(low(), "images", "q01-c1.png"), Buffer.from([9]));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(variantRoot(REF), { recursive: true, force: true });
  });
  it("판정 값의 setSha256 은 set.json 의 바이트 · files 는 싣는 바이트", async () => {
    const result = await reviewLevel(REF, "low");
    expect(result.stable).toBe(true);
    expect(result.setSha256).toBe(sha("set.json"));
    expect(result.files).toEqual({
      "audio.mp3": sha("audio.mp3"),
      "images/q01-c1.png": sha("images/q01-c1.png"),
      "set.json": sha("set.json"),
    });
  });
  it("쓰면 표지에 files · setSha256 · 판정 중에 바뀐 판은 안 쓰고 종료 코드 1", async () => {
    const real = await reviewLevel(REF, "low");
    const target = [{ ref: REF, level: "low" as const }];
    const ok = await runReviews(target, {
      write: true,
      judge: async () => real,
    });
    expect(ok.exitCode).toBe(0);
    expect(
      JSON.parse(readFileSync(path.join(low(), "review.json"), "utf8")),
    ).toMatchObject({
      round: "중2/2026-1",
      level: "low",
      setSha256: sha("set.json"),
      files: real.files,
      review: real.review,
    });
    rmSync(path.join(low(), "review.json"));
    const raced = await runReviews(target, {
      write: true,
      judge: async () => ({ ...real, stable: false }),
    });
    expect(raced.exitCode).toBe(1);
    expect(raced.busy).toHaveLength(1);
    expect(existsSync(path.join(low(), "review.json"))).toBe(false);
    // 쓰지 않으면(--write 없이) 표지는 없다.
    expect(
      (await runReviews(target, { write: false, judge: async () => real }))
        .exitCode,
    ).toBe(0);
    expect(existsSync(path.join(low(), "review.json"))).toBe(false);
  });
  it("명령째로 — --write 가 이 자리에 표지를 쓴다(시험 자리)", () => {
    const result = spawnSync(
      path.resolve("node_modules/.bin/tsx"),
      [
        path.resolve("scripts/listening-practice/variants/review-set.ts"),
        "--grade",
        "중2",
        "--round",
        "2026-1",
        "--level",
        "low",
        "--write",
      ],
      {
        env: { ...process.env, LISTENING_VARIANTS_TEST_ROOT: DATA_ROOT },
        encoding: "utf8",
        timeout: 120_000,
      },
    );
    expect(result.status).toBe(0);
    expect(
      JSON.parse(readFileSync(path.join(low(), "review.json"), "utf8")),
    ).toMatchObject({
      setSha256: sha("set.json"),
      files: { "set.json": sha("set.json") },
    });
  }, 120_000);
});

describe("검수 끝 표지", () => {
  const source = makeSource();
  const set = () => {
    const spans = itemSpans(
      placeTimeline(planSetAudio(source), () => 24_000),
      sharedWithMap(source),
    );
    const built = toPracticeSet(source, spans, REF);
    return attachImages(
      built,
      REF,
      "low",
      () => ({ width: 300, height: 300 }),
      paired(source),
    ).set;
  };
  const solved = source.items.map((item) => ({
    number: item.number,
    answer: item.answer,
  }));
  const base = (): ReviewInput => ({
    level: "low",
    source,
    set: set(),
    mtimes: { source: 100, set: 200, audio: 200, transcriptCheck: 300 },
    synthesisCurrent: true,
    solves: [{ name: "low.json", mtimeMs: 150, entries: solved }],
    sheetDigests: solveSheetDigests(source),
    clips: new Map([["q1-l0", "Hello, item 1."]]),
    clipQa: {
      transcriptKey: "pcm1",
      stillDefective: [],
      nameSpellingOnly: [],
      spellingVariants: [{ clipId: "q3-l0", name: "yujin", heard: "eugene" }],
      results: [{ clipId: "q1-l0", text: "Hello, item 1." }],
    },
    transcriptCheck: {
      transcriptKey: "pcm1",
      setWer: 0.004,
      criticalMisses: 0,
      promptCer: 0.02,
      items: [{ number: 1, feedback: [] }],
    },
  });
  const reasons = (input: ReviewInput) =>
    reviewSet(input).review.map((r) => r.reason);
  it("다 맞으면 review 가 비고 · 이름 표기 차이는 사람 청취로만", () => {
    const result = reviewSet(base());
    expect(result.review).toEqual([]);
    expect(result.humanListen).toHaveLength(1);
  });
  it("풀이가 정답과 다름 · 마지막 풀이 뒤에 원고를 고침 · 다시 푼 것이 이긴다", () => {
    const wrong = base();
    wrong.solves = [
      {
        name: "low.json",
        mtimeMs: 150,
        entries: solved.map((s) =>
          s.number === 4 ? { ...s, answer: (s.answer % 5) + 1 } : s,
        ),
      },
    ];
    expect(reviewSet(wrong).review).toMatchObject([
      { reason: "blind_solve_mismatch", number: 4 },
    ]);
    wrong.solves.push({
      name: "round2.json",
      mtimeMs: 160,
      entries: [solved[3]],
    });
    expect(reasons(wrong)).toEqual([]);
    const edited = base();
    edited.mtimes.source = 170;
    expect(reasons(edited)).toContain("blind_solve_pending");
  });
  it("다시 합성 대기 · 조각 검사가 못 본 조각 · 남은 흠 · 전사 검사가 음원보다 옛것 · 기준 밖", () => {
    const stale = base();
    stale.synthesisCurrent = false;
    expect(reasons(stale)).toContain("resynthesis_pending");
    // 원고가 세트보다 새것 · 세트 시각을 모름 — 차례표가 같아도 다시 합성 대기(N30).
    const newer = base();
    newer.mtimes.source = 250;
    expect(reasons(newer)).toContain("resynthesis_pending");
    const unknown = base();
    unknown.mtimes.set = null;
    expect(reasons(unknown)).toContain("resynthesis_pending");
    // 전사 검사의 칸이 빠지면 닫힌 쪽(기준 밖)으로(N27 · N32).
    for (const missing of ["criticalMisses", "setWer", "promptCer"] as const) {
      const blank = base();
      delete blank.transcriptCheck![missing];
      expect(reasons(blank)).toEqual(["transcript_check_failed"]);
    }
    const unseen = base();
    unseen.clips = new Map([["q1-l0", "Hello, item one."]]);
    expect(reasons(unseen)).toContain("clip_qa_pending");
    const defect = base();
    defect.clipQa!.stillDefective = [
      { clipId: "q2-l1", defects: ["더함 1 · 빠짐 1"] },
    ];
    expect(reasons(defect)).toEqual(["clip_defect"]);
    const old = base();
    old.mtimes.transcriptCheck = 150;
    expect(reasons(old)).toEqual(["transcript_check_pending"]);
    const failed = base();
    failed.transcriptCheck!.criticalMisses = 1;
    failed.transcriptCheck!.items = [{ number: 2, feedback: [{}] }];
    expect(reviewSet(failed).review).toMatchObject([
      {
        reason: "transcript_check_failed",
        failures: ["틀리게 들린 수 · 이름 1곳", "feedback 1개"],
      },
    ]);
  });
  it("그림 대기 N · 세트 없음", () => {
    const pending = base();
    pending.set = toPracticeSet(
      source,
      itemSpans(
        placeTimeline(planSetAudio(source), () => 24_000),
        sharedWithMap(source),
      ),
      REF,
    );
    expect(reviewSet(pending).review).toMatchObject([
      { reason: "images_pending", count: 5 },
    ]);
    const none = base();
    none.set = null;
    expect(reasons(none)).toContain("set_missing");
  });
  it("한 담화 두 문항 세트의 옛 도구 전사 검사는 «새 도구로 다시»", () => {
    const passage = makePassageSource();
    const input = base();
    input.source = passage;
    input.solves = [
      {
        name: "low.json",
        mtimeMs: 150,
        entries: passage.items.map((i) => ({
          number: i.number,
          answer: i.answer,
        })),
      },
    ];
    input.set = attachImages(
      toPracticeSet(
        passage,
        itemSpans(
          placeTimeline(planSetAudio(passage), () => 24_000),
          sharedWithMap(passage),
        ),
        REF,
      ),
      REF,
      "low",
      () => ({ width: 300, height: 300 }),
      paired(passage),
    ).set;
    expect(reasons(input)).toEqual([]);
    delete input.transcriptCheck!.transcriptKey;
    expect(reasons(input)).toEqual(["transcript_check_passage_prompt"]);
  });
  it("풀이지 지문이 있는 풀이는 내용으로 — 같으면 원고 시각이 새것이어도 끝 · 바뀐 문항만 대기", () => {
    const digests = solveSheetDigests(source);
    const stamped = base();
    stamped.solves = [
      {
        name: "low.json",
        mtimeMs: 150,
        entries: solved.map((s) => ({ ...s, sheet: digests.get(s.number) })),
      },
    ];
    stamped.mtimes.source = 170; // 같은 내용으로 다시 씀
    expect(reasons(stamped)).toEqual([]);
    expect(reviewSet(stamped).checks.blindSolve).toMatchObject({
      byContent: 20,
      byTime: 0,
    });
    const edited = JSON.parse(JSON.stringify(source));
    edited.items[3].lines[0].en = "Hello, item four, again.";
    stamped.sheetDigests = solveSheetDigests(edited);
    expect(reviewSet(stamped).review).toMatchObject([
      { reason: "blind_solve_pending", numbers: [4] },
    ]);
    // 4번만 다시 풀어 찍으면 풀린다 · 옛 풀이(지문 없음)가 섞이면 그 문항은 시각으로.
    stamped.solves.push({
      name: "round2.json",
      mtimeMs: 180,
      entries: [{ ...solved[3], sheet: stamped.sheetDigests.get(4) }],
    });
    expect(reasons(stamped)).toEqual([]);
    stamped.solves[0].entries[0] = solved[0];
    stamped.mtimes.source = 190;
    expect(reasons(stamped)).toEqual(["blind_solve_pending"]);
  });
  it("풀이지 지문 — 풀이지에 나오는 것만 · 한 담화 뒤 문항은 앞 담화까지", () => {
    const passage = makePassageSource();
    const before = solveSheetDigests(passage);
    const hidden = JSON.parse(JSON.stringify(passage));
    hidden.items[5].lines[0].ko = "다른 번역";
    hidden.items[5].answer = (hidden.items[5].answer % 5) + 1;
    hidden.items[5].evidence = "다른 근거";
    hidden.cast.a.label = "아저씨";
    expect([...solveSheetDigests(variantSourceSchema.parse(hidden))]).toEqual([
      ...before,
    ]);
    const talk = JSON.parse(JSON.stringify(passage));
    talk.items[18].lines[1].en = "First, stone bridges. Second, iron bridges.";
    const after = solveSheetDigests(variantSourceSchema.parse(talk));
    const moved = [...after]
      .filter(([n, d]) => before.get(n) !== d)
      .map(([n]) => n);
    expect(moved).toEqual([19, 20]);
  });
  it("찍기 — 풀이 파일보다 앞선 곁 파일의 지문을 · ① 풀이지가 새것 · ② 다른 지문 · ③ 곁 파일(2F1)", () => {
    const title = "중2 2026년 1회 변형 하";
    const sheet = solveSheet(source, title);
    const digests = solveSheetDigests(source);
    const T = Date.parse("2026-12-11T01:00:00Z");
    const side = sheetSide(source, sheet, new Date(T - 60_000));
    expect(side.sheetSha256).toBe(
      createHash("sha256").update(sheet).digest("hex"),
    );
    expect(side.items["4"]).toBe(digests.get(4));
    const ok = { side, onDisk: sheet, sheetMtimeMs: T - 60_000 };
    const list = [{ number: 4, answer: 4, confidence: "high", difficulty: 1 }];
    const stamp = (
      json: unknown,
      low: Partial<StampSheet> | null = {},
      at = T,
    ) => stampSolveJson(json, "low", low ? { low: { ...ok, ...low } } : {}, at);
    const out = stamp(list);
    expect(out.json).toEqual([{ ...list[0], sheet: digests.get(4) }]);
    expect(out.stamped).toEqual({ low: 1 });
    // ① 풀이 뒤에 풀이지가 바뀜.
    expect(() => stamp(list, { sheetMtimeMs: T + 1 })).toThrow(
      /풀이 파일보다 새것/,
    );
    expect(() => stamp(list, { sheetMtimeMs: null })).toThrow(
      /풀이 파일보다 새것/,
    );
    // ② 이미 다른 지문은 덮지 않는다 · 같은 지문이면 그대로(두 번 찍어도 같다).
    expect(() =>
      stamp([{ ...list[0], sheet: "sheet1:ffffffffffffffffffffffff" }]),
    ).toThrow(/이미 다른 풀이지 지문/);
    expect(stamp(out.json).json).toEqual(out.json);
    // ③ 곁 파일이 없음(옛 풀이지) · 풀이 뒤에 만든 곁 파일 · 디스크 풀이지와 다름.
    expect(() => stamp(list, { side: null })).toThrow(/곁 파일/);
    expect(() => stamp(list, null)).toThrow(/곁 파일/);
    expect(() =>
      stamp(list, { side: sheetSide(source, sheet, new Date(T)) }),
    ).toThrow(/풀이 뒤에 만들었습니다/);
    expect(() => stamp(list, { onDisk: `${sheet}더함` })).toThrow(
      /곁 파일과 다릅니다/,
    );
    expect(() => stamp(list, { onDisk: null })).toThrow(/곁 파일과 다릅니다/);
    expect(() => stamp([{ number: 99, answer: 1 }])).toThrow(
      /풀이지에 없습니다/,
    );
    // 적는 지문은 곁 파일의 것(풀이자가 본 것) — 그 뒤 원고를 고쳐도 옛 지문이 남아 «다시 풀이 대기»로 갈린다.
    const edited = structuredClone(source);
    edited.items[3].lines[0].en = "This line was changed after the solve.";
    expect(
      solveSheetDigests(variantSourceSchema.parse(edited)).get(4),
    ).not.toBe((out.json as { sheet: string }[])[0].sheet);
    // 세 꼴 — 파일에 든 판은 모두 곁 파일이 맞아야 한다(한 판이라도 없으면 아무것도 안 쓴다).
    const mixed = [
      { set: "low", number: 4, answer: 4 },
      { set: "high", number: 5, answer: 1 },
    ];
    expect(() => stampSolveJson(mixed, null, { low: ok }, T)).toThrow(
      /상 풀이지/,
    );
    expect(stampSolveJson(mixed, null, { low: ok, high: ok }, T).json).toEqual([
      { ...mixed[0], sheet: digests.get(4) },
      { ...mixed[1], sheet: digests.get(5) },
    ]);
    expect(
      stampSolveJson({ mid: [{ number: 6, answer: 1 }] }, null, { mid: ok }, T)
        .json,
    ).toEqual({ mid: [{ number: 6, answer: 1, sheet: digests.get(6) }] });
  });
  it("풀이지 명령째로 — 곁 파일을 같이 · 같은 글이면 다시 안 씀 · 찍기는 풀이 뒤 풀이지가 바뀌면 거절(시험 자리)", () => {
    const TSX = path.resolve("node_modules/.bin/tsx");
    const SCRIPT = path.resolve(
      "scripts/listening-practice/variants/solve-sheet.ts",
    );
    const root = mkdtempSync(path.join(tmpdir(), "variants-sheet-"));
    try {
      const run = (...args: string[]) =>
        spawnSync(
          TSX,
          [SCRIPT, "--grade", "중2", "--round", "2026-1", ...args],
          {
            env: { ...process.env, LISTENING_VARIANTS_TEST_ROOT: root },
            encoding: "utf8",
            timeout: 120_000,
          },
        );
      const roundDir = path.join(root, "listening-variants", "중2", "2026-1");
      const low = path.join(roundDir, "low");
      mkdirSync(low, { recursive: true });
      writeFileSync(path.join(low, "source.json"), JSON.stringify(source));
      expect(run("--level", "low").status).toBe(0);
      const md = path.join(low, "solve-low.md");
      const sideFile = path.join(low, "solve-low.sheet.json");
      const side = JSON.parse(readFileSync(sideFile, "utf8"));
      expect(side.items["4"]).toBe(solveSheetDigests(source).get(4));
      expect(side.sheetSha256).toBe(
        createHash("sha256").update(readFileSync(md)).digest("hex"),
      );
      // 같은 글이면 다시 쓰지 않는다 — 시각을 지킨다.
      const old = new Date(Date.now() - 3_600_000);
      utimesSync(md, old, old);
      const again = run("--level", "low");
      expect(again.stdout).toMatch(/그대로/);
      expect(statSync(md).mtimeMs).toBe(old.getTime());
      expect(readFileSync(sideFile, "utf8")).toBe(
        `${JSON.stringify(side, null, 2)}\n`,
      );
      // 풀이 → 찍기.
      const solveDir = path.join(roundDir, "blind-solve");
      mkdirSync(solveDir, { recursive: true });
      const solveFile = path.join(solveDir, "low.json");
      writeFileSync(solveFile, JSON.stringify([{ number: 4, answer: 4 }]));
      expect(run("--stamp", "low.json").status).toBe(0);
      expect(JSON.parse(readFileSync(solveFile, "utf8"))).toEqual([
        { number: 4, answer: 4, sheet: side.items["4"] },
      ]);
      // 원고를 고쳐 풀이지를 다시 만든 뒤, 고치기 전에 푼 파일에 찍으면 거절(①).
      const before = path.join(solveDir, "round2.json");
      writeFileSync(
        before,
        JSON.stringify([{ set: "low", number: 5, answer: 1 }]),
      );
      utimesSync(before, old, old);
      const edited = structuredClone(source);
      edited.items[4].lines[0].en = "This line was changed after the solve.";
      writeFileSync(path.join(low, "source.json"), JSON.stringify(edited));
      expect(run("--level", "low").status).toBe(0);
      const refused = run("--stamp", "round2.json");
      expect(refused.status).toBe(1);
      expect(refused.stderr).toMatch(/풀이 파일보다 새것/);
      expect(JSON.parse(readFileSync(before, "utf8"))[0].sheet).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);
  it("항목 바꾸기는 꼴을 지킨다 · 풀이 파일 이름", () => {
    const tag = (e: Record<string, unknown>, level: string) => ({
      ...e,
      tag: level,
    });
    expect(mapSolveEntries([{ number: 1 }], "mid", tag)).toEqual([
      { number: 1, tag: "mid" },
    ]);
    expect(
      mapSolveEntries({ low: [{ number: 1 }], note: "x" }, null, tag),
    ).toEqual({ low: [{ number: 1, tag: "low" }], note: "x" });
    expect(
      mapSolveEntries([{ set: "high", number: 2 }, { number: 3 }], null, tag),
    ).toEqual([{ set: "high", number: 2, tag: "high" }, { number: 3 }]);
    expect(solveFileLevel("low.json")).toBe("low");
    expect(solveFileLevel("round3.json")).toBeNull();
    expect(solveFileLevel("notes.json")).toBeUndefined();
    expect(solveFileLevel("low.md")).toBeUndefined();
  });
  it("풀이 파일 세 꼴 — 판 파일 · {판: [...]} · [{set: 판}]", () => {
    const list = [{ number: 1, answer: 2, confidence: "확실" }];
    expect(solveEntriesFor(list, "low", "low")).toEqual([
      { number: 1, answer: 2 },
    ]);
    expect(solveEntriesFor(list, "mid", "low")).toBeNull();
    expect(
      solveEntriesFor(
        { low: list, mid: [{ number: 3, answer: 4 }] },
        "mid",
        null,
      ),
    ).toEqual([{ number: 3, answer: 4 }]);
    expect(solveEntriesFor({ low: list }, "high", null)).toBeNull();
    expect(
      solveEntriesFor(
        [
          { number: 5, answer: 1, set: "low" },
          { number: 6, answer: 2, set: "high" },
        ],
        "high",
        null,
      ),
    ).toEqual([{ number: 6, answer: 2 }]);
  });
});

/* 쓰지 않은 import 를 막는 자리 — 시각 함수가 내보내져 있는지. */
it("samplesToMs 는 반올림한 ms", () => {
  expect(samplesToMs(24 * 1500 + 11)).toBe(1500);
  expect(samplesToMs(24 * 1500 + 13)).toBe(1501);
});

describe("사람 청취 묶음 — groupHumanListen · clipForName", () => {
  const src = (
    set: string,
    entry: HumanListenSource["entry"],
  ): HumanListenSource => ({ set, label: set.replaceAll("/", " "), entry });

  it("같은 이름은 여러 판이어도 한 줄 — 가장 나쁜 갈래 · 그 갈래에서 가장 잦게 들린 낱말의 조각을 고른다", () => {
    const rows = groupHumanListen([
      src("중1/2025-1/low", {
        reason: "name_spelling",
        clipId: "q2-l0",
        name: "jisu",
        heard: "jisoo",
      }),
      src("중1/2025-1/mid", {
        reason: "name_spelling",
        number: 4,
        name: "jisu",
        heard: "cheese",
      }),
      src("중1/2025-2/low", {
        reason: "name_spelling",
        clipId: "q5-l3",
        name: "jisu",
        heard: "jesse",
      }),
      src("중1/2025-2/high", {
        reason: "name_spelling",
        clipId: "q6-l1",
        name: "jisu",
        heard: "cheese",
      }),
      src("중1/2025-2/high", {
        reason: "name_spelling",
        number: 6,
        name: "jisu",
        heard: "cheese",
      }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      category: "다른 낱말",
      word: "jisu",
      sets: 4,
      lines: 5,
    });
    expect(rows[0].heard).toEqual([
      { word: "cheese", count: 3 },
      { word: "jesse", count: 1 },
      { word: "jisoo", count: 1 },
    ]);
    // 가장 잦은 «cheese» 가운데 조각에서 들린 것(문항 전사 4번이 앞에 있어도)
    expect(rows[0].pick).toMatchObject({
      set: "중1/2025-2/high",
      clipId: "q6-l1",
      heard: "cheese",
      from: "조각",
    });
  });

  it("호칭 · 감탄사는 이름과 따로 한 줄씩 — 조각이 없으면 문항 전사를 고른다", () => {
    const rows = groupHumanListen([
      src("고1/2026-1/low", {
        reason: "name_spelling",
        clipId: "q9-l0",
        name: "ms",
        heard: "miss",
      }),
      src("고2/2026-1/mid", {
        reason: "name_spelling",
        number: 9,
        name: "ms",
        heard: "miss",
      }),
      src("고2/2026-2/high", {
        reason: "name_spelling",
        number: 7,
        name: "ha",
        heard: "huh",
      }),
    ]);
    expect(rows.map((r) => [r.category, r.word, r.sets, r.lines])).toEqual([
      ["호칭", "ms", 2, 2],
      ["감탄사", "ha", 1, 1],
    ]);
    expect(rows[1].pick).toMatchObject({
      clipId: null,
      number: 7,
      from: "문항 전사",
    });
  });

  it("빠짐이 다른 낱말보다 앞 · 띄어 적은 같은 이름은 철자 차이 · 이름 없는 줄과 조각 흠은 조각마다", () => {
    const rows = groupHumanListen([
      src("중2/2025-1/low", {
        reason: "name_spelling",
        clipId: "q1-l0",
        name: "jisu",
        heard: "ji su",
      }),
      src("중2/2025-1/low", {
        reason: "name_spelling",
        clipId: "q2-l0",
        name: "mina",
        heard: "nina",
      }),
      src("중2/2025-1/mid", {
        reason: "name_spelling",
        number: 2,
        name: "mina",
        heard: "∅",
      }),
      src("중2/2025-1/mid", { reason: "name_spelling", clipId: "q8-l2" }),
      src("중2/2025-1/high", {
        reason: "clip_defect",
        clipId: "q19-l2",
        defects: ["너무 김 ×0.56"],
      }),
    ]);
    expect(rows.map((r) => [r.category, r.word ?? r.pick.clipId])).toEqual([
      ["조각 흠", "q19-l2"],
      ["빠짐", "mina"],
      ["이름을 알려 주면 맞음", "q8-l2"],
      ["철자 차이", "jisu"],
    ]);
    const mina = rows[1];
    expect(mina.sets).toBe(2);
    expect(mina.pick).toMatchObject({ number: 2, heard: "∅" });
    expect(mina.heard.map((h) => h.word).sort()).toEqual(["nina", "∅"].sort());
    expect(rows[0].heard).toEqual([{ word: "너무 김 ×0.56", count: 1 }]);
  });

  it("clipForName — 이름이 든 문장의 조각 id (붙임표로 나뉜 이름까지) · 없으면 null", () => {
    const item = {
      number: 7,
      lines: [
        { en: "Hello, everyone." },
        { en: "I'm Ji-woo from the art club." },
        { en: "Hi, Mina!" },
      ],
    };
    expect(clipForName(item, "mina")).toBe("q7-l2");
    expect(clipForName(item, "jiwoo")).toBe("q7-l1");
    expect(clipForName(item, "woo")).toBe("q7-l1");
    expect(clipForName(item, "tom")).toBeNull();
  });
});

/* ───────────── 3차 검토(variants-tool-fix-review.md §7) 반영 ───────────── */

describe("3차 반영 — 이름 자리의 요일 · 달 · 호칭 · 수는 표기 차이가 아니다(3F1)", () => {
  const check = (ref: string, heard: string, names: string[]) =>
    lineErrors([ref], heard, names);
  it("요일 · 달이 다르면 흠 · 호칭은 무리가 같을 때만 표기 차이(Ms ≈ Miss · Mr ≈ Mister)", () => {
    for (const [ref, heard, names, miss] of [
      ["We meet on Friday.", "We meet on Sunday.", ["friday"], "friday"],
      ["We meet on Friday.", "We meet on Thursday.", ["friday"], "friday"],
      ["It starts in July.", "It starts in June.", ["july"], "july"],
      ["It starts in July.", "It starts in Julie.", ["july"], "july"],
      ["Mr. Kim is here.", "Mrs. Kim is here.", ["mr", "kim"], "mr"],
      ["Ms. Kim is here.", "Mrs. Kim is here.", ["ms", "kim"], "ms"],
      ["Ms. Kim is here.", "Mr. Kim is here.", ["ms", "kim"], "ms"],
    ] as const) {
      const result = check(ref, heard, [...names]);
      expect(result.criticalMisses, `${ref} / ${heard}`).toEqual([
        { ref: miss, hyp: expect.any(String) },
      ]);
      expect(result.spellingVariants, `${ref} / ${heard}`).toEqual([]);
    }
    expect(
      check("Ms. Kim is here.", "Miss Kim is here.", ["ms", "kim"])
        .spellingVariants,
    ).toEqual([{ name: "ms", heard: "miss", kind: "title" }]);
    expect(
      check("Mr. Kim is here.", "Mister Kim is here.", ["mr", "kim"])
        .criticalMisses,
    ).toEqual([]);
    // 호칭이 빠진 것도 흠이다(표기 차이가 아니다).
    expect(
      check("Ms. Kim is here.", "Kim is here.", ["ms", "kim"]).criticalMisses,
    ).toEqual([{ ref: "ms", hyp: null }]);
  });
  it("이름을 요일 · 호칭 · 숫자로 들으면 흠 · 철자 차이는 그대로 표기 차이", () => {
    expect(
      check("Ask Dorin about it.", "Ask Friday about it.", ["dorin"])
        .criticalMisses,
    ).toEqual([{ ref: "dorin", hyp: "friday" }]);
    expect(
      check("Ask Dorin about it.", "Ask Mrs about it.", ["dorin"])
        .criticalMisses,
    ).toEqual([{ ref: "dorin", hyp: "mrs" }]);
    // 이름 자리를 숫자로 들음(3S4 — T3 생존).
    expect(
      check("Ask Dorin about it.", "Ask 4 about it.", ["dorin"]).criticalMisses,
    ).toEqual([{ ref: "dorin", hyp: "4" }]);
    expect(
      check("Ask Dorin about it.", "Ask Doreen about it.", ["dorin"])
        .spellingVariants,
    ).toEqual([{ name: "dorin", heard: "doreen", kind: "name" }]);
    // 이름 → 흔한 낱말(him)은 리드가 정한 범위 밖 — 지금은 사람 청취로(막지 않음).
    expect(
      check("Ask Dorin about it.", "Ask him about it.", ["dorin"])
        .spellingVariants,
    ).toEqual([{ name: "dorin", heard: "him", kind: "name" }]);
  });
  it("이름을 알려 주고 풀린 문장이어도 요일 · 호칭 · 숫자는 풀어 주지 않는다 — 이름 빠짐 · 다른 철자만 풀린다", () => {
    const resolved = { resolvedLines: new Set([0]) };
    expect(
      lineErrors(
        ["See you on Friday, Dorin."],
        "See you on Sunday, Dorin.",
        ["friday", "dorin"],
        resolved,
      ).criticalMisses,
    ).toEqual([{ ref: "friday", hyp: "sunday" }]);
    expect(
      lineErrors(
        ["See you on Friday, Dorin."],
        "See you on Friday, 4.",
        ["friday", "dorin"],
        resolved,
      ).criticalMisses,
    ).toEqual([{ ref: "dorin", hyp: "4" }]);
    expect(
      lineErrors(
        ["See you on Friday, Dorin."],
        "See you on Friday.",
        ["friday", "dorin"],
        resolved,
      ).spellingVariants,
    ).toEqual([{ name: "dorin", heard: "∅", kind: "name" }]);
  });
  it("문장 첫 수 낱말(«Three …»)은 이름 목록에 들어도 수로 센다", () => {
    const lines = ["Three people came."];
    const names = criticalNames(lines, LIST);
    expect(names).toEqual(["3"]);
    expect(
      lineErrors(lines, "Tree people came.", names).criticalMisses,
    ).toEqual([{ ref: "3", hyp: "tree" }]);
  });
});

describe("3차 반영 — 수는 붙어 있을 때만 한 수로 본다(3S2)", () => {
  const misses = (ref: string, heard: string) =>
    lineErrors([ref], heard, []).criticalMisses;
  it("원고의 수 둘을 한 수로 들은 것 — 사이에 낱말 · 문장 부호가 있으면 흠", () => {
    expect(
      misses("We need four or five chairs.", "We need forty-five chairs."),
    ).not.toEqual([]);
    expect(
      misses("Give me 2, 3 more minutes.", "Give me 23 more minutes."),
    ).not.toEqual([]);
    expect(misses("It leaves at two twenty.", "It leaves at 220.")).toEqual([]);
  });
  it("원고의 수 하나를 붙은 두 수로 적은 것은 같은 수 · 점수의 붙임표는 «to»", () => {
    for (const [ref, heard] of [
      ["Call me at 4721 tonight.", "Call me at 47-21 tonight."],
      ["I'd go up to 120 for it.", "I'd go up to 1 20 for it."],
      ["We lost seven to zero.", "We lost 7-0."],
      ["We lost 7 to 0.", "We lost 7-0."],
    ]) {
      const result = lineErrors([ref], heard, []);
      expect(result.criticalMisses, heard).toEqual([]);
      expect(result.wer, heard).toBe(0);
    }
    expect(werTokens("7-0")).toEqual(["7", "to", "0"]);
    expect(werTokens("4-7-2-1")).toEqual(["4721"]);
    // 다른 수는 그대로 잡는다 · 낱말 합성어는 그대로 받는다.
    expect(misses("Bus number 7 is late.", "Bus number 17 is late.")).toEqual([
      { ref: "7", hyp: "17" },
    ]);
    expect(lineErrors(["A light bulb."], "A lightbulb.", []).wer).toBe(0);
  });
});

describe("3차 반영 — 표지: 원고 지문 · 8단계 기준 밖(3F2 · 3S3)", () => {
  const source = makeSource();
  const built = () =>
    attachImages(
      toPracticeSet(
        source,
        itemSpans(
          placeTimeline(planSetAudio(source), () => 24_000),
          sharedWithMap(source),
        ),
        REF,
      ),
      REF,
      "low",
      () => ({ width: 300, height: 300 }),
      paired(source),
    ).set;
  const base = (level: "low" | "mid" | "high" = "low"): ReviewInput => ({
    level,
    source,
    set: built(),
    mtimes: { source: 100, set: 200, audio: 200, transcriptCheck: 300 },
    synthesisCurrent: true,
    solves: [
      {
        name: "low.json",
        mtimeMs: 150,
        entries: source.items.map((i) => ({
          number: i.number,
          answer: i.answer,
        })),
      },
    ],
    sheetDigests: solveSheetDigests(source),
    clips: new Map(),
    clipQa: { transcriptKey: "pcm1", stillDefective: [], results: [] },
    transcriptCheck: {
      transcriptKey: "pcm1",
      setWer: 0.004,
      criticalMisses: 0,
      promptCer: 0.02,
      items: [],
    },
  });
  const reasons = (input: ReviewInput) =>
    reviewSet(input).review.map((r) => r.reason);
  it("원고 지문이 있으면 시각이 아니라 지문으로 — 붙이기가 set.json 을 새로 써도 «다시 합성 대기»가 남는다", () => {
    const stale = base();
    stale.sourceSha256 = "a".repeat(64);
    stale.synthesizedSourceSha256 = "b".repeat(64);
    expect(reasons(stale)).toContain("resynthesis_pending");
    expect(reviewSet(stale).checks.synthesis).toEqual({
      current: true,
      sourceBy: "지문",
    });
    const same = base();
    same.sourceSha256 = "a".repeat(64);
    same.synthesizedSourceSha256 = "a".repeat(64);
    same.mtimes.source = 999; // 원고 시각만 새것(내용은 같음)
    expect(reasons(same)).not.toContain("resynthesis_pending");
    // 지문이 없는 옛 합성은 시각으로.
    const legacy = base();
    legacy.mtimes.source = 250;
    expect(reasons(legacy)).toContain("resynthesis_pending");
    expect(
      sourceChangedSinceSynthesis({
        sourceSha256: "a",
        synthesizedSourceSha256: null,
        mtimes: { source: 100, set: null },
      }),
    ).toBe(true);
    expect(recordedSourceSha256({ sourceSha256: "c".repeat(64) })).toBe(
      "c".repeat(64),
    );
    expect(recordedSourceSha256({ sourceSha256: "abc" })).toBeNull();
    expect(recordedSourceSha256(null)).toBeNull();
  });
  const verdict = (over: Partial<MetricsVerdict> = {}): MetricsVerdict => ({
    beforeSynthesis: false,
    failures: [
      "mid 대화 구간 속도 원본 대비 92.3%",
      "사다리 문장당 낱말: 하 9.000 · 중 8.000 · 상 10.000 — 오르지 않음",
    ],
    unmeasured: [],
    inputs: {
      originalStructureSha256: "o",
      levels: {
        low: { sourceSha256: "s", timelineSha256: "t" },
        mid: { sourceSha256: "s", timelineSha256: "t" },
      },
    },
    ...over,
  });
  const current: NonNullable<ReviewInput["metrics"]>["current"] = {
    originalStructureSha256: "o",
    sourceSha256: "s",
    timelineSha256: "t",
  };
  const withMetrics = (
    level: "low" | "mid",
    v: MetricsVerdict | null,
    accepted: string[] = [],
    now = current,
  ) => {
    const input = base(level);
    input.metrics = { verdict: v, current: now, accepted: new Set(accepted) };
    return reviewSet(input);
  };
  it("8단계 기준 밖 — 그 판의 줄과 회차 전체 줄만 · 리드가 받은 줄은 뺀다", () => {
    const low = withMetrics("low", verdict());
    expect(low.review).toMatchObject([
      {
        reason: "metrics_out_of_band",
        lines: [expect.stringMatching(/^사다리/)],
      },
    ]);
    const mid = withMetrics("mid", verdict());
    expect(mid.review[0]).toMatchObject({
      reason: "metrics_out_of_band",
      lines: verdict().failures,
    });
    const accepted = withMetrics("mid", verdict(), verdict().failures);
    expect(accepted.review).toEqual([]);
    expect(accepted.checks.metrics).toEqual({ lines: 2, accepted: 2 });
    expect(
      withMetrics("low", verdict({ failures: [] })).review.map((r) => r.reason),
    ).toEqual([]);
  });
  it("잰 값이 없거나 · 잰 뒤에 원고 · 차례표 · 원본이 바뀌었거나 · 합성 전에 잼 — 기다린다", () => {
    expect(withMetrics("low", null).review.map((r) => r.reason)).toEqual([
      "metrics_missing",
    ]);
    for (const now of [
      { ...current, timelineSha256: "t2" },
      { ...current, sourceSha256: "s2" },
      { ...current, originalStructureSha256: null },
    ])
      expect(
        withMetrics("low", verdict(), [], now).review.map((r) => r.reason),
      ).toEqual(["metrics_pending"]);
    expect(
      withMetrics("low", verdict({ beforeSynthesis: true })).review.map(
        (r) => r.reason,
      ),
    ).toEqual(["metrics_pending"]);
    // 옛 시험처럼 8단계를 안 주면 보지 않는다.
    expect(reasons(base())).toEqual([]);
  });
  it("판정 읽기 · 판별 줄 고르기 · 받은 줄 장부", () => {
    expect(readMetricsVerdict({})).toBeNull();
    expect(readMetricsVerdict(null)).toBeNull();
    expect(readMetricsVerdict({ verdict: verdict() })).toEqual(verdict());
    expect(
      metricsLinesFor("high", {
        failures: verdict().failures,
        unmeasured: [
          "mid 대화 속도가 없음(timeline.json — 합성 전?)",
          "원본 대화 속도(structure.json)가 없음",
        ],
      }),
    ).toEqual([
      verdict().failures[1],
      "잴 것 없음: 원본 대화 속도(structure.json)가 없음",
    ]);
    const dir = mkdtempSync(path.join(tmpdir(), "variants-accept-"));
    try {
      const file = path.join(dir, "metrics-accepted.jsonl");
      writeFileSync(
        file,
        [
          { round: "중2/2026-1", level: "mid", line: "가", reason: "리드" },
          { round: "중2/2026-1", level: "low", line: "나", reason: "리드" },
          { round: "중2/2025-1", level: "mid", line: "다", reason: "리드" },
        ]
          .map((e) => JSON.stringify(e))
          .join("\n") + "\n",
      );
      expect([...acceptedMetricsLines(REF, "mid", file)]).toEqual(["가"]);
      expect(acceptedMetricsLines(REF, "high", path.join(dir, "없음"))).toEqual(
        new Set(),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("3차 반영 — 사는 도중의 덮기도 장부에(3S5)", () => {
  it("덮기가 닫힌 문을 열 때 처음 한 번 «사는 도중» 줄 · 안 닫혔으면 적지 않는다 · 덮기가 없으면 닫힌다", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "variants-guard-"));
    try {
      const file = path.join(dir, "budget-overrides.jsonl");
      let round = 1.0;
      const guard = spendingGuard({
        ref: REF,
        argv: ["--over-cap-ok", "리드 승인 — 시험"],
        budget: DEFAULT_BUDGET,
        command: "qa-clips low",
        overridesFile: file,
        roundSpent: () => round,
        totalSpent: () => 0,
      });
      expect(guard()).toEqual({ open: true, why: null });
      expect(existsSync(file)).toBe(false);
      round = 2.5;
      expect(guard()).toEqual({ open: true, why: null });
      expect(guard().open).toBe(true);
      const lines = readFileSync(file, "utf8")
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        command: "qa-clips low — 사는 도중",
        during: true,
        roundSpentUsd: 2.5,
        reason: "리드 승인 — 시험",
        over: [expect.stringMatching(/회차/)],
      });
      const closed = spendingGuard({
        ref: REF,
        argv: [],
        budget: DEFAULT_BUDGET,
        overridesFile: file,
        roundSpent: () => 2.5,
        totalSpent: () => 0,
      });
      expect(closed().open).toBe(false);
      expect(readFileSync(file, "utf8").trim().split("\n")).toHaveLength(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("3차 반영 — 그림: 맡긴 목록 · 한도 · 다시 합성 먼저(3F3 · 3S1 · 3F2 · 3S4)", () => {
  const TSX = path.resolve("node_modules/.bin/tsx");
  const dirOf = path.resolve("scripts/listening-practice/variants");
  const R = ["--grade", "중2", "--round", "2026-1", "--level", "low"];
  let root: string;
  let low: string;
  const run = (script: string, ...args: string[]) =>
    spawnSync(TSX, [path.join(dirOf, script), ...args], {
      env: { ...process.env, LISTENING_VARIANTS_TEST_ROOT: root },
      encoding: "utf8",
      timeout: 120_000,
    });
  const sha = (file: string) =>
    createHash("sha256").update(readFileSync(file)).digest("hex");
  const image = (c: number) => path.join(low, "images", `q01-c${c}.png`);
  const manifest = () =>
    JSON.parse(
      readFileSync(path.join(low, "images", "manifest.json"), "utf8"),
    ) as Record<string, string>;
  const writeSource = (source: VariantSource) =>
    writeFileSync(path.join(low, "source.json"), JSON.stringify(source));
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "variants-3rd-"));
    low = path.join(root, "listening-variants", "중2", "2026-1", "low");
    mkdirSync(path.join(low, "images"), { recursive: true });
    const source = makeSource();
    writeSource(source);
    const spans = itemSpans(
      placeTimeline(planSetAudio(source), () => 24_000),
      sharedWithMap(source),
    );
    writeFileSync(
      path.join(low, "set.json"),
      JSON.stringify(toPracticeSet(source, spans, REF)),
    );
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("listRowRefusal — 이미 있던 칸 · 목록보다 먼저 있던 그림 · 바뀐 설명 · 없는 칸", () => {
    const ok = {
      status: "missing",
      briefSha256: "b",
      imageMtimeMs: 10_000,
      listedAtMs: 10_000,
      currentBrief: "b",
    };
    expect(listRowRefusal(ok)).toBeNull();
    expect(
      listRowRefusal({ ...ok, imageMtimeMs: 10_000 - LIST_TIME_SLACK_MS }),
    ).toBeNull();
    expect(listRowRefusal({ ...ok, status: "brief_changed" })).toMatch(
      /이미 그림이 있던 칸/,
    );
    expect(listRowRefusal({ ...ok, status: "unrecorded" })).toMatch(
      /이미 그림이 있던 칸/,
    );
    expect(
      listRowRefusal({ ...ok, imageMtimeMs: 10_000 - LIST_TIME_SLACK_MS - 1 }),
    ).toMatch(/목록보다 먼저/);
    expect(listRowRefusal({ ...ok, currentBrief: "c" })).toMatch(/설명이 바뀜/);
    expect(listRowRefusal({ ...ok, currentBrief: undefined })).toMatch(
      /칸이 없음/,
    );
  });

  it("record-image --from — 맡긴 목록만 적는다 · 덮지 않는 목록 · PNG 아님 · images 밖 · 한 장 적기의 알림(3F3 · 3S4)", () => {
    const handed = path.join(root, "맡긴-목록.json");
    expect(
      run(
        "attach-images.ts",
        "--list-pending",
        ...R.slice(0, 4),
        "--out",
        handed,
      ).status,
    ).toBe(0);
    const rows = JSON.parse(readFileSync(handed, "utf8")) as {
      file: string;
      status: string;
      briefSha256: string;
      listedAt: string;
      sourceSha256: string;
    }[];
    expect(rows).toHaveLength(5);
    for (const row of rows) {
      expect(Number.isFinite(Date.parse(row.listedAt))).toBe(true);
      expect(row.sourceSha256).toBe(sha(path.join(low, "source.json")));
    }
    // 남은 칸을 보려고 같은 이름으로 다시 뽑으면 덮지 않는다.
    const handedText = readFileSync(handed, "utf8");
    const again = run(
      "attach-images.ts",
      "--list-pending",
      ...R.slice(0, 4),
      "--out",
      handed,
    );
    expect(again.status).toBe(1);
    expect(again.stderr).toMatch(/덮지 않습니다/);
    expect(readFileSync(handed, "utf8")).toBe(handedText);
    // 그림 두기 — c1 ~ c3 은 맞게, c4 는 목록보다 한 시간 앞, c5 는 PNG 아님.
    for (const c of [1, 2, 3, 4]) writeFileSync(image(c), pngHeader(300, 300));
    const hourBefore = (Date.parse(rows[0].listedAt) - 3_600_000) / 1000;
    utimesSync(image(4), hourBefore, hourBefore);
    writeFileSync(image(5), "그림이 아닌 글");
    const first = run("record-image.ts", "--from", handed);
    expect(first.status).toBe(1);
    expect(first.stdout).toMatch(
      /q01-c4\.png: 그림 파일이 목록보다 먼저 있었음/,
    );
    expect(first.stdout).toMatch(/q01-c5\.png: PNG 가 아님/);
    expect(first.stdout).toMatch(/적은 그림 3장 · 거절 2/);
    expect(Object.keys(manifest())).toEqual([
      "q01-c1.png",
      "q01-c2.png",
      "q01-c3.png",
    ]);
    const recorded = manifest();
    // 설명이 바뀐 뒤(보기 1 · 2 차례 바꿈) — 새로 뽑은 목록은 «이미 있던 칸», 맡긴 목록은 «설명이 바뀜».
    const swapped = JSON.parse(JSON.stringify(makeSource()));
    [swapped.items[0].choices[0], swapped.items[0].choices[1]] = [
      swapped.items[0].choices[1],
      swapped.items[0].choices[0],
    ];
    writeSource(variantSourceSchema.parse(swapped));
    const remaining = path.join(root, "남은-칸.json");
    expect(
      run(
        "attach-images.ts",
        "--list-pending",
        ...R.slice(0, 4),
        "--out",
        remaining,
      ).status,
    ).toBe(0);
    const second = run("record-image.ts", "--from", remaining);
    expect(second.status).toBe(1);
    expect(second.stdout).toMatch(
      /q01-c1\.png: 목록을 뽑을 때 이미 그림이 있던 칸\(brief_changed\)/,
    );
    expect(manifest()).toEqual(recorded);
    const third = run("record-image.ts", "--from", handed);
    expect(third.stdout).toMatch(
      /q01-c1\.png: 목록 뒤에 그 칸의 그림 설명이 바뀜/,
    );
    expect(third.stdout).toMatch(
      /q01-c2\.png: 목록 뒤에 그 칸의 그림 설명이 바뀜/,
    );
    expect(third.stdout).toMatch(/목록 뒤에 원고가 바뀜/);
    expect(manifest()).toEqual(recorded);
    // 한 장 적기 — 지금 원고와 다른 지문이면 적되 알린다(I4).
    const one = run(
      "record-image.ts",
      ...R,
      "--file",
      "q01-c1.png",
      "--brief",
      rows[0].briefSha256,
    );
    expect(one.stdout).toMatch(/다른 지문이라 붙지 않습니다/);
    // images/ 밖 자리가 든 목록은 아무것도 적지 않는다(I1).
    const outside = path.join(root, "밖.json");
    writeFileSync(
      outside,
      JSON.stringify([
        { ...rows[2], file: path.join(root, "elsewhere", "q01-c3.png") },
      ]),
    );
    const bad = run("record-image.ts", "--from", outside);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toMatch(/images\/ 밖 자리/);
  }, 180_000);

  it("붙이기 — 원고가 바뀐 판은 붙이지 않는다(지문) · 옛 합성은 지문을 적고 붙인다(3F2)", () => {
    const source = makeSource();
    for (let c = 1; c <= 5; c++) writeFileSync(image(c), pngHeader(300, 300));
    writeFileSync(
      path.join(low, "images", "manifest.json"),
      JSON.stringify(paired(source).manifest),
    );
    const sourceFile = path.join(low, "source.json");
    const setFile = path.join(low, "set.json");
    const synthesisFile = path.join(low, "synthesis.json");
    const original = readFileSync(sourceFile);
    writeFileSync(
      synthesisFile,
      JSON.stringify({ level: "low", sourceSha256: sha(sourceFile) }),
    );
    // 번역 한 줄만 고침 — 그림 설명 · 소리는 같다. set.json 의 시각을 더 새것으로 두어도(붙이기가 다시 쓴 꼴) 막는다.
    const edited = JSON.parse(original.toString("utf8"));
    edited.items[1].lines[0].ko = "고친 번역.";
    writeFileSync(sourceFile, JSON.stringify(edited));
    const later = Date.now() / 1000 + 60;
    utimesSync(setFile, later, later);
    const setBefore = readFileSync(setFile, "utf8");
    const refused = run("attach-images.ts", ...R);
    expect(refused.status).toBe(1);
    expect(refused.stdout).toMatch(
      /원고가 세트를 지은 뒤에 바뀜 — 붙이지 않음/,
    );
    expect(readFileSync(setFile, "utf8")).toBe(setBefore);
    // 원고를 되돌리면 붙는다.
    writeFileSync(sourceFile, original);
    const attached = run("attach-images.ts", ...R);
    expect(attached.status).toBe(0);
    expect(attached.stdout).toMatch(/정식 열쇠로 붙였습니다/);
    // 옛 합성(지문 없음) — 시각으로 새것이 아니면 지문을 적고 붙인다.
    writeFileSync(setFile, setBefore);
    writeFileSync(synthesisFile, JSON.stringify({ level: "low", clips: 3 }));
    const past = Date.now() / 1000 - 600;
    utimesSync(sourceFile, past, past);
    const backfilled = run("attach-images.ts", ...R);
    expect(backfilled.status).toBe(0);
    expect(JSON.parse(readFileSync(synthesisFile, "utf8"))).toEqual({
      level: "low",
      clips: 3,
      sourceSha256: sha(sourceFile),
    });
    // 옛 합성 + 원고가 set.json 보다 새것 — 붙이지 않고 지문도 적지 않는다.
    writeFileSync(setFile, setBefore);
    writeFileSync(synthesisFile, JSON.stringify({ level: "low" }));
    utimesSync(setFile, past - 60, past - 60);
    const legacyStale = run("attach-images.ts", ...R);
    expect(legacyStale.status).toBe(1);
    expect(JSON.parse(readFileSync(synthesisFile, "utf8"))).toEqual({
      level: "low",
    });
  }, 180_000);

  it("큰 그림 — 한도를 넘으면 붙이지 않고 · --shrink 는 줄여(원본은 .orig) 붙인다(3S1)", async () => {
    expect(imageOverLimit({ width: 300, height: 300, bytes: 10 })).toBeNull();
    expect(
      imageOverLimit({
        width: 300,
        height: 300,
        bytes: PRACTICE_IMAGE_MAX_BYTES + 1,
      }),
    ).toMatch(/> 2MB/);
    expect(imageOverLimit({ width: 4001, height: 10 })).toMatch(/4000px/);
    const source = makeSource();
    const pureSet = toPracticeSet(
      source,
      itemSpans(
        placeTimeline(planSetAudio(source), () => 24_000),
        sharedWithMap(source),
      ),
      REF,
    );
    const pure = attachImages(
      pureSet,
      REF,
      "low",
      (name) =>
        name === "q01-c2.png"
          ? { width: 300, height: 300, bytes: PRACTICE_IMAGE_MAX_BYTES + 1 }
          : { width: 300, height: 300, bytes: 100 },
      paired(source),
    );
    expect(pure.tooLarge).toEqual([
      { fileName: "q01-c2.png", why: expect.stringMatching(/2MB/) },
    ]);
    expect(pure.set).toBe(pureSet);
    // 명령째로 — 잡음 그림(2MB 넘음)을 하나 둔다.
    const sharp = (await import("sharp")).default;
    const noisy = await sharp({
      create: {
        width: 1100,
        height: 1100,
        channels: 3,
        background: { r: 128, g: 128, b: 128 },
        noise: { type: "gaussian", mean: 128, sigma: 70 },
      },
    })
      .png({ compressionLevel: 0 })
      .toBuffer();
    expect(noisy.length).toBeGreaterThan(PRACTICE_IMAGE_MAX_BYTES);
    for (let c = 1; c <= 4; c++) writeFileSync(image(c), pngHeader(300, 300));
    writeFileSync(image(5), noisy);
    writeFileSync(
      path.join(low, "images", "manifest.json"),
      JSON.stringify(paired(source).manifest),
    );
    const setFile = path.join(low, "set.json");
    const setBefore = readFileSync(setFile, "utf8");
    const refused = run("attach-images.ts", ...R);
    expect(refused.status).toBe(1);
    expect(refused.stdout).toMatch(/큰 그림 1 — 바꾸지 않음 \(q01-c5\.png/);
    expect(readFileSync(setFile, "utf8")).toBe(setBefore);
    const shrunk = run("attach-images.ts", ...R, "--shrink");
    expect(shrunk.status).toBe(0);
    expect(shrunk.stdout).toMatch(/줄임 q01-c5\.png/);
    expect(shrunk.stdout).toMatch(/정식 열쇠로 붙였습니다/);
    const after = readFileSync(image(5));
    expect(after.length).toBeLessThanOrEqual(PRACTICE_IMAGE_MAX_BYTES);
    expect(pngSize(after)).not.toBeNull();
    expect(
      readFileSync(path.join(low, "images", ".orig", "q01-c5.png")).equals(
        noisy,
      ),
    ).toBe(true);
    const set = JSON.parse(readFileSync(setFile, "utf8"));
    expect(set.items[0].choices[4].image.width).toBe(pngSize(after)!.width);
    // 줄이기는 한도 안에 든 그림을 건드리지 않는다.
    expect(
      readFileSync(image(1)).equals(Buffer.from(pngHeader(300, 300))),
    ).toBe(true);
    // 다시 그린 큰 그림을 또 줄여도 .orig 에는 첫 원본이 남는다(4S3 — 한 번만 둔다).
    const redrawn = await sharp({
      create: {
        width: 1150,
        height: 1150,
        channels: 3,
        background: { r: 100, g: 100, b: 100 },
        noise: { type: "gaussian", mean: 100, sigma: 70 },
      },
    })
      .png({ compressionLevel: 0 })
      .toBuffer();
    expect(redrawn.length).toBeGreaterThan(PRACTICE_IMAGE_MAX_BYTES);
    writeFileSync(image(5), redrawn);
    expect(run("attach-images.ts", ...R, "--shrink").status).toBe(0);
    expect(
      readFileSync(path.join(low, "images", ".orig", "q01-c5.png")).equals(
        noisy,
      ),
    ).toBe(true);
    const direct = await shrinkToLimits(noisy);
    expect(direct!.bytes.length).toBeLessThanOrEqual(PRACTICE_IMAGE_MAX_BYTES);
    expect(pngSize(direct!.bytes)).toEqual({
      width: direct!.width,
      height: direct!.height,
    });
  }, 180_000);
});

describe("4차 반영 — 요일 · 달 · 호칭 · 수 낱말은 NGSL 이어도 뜻을 가른다(4F1)", () => {
  it("NGSL 낱말인 달(May · March) · 호칭(Miss) · 수 낱말(dozen)이 다르게 들리면 흠", () => {
    for (const [ref, heard, names, miss] of [
      ["The test is in May.", "The test is in March.", [], "may"],
      ["The test is in March.", "The test is in May.", [], "march"],
      ["The test is in May.", "The test is in June.", [], "may"],
      ["See you on the 5th of May.", "See you on the 5th of March.", [], "may"],
      ["March 3rd is the day.", "May 3rd is the day.", [], "march"],
      ["Miss Kim is here.", "Mrs. Kim is here.", ["kim"], "miss"],
      ["Excuse me, Miss.", "Excuse me, Mrs.", [], "miss"],
      ["Buy a dozen eggs.", "Buy a few eggs.", [], "dozen"],
      ["Buy a dozen eggs.", "Buy eggs.", [], "dozen"],
    ] as const) {
      const result = lineErrors([ref], heard, [...names]);
      expect(
        result.criticalMisses.map((m) => m.ref),
        `${ref} / ${heard}`,
      ).toEqual([miss]);
      expect(result.spellingVariants, `${ref} / ${heard}`).toEqual([]);
    }
  });
  it("호칭은 같은 무리면 표기 차이(Miss ≈ Ms) · 조동사 may · 동사 march · miss 는 그대로 바뀜", () => {
    const sameFamily = lineErrors(["Miss Kim is here."], "Ms. Kim is here.", [
      "kim",
    ]);
    expect(sameFamily.criticalMisses).toEqual([]);
    expect(sameFamily.spellingVariants).toEqual([
      { name: "miss", heard: "ms", kind: "title" },
    ]);
    for (const [ref, heard] of [
      ["May I help you?", "Can I help you?"],
      ["Excuse me, May I come in?", "Excuse me, Can I come in?"],
      ["You may go now.", "You can go now."],
      ["We march at noon.", "We marched at noon."],
      ["I miss you.", "I kiss you."],
      ["Did you miss the bus?", "Did you kiss the bus?"],
    ]) {
      const result = lineErrors([ref], heard, []);
      expect(result.criticalMisses, `${ref} / ${heard}`).toEqual([]);
      expect(result.substitutions, `${ref} / ${heard}`).toBe(1);
    }
  });
  it("조동사 May 는 «May + 대명사» 꼴일 때만 — 앞에 전치사 · 뒤에 be 동사면 달(5S1)", () => {
    for (const [ref, heard, miss] of [
      ["May is my favorite month.", "June is my favorite month.", "may"],
      ["March is cold here.", "May is cold here.", "march"],
      ["May was warm.", "June was warm.", "may"],
      ["I was born in May I think.", "I was born in June I think.", "may"],
      ["It ends by May, I guess.", "It ends by June, I guess.", "may"],
      ["Since March we have met.", "Since May we have met.", "march"],
      ["Last May we went there.", "Last June we went there.", "may"],
      ["Wait until May.", "Wait until June.", "may"],
    ] as const) {
      expect(
        lineErrors([ref], heard, []).criticalMisses.map((m) => m.ref),
        `${ref} / ${heard}`,
      ).toEqual([miss]);
    }
    for (const [ref, heard] of [
      ["May I help you?", "Can I help you?"],
      ["May we sit here?", "Can we sit here?"],
      ["Yes. May you be happy.", "Yes. Can you be happy."],
      ["March forward, everyone.", "Marched forward, everyone."],
    ]) {
      const result = lineErrors([ref], heard, []);
      expect(result.criticalMisses, `${ref} / ${heard}`).toEqual([]);
    }
  });
  it("이름 열쇠는 요일 · 달을 붙이지 않는다 — «Fryday» 는 Friday 가 아니다(4S3)", () => {
    expect(
      lineErrors(["We meet on Friday."], "We meet on Fryday.", ["friday"])
        .criticalMisses,
    ).toEqual([{ ref: "friday", hyp: "fryday" }]);
    expect(
      lineErrors(["Ask Jisu about it."], "Ask Jisoo about it.", ["jisu"])
        .criticalMisses,
    ).toEqual([]);
  });
});

describe("4차 반영 — 전사 쪽 수 쪼개기도 같은 토막일 때만 한 수(4S1)", () => {
  const misses = (ref: string, heard: string) =>
    lineErrors([ref], heard, []).criticalMisses;
  it("원고 «45» 를 «4, 5» · «four or five» 로 들으면 흠 · 붙어 있으면 같은 수", () => {
    expect(misses("We need 45 chairs.", "We need 4, 5 chairs.")).not.toEqual(
      [],
    );
    expect(
      misses("We need 45 chairs.", "We need four or five chairs."),
    ).not.toEqual([]);
    expect(
      misses("Call me at 4721 tonight.", "Call me at 47 21 tonight."),
    ).toEqual([]);
  });
});

describe("4차 반영 — 8단계 받기 · 판 사이 신선도(4S2)", () => {
  const measured = {
    originalStructureSha256: "o",
    levels: {
      low: { sourceSha256: "sl", timelineSha256: "tl" },
      mid: { sourceSha256: "sm", timelineSha256: "tm" },
      high: { sourceSha256: "sh", timelineSha256: "th" },
    },
  };
  const verdict = (over: Partial<MetricsVerdict> = {}): MetricsVerdict => ({
    beforeSynthesis: false,
    failures: ["mid 대화 구간 속도 원본 대비 92.3%"],
    unmeasured: [],
    inputs: measured,
    ...over,
  });
  const current = (
    levels = measured.levels,
  ): NonNullable<ReviewInput["metrics"]>["current"] => ({
    originalStructureSha256: "o",
    sourceSha256: levels.mid.sourceSha256,
    timelineSha256: levels.mid.timelineSha256,
    levels,
  });
  it("다른 판의 원고 · 차례표가 바뀌어도 사다리가 바뀌니 «다시 대기»", () => {
    expect(metricsStale(verdict(), "mid", current())).toBe(false);
    expect(
      metricsStale(
        verdict(),
        "mid",
        current({
          ...measured.levels,
          high: { sourceSha256: "sh2", timelineSha256: "th" },
        }),
      ),
    ).toBe(true);
    expect(
      metricsStale(
        verdict(),
        "mid",
        current({
          ...measured.levels,
          low: { sourceSha256: "sl", timelineSha256: "tl2" },
        }),
      ),
    ).toBe(true);
    expect(
      metricsStale(verdict({ beforeSynthesis: true }), "mid", current()),
    ).toBe(true);
  });
  it("받기 — 합성 전에 잰 값 · 다른 판이 바뀐 값은 받지 않는다 · 받은 줄에 그때의 입력 지문을 적는다", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "variants-accept4-"));
    try {
      const file = path.join(dir, "metrics-accepted.jsonl");
      const metrics = (v: MetricsVerdict, now = current()) => ({
        verdict: v,
        current: now,
        accepted: new Set<string>(),
      });
      expect(() =>
        acceptMetrics(
          REF,
          "mid",
          "리드",
          file,
          metrics(verdict({ beforeSynthesis: true })),
        ),
      ).toThrow(/먼저 metrics\.ts/);
      expect(() =>
        acceptMetrics(
          REF,
          "mid",
          "리드",
          file,
          metrics(
            verdict(),
            current({
              ...measured.levels,
              high: { sourceSha256: "sh2", timelineSha256: "th" },
            }),
          ),
        ),
      ).toThrow(/먼저 metrics\.ts/);
      expect(existsSync(file)).toBe(false);
      expect(
        acceptMetrics(REF, "mid", "리드", file, metrics(verdict())),
      ).toEqual(["mid 대화 구간 속도 원본 대비 92.3%"]);
      const entry = JSON.parse(readFileSync(file, "utf8").trim());
      expect(entry).toMatchObject({
        round: "중2/2026-1",
        level: "mid",
        line: "mid 대화 구간 속도 원본 대비 92.3%",
        reason: "리드",
        inputs: measured,
      });
      expect([...acceptedMetricsLines(REF, "mid", file)]).toEqual([
        "mid 대화 구간 속도 원본 대비 92.3%",
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
