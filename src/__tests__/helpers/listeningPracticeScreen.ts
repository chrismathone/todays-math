/**
 * 듣기평가 연습 학생 화면 시험의 도구 — 지어낸 세트 · 기기 시계 · 가짜 구간 재생기.
 * 🔴 글은 모두 지어낸 것이다(기출 대본 · 발문 · 보기를 옮기지 않는다).
 */
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import type {
  SegmentPlayback,
  SegmentPlayer,
} from "@/components/learn/english-listening/practice/segmentPlayer";
import type { PracticeClock } from "@/components/learn/english-listening/practice/clock";
import {
  createLocalPracticeSource,
  type LocalPracticeHomework,
} from "@/lib/english/listening/practiceLocalSource";

export const SET_ID = "7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e01";
export const SET_HIGH = "7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e02";
export const ASSET = "7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4eaa";
export const ITEM = (n: number) => `7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e1${n}`;

const sentence = (
  index: number,
  speaker: string,
  en: string,
  ko: string,
  startMs: number,
) => ({ index, speaker, en, ko, startMs, endMs: startMs + 2000 });

/** 문항 1: 글 보기 · 세 문장(0 ~ 6초) · 정답 2 / 문항 2: 번호뿐인 보기(표) · 두 문장(7 ~ 11초) · 정답 3 */
export function practiceSet(setId = SET_ID, kind = "original") {
  return {
    setId,
    grade: "middle2",
    year: 2026,
    round: 1,
    kind,
    approval: LISTENING_SOURCE_APPROVAL_D166,
    items: [
      {
        itemId: ITEM(1),
        number: 1,
        type: "detail",
        stemKo: "대화를 듣고, 남자가 주말에 할 일을 고르시오.",
        choices: ["숙제하기", "자전거 고치기", "캠핑 가기"].map((text) => ({
          kind: "text",
          text,
        })),
        answer: 2,
        audio: { assetId: ASSET, startMs: 0, endMs: 6000 },
        sentences: [
          sentence(
            0,
            "W",
            "What will you do this weekend?",
            "주말에 뭐 해?",
            0,
          ),
          sentence(1, "M", "I will fix my bike.", "자전거를 고칠 거야.", 2000),
          sentence(2, "W", "Good luck with that.", "잘 되길 바라.", 4000),
        ],
      },
      {
        itemId: ITEM(2),
        number: 2,
        type: "number",
        stemKo: "표를 보면서 대화를 듣고, 고른 수업을 고르시오.",
        stemImage: {
          key: "dev/test/q2-stem.png",
          width: 600,
          height: 240,
          alt: "2번 표",
        },
        choices: ["①", "②", "③", "④", "⑤"].map((text) => ({
          kind: "text",
          text,
        })),
        answer: 3,
        audio: { assetId: ASSET, startMs: 7000, endMs: 11000 },
        sentences: [
          sentence(
            0,
            "M",
            "Let us take the art class.",
            "미술 수업 듣자.",
            7000,
          ),
          sentence(1, "W", "The one at two is good.", "두 시가 좋아.", 9000),
        ],
      },
    ],
  };
}

/**
 * 기기 시계 — 재생기가 구간을 끝낼 때 그 길이만큼 간다(서버처럼 «듣기 끝»의 이른 한계를 잰다).
 * `clock` 은 화면의 시계(`PracticeClock`) — `tick` 이 시각을 밀며 그 사이의 타이머를 차례로 부른다.
 */
export function testClock(start = Date.parse("2026-12-11T01:00:00.000Z")) {
  let at = start;
  let seq = 0;
  const timers = new Map<
    number,
    { due: number; every: number | null; fn: () => void }
  >();
  const add = (ms: number, every: number | null, fn: () => void) => {
    const id = ++seq;
    timers.set(id, { due: at + ms, every, fn });
    return () => {
      timers.delete(id);
    };
  };
  const clock: PracticeClock = {
    now: () => at,
    every: (ms, fn) => add(ms, ms, fn),
    after: (ms, fn) => add(ms, null, fn),
  };
  return {
    now: () => new Date(at),
    /** 시각만 민다(타이머는 부르지 않는다) — 화면이 모르는 사이에 지난 시간 */
    advance: (ms: number) => {
      at += ms;
    },
    tick(ms: number) {
      const target = at + ms;
      for (;;) {
        let next:
          | [number, { due: number; every: number | null; fn: () => void }]
          | null = null;
        for (const entry of timers)
          if (entry[1].due <= target && (!next || entry[1].due < next[1].due))
            next = entry;
        if (!next) break;
        const [id, timer] = next;
        at = Math.max(at, timer.due);
        if (timer.every === null) timers.delete(id);
        else timer.due += timer.every;
        timer.fn();
      }
      at = target;
    },
    clock,
  };
}

export interface FakePlay {
  url: string;
  startMs: number;
  endMs: number;
  finish(): void;
  settled: boolean;
  cancel(): void;
}

export function fakePlayer(clock: ReturnType<typeof testClock>) {
  const plays: FakePlay[] = [];
  let unlocks = 0;
  const player: SegmentPlayer = {
    unlock: () => {
      unlocks++;
    },
    stop: () => {
      for (const p of plays) if (!p.settled) p.cancel();
    },
    play(url, startMs, endMs): SegmentPlayback {
      for (const p of plays) if (!p.settled) p.cancel();
      let resolve!: (v: boolean) => void;
      const done = new Promise<boolean>((r) => (resolve = r));
      const play: FakePlay = {
        url,
        startMs,
        endMs,
        settled: false,
        finish() {
          clock.advance(endMs - startMs);
          play.settled = true;
          resolve(true);
        },
        cancel() {
          play.settled = true;
          resolve(false);
        },
      };
      plays.push(play);
      return { done };
    },
  };
  return {
    player,
    plays,
    unlocks: () => unlocks,
    last: () => plays[plays.length - 1]!,
  };
}

export function practiceSource(
  clock: ReturnType<typeof testClock>,
  sets: unknown[] = [practiceSet()],
  homework: LocalPracticeHomework | null = null,
) {
  let n = 0;
  return createLocalPracticeSource({
    sets,
    grade: "middle2",
    homework,
    setAudioUrl: (setId, id) => `/media/${setId}/audio/${id}`,
    imageUrl: (setId, key) => `/media/${setId}/image/${key}`,
    now: clock.now,
    newId: () => `9b0e3f7a-1c2d-4e5f-8a9b-${String(++n).padStart(12, "0")}`,
  });
}

/** 지어낸 숙제 — 오늘 몫으로 1 · 2번 · 받아쓰기 심화형 · 틀린 문항만 · 70 미만 다시 */
export const HOMEWORK_ID = "3c9d1e2f-4a5b-4c6d-8e7f-0a1b2c3d4e5f";
export function practiceHomework(date = "2026-12-11"): LocalPracticeHomework {
  return {
    homeworkId: HOMEWORK_ID,
    date,
    setId: SET_ID,
    itemIds: [ITEM(1), ITEM(2)],
    policy: {
      dictationScope: "wrongOnly",
      dictationForm: "advanced",
      passMark: 70,
      retryBelowPass: true,
    },
  };
}
