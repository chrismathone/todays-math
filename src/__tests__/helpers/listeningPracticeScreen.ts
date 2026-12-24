/**
 * 듣기평가 연습 학생 화면 시험의 도구 — 지어낸 세트 · 기기 시계 · 가짜 구간 재생기.
 * 🔴 글은 모두 지어낸 것이다(기출 대본 · 발문 · 보기를 옮기지 않는다).
 */
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import {
  SegmentPlayError,
  type SegmentFailure,
  type SegmentPlayback,
  type SegmentPlayer,
} from "@/components/learn/english-listening/practice/segmentPlayer";
import {
  PracticeSourceError,
  type PracticeSource,
} from "@/components/learn/english-listening/practice/source";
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
        choices: ["과제하기", "자전거 고치기", "캠핑 가기"].map((text) => ({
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
  /** 틀 수 없다 — 누름 밖(blocked) · 음원 오류(error) · 받기 끊김(stalled) · 밖에서 멈춤(paused) */
  fail(kind: SegmentFailure): void;
  /** 구간 안에서 `ms` 만큼 지났다고 알린다(재생기의 `onTick` — 듣기 원 · 멈춘 자리) */
  progress(ms: number): void;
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
    play(url, startMs, endMs, onTick, watch): SegmentPlayback {
      for (const p of plays) if (!p.settled) p.cancel();
      // 지켜보는 손(학생 신호) — 소리가 곧바로 났다고 알린다(앞 재생의 끊김 알림 뒤에)
      if (watch?.playing)
        queueMicrotask(() => {
          if (!play.settled) watch.playing?.(0);
        });
      let resolve!: (v: boolean) => void;
      let reject!: (e: unknown) => void;
      const done = new Promise<boolean>((r, j) => {
        resolve = r;
        reject = j;
      });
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
        fail(kind) {
          play.settled = true;
          reject(new SegmentPlayError(kind, url));
        },
        progress(ms) {
          onTick?.(ms);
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
    imageUrl: (setId, version, key) =>
      `/media/${setId}/image/${key}?v=${version}`,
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

/** 망 오류(`fetch` 의 TypeError) · 서버 오류(500) · 들어갔는데 응답만 잃음 · 다른 화면과 엇갈림(409 CONFLICT, 적지 않음) */
export type SendFailure = "network" | "server" | "lost" | "conflict";

/**
 * 원천의 사건 전송을 일부러 실패시키는 껍질 — `fail(어느 사건, 몇 번, 어떻게)`. 사건마다 보낸 횟수를 센다.
 * «lost» 는 원천이 실제로 적은 뒤 응답만 잃는다(같은 판 번호로 다시 보내면 CONFLICT — 화면이 다시 읽어 들어갔는지 본다).
 */
export function flaky(inner: PracticeSource) {
  const rules: {
    match: (event: { type: string }) => boolean;
    left: number;
    how: SendFailure | PracticeSourceError;
  }[] = [];
  const sent: { type: string; revision: number; id: string }[] = [];
  async function pass<T>(
    id: string,
    event: { type: string },
    revision: number,
    real: () => Promise<T>,
  ): Promise<T> {
    sent.push({ type: event.type, revision, id });
    const rule = rules.find((r) => r.left > 0 && r.match(event));
    if (!rule) return real();
    rule.left--;
    if (rule.how instanceof PracticeSourceError) throw rule.how;
    if (rule.how === "lost") {
      await real();
      throw new TypeError("Failed to fetch");
    }
    if (rule.how === "network") throw new TypeError("Failed to fetch");
    if (rule.how === "conflict")
      throw new PracticeSourceError(409, "CONFLICT", "엇갈림");
    throw new PracticeSourceError(500, "INTERNAL", "서버 오류");
  }
  const source: PracticeSource = {
    ...inner,
    runEvent: (runId, revision, event) =>
      pass(runId, event, revision, () =>
        inner.runEvent(runId, revision, event),
      ),
    examEvent: (examId, revision, event) =>
      pass(examId, event, revision, () =>
        inner.examEvent(examId, revision, event),
      ),
  };
  return {
    source,
    sent,
    /** 그 꼴의 사건을 `times` 번 실패시킨다 */
    fail(
      type: string,
      times: number,
      how: SendFailure | PracticeSourceError,
      when: (event: Record<string, unknown>) => boolean = () => true,
    ) {
      rules.push({
        match: (event) =>
          event.type === type && when(event as Record<string, unknown>),
        left: times,
        how,
      });
    },
    count: (type: string) => sent.filter((x) => x.type === type).length,
    /** 원천에 실제로 있는 판(응답을 잃어도 저장된 것) */
    stored: (id: string) => inner.getRun(id),
    /** 원천에 실제로 저장된 «들은 문장» — 화면의 점은 지금 문장을 «지금»으로 그려 들음을 가린다 */
    heard: async () => {
      const id = sent.find((x) => x.type === "heard")?.id;
      if (!id) return [];
      const run = await inner.getRun(id);
      return [...(run?.practice?.heard ?? [])];
    },
  };
}
