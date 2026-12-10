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
  /** 맞은 글자/분(낱말 안) — 글자가 모자라면 null */
  lpm: number | null;
  /** 다 치지 못하고 문장을 넘겼다 */
  skipped: boolean;
}

export interface DictationSentenceSignal {
  attempt: number;
  sentence: number;
  session: string;
  form: DictationFormName | null;
  firstKey: { ms: number | null; early: boolean; excluded: boolean };
  keys: number;
  okLetters: number;
  wrongLetters: number;
  /** 틀린 글자 — 칸 · 자리 · 바른 글자(`want`) · 친 글자(`typed`) */
  wrong: { slot: number; pos: number; want: string | null; typed: string }[];
  /** 지움(Backspace) = 수정 */
  erases: number;
  /** 다시 재생 — 처음 저절로 튼 것을 뺀 재생 · 각 때(문장 칸이 열린 때부터 ms) */
  replays: number;
  replayAt: number[];
  skipped: boolean;
  skipVia: "enter" | "button" | null;
  /** 첫 Enter 만 누르고 넘기지 않음(글자를 더 치거나 멈춤) */
  enterStops: number;
  done: boolean;
  /** 문장 칸이 열린 때 → 다 채움 · 넘김 */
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

/**
 * 한 화면 · 한 번(attempt) · 한 문장의 신호. `events` 는 그 화면의 받아쓰기 사건 가운데 이 문장(`s`)의 것(시각 차례).
 * `map` 은 그 판 · 그 형의 낱말 지도(없으면 낱말 묶음 없이 칸으로만).
 */
export function dictationSentenceSignal(input: {
  session: Pick<SignalSession, "id" | "away">;
  attempt: number;
  sentence: number;
  events: readonly TimedEvent[];
  map: DictationWordMap | null;
  form: DictationFormName | null;
  hesitationMs?: number;
}): DictationSentenceSignal {
  const { session, events, map } = input;
  const threshold = input.hesitationMs ?? HESITATION_MS;
  const start = events.find((x) => x.e.type === "dictStart") ?? null;
  const form =
    (start?.e.type === "dictStart" ? start.e.form : null) ?? input.form;
  const plays = events.filter((x) => x.e.type === "play");
  const ends = events.filter((x) => x.e.type === "end");
  const inputs = events.filter(
    (x): x is Input => x.e.type === "key" || x.e.type === "erase",
  );
  const keys = inputs.filter((x) => x.e.type === "key");
  const finish =
    events.find((x) => x.e.type === "skip" || x.e.type === "done") ?? null;
  const skipEvent = events.find((x) => x.e.type === "skip");

  // 첫 키 반응
  let firstKey: DictationSentenceSignal["firstKey"] = {
    ms: null,
    early: false,
    excluded: false,
  };
  const k0 = keys[0];
  if (k0) {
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

  // 키 간격 · 머뭇거림 · 속도
  const wordOf = (slot: number) =>
    map ? (map.wordOfSlot[slot] ?? null) : null;
  const whereOf = (slot: number, pos: number): "before" | "inside" => {
    const w = wordOf(slot);
    if (w === null || !map) return pos === 0 ? "before" : "inside";
    return map.words[w]!.slots[0] === slot && pos === 0 ? "before" : "inside";
  };
  const hesitations: DictationHesitation[] = [];
  let excludedGaps = 0;
  let replayedGaps = 0;
  let net = { letters: 0, ms: 0 };
  let gross = { letters: 0, ms: 0 };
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
  inputs.forEach((x, i) => {
    const { slot, pos } = x.e;
    const w = wordOf(slot);
    const isOk = x.e.type === "key" && x.e.ok;
    if (w !== null) {
      const entry = word(w);
      if (x.e.type === "key") {
        entry.keys++;
        if (x.e.ok) entry.ok++;
        else entry.wrong++;
      } else entry.erases++;
    }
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
  let enterStops = 0;
  events.forEach((x, i) => {
    if (x.e.type !== "enter") return;
    const next = events
      .slice(i + 1)
      .find((y) =>
        ["key", "erase", "skip", "done", "enter"].includes(y.e.type),
      );
    if (!next || next.e.type !== "skip") enterStops++;
  });

  const wrong = keys
    .filter((x) => x.e.type === "key" && !x.e.ok)
    .map((x) => {
      const e = x.e as Extract<TimedEvent["e"], { type: "key" }>;
      return {
        slot: e.slot,
        pos: e.pos,
        want: map?.answers[e.slot]?.[e.pos] ?? e.want ?? null,
        typed: e.ch,
      };
    });
  const skipped = skipEvent !== undefined;
  const words: DictationWordSignal[] = map
    ? map.words.map((w, index) => {
        const entry = perWord.get(index);
        const letters = w.slots.reduce(
          (sum, slot) => sum + (map.answers[slot]?.length ?? 0),
          0,
        );
        return {
          word: index,
          text: w.text,
          letters,
          keys: entry?.keys ?? 0,
          okLetters: entry?.ok ?? 0,
          wrong: entry?.wrong ?? 0,
          erases: entry?.erases ?? 0,
          hesitations: entry?.hes ?? 0,
          hesitationMs: entry?.hesMs ?? 0,
          activeMs: entry?.activeMs ?? 0,
          lpm: lpmOf(entry?.counted ?? 0, entry?.activeMs ?? 0),
          skipped: skipped && (entry?.ok ?? 0) < letters,
        };
      })
    : [];
  const replayList = plays.slice(1);
  return {
    attempt: input.attempt,
    sentence: input.sentence,
    session: session.id,
    form,
    firstKey,
    keys: keys.length,
    okLetters: keys.filter((x) => x.e.type === "key" && x.e.ok).length,
    wrongLetters: wrong.length,
    wrong,
    erases: inputs.filter((x) => x.e.type === "erase").length,
    replays: replayList.length,
    replayAt: replayList.map((p) => p.t - (start?.t ?? plays[0]!.t)),
    skipped,
    skipVia: skipEvent?.e.type === "skip" ? skipEvent.e.via : null,
    enterStops,
    done: events.some((x) => x.e.type === "done"),
    duration: start && finish ? measure(session, start.t, finish.t) : null,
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
