/**
 * 학생 기간 지표 · 취약 낱말 차례(학생 · 반) · 취약 유형. 순수 함수 — 판 · 실전의 신호(`runSignals` · `examSignals`)만 받는다.
 *
 * 🔴 «종합 성취 점수» 하나를 만들지 않는다(23번 문서 · 원장님 2026-09-17). 취약 낱말의 `priority` 는 **무엇을 다시 할지
 *    고르는 차례**일 뿐 학생 점수가 아니다 — 교사 응답에는 싣지 않고(서비스가 걷는다) 차례(`rank`)와 근거 수(틀린 글자 ·
 *    머뭇거림 · 지움 · 속도)만 낸다. 보고서 §4.4.
 * 🔴 시간 값은 중앙값과 표본 수(`MedianOf`) — 평균은 한 번 자리를 비운 학생에 끌린다. 이탈과 겹친 값은 이미 빠져 있고, 뺀 수를
 *    `excluded` 로 같이 낸다.
 */
import {
  CONFUSION_LIMIT,
  HESITATION_MS,
  SPEED_MIN_LETTERS,
  WEAK_WORD_HESITATION_SATURATION,
  WEAK_WORD_LIMIT,
  WEAK_WORD_PRIOR,
  WEAK_WORD_WEIGHTS,
} from "./constants";
import type {
  DictationSentenceSignal,
  DictationWordSignal,
} from "./dictationSignals";
import type { ExamSignals } from "./examSignals";
import type { RunSignals } from "./runSignals";
import { medianOf, type MedianOf } from "./timeline";

const rate = (part: number, whole: number) =>
  whole ? Math.round((100 * part) / whole) : null;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// ── 취약 낱말 ────────────────────────────────────────────────────

/**
 * 학생이 그 빈칸을 만난 한 번 — 글자를 쳤거나, 넘긴 문장에서 커서가 거기 멈췄다(친 글자가 0 이어도). 멈춘 낱말 뒤의 낱말은
 * 만나지 않았다(`unreached` — 검토 F5 · 따로 센다).
 */
const encountered = (w: DictationWordSignal) => w.keys > 0 || w.skipped;

/** 한 번 나온 낱말의 차례 값(0 ~ 1) — 성분과 무게는 `constants.ts` */
export function wordPriority(
  w: DictationWordSignal,
  ownLpm: number | null,
  hesitationMs = HESITATION_MS,
): number {
  const letters = Math.max(1, w.letters);
  const wrong = w.skipped ? 1 : clamp01(w.wrong / letters);
  const hesitation = clamp01(
    w.hesitationMs / (hesitationMs * WEAK_WORD_HESITATION_SATURATION),
  );
  const correction = clamp01(w.erases / letters);
  const slowness = ownLpm && w.lpm !== null ? clamp01(1 - w.lpm / ownLpm) : 0;
  return (
    WEAK_WORD_WEIGHTS.wrong * wrong +
    WEAK_WORD_WEIGHTS.hesitation * hesitation +
    WEAK_WORD_WEIGHTS.correction * correction +
    WEAK_WORD_WEIGHTS.slowness * slowness
  );
}

export interface WeakWord {
  rank: number;
  word: string;
  /** 만난 수 */
  occurrences: number;
  letters: number;
  wrongLetters: number;
  hesitations: number;
  hesitationMs: number;
  erases: number;
  /** 넘긴 문장에서 커서가 거기 멈춘 수 */
  skipped: number;
  /** 넘긴 문장에서 거기까지 닿지 않은 수(만남이 아니다 — 차례 값에 들지 않는다) */
  unreached: number;
  /** 그 낱말 안의 속도(맞은 글자/분) 중앙값 */
  lpm: MedianOf;
  /** 🔴 차례 값(학생 점수 아님) — 응답에 싣지 않는다 */
  priority: number;
}

export interface WordTotals {
  occurrences: number;
  letters: number;
  wrongLetters: number;
  hesitations: number;
  hesitationMs: number;
  erases: number;
  skipped: number;
  unreached: number;
  lpm: number[];
  sum: number;
}
/** 한 학생의 낱말마다 모은 값(만남 · 근거 수 · 나온 번마다의 값의 합) — 반 읽기는 학생마다 이것만 남겨 모은다 */
export function wordTotals(
  words: readonly DictationWordSignal[],
  ownLpm: number | null,
  hesitationMs?: number,
): Map<string, WordTotals> {
  const out = new Map<string, WordTotals>();
  const at = (text: string) => {
    let t = out.get(text);
    if (!t) {
      t = {
        occurrences: 0,
        letters: 0,
        wrongLetters: 0,
        hesitations: 0,
        hesitationMs: 0,
        erases: 0,
        skipped: 0,
        unreached: 0,
        lpm: [],
        sum: 0,
      };
      out.set(text, t);
    }
    return t;
  };
  for (const w of words) {
    if (w.unreached) at(w.text).unreached++;
    if (!encountered(w)) continue;
    const t = at(w.text);
    t.occurrences++;
    t.letters += w.letters;
    t.wrongLetters += w.wrong;
    t.hesitations += w.hesitations;
    t.hesitationMs += w.hesitationMs;
    t.erases += w.erases;
    if (w.skipped) t.skipped++;
    if (w.lpm !== null) t.lpm.push(w.lpm);
    t.sum += wordPriority(w, ownLpm, hesitationMs);
  }
  return out;
}
const byPriority = <T extends { priority: number; word: string }>(
  rows: T[],
  count: (row: T) => number,
) =>
  rows
    .filter((r) => r.priority > 0)
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        count(b) - count(a) ||
        (a.word < b.word ? -1 : a.word > b.word ? 1 : 0),
    );

/** 한 학생의 취약 낱말 차례 — `ownLpm` 은 그 학생의 «낱말 안» 속도(`ownWordLpm`) */
export function weakWordRanking(
  words: readonly DictationWordSignal[],
  ownLpm: number | null,
  options: { limit?: number; hesitationMs?: number } = {},
): WeakWord[] {
  const rows = [...wordTotals(words, ownLpm, options.hesitationMs)]
    .filter(([, t]) => t.occurrences > 0)
    .map(([word, t]) => ({
      rank: 0,
      word,
      occurrences: t.occurrences,
      letters: t.letters,
      wrongLetters: t.wrongLetters,
      hesitations: t.hesitations,
      hesitationMs: t.hesitationMs,
      erases: t.erases,
      skipped: t.skipped,
      unreached: t.unreached,
      lpm: medianOf(t.lpm),
      priority: t.sum / (t.occurrences + WEAK_WORD_PRIOR),
    }));
  return byPriority(rows, (r) => r.occurrences)
    .slice(0, options.limit ?? WEAK_WORD_LIMIT)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export interface ClassWeakWord {
  rank: number;
  word: string;
  /** 그 낱말을 만난 학생 · 그 가운데 차례 값이 0 보다 큰(어려워한) 학생 */
  students: number;
  struggled: number;
  occurrences: number;
  wrongLetters: number;
  hesitations: number;
  erases: number;
  skipped: number;
  /** 🔴 차례 값(점수 아님) — 응답에 싣지 않는다 */
  priority: number;
}

/**
 * 반 전체의 취약 낱말 차례 — 학생마다 그 낱말의 차례 값을 내고(위와 같은 셈), 학생끼리는 같은 무게로 모은다
 * (한 학생이 여러 번 만난 낱말이 반을 덮지 않게): Σ 학생 값 / (만난 학생 + `WEAK_WORD_PRIOR`).
 */
export function classWeakWordRanking(
  students: readonly {
    studentId: string;
    words: readonly DictationWordSignal[];
    ownLpm: number | null;
  }[],
  options: { limit?: number; hesitationMs?: number } = {},
): ClassWeakWord[] {
  return mergeClassWords(
    students.map((s) => wordTotals(s.words, s.ownLpm, options.hesitationMs)),
    options,
  );
}

/** 학생마다의 낱말 값(`wordTotals`)을 반으로 모은다 — 반 읽기는 학생을 하나씩 계산해 이것만 남긴다(검토 F6) */
export function mergeClassWords(
  perStudent: readonly ReadonlyMap<string, WordTotals>[],
  options: { limit?: number } = {},
): ClassWeakWord[] {
  const merged = new Map<
    string,
    Omit<ClassWeakWord, "rank" | "word" | "priority"> & { sum: number }
  >();
  for (const totals of perStudent) {
    for (const [word, t] of totals) {
      if (!t.occurrences) continue;
      const value = t.sum / (t.occurrences + WEAK_WORD_PRIOR);
      const m = merged.get(word) ?? {
        students: 0,
        struggled: 0,
        occurrences: 0,
        wrongLetters: 0,
        hesitations: 0,
        erases: 0,
        skipped: 0,
        sum: 0,
      };
      m.students++;
      if (value > 0) m.struggled++;
      m.occurrences += t.occurrences;
      m.wrongLetters += t.wrongLetters;
      m.hesitations += t.hesitations;
      m.erases += t.erases;
      m.skipped += t.skipped;
      m.sum += value;
      merged.set(word, m);
    }
  }
  const rows = [...merged].map(([word, { sum, ...m }]) => ({
    rank: 0,
    word,
    ...m,
    priority: sum / (m.students + WEAK_WORD_PRIOR),
  }));
  return byPriority(rows, (r) => r.students)
    .slice(0, options.limit ?? WEAK_WORD_LIMIT)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

// ── 취약 유형 ────────────────────────────────────────────────────

/** 판의 첫 답 — 풀기 1 이 서버 판 상태에 답과 함께 있을 때만(꾸러미만 있는 풀기 · 실전에서 이은 판은 없다) */
export const firstTry = (run: RunSignals) =>
  run.tries.find((x) => x.try === 1 && x.correct !== null) ?? null;

export interface WeakType {
  type: string;
  /** 판 · 실전 물음의 수(판마다 처음 고른 답이 있는 것) */
  answered: number;
  firstCorrect: number;
  firstRate: number | null;
  reaction: MedianOf;
  early: number;
  /** 다시 듣기에서 문장을 튼 수 · 문항 판 하나에 */
  relistenPlays: number;
  relistenPerRun: number | null;
}

/**
 * 문항 유형마다 첫 답 정답률 · 첫 반응 · 다시 듣기 수. 첫 답은 **판(실전 물음)마다 처음 고른 답**이다 — A4 · 검사표의
 * «한 번에 맞힘»(그 문항을 처음 푼 판 하나)과 다른 셈이다(보고서 §4.5). 정답률이 낮은 차례로.
 */
export function weakTypes(
  runs: readonly RunSignals[],
  exams: readonly ExamSignals[],
): WeakType[] {
  const by = new Map<
    string,
    {
      answered: number;
      correct: number;
      reactions: number[];
      early: number;
      plays: number;
      runs: number;
    }
  >();
  const at = (type: string) => {
    let entry = by.get(type);
    if (!entry) {
      entry = {
        answered: 0,
        correct: 0,
        reactions: [],
        early: 0,
        plays: 0,
        runs: 0,
      };
      by.set(type, entry);
    }
    return entry;
  };
  for (const run of runs) {
    if (!run.type) continue;
    const entry = at(run.type);
    entry.runs++;
    entry.plays += run.practice.reduce(
      (sum, r) => sum + r.sentences.reduce((s, x) => s + x.plays, 0),
      0,
    );
    // 🔴 첫 답은 풀기 1 의 서버 답뿐(실전에서 이은 판 · 서버가 답을 안 받은 판은 없다 — 검토 F2)
    const first = firstTry(run);
    if (!first) continue;
    entry.answered++;
    if (first.correct) entry.correct++;
    if (first.reaction.early) entry.early++;
    else if (first.reaction.ms !== null)
      entry.reactions.push(first.reaction.ms);
  }
  for (const exam of exams)
    for (const step of exam.steps)
      for (const item of step.items) {
        if (!item.type || item.choice === null || item.correct === null)
          continue;
        const entry = at(item.type);
        entry.answered++;
        if (item.correct) entry.correct++;
        if (item.reaction.early) entry.early++;
        else if (item.reaction.ms !== null)
          entry.reactions.push(item.reaction.ms);
      }
  return [...by]
    .map(([type, e]) => ({
      type,
      answered: e.answered,
      firstCorrect: e.correct,
      firstRate: rate(e.correct, e.answered),
      reaction: medianOf(e.reactions),
      early: e.early,
      relistenPlays: e.plays,
      relistenPerRun: e.runs ? Math.round((10 * e.plays) / e.runs) / 10 : null,
    }))
    .sort(
      (a, b) =>
        (a.firstRate ?? 101) - (b.firstRate ?? 101) ||
        (b.reaction.median ?? 0) - (a.reaction.median ?? 0) ||
        (a.type < b.type ? -1 : 1),
    );
}

export interface ClassWeakType {
  type: string;
  /** 그 유형을 처음 답한 학생 */
  students: number;
  answered: number;
  firstCorrect: number;
  /** 학생마다의 첫 답 정답률의 평균 — 🔴 학생마다 같은 무게(많이 푼 학생 하나가 반을 덮지 않는다 · 검토 S5) */
  firstRate: number | null;
  /** 학생마다의 첫 반응 중앙값의 중앙값 · 그 학생 수 */
  reaction: MedianOf;
  early: number;
  /** 학생마다의 «문항 판 하나에 다시 들은 수»의 평균 */
  relistenPerRun: number | null;
}

/** 반 취약 유형 — 학생마다 `weakTypes` 를 내고 학생끼리 같은 무게로 모은다(반 취약 낱말과 같은 결) */
export function classWeakTypes(
  perStudent: readonly (readonly WeakType[])[],
): ClassWeakType[] {
  const by = new Map<
    string,
    {
      students: number;
      answered: number;
      correct: number;
      rates: number[];
      reactions: number[];
      early: number;
      relisten: number[];
    }
  >();
  for (const types of perStudent)
    for (const t of types) {
      const entry = by.get(t.type) ?? {
        students: 0,
        answered: 0,
        correct: 0,
        rates: [],
        reactions: [],
        early: 0,
        relisten: [],
      };
      if (t.firstRate !== null) {
        entry.students++;
        entry.rates.push(t.firstRate);
      }
      entry.answered += t.answered;
      entry.correct += t.firstCorrect;
      entry.early += t.early;
      if (t.reaction.median !== null) entry.reactions.push(t.reaction.median);
      if (t.relistenPerRun !== null) entry.relisten.push(t.relistenPerRun);
      by.set(t.type, entry);
    }
  const mean = (list: number[]) =>
    list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
  return [...by]
    .map(([type, e]) => {
      const rate = mean(e.rates);
      const relisten = mean(e.relisten);
      return {
        type,
        students: e.students,
        answered: e.answered,
        firstCorrect: e.correct,
        firstRate: rate === null ? null : Math.round(rate),
        reaction: medianOf(e.reactions),
        early: e.early,
        relistenPerRun:
          relisten === null ? null : Math.round(10 * relisten) / 10,
      };
    })
    .sort(
      (a, b) =>
        (a.firstRate ?? 101) - (b.firstRate ?? 101) ||
        (b.reaction.median ?? 0) - (a.reaction.median ?? 0) ||
        (a.type < b.type ? -1 : 1),
    );
}

// ── 학생 기간 지표 ───────────────────────────────────────────────

export interface StudentSignalSummary {
  runs: { opened: number; finished: number; completion: number | null };
  /** 세트 판을 못 읽어 유형 · 받아쓰기 낱말 없이 낸 판(검토 S2 — «잘 쳐서 0»과 가른다) */
  contextMissing: number;
  exams: {
    opened: number;
    finished: number;
    autoNext: number;
    unanswered: number;
    outOfOrder: number;
    /** 소리 끝 뒤 마지막으로 고른 때 마감까지 남은 ms */
    windowLeft: MedianOf;
  };
  firstAnswer: { answered: number; correct: number; rate: number | null };
  firstReaction: MedianOf & { early: number; excluded: number };
  answerChanges: { answered: number; changed: number; total: number };
  decide: MedianOf;
  relisten: {
    rounds: number;
    sentencePlays: number;
    cuts: number;
    translationOn: number;
    toBack: MedianOf;
  };
  dictation: {
    sentences: number;
    done: number;
    skipped: number;
    enterStops: number;
    replays: number;
    firstKey: MedianOf & { early: number; excluded: number };
    netLpm: MedianOf;
    grossLpm: MedianOf;
    /** 그 학생의 «낱말 안» 속도 — 낱말 느림 성분의 기준(검토 F4) */
    wordLpm: number | null;
    /** 넘긴 문장에서 닿지 않은 낱말(만남이 아니다) */
    unreachedWords: number;
    letters: number;
    wrongLetters: number;
    erases: number;
    hesitations: number;
    hesitationMs: number;
    /** 맞은 글자 100개에 */
    per100: {
      wrong: number | null;
      erases: number | null;
      hesitations: number | null;
    };
    excludedGaps: number;
    /** 바른 글자 → 친 글자(예: b → p) 많은 차례 */
    confusions: { want: string; typed: string; n: number }[];
  };
  page: {
    sessions: number;
    reloads: number;
    resumes: number;
    hidden: { count: number; ms: number };
    blur: { count: number; ms: number };
    netFails: number;
    heardMs: number;
    devices: Record<"phone" | "tablet" | "pc", number>;
    stalls: number;
    stallMs: number;
    audioFails: number;
    startDelay: MedianOf;
  };
  weakWords: WeakWord[];
  weakTypes: WeakType[];
}

/**
 * 학생 한 명의 «낱말 안» 속도 — 낱말 느림 성분의 기준. 🔴 낱말 속도와 같은 자로 잰다(검토 F4): 모든 낱말 안 간격의
 * Σ 맞은 글자 / Σ 시간. 문장 속도(낱말 사이로 넘어가는 간격이 든다)와 견주면 낱말이 늘 «빠르게» 나와 느림이 0 이었다.
 */
export function ownWordLpm(
  sentences: readonly DictationSentenceSignal[],
): number | null {
  let letters = 0;
  let ms = 0;
  for (const s of sentences)
    for (const w of s.words) {
      letters += w.speedLetters;
      ms += w.activeMs;
    }
  return letters >= SPEED_MIN_LETTERS && ms > 0
    ? Math.round((letters * 60_000) / ms)
    : null;
}

export function studentSignalSummary(
  runs: readonly RunSignals[],
  exams: readonly ExamSignals[],
  options: { hesitationMs?: number; limit?: number } = {},
): StudentSignalSummary {
  // 🔴 첫 답 · 맞음은 서버 판 상태(풀기 1 · 실전 물음의 고름) — 신호는 반응 시간만 보탠다(검토 F1 ~ F3)
  const firstTries = runs.flatMap((r) => {
    const first = firstTry(r);
    return first ? [first] : [];
  });
  const examItems = exams.flatMap((e) =>
    e.steps.flatMap((s) => s.items.filter((x) => x.choice !== null)),
  );
  const reactions = [
    ...firstTries.map((x) => x.reaction),
    ...examItems.map((x) => x.reaction),
  ];
  const answered = [
    ...firstTries.map((x) => x.correct),
    ...examItems.map((x) => x.correct),
  ];
  const allTries = runs.flatMap((r) => r.tries);
  const rounds = runs.flatMap((r) => r.practice);
  const sentences = runs.flatMap((r) => r.dictation);
  const words = sentences.flatMap((s) => s.words);
  const own = ownWordLpm(sentences);
  const confusions = new Map<
    string,
    { want: string; typed: string; n: number }
  >();
  for (const s of sentences)
    for (const w of s.wrong) {
      if (!w.want) continue;
      const want = w.want.toLowerCase();
      const typed = w.typed.toLowerCase();
      const key = `${want}\u0000${typed}`;
      const entry = confusions.get(key) ?? { want, typed, n: 0 };
      entry.n++;
      confusions.set(key, entry);
    }
  const okLetters = sentences.reduce((n, s) => n + s.okLetters, 0);
  const sum = (f: (s: DictationSentenceSignal) => number) =>
    sentences.reduce((n, s) => n + f(s), 0);
  const per100 = (n: number) =>
    okLetters ? Math.round((1000 * n) / okLetters) / 10 : null;
  const pages = [...runs.map((r) => r.page), ...exams.map((e) => e.page)];
  const devices = { phone: 0, tablet: 0, pc: 0 };
  for (const p of pages) for (const d of new Set(p.devices)) devices[d]++;
  const wrongLetters = sum((s) => s.wrongLetters);
  const erases = sum((s) => s.erases);
  const hesitations = sum((s) => s.hesitations.length);
  return {
    runs: {
      opened: runs.length,
      finished: runs.filter((r) => r.finished).length,
      completion: rate(runs.filter((r) => r.finished).length, runs.length),
    },
    contextMissing: runs.filter((r) => r.context === "missing").length,
    exams: {
      opened: exams.length,
      finished: exams.filter((e) => e.finished).length,
      autoNext: exams.reduce((n, e) => n + e.autoNext, 0),
      unanswered: exams.reduce((n, e) => n + e.unanswered, 0),
      outOfOrder: exams.reduce((n, e) => n + e.outOfOrder, 0),
      windowLeft: medianOf(examItems.map((x) => x.windowLeftMs)),
    },
    firstAnswer: {
      answered: answered.length,
      correct: answered.filter(Boolean).length,
      rate: rate(answered.filter(Boolean).length, answered.length),
    },
    firstReaction: {
      ...medianOf(
        reactions.filter((r) => !r.early && !r.excluded).map((r) => r.ms),
      ),
      early: reactions.filter((r) => r.early).length,
      excluded: reactions.filter((r) => r.excluded).length,
    },
    answerChanges: {
      answered: allTries.filter((x) => x.answer !== null).length,
      changed: allTries.filter((x) => x.changes > 0).length,
      total: allTries.reduce((n, x) => n + x.changes, 0),
    },
    decide: medianOf(allTries.map((x) => x.decide?.ms)),
    relisten: {
      rounds: rounds.length,
      sentencePlays: rounds.reduce(
        (n, r) => n + r.sentences.reduce((m, x) => m + x.plays, 0),
        0,
      ),
      cuts: rounds.reduce(
        (n, r) => n + r.sentences.reduce((m, x) => m + x.cuts, 0),
        0,
      ),
      translationOn: rounds.filter((r) => r.translation.on).length,
      toBack: medianOf(rounds.map((r) => r.toBack?.ms)),
    },
    dictation: {
      sentences: sentences.length,
      done: sentences.filter((s) => s.done).length,
      skipped: sentences.filter((s) => s.skipped).length,
      enterStops: sum((s) => s.enterStops),
      replays: sum((s) => s.replays),
      firstKey: {
        ...medianOf(
          sentences
            .filter((s) => !s.firstKey.early && !s.firstKey.excluded)
            .map((s) => s.firstKey.ms),
        ),
        early: sentences.filter((s) => s.firstKey.early).length,
        excluded: sentences.filter((s) => s.firstKey.excluded).length,
      },
      netLpm: medianOf(sentences.map((s) => s.speed.netLpm)),
      grossLpm: medianOf(sentences.map((s) => s.speed.grossLpm)),
      wordLpm: own,
      unreachedWords: words.filter((w) => w.unreached).length,
      letters: okLetters,
      wrongLetters,
      erases,
      hesitations,
      hesitationMs: sum((s) => s.hesitations.reduce((n, h) => n + h.ms, 0)),
      per100: {
        wrong: per100(wrongLetters),
        erases: per100(erases),
        hesitations: per100(hesitations),
      },
      excludedGaps: sum((s) => s.excludedGaps),
      confusions: [...confusions.values()]
        .sort(
          (a, b) => b.n - a.n || (a.want + a.typed < b.want + b.typed ? -1 : 1),
        )
        .slice(0, CONFUSION_LIMIT),
    },
    page: {
      sessions: pages.reduce((n, p) => n + p.sessions, 0),
      reloads: pages.reduce((n, p) => n + p.reloads, 0),
      resumes: pages.reduce((n, p) => n + p.resumes, 0),
      hidden: {
        count: pages.reduce((n, p) => n + p.hidden.count, 0),
        ms: pages.reduce((n, p) => n + p.hidden.ms, 0),
      },
      blur: {
        count: pages.reduce((n, p) => n + p.blur.count, 0),
        ms: pages.reduce((n, p) => n + p.blur.ms, 0),
      },
      netFails: pages.reduce(
        (n, p) => n + p.netFails.event + p.netFails.signal + p.netFails.media,
        0,
      ),
      heardMs: pages.reduce((n, p) => n + p.audio.heardMs, 0),
      devices,
      stalls: pages.reduce((n, p) => n + p.audio.stalls, 0),
      stallMs: pages.reduce((n, p) => n + p.audio.stallMs, 0),
      audioFails: pages.reduce((n, p) => n + p.audio.fails, 0),
      startDelay: medianOf(pages.flatMap((p) => p.audio.startDelays)),
    },
    weakWords: weakWordRanking(words, own, options),
    weakTypes: weakTypes(runs, exams),
  };
}
