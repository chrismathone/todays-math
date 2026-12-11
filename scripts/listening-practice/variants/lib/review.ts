/**
 * 변형 세트의 «검수 끝» 표지 — 판 폴더마다 `review.json`(원본 연습 세트의 `review.json` 과 같은 결: `review: []` 이면 끝,
 * 남으면 항목마다 까닭). 세트 저장소의 싣기는 «검수를 마친 회차만» 싣는다(리드 2026-12-11).
 *
 * 넷을 본다(순수 — 파일은 `review-set.ts` 가 읽어 넘긴다):
 *   ① 정답 없는 풀이(`blind-solve/{판}.json` → `round2.json` → `round3.json` … 의 문항별 마지막 풀이)가 `set.json` 정답과 다 맞음.
 *      풀이에 풀이지 지문(`sheet` — `solve-sheet.ts --stamp`)이 있으면 그 문항 풀이지가 지금과 다를 때, 없는 옛 풀이는
 *      원고(`source.json`)가 마지막 풀이 파일보다 새것일 때 «다시 풀이 대기».
 *   ② 조각 검사(`clip-qa.json`) 남은 흠 0 — 지금 원고의 조각을 다 봤어야 한다. 이름 표기 차이는 «사람 청취 필요»로 남긴다(막지 않음).
 *   ③ 문항 전사 검사(`transcript-check.json`) 통과 — 세트 WER ≤ 1% · 틀리게 들린 수 · 이름 0 · 발문 CER ≤ 10% · `feedback` 0.
 *      세트 음원보다 옛것이면 «다시 검사 대기». 옛 도구의 결과는 한 담화 두 문항의 20번 발문을 안 견줬다 — 그 세트는 «새 도구로 다시».
 *   ④ 그림 열쇠에 `pending/` 이 없음 — 있으면 «그림 대기 N».
 *   ⑤ 8단계 잰 값(`metrics.json` 의 `verdict` — 사다리 · 속도 · 겹침 · 길이 · 정답 분포)에 이 판 · 회차 전체의 기준 밖 줄이
 *      없음(3차 검토 3S3). 리드가 받은 줄(`_shared/metrics-accepted.jsonl`)은 뺀다. 잰 뒤에 원고 · 차례표 · 원본 잰 값이
 *      바뀌었으면 «metrics 다시 대기» — 세 판 가운데 어느 판이 바뀌어도(사다리는 세 판으로 잰다 — 4S2).
 * 그 앞에: `set.json` 이 있고 계약 parse 를 통과하고, 지금 원고 · 고른 녹음과 같은 음원이어야 한다(아니면 «다시 합성 대기»).
 *   «원고가 세트보다 새것»은 합성이 남긴 원고 지문(`synthesis.json` 의 `sourceSha256`)으로 가린다 — 시각으로 가리면
 *   그림 붙이기가 `set.json` 을 다시 쓸 때 신호가 지워진다(3차 검토 3F2). 지문이 없는 옛 합성만 시각으로.
 */
import type { ListeningPracticeSet } from "../../../../src/contracts/listeningPractice.contract";
import type { VariantLevel } from "./paths";
import type { VariantSource } from "./source";

export const REVIEW_LIMITS = { setWer: 0.01, promptCer: 0.1 } as const;

export interface ReviewEntry {
  reason: string;
  note: string;
  [extra: string]: unknown;
}

export interface SolveEntry {
  number: number;
  answer: number;
  /** 그 문항 풀이지의 지문(`solve-sheet.ts --stamp`) — 옛 풀이에는 없다. */
  sheet?: string;
}

export interface SolveFile {
  /** `low.json` · `round2.json` … */
  name: string;
  mtimeMs: number;
  entries: SolveEntry[];
}

const LEVEL_NAMES: readonly string[] = ["low", "mid", "high"];

/** 풀이 파일 이름 → 판 파일이면 그 판 · `roundN.json` 이면 null · 그 밖은 undefined(풀이 파일이 아님). */
export function solveFileLevel(name: string): VariantLevel | null | undefined {
  const base = name.replace(/\.json$/, "");
  if (base === name) return undefined;
  if (LEVEL_NAMES.includes(base)) return base as VariantLevel;
  return /^round\d+$/.test(base) ? null : undefined;
}

/** 풀이 파일의 항목을 판과 함께 하나씩 바꾼 새 값 — 세 꼴(판 파일의 목록 · `{판: [...]}` · `[{set: 판}]`)을 그대로 지킨다. */
export function mapSolveEntries(
  json: unknown,
  fileLevel: VariantLevel | null,
  fn: (
    entry: Record<string, unknown>,
    level: VariantLevel,
  ) => Record<string, unknown>,
): unknown {
  const mapList = (list: unknown[], level: VariantLevel | null) =>
    list.map((entry) => {
      const e = entry as Record<string, unknown>;
      const own =
        level ??
        (LEVEL_NAMES.includes(e.set as string)
          ? (e.set as VariantLevel)
          : null);
      return own ? fn(e, own) : entry;
    });
  if (Array.isArray(json)) return mapList(json, fileLevel);
  if (json && typeof json === "object")
    return Object.fromEntries(
      Object.entries(json).map(([key, value]) =>
        LEVEL_NAMES.includes(key) && Array.isArray(value)
          ? [key, mapList(value, key as VariantLevel)]
          : [key, value],
      ),
    );
  return json;
}

/** 풀이 파일 하나에서 이 판의 풀이만 — `[{number, answer…}]` · `{low: [...]}` · `[{set: "low", …}]` 셋 다 받는다. */
export function solveEntriesFor(
  json: unknown,
  level: VariantLevel,
  fileLevel: VariantLevel | null,
): SolveEntry[] | null {
  const pick = (list: unknown[]) =>
    list.flatMap((entry) => {
      const e = entry as {
        number?: unknown;
        answer?: unknown;
        set?: unknown;
        sheet?: unknown;
      };
      if (typeof e.number !== "number" || typeof e.answer !== "number")
        return [];
      if (e.set !== undefined && e.set !== level) return [];
      return [
        {
          number: e.number,
          answer: e.answer,
          ...(typeof e.sheet === "string" ? { sheet: e.sheet } : {}),
        },
      ];
    });
  if (Array.isArray(json)) {
    if (fileLevel !== null) return fileLevel === level ? pick(json) : null;
    const entries = pick(json);
    return json.some((e) => (e as { set?: unknown }).set !== undefined) &&
      entries.length
      ? entries
      : null;
  }
  if (
    json &&
    typeof json === "object" &&
    Array.isArray((json as Record<string, unknown>)[level])
  )
    return pick((json as Record<string, unknown[]>)[level]);
  return null;
}

/** 풀이 파일의 차례 — 판 파일(첫 풀이) → round2 → round3 …. */
export const solveFileOrder = (name: string) => {
  const match = /^round(\d+)\.json$/.exec(name);
  return match ? Number(match[1]) : 1;
};

export interface ReviewInput {
  level: VariantLevel;
  source: VariantSource;
  /** 계약 parse 를 통과한 세트 — 없으면 null, parse 실패면 `setError`. */
  set: ListeningPracticeSet | null;
  setError?: string;
  mtimes: {
    source: number;
    set: number | null;
    audio: number | null;
    transcriptCheck: number | null;
  };
  /** 지금 원고 · 고른 녹음으로 지은 시각이 `timeline.json` 과 같은가(캐시에 없는 조각이 있으면 false). */
  synthesisCurrent: boolean;
  /** 지금 원고(`source.json`)의 지문. */
  sourceSha256?: string;
  /** 합성이 남긴 원고 지문(`synthesis.json` 의 `sourceSha256`) — 옛 합성에는 없다(null · 없음이면 시각으로). */
  synthesizedSourceSha256?: string | null;
  solves: SolveFile[];
  /** 지금 원고의 문항별 풀이지 지문(`solveSheetDigests`). */
  sheetDigests: Map<number, string>;
  /** 지금 원고의 조각(id → 글). */
  clips: Map<string, string>;
  clipQa: {
    transcriptKey?: string;
    stillDefective?: { clipId: string; defects: string[] }[];
    nameSpellingOnly?: { clipId: string }[];
    spellingVariants?: {
      clipId: string;
      name: string;
      heard: string;
      kind?: string;
    }[];
    results?: { clipId: string; text: string }[];
  } | null;
  /**
   * 8단계 잰 값과 지금 입력의 지문 · 리드가 받은 기준 밖 줄(⑤) — 없으면(옛 시험) 보지 않는다. `review-set.ts` 는 늘 준다.
   */
  metrics?: {
    verdict: MetricsVerdict | null;
    current: {
      originalStructureSha256: string | null;
      sourceSha256: string | null;
      timelineSha256: string | null;
      /**
       * 회차 세 판의 지금 지문 — 있으면 세 판을 다 견준다(4차 검토 4S2: 사다리 줄은 세 판의 원고로 잰다 — 다른 판의
       * 원고가 바뀌어도 «다시 대기»). `review-set.ts` 는 늘 준다.
       */
      levels?: Partial<
        Record<
          VariantLevel,
          { sourceSha256: string | null; timelineSha256: string | null }
        >
      >;
    };
    accepted: ReadonlySet<string>;
  };
  transcriptCheck: {
    transcriptKey?: string;
    setWer?: number;
    criticalMisses?: number;
    promptCer?: number;
    items?: {
      number: number;
      feedback?: unknown[];
      spellingVariants?: { name: string; heard: string; kind?: string }[];
    }[];
  } | null;
}

/** `metrics.json` 의 `verdict`(`metrics.ts` 가 쓴다). */
export interface MetricsVerdict {
  beforeSynthesis?: boolean;
  failures: string[];
  unmeasured: string[];
  inputs: {
    originalStructureSha256: string | null;
    levels: Partial<
      Record<
        VariantLevel,
        { sourceSha256: string | null; timelineSha256: string | null }
      >
    >;
  };
}

/** `metrics.json` 에서 `verdict` 를 읽는다 — 없거나 꼴이 틀리면 null. */
export function readMetricsVerdict(json: unknown): MetricsVerdict | null {
  const verdict = (json as { verdict?: unknown } | null)?.verdict as
    Partial<MetricsVerdict> | undefined;
  if (
    !verdict ||
    !Array.isArray(verdict.failures) ||
    !Array.isArray(verdict.unmeasured) ||
    !verdict.inputs ||
    typeof verdict.inputs !== "object" ||
    !verdict.inputs.levels
  )
    return null;
  return verdict as MetricsVerdict;
}

/**
 * 그 판에 걸리는 8단계 줄 — 판 이름으로 시작하는 줄(«mid 대화 구간 속도 …»)은 그 판에만, 판 이름이 없는 줄(사다리 ·
 * 원본 속도)은 회차 전체라 세 판 모두에. 잴 것이 없던 줄은 «잴 것 없음: » 을 붙인다.
 */
export function metricsLinesFor(
  level: VariantLevel,
  verdict: Pick<MetricsVerdict, "failures" | "unmeasured">,
): string[] {
  const mine = (line: string) =>
    line.startsWith(`${level} `) || !/^(low|mid|high) /.test(line);
  return [
    ...verdict.failures.filter(mine),
    ...verdict.unmeasured.filter(mine).map((line) => `잴 것 없음: ${line}`),
  ];
}

/**
 * 8단계 잰 값이 지금 입력과 어긋나는가 — 합성 전에 잼 · 원본 잰 값 · 이 판의 원고 · 차례표, `current.levels` 가 있으면
 * 회차 세 판 모두(4S2). 표지(⑤)와 받기(`review-set --accept-metrics`)가 같이 쓴다.
 */
export function metricsStale(
  verdict: MetricsVerdict,
  level: VariantLevel,
  current: NonNullable<ReviewInput["metrics"]>["current"],
): boolean {
  if (verdict.beforeSynthesis) return true;
  if (
    verdict.inputs.originalStructureSha256 !== current.originalStructureSha256
  )
    return true;
  const now: NonNullable<typeof current.levels> = {
    ...current.levels,
    [level]: {
      sourceSha256: current.sourceSha256,
      timelineSha256: current.timelineSha256,
    },
  };
  for (const [l, cur] of Object.entries(now) as [
    VariantLevel,
    { sourceSha256: string | null; timelineSha256: string | null },
  ][]) {
    const measured = verdict.inputs.levels[l];
    if (
      !measured ||
      measured.sourceSha256 !== cur.sourceSha256 ||
      measured.timelineSha256 !== cur.timelineSha256
    )
      return true;
  }
  return false;
}

/** 사람이 들을 표기 차이 한 줄 — 이름 · 호칭(Ms. ≈ Miss) · 감탄사, «∅» 는 이름을 알려 주면 맞던 빠짐. */
function spellingLabel(v: { name: string; heard: string; kind?: string }) {
  const label =
    v.kind === "title" ? "호칭" : v.kind === "interjection" ? "감탄사" : "이름";
  return v.heard === "∅"
    ? `${label} ${v.name} 빠짐(같은 녹음을 이름을 알려 주고 받아 적으면 맞음)`
    : `${label} ${v.name} ≈ ${v.heard}`;
}

/** `synthesis.json` 에 합성이 남긴 원고 지문 — 없거나 꼴이 틀리면 null(옛 합성 — 표지는 시각으로 가린다). */
export function recordedSourceSha256(
  synthesis: { sourceSha256?: unknown } | null,
): string | null {
  const value = synthesis?.sourceSha256;
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value)
    ? value
    : null;
}

/**
 * 원고가 세트를 지은 뒤에 바뀌었나(다시 합성 대기). 합성이 남긴 원고 지문이 있으면 지문으로 — 그림 붙이기가 `set.json` 을
 * 다시 써도 풀리지 않는다(3차 검토 3F2). 지문이 없는 옛 합성은 시각으로(원고가 `set.json` 보다 새것).
 */
export function sourceChangedSinceSynthesis(input: {
  sourceSha256?: string;
  synthesizedSourceSha256?: string | null;
  mtimes: { source: number; set: number | null };
}): boolean {
  if (input.synthesizedSourceSha256)
    return input.synthesizedSourceSha256 !== input.sourceSha256;
  return input.mtimes.set === null || input.mtimes.source > input.mtimes.set;
}

export function reviewSet(input: ReviewInput): {
  review: ReviewEntry[];
  humanListen: ReviewEntry[];
  checks: Record<string, unknown>;
} {
  const review: ReviewEntry[] = [];
  const humanListen: ReviewEntry[] = [];
  const checks: Record<string, unknown> = {};
  const { set, source } = input;

  // 0) 세트 · 음원이 지금 원고의 것인가.
  if (!set) {
    review.push(
      input.setError
        ? {
            reason: "set_invalid",
            note: `set.json 이 계약 parse 를 못 넘음: ${input.setError}`,
          }
        : { reason: "set_missing", note: "set.json 없음 — 합성 전" },
    );
  } else if (!input.synthesisCurrent || sourceChangedSinceSynthesis(input)) {
    review.push({
      reason: "resynthesis_pending",
      note: "원고 · 고른 녹음이 세트 음원보다 새것 — 다시 합성 대기",
    });
  }
  checks.synthesis = {
    current: Boolean(set) && input.synthesisCurrent,
    sourceBy: input.synthesizedSourceSha256 ? "지문" : "시각",
  };

  // ① 정답 없는 풀이.
  const solves = [...input.solves].sort(
    (a, b) => solveFileOrder(a.name) - solveFileOrder(b.name),
  );
  const latest = new Map<
    number,
    { answer: number; file: string; sheet?: string }
  >();
  for (const file of solves)
    for (const entry of file.entries)
      latest.set(entry.number, {
        answer: entry.answer,
        file: file.name,
        sheet: entry.sheet,
      });
  const lastSolveMs = solves.length
    ? Math.max(...solves.map((f) => f.mtimeMs))
    : null;
  let matched = 0;
  let legacy = 0;
  let byContent = 0;
  const changed: number[] = [];
  if (!solves.length)
    review.push({ reason: "blind_solve_missing", note: "정답 없는 풀이 없음" });
  else {
    for (const item of source.items) {
      const solved = latest.get(item.number);
      const answer =
        set?.items.find((i) => i.number === item.number)?.answer ?? item.answer;
      if (!solved)
        review.push({
          reason: "blind_solve_missing",
          number: item.number,
          note: `${item.number}번 풀이 없음`,
        });
      else if (solved.answer !== answer)
        review.push({
          reason: "blind_solve_mismatch",
          number: item.number,
          solved: solved.answer,
          answer,
          file: solved.file,
          note: `${item.number}번 풀이 ${solved.answer} ≠ 정답 ${answer}`,
        });
      else matched++;
      if (!solved) continue;
      if (solved.sheet === undefined) legacy++;
      else byContent++;
      if (
        solved.sheet !== undefined &&
        solved.sheet !== input.sheetDigests.get(item.number)
      )
        changed.push(item.number);
    }
    if (changed.length)
      review.push({
        reason: "blind_solve_pending",
        numbers: changed,
        note: `${changed.join(", ")}번 풀이지가 풀 때와 다름 — 다시 풀이 대기`,
      });
    // 풀이지 지문이 없는 옛 풀이는 시각으로 — 원고가 마지막 풀이 파일보다 새것이면 대기(닫힌 쪽).
    if (legacy && lastSolveMs !== null && input.mtimes.source > lastSolveMs)
      review.push({
        reason: "blind_solve_pending",
        note: "대본을 고친 뒤 다시 풀이 대기(원고가 마지막 풀이보다 새것)",
      });
  }
  checks.blindSolve = {
    files: solves.map((f) => f.name),
    items: source.items.length,
    matched,
    byContent,
    byTime: legacy,
  };

  // ② 조각 검사.
  const qa = input.clipQa;
  if (!qa)
    review.push({
      reason: "clip_qa_missing",
      note: "조각 검사(clip-qa.json) 없음",
    });
  else {
    const seen = new Map((qa.results ?? []).map((r) => [r.clipId, r.text]));
    const unseen = [...input.clips]
      .filter(([id, text]) => seen.get(id) !== text)
      .map(([id]) => id);
    if (unseen.length)
      review.push({
        reason: "clip_qa_pending",
        clips: unseen,
        note: `지금 원고의 조각 ${unseen.length}개를 조각 검사가 안 봤음 — 다시 검사 대기`,
      });
    for (const r of qa.stillDefective ?? [])
      review.push({
        reason: "clip_defect",
        clipId: r.clipId,
        defects: r.defects,
        note: `조각 ${r.clipId} 남은 흠: ${r.defects.join(", ")}`,
      });
    for (const r of qa.nameSpellingOnly ?? [])
      humanListen.push({
        reason: "name_spelling",
        clipId: r.clipId,
        note: `조각 ${r.clipId} 이름 표기 차이(이름을 알려 주면 맞음)`,
      });
    for (const v of qa.spellingVariants ?? [])
      humanListen.push({
        reason: "name_spelling",
        clipId: v.clipId,
        name: v.name,
        heard: v.heard,
        note: `조각 ${v.clipId} ${spellingLabel(v)}`,
      });
    checks.clipQa = {
      format: qa.transcriptKey ?? "옛 도구",
      stillDefective: qa.stillDefective?.length ?? 0,
      unseen: unseen.length,
    };
  }

  // ③ 문항 전사 검사.
  const tc = input.transcriptCheck;
  if (!tc)
    review.push({
      reason: "transcript_check_missing",
      note: "문항 전사 검사(transcript-check.json) 없음",
    });
  else {
    if (
      input.mtimes.audio !== null &&
      input.mtimes.transcriptCheck !== null &&
      input.mtimes.transcriptCheck < input.mtimes.audio
    )
      review.push({
        reason: "transcript_check_pending",
        note: "문항 전사 검사가 세트 음원보다 옛것 — 다시 검사 대기",
      });
    const passage = source.items.some((item) => item.sharedWith !== undefined);
    if (passage && !tc.transcriptKey)
      review.push({
        reason: "transcript_check_passage_prompt",
        note: "옛 도구의 검사라 한 담화 두 문항의 20번 발문을 안 견줌 — 새 도구로 다시(받아 둔 전사로 값 0)",
      });
    const failures: string[] = [];
    const setWer = tc.setWer ?? 1;
    const promptCer = tc.promptCer ?? 1;
    const feedback = (tc.items ?? []).reduce(
      (n, i) => n + (i.feedback?.length ?? 0),
      0,
    );
    if (setWer > REVIEW_LIMITS.setWer)
      failures.push(`세트 WER ${(setWer * 100).toFixed(2)}%`);
    if ((tc.criticalMisses ?? 1) > 0)
      failures.push(`틀리게 들린 수 · 이름 ${tc.criticalMisses ?? "?"}곳`);
    if (promptCer > REVIEW_LIMITS.promptCer)
      failures.push(`발문 CER ${(promptCer * 100).toFixed(1)}%`);
    if (feedback) failures.push(`feedback ${feedback}개`);
    if (failures.length)
      review.push({
        reason: "transcript_check_failed",
        failures,
        note: `문항 전사 검사 기준 밖: ${failures.join(" · ")}${tc.transcriptKey ? "" : "(옛 도구 — 새 도구로 다시 보면 표기 차이가 풀릴 수 있음)"}`,
      });
    for (const item of tc.items ?? [])
      for (const v of item.spellingVariants ?? [])
        humanListen.push({
          reason: "name_spelling",
          number: item.number,
          name: v.name,
          heard: v.heard,
          note: `${item.number}번 ${spellingLabel(v)}`,
        });
    checks.transcriptCheck = {
      format: tc.transcriptKey ?? "옛 도구",
      setWer,
      promptCer,
      criticalMisses: tc.criticalMisses ?? null,
      feedback,
    };
  }

  // ⑤ 8단계 잰 값(3S3) — 표지가 사다리 · 속도를 안 보면 기준 밖 판도 그림이 오면 «끝»이 된다.
  if (input.metrics) {
    const { verdict, current, accepted } = input.metrics;
    if (!verdict)
      review.push({
        reason: "metrics_missing",
        note: "8단계 잰 값(metrics.json 의 verdict)이 없음 — metrics.ts 를 돌리세요(값 0)",
      });
    else {
      if (metricsStale(verdict, input.level, current))
        review.push({
          reason: "metrics_pending",
          note: "8단계를 잰 뒤에 이 회차의 원고 · 차례표 · 원본 잰 값이 바뀜(또는 합성 전에 잼) — metrics.ts 다시 대기(값 0)",
        });
      else {
        const lines = metricsLinesFor(input.level, verdict);
        const open = lines.filter((line) => !accepted.has(line));
        if (open.length)
          review.push({
            reason: "metrics_out_of_band",
            lines: open,
            note: `8단계 기준 밖: ${open.join(" · ")} — 리드가 정할 때까지 대기(받으면 review-set --accept-metrics)`,
          });
        checks.metrics = {
          lines: lines.length,
          accepted: lines.length - open.length,
        };
      }
    }
  }

  // ④ 그림.
  if (set) {
    const keys = set.items.flatMap((item) => [
      ...(item.stemImage ? [item.stemImage.key] : []),
      ...item.choices.flatMap((c) => (c.kind === "image" ? [c.image.key] : [])),
    ]);
    const pending = keys.filter((key) => key.startsWith("pending/")).length;
    if (pending)
      review.push({
        reason: "images_pending",
        count: pending,
        note: `그림 대기 ${pending}`,
      });
    checks.images = { slots: keys.length, pending };
  }

  return { review, humanListen, checks };
}
