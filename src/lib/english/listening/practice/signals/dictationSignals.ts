/**
 * 받아쓰기 한 문장의 신호 — 첫 키 반응 · 키 하나하나 · 틀린 글자(무엇을 무엇으로) · 지움 · 다시 재생 · 넘김 · Enter 한 번 ·
 * 걸린 시간 · 속도(머뭇거림 뺀 값 · 넣은 값) · 머뭇거림 자리 · 낱말마다 모은 값. 순수 함수.
 *
 * 정의(보고서 §4)
 *  - 키 간격: 앞 입력(글자 키 · 지움)에서 이 입력까지. 이탈 구간과 겹치면 뺀다 · 그 사이에 다시 재생이 있으면 «다시 들음»이라
 *    머뭇거림 · 속도에서 뺀다(다시 재생은 따로 센다).
 *  - 머뭇거림: 키 간격 > `HESITATION_MS`. 그 뒤 입력이 낱말의 첫 칸 첫 글자면 «낱말 앞», 아니면 «낱말 안».
 *  - 첫 키 반응: 첫 글자 키 − 그 문장 소리가 끝난 때. 소리가 끝나기 전에 쳤으면 음수 · `early`.
 *  - 속도: 맞은 글자 / 분 — 앞 간격이 든 맞은 글자만 센다(첫 글자는 원점). «뺀 값»은 문턱 넘는 간격을 빼고, «넣은 값»은 넣는다.
 *    낱말 속도는 낱말 **안** 간격만(낱말 앞 간격은 낱말 사이 넘어가기) — 학생의 기준도 같은 자로 잰다(`speedLetters` · `activeMs`).
 *  - 🔴 한 문장이 화면 여럿에 걸치면(새로 고침 — 받아쓰기 칸은 서버에 남지 않아 처음부터 다시 친다) 조각(`parts`)으로 받아
 *    하나로 묶는다(검토 F1). 키 · 틀림 · 지움 · 머뭇거림은 더하고, 간격은 조각(화면) 안에서만 잰다. 끝남 · 넘김 · 걸린 시간은
 *    마지막으로 끝낸 조각의 것.
 *  - 🔴 넘긴 문장(검토 F5 · 2차 2F1): 멈춘 낱말 하나만 `skipped`(오답 1) — 친 글자가 0 이어도 커서는 거기 닿았다. 그 뒤 낱말
 *    가운데 친 글자가 없는 것은 `unreached`(안 침 — 만나지 않았다 · 오답에 넣지 않는다).
 *    멈춘 낱말 = 넘긴 때의 커서(`skip` 의 `slot` — 없는 꾸러미는 끝낸 화면에서 처음으로 다 못 친 낱말로 어림한다. 한 화면 안에서는
 *    둘이 같다: 커서는 맞는 글자만 밀고 맞은 글자는 못 지운다)의 낱말부터, 이 문장의 어느 화면에서도 글자를 다 맞게 치지 못한
 *    첫 낱말. 새로 고친 화면은 칸을 비우고 커서를 첫 빈칸에 두므로(받아쓰기 칸은 서버에 남지 않는다) 앞 화면에서 다 친 낱말을
 *    건너뛴다(2차 D3). 한 글자도 안 친 문장은 첫 빈칸 낱말이 멈춘 낱말이다(2차 2S1 — 리드 결정 «F5 규칙 그대로»).
 */
import { HESITATION_MS, SPEED_MIN_LETTERS } from "./constants";
import {
  measure,
  type Measured,
  type SignalSession,
  type TimedEvent,
} from "./timeline";
import type { DictationWordMap } from "./words";

export type DictationFormName = "basic" | "advanced";

export interface DictationHesitation {
  slot: number;
  pos: number;
  ms: number;
  where: "before" | "inside";
  /** 낱말(세트를 못 읽었으면 null) */
  word: string | null;
}

export interface DictationWordSignal {
  /** 문장 안의 낱말 차례 */
  word: number;
  text: string;
  /** 쳐야 할 글자 수 */
  letters: number;
  keys: number;
  okLetters: number;
  wrong: number;
  erases: number;
  hesitations: number;
  hesitationMs: number;
  /** 낱말 안 키 간격의 합(머뭇거림 · 이탈 · 다시 들음 뺀 값) */
  activeMs: number;
  /** 그 간격이 든 맞은 글자 수 — 속도의 분자(학생 기준 «낱말 안» 속도를 같은 자로 모은다) */
  speedLetters: number;
  /** 맞은 글자/분(낱말 안) — 글자가 모자라면 null(네 글자 이상 낱말만 — `SPEED_MIN_LETTERS`) */
  lpm: number | null;
  /** 넘긴 문장에서 커서가 멈춘 낱말 — 오답 1 */
  skipped: boolean;
  /** 넘긴 문장에서 멈춘 낱말 뒤 · 친 글자 없음 — 학생이 닿지 않았다(만남이 아니다) */
  unreached: boolean;
}

export interface DictationSentenceSignal {
  attempt: number;
  sentence: number;
  /** 이 문장을 친 화면(차례대로) */
  sessions: string[];
  form: DictationFormName | null;
  firstKey: { ms: number | null; early: boolean; excluded: boolean };
  keys: number;
  okLetters: number;
  wrongLetters: number;
  /** 틀린 글자 — 칸 · 자리 · 바른 글자(`want`) · 친 글자(`typed`) */
  wrong: { slot: number; pos: number; want: string | null; typed: string }[];
  /** 지움(Backspace) = 수정 */
  erases: number;
  /** 다시 재생 — 화면마다 처음 저절로 튼 것을 뺀 재생 · 각 때(그 화면에서 문장 칸이 열린 때부터 ms) */
  replays: number;
  replayAt: number[];
  skipped: boolean;
  skipVia: "enter" | "button" | null;
  /** 첫 Enter 만 누르고 넘기지 않음(글자를 더 치거나 멈춤) */
  enterStops: number;
  done: boolean;
  /** 문장 칸이 열린 때 → 다 채움 · 넘김(끝낸 화면 안에서) */
  duration: Measured | null;
  speed: { netLpm: number | null; grossLpm: number | null };
  hesitations: DictationHesitation[];
  /** 이탈과 겹쳐 뺀 키 간격 수 · 다시 들음으로 뺀 간격 수 */
  excludedGaps: number;
  replayedGaps: number;
  words: DictationWordSignal[];
}

type Input = TimedEvent & {
  e: Extract<TimedEvent["e"], { type: "key" | "erase" }>;
};
const lpmOf = (letters: number, ms: number) =>
  letters >= SPEED_MIN_LETTERS && ms > 0
    ? Math.round((letters * 60_000) / ms)
    : null;

/** 받아쓰기 한 문장의 한 화면 조각 — 그 화면의 받아쓰기 사건 가운데 이 문장(`s`)의 것(시각 차례) */
export interface DictationPart {
  session: Pick<SignalSession, "id" | "away">;
  events: readonly TimedEvent[];
}

/**
 * 한 번(attempt) · 한 문장의 신호. `parts` 는 그 문장을 친 화면마다의 조각(화면 차례). `map` 은 그 판 · 그 형의 낱말 지도
 * (없으면 낱말 묶음 없이 칸으로만).
 */
export function dictationSentenceSignal(input: {
  parts: readonly DictationPart[];
  attempt: number;
  sentence: number;
  map: DictationWordMap | null;
  form: DictationFormName | null;
  hesitationMs?: number;
}): DictationSentenceSignal {
  const { parts, map } = input;
  const threshold = input.hesitationMs ?? HESITATION_MS;
  const all = parts.flatMap((p) => p.events);
  const firstStart = all.find((x) => x.e.type === "dictStart") ?? null;
  const form =
    (firstStart?.e.type === "dictStart" ? firstStart.e.form : null) ??
    input.form;

  // 낱말 묶기
  const wordOf = (slot: number) =>
    map ? (map.wordOfSlot[slot] ?? null) : null;
  const whereOf = (slot: number, pos: number): "before" | "inside" => {
    const w = wordOf(slot);
    if (w === null || !map) return pos === 0 ? "before" : "inside";
    return map.words[w]!.slots[0] === slot && pos === 0 ? "before" : "inside";
  };
  const perWord = new Map<
    number,
    {
      keys: number;
      ok: number;
      wrong: number;
      erases: number;
      hes: number;
      hesMs: number;
      activeMs: number;
      counted: number;
    }
  >();
  const word = (w: number) => {
    let entry = perWord.get(w);
    if (!entry) {
      entry = {
        keys: 0,
        ok: 0,
        wrong: 0,
        erases: 0,
        hes: 0,
        hesMs: 0,
        activeMs: 0,
        counted: 0,
      };
      perWord.set(w, entry);
    }
    return entry;
  };

  let firstKey: DictationSentenceSignal["firstKey"] = {
    ms: null,
    early: false,
    excluded: false,
  };
  const hesitations: DictationHesitation[] = [];
  const wrong: DictationSentenceSignal["wrong"] = [];
  const replayAt: number[] = [];
  let keys = 0;
  let okLetters = 0;
  let erases = 0;
  let enterStops = 0;
  let excludedGaps = 0;
  let replayedGaps = 0;
  let net = { letters: 0, ms: 0 };
  let gross = { letters: 0, ms: 0 };
  /** 끝낸 조각(넘김 · 채움이 든 마지막 화면) */
  let final: {
    part: DictationPart;
    finish: TimedEvent;
    okByWord: Map<number, number>;
  } | null = null;
  /** 칸마다 맞게 친 자리 — 화면을 가로질러(새로 고친 화면은 처음부터 · 살아난 화면은 이어서 친다) */
  const okAt = new Map<number, Set<number>>();

  for (const part of parts) {
    const { session, events } = part;
    const start = events.find((x) => x.e.type === "dictStart") ?? null;
    const plays = events.filter((x) => x.e.type === "play");
    const ends = events.filter((x) => x.e.type === "end");
    const inputs = events.filter(
      (x): x is Input => x.e.type === "key" || x.e.type === "erase",
    );
    const partKeys = inputs.filter((x) => x.e.type === "key");
    const okByWord = new Map<number, number>();

    // 첫 키 반응 — 처음으로 키를 친 화면에서
    const k0 = partKeys[0];
    if (k0 && keys === 0) {
      const before = ends.filter((x) => x.t <= k0.t).at(-1);
      const after = ends.find((x) => x.t > k0.t);
      const anchor = before ?? after;
      if (anchor) {
        const m = measure(session, anchor.t, k0.t);
        firstKey = {
          ms: m.ms === null ? null : k0.t - anchor.t,
          early: !before,
          excluded: m.excluded,
        };
      }
    }
    keys += partKeys.length;

    // 키 간격 · 머뭇거림 · 속도(이 화면 안에서만)
    inputs.forEach((x, i) => {
      const { slot, pos } = x.e;
      const w = wordOf(slot);
      const isOk = x.e.type === "key" && x.e.ok;
      if (isOk) okLetters++;
      if (x.e.type === "erase") erases++;
      if (x.e.type === "key" && x.e.ok) {
        const at = okAt.get(slot) ?? new Set<number>();
        at.add(pos);
        okAt.set(slot, at);
      }
      if (w !== null) {
        const entry = word(w);
        if (x.e.type === "key") {
          entry.keys++;
          if (x.e.ok) {
            entry.ok++;
            okByWord.set(w, (okByWord.get(w) ?? 0) + 1);
          } else entry.wrong++;
        } else entry.erases++;
      }
      if (x.e.type === "key" && !x.e.ok)
        wrong.push({
          slot,
          pos,
          want: map?.answers[slot]?.[pos] ?? x.e.want ?? null,
          typed: x.e.ch,
        });
      if (i === 0) return;
      const prev = inputs[i - 1]!;
      const gap = x.t - prev.t;
      const m = measure(session, prev.t, x.t);
      if (m.excluded) {
        excludedGaps++;
        return;
      }
      if (plays.some((p) => p.t > prev.t && p.t < x.t)) {
        replayedGaps++;
        return;
      }
      const where = whereOf(slot, pos);
      gross = {
        letters: gross.letters + (isOk ? 1 : 0),
        ms: gross.ms + gap,
      };
      if (gap > threshold) {
        hesitations.push({
          slot,
          pos,
          ms: gap,
          where,
          word: w !== null && map ? map.words[w]!.text : null,
        });
        if (w !== null) {
          const entry = word(w);
          entry.hes++;
          entry.hesMs += gap;
        }
        return;
      }
      net = { letters: net.letters + (isOk ? 1 : 0), ms: net.ms + gap };
      // 낱말 속도는 낱말 안의 간격만(낱말 앞 간격은 낱말 사이 넘어가기)
      if (w !== null && where === "inside") {
        const entry = word(w);
        entry.activeMs += gap;
        if (isOk) entry.counted++;
      }
    });

    // Enter 한 번만 — 그 뒤 첫 입력 · 넘김 · 채움 가운데 넘김이 아니면
    events.forEach((x, i) => {
      if (x.e.type !== "enter") return;
      const next = events
        .slice(i + 1)
        .find((y) =>
          ["key", "erase", "skip", "done", "enter"].includes(y.e.type),
        );
      if (!next || next.e.type !== "skip") enterStops++;
    });

    // 다시 재생 — 이 화면에서 처음 저절로 튼 것을 뺀 재생
    const origin = start?.t ?? plays[0]?.t ?? 0;
    for (const p of plays.slice(1)) replayAt.push(p.t - origin);

    const finish =
      events.find((x) => x.e.type === "skip" || x.e.type === "done") ?? null;
    if (finish) final = { part, finish, okByWord };
  }

  const skipEvent =
    final?.finish.e.type === "skip"
      ? (final.finish as TimedEvent & {
          e: Extract<TimedEvent["e"], { type: "skip" }>;
        })
      : null;
  const skipped = skipEvent !== null;
  const lettersOf = (w: { slots: number[] }) =>
    w.slots.reduce((sum, slot) => sum + (map!.answers[slot]?.length ?? 0), 0);
  // 넘긴 문장 — 커서 낱말부터 어느 화면에서도 다 맞게 치지 못한 첫 낱말(머리말 · 2차 2F1)
  let stop = -1;
  if (skipEvent && map) {
    const typedAll = (w: { slots: number[] }) =>
      w.slots.every((slot) => {
        const at = okAt.get(slot);
        const length = map.answers[slot]?.length ?? 0;
        let n = 0;
        for (let pos = 0; pos < length; pos++) if (at?.has(pos)) n++;
        return n === length;
      });
    const cursorSlot = skipEvent.e.slot;
    const cursor =
      cursorSlot !== undefined && wordOf(cursorSlot) !== null
        ? wordOf(cursorSlot)!
        : map.words.findIndex(
            (w, index) => (final!.okByWord.get(index) ?? 0) < lettersOf(w),
          );
    if (cursor >= 0)
      stop = map.words.findIndex((w, index) => index >= cursor && !typedAll(w));
  }
  const words: DictationWordSignal[] = map
    ? map.words.map((w, index) => {
        const entry = perWord.get(index);
        const keysOf = entry?.keys ?? 0;
        return {
          word: index,
          text: w.text,
          letters: lettersOf(w),
          keys: keysOf,
          okLetters: entry?.ok ?? 0,
          wrong: entry?.wrong ?? 0,
          erases: entry?.erases ?? 0,
          hesitations: entry?.hes ?? 0,
          hesitationMs: entry?.hesMs ?? 0,
          activeMs: entry?.activeMs ?? 0,
          speedLetters: entry?.counted ?? 0,
          lpm: lpmOf(entry?.counted ?? 0, entry?.activeMs ?? 0),
          skipped: index === stop,
          unreached: stop >= 0 && index > stop && keysOf === 0,
        };
      })
    : [];
  let duration: Measured | null = null;
  if (final) {
    const start =
      final.part.events.find((x) => x.e.type === "dictStart") ?? null;
    if (start) duration = measure(final.part.session, start.t, final.finish.t);
  }
  return {
    attempt: input.attempt,
    sentence: input.sentence,
    sessions: parts.map((p) => p.session.id),
    form,
    firstKey,
    keys,
    okLetters,
    wrongLetters: wrong.length,
    wrong,
    erases,
    replays: replayAt.length,
    replayAt,
    skipped,
    skipVia: skipEvent?.e.via ?? null,
    enterStops,
    done: final?.finish.e.type === "done",
    duration,
    speed: {
      netLpm: lpmOf(net.letters, net.ms),
      grossLpm: lpmOf(gross.letters, gross.ms),
    },
    hesitations,
    excludedGaps,
    replayedGaps,
    words,
  };
}
