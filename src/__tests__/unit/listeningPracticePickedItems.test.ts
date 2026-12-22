// @vitest-environment node
/**
 * 담은 문항으로 낸 과제(원장님 2026-12-22 «회차로는 전 듣기문항을 표현하기 어려울듯») — 서버 끝에서 끝까지.
 *
 *  ⑴ 담은 차례가 곧 푸는 차례다 — 하루 문항 수대로 나누고 다 내면 멈춘다(되풀이하지 않는다).
 *  ⑵ 담은 때의 세트 판으로 연다 — 세트를 고쳐도 낸 과제의 문항은 그대로.
 *  ⑶ 이 칸을 모르는 운영의 옛 판도 같은 문항을 낸다 — 옛 판은 범위가 아니라 얼린 차례(`sequence`)를 읽는다.
 *  ⑷ 낼 수 없는 것(발행하지 않은 만든 듣기 · 지문 문항 · 없는 문항)은 까닭과 함께 거절한다. 발행한 만든 듣기를 내는 것은
 *     `listeningPracticeOwnSets.test.ts`.
 *  ⑸ 칸이 아직 없는 서버 — 담은 문항만 503 이고 범위로 낸 과제는 전과 같다.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  practiceItem,
  SET,
  SET_ITEMS,
  uuid,
} from "../helpers/listeningPracticeFixture";
import { C1, practiceServer, S1, T1 } from "../helpers/listeningPracticeServer";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { homeworkRequestDigest } from "@/lib/english/listening/practice/service";

/** 중3 · 2025 · 1회 변형 상 — 문항 둘 */
const OTHER = {
  ...SET,
  setId: uuid(60),
  grade: "middle3",
  year: 2025,
  round: 1,
  kind: "high",
  items: [practiceItem(11, "detail", 4), practiceItem(12, "gist", 5)].map(
    (item, k) => ({ ...item, number: k + 1 }),
  ),
} as ListeningPracticeSet;
const OTHER_ITEMS = OTHER.items.map((i) => i.itemId);

const pick = (setId: string, itemId: string, version = 1) => ({
  store: "practice_set" as const,
  setId,
  version,
  itemId,
});
/** 회차를 섞어 담았다 — 중3 변형 둘째 · 중2 셋째 · 중3 변형 첫째 */
const PICKED = [
  pick(OTHER.setId, OTHER_ITEMS[1]!),
  pick(SET.setId, SET_ITEMS[2]!),
  pick(OTHER.setId, OTHER_ITEMS[0]!),
];
const SETTINGS = {
  start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
  kind: "original",
  weekdays: [1, 2, 3, 4, 5],
  itemsPerDay: 2,
  startDate: "2026-12-14",
  endDate: "2026-12-18",
  dictationScope: "wrongOnly",
  passMark: 70,
};
const body = (n: number, extra: object = {}) => ({
  requestId: uuid(n),
  classIds: [C1],
  studentIds: [],
  settings: SETTINGS,
  pickedItems: PICKED,
  ...extra,
});

describe("담은 문항으로 낸 과제", () => {
  let s: Awaited<ReturnType<typeof practiceServer>>;
  let homeworkId = "";
  const ids = async (student: string) =>
    (await s.call(student, "GET", "today")).body.homeworks
      .find((h: { homeworkId: string }) => h.homeworkId === homeworkId)
      ?.items.map((i: { itemId: string }) => i.itemId);
  beforeAll(async () => {
    s = await practiceServer(true, 60_000, [SET, OTHER]);
    const made = await s.call(T1, "POST", "homeworks", body(800));
    expect(made).toMatchObject({ status: 201, body: { sequenceLength: 3 } });
    homeworkId = made.body.homeworkId;
  });
  afterAll(() => s.pg.close());

  it("담은 차례대로 · 하루 문항 수만큼 나누고 다 내면 멈춘다", async () => {
    const plan = async (date: string) =>
      (
        await s.call(T1, "GET", `homeworks/${homeworkId}/plan?date=${date}`)
      ).body.items.map((i: { itemId: string }) => i.itemId);
    expect(await ids(S1)).toEqual([OTHER_ITEMS[1], SET_ITEMS[2]]);
    expect(await plan("2026-12-14")).toEqual([OTHER_ITEMS[1], SET_ITEMS[2]]);
    expect(await plan("2026-12-15")).toEqual([OTHER_ITEMS[0]]);
    expect(await plan("2026-12-16")).toEqual([]);
  });

  it("목록 · 상세가 «담은 문항 3개»를 안다 · 범위 칸은 첫 문항의 회차", async () => {
    const list = (await s.call(T1, "GET", "homeworks")).body;
    expect(list[0]).toMatchObject({
      picked: 3,
      setIds: [OTHER.setId, SET.setId],
      settings: {
        // 옛 판이 «무엇을» 칸에 적는 글 — 첫 문항의 회차로, 되풀이하지 않는 «회차» 꼴로, 더 올라가지 않게
        start: { mode: "round", grade: "middle3", year: 2025, round: 1 },
        kind: "high",
        afterRounds: "stop",
      },
    });
    expect(
      (await s.call(T1, "GET", `homeworks/${homeworkId}`)).body.picked,
    ).toBe(3);
  });

  it("같은 열쇠 · 차례만 바꿔도 다른 내용이다", async () => {
    const again = await s.call(T1, "POST", "homeworks", body(800));
    expect(again.body.homeworkId).toBe(homeworkId);
    const turned = await s.call(
      T1,
      "POST",
      "homeworks",
      body(800, { pickedItems: [...PICKED].reverse() }),
    );
    expect(turned.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("담은 뒤 세트가 고쳐져도 담은 판의 문항으로 연다", async () => {
    // 둘째 판 — 같은 문항의 정답이 5 → 1 로 바뀌었다
    const next = s.catalog.publish({
      ...OTHER,
      items: OTHER.items.map((i) =>
        i.itemId === OTHER_ITEMS[1] ? { ...i, answer: 1 } : i,
      ),
    });
    expect(next).toBe(2);
    const day = await s.call(
      T1,
      "GET",
      `homeworks/${homeworkId}/students/${S1}/days/2026-12-14`,
    );
    expect(day.body.items[0].answer).toBe(5);
    const run = (
      await s.call(S1, "POST", "runs", {
        setId: OTHER.setId,
        itemId: OTHER_ITEMS[1],
        homeworkId,
      })
    ).body;
    expect(run.setVersion).toBe(1);
    const answered = await s.call(S1, "POST", `runs/${run.runId}/events`, {
      revision: run.revision,
      event: { type: "answer", choice: 5 },
    });
    expect(answered.body.phase).toBe("done");
    expect(answered.body.result.record).toMatchObject({
      firstTryCorrect: true,
    });
  });

  it("🔴 이 칸을 모르는 옛 판 — 얼린 차례를 읽으므로 같은 문항이 같은 날에 나온다", async () => {
    // 옛 판은 이 칸을 SELECT 에 적지 않는다. 그 눈으로 보게 칸을 비운다
    await s.pg.query(
      "UPDATE english_listening_practice_homework SET picked_items = NULL WHERE id = $1",
      [homeworkId],
    );
    expect(await ids(S1)).toEqual([OTHER_ITEMS[1], SET_ITEMS[2]]);
    const row = await s.pg.query<{ sequence: object[] }>(
      "SELECT sequence FROM english_listening_practice_homework WHERE id = $1",
      [homeworkId],
    );
    // 차례 칸의 꼴도 옛 판이 아는 그대로(회차 · 문항만)
    expect(row.rows[0]!.sequence).toEqual(
      PICKED.map(({ setId, itemId }) => ({ setId, itemId })),
    );
  });

  it("단계 구성과 같이 낼 수 있다", async () => {
    const steps = {
      v: 1,
      listen: "together",
      blocks: [{ id: "x", kind: "explain", who: "all" }],
    };
    const made = await s.call(T1, "POST", "homeworks", body(801, { steps }));
    expect(
      (await s.call(T1, "GET", `homeworks/${made.body.homeworkId}`)).body,
    ).toMatchObject({ picked: 3, steps });
  });

  it.each([
    [
      "발행한 것이 없는 만든 듣기",
      [{ ...PICKED[0]!, store: "listening_set" as const }],
      "아직 확인하지 않은 자료입니다",
    ],
    [
      "지문 문항",
      [{ ...PICKED[0]!, store: "question_set" as const }],
      "듣기 문항만",
    ],
    ["없는 문항", [pick(SET.setId, uuid(999))], "1번째"],
    ["없는 판", [PICKED[1]!, pick(OTHER.setId, OTHER_ITEMS[0]!, 9)], "2번째"],
  ])("%s 은 까닭과 함께 거절한다", async (_name, pickedItems, reason) => {
    const r = await s.call(T1, "POST", "homeworks", body(810, { pickedItems }));
    expect(r.status).toBe(400);
    expect(r.body.error.message).toContain(reason);
  });

  it("같은 문항을 두 번 · 빈 목록은 계약이 막는다", async () => {
    for (const pickedItems of [[PICKED[0], PICKED[0]], []])
      expect(
        (await s.call(T1, "POST", "homeworks", body(811, { pickedItems })))
          .status,
      ).toBe(400);
  });
});

describe("칸이 아직 없는 서버", () => {
  let s: Awaited<ReturnType<typeof practiceServer>>;
  beforeAll(async () => {
    s = await practiceServer(false, 70_000, [SET, OTHER]);
  });
  afterAll(() => s.pg.close());

  it("담은 문항만 503 · 범위로 낸 과제는 그대로", async () => {
    expect((await s.call(T1, "POST", "homeworks", body(820))).status).toBe(503);
    expect((await s.call(T1, "GET", "homeworks")).body).toEqual([]);
    const made = await s.call(
      T1,
      "POST",
      "homeworks",
      body(821, { pickedItems: undefined }),
    );
    expect(made.status).toBe(201);
    expect((await s.call(T1, "GET", "homeworks")).body[0]).toMatchObject({
      picked: null,
      settings: SETTINGS,
    });
  });
});

it("담은 문항이 없는 요청의 지문은 전과 같다", () => {
  const base = {
    classIds: [C1],
    studentIds: [],
    settings: SETTINGS as never,
  };
  expect(homeworkRequestDigest({ ...base, pickedItems: null })).toBe(
    homeworkRequestDigest(base),
  );
  expect(homeworkRequestDigest({ ...base, pickedItems: PICKED })).not.toBe(
    homeworkRequestDigest(base),
  );
});
