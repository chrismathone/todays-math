// @vitest-environment node
/**
 * 지문 과제 — 서버 없는 원천(`localSource.ts`)이 운영 서비스와 **글자 그대로 같은 답**을 내는가.
 *
 * `/dev/english-reading` 의 시연 화면은 메모리 원천에 붙는다. 두 곳이 다르게 굴면 원장님이 본 화면과 운영이 다르다
 * (교훈 2026-09-27 «장면과 표본은 제품 함수로 세운다»). 같은 과제 · 같은 시계 · 같은 차례의 요청을 양쪽에 보내 응답과 거절을 견준다.
 */
import { describe, expect, it } from "vitest";

import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import type { ReadingSource } from "@/components/learn/english-reading/source";
import { ReadingSourceError } from "@/components/learn/english-reading/source";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";
import {
  createReadingService,
  type ReadingTeacherAccess,
} from "@/lib/english/reading/service";
import { ReadingError } from "@/lib/english/reading/store";

import {
  attemptAt,
  readingPglite,
  readingSourceSet,
  uuid,
} from "../helpers/englishReadingFixture";

const TEACHER = uuid(1);
const KIM = uuid(21);

/** 정해 둔 난수 줄 — 양쪽에 한 줄씩 준다. 부르는 횟수나 차례가 다르면 문항 차례가 갈린다 */
function draws() {
  const line = [0, 0, 0.99, 0, 0.5, 0.2, 0.7, 0.1];
  let at = 0;
  return () => line[at++ % line.length]!;
}

async function pair(rules: Partial<EnglishReadingRules> = {}) {
  const { db } = await readingPglite({
    users: [TEACHER],
    classes: [],
    students: [KIM],
  });
  let clock = new Date("2026-12-23T01:00:00.000Z");
  let seq = 1000;
  const service = createReadingService({
    db,
    now: () => clock,
    newId: () => uuid(seq++),
    random: draws(),
  });
  const access: ReadingTeacherAccess = {
    viewer: { id: TEACHER, branchId: null },
    sets: async () => [readingSourceSet(1)],
    units: async () => [],
    setOptions: async () => [],
    classStudentIds: async () => null,
    students: async (ids) => ids.map((id) => ({ id, name: "학생" })),
    branches: async () => [null],
    classes: async () => [],
  };
  const { task } = await service.createTask(access, {
    requestId: uuid(900),
    title: "개구리 과제",
    setIds: [readingSourceSet(1).id],
    studentIds: [KIM],
    startDate: "2026-12-23",
    endDate: "2026-12-30",
    rules: { ...ENGLISH_READING_DEFAULT_RULES, ...rules },
  });
  const session = { studentId: KIM };
  const remote: ReadingSource = {
    tasks: () => service.studentTasks(session),
    view: (id) => service.studentView(session, id),
    start: (id, input) => service.start(session, id, input),
    save: (id, input) => service.save(session, id, input),
    submit: (id, input) => service.submit(session, id, input),
    review: (id, input) => service.review(session, id, input),
    presence: (id, input) => service.presence(session, id, input),
  };
  const local = createLocalReadingSource({
    tasks: [
      {
        id: task.id,
        title: task.title,
        startDate: task.startDate,
        dueDate: task.endDate,
        snapshot: task.snapshot,
        rules: task.rules,
      },
    ],
    now: () => clock,
    random: draws(),
  });
  /** 양쪽에 같은 요청을 보내 응답(또는 거절)을 견준다 — 같으면 그 응답을 돌려준다 */
  async function both<T>(call: (source: ReadingSource) => Promise<T>) {
    const settle = (promise: Promise<T>) =>
      promise.then(
        (value) => ({ ok: true as const, value }),
        (error: unknown) => {
          if (
            error instanceof ReadingError ||
            error instanceof ReadingSourceError
          )
            return {
              ok: false as const,
              status: error.status,
              code: error.code,
              message: error.message,
            };
          throw error;
        },
      );
    const [a, b] = [await settle(call(remote)), await settle(call(local))];
    expect(b).toEqual(a);
    return a;
  }
  return {
    id: task.id,
    both,
    at(iso: string) {
      clock = new Date(iso);
    },
  };
}

/** 성공한 응답 — 거절이면 시험이 선다 */
function value<T>(result: { ok: true; value: T } | { ok: false }): T {
  if (!result.ok) throw new Error("거절됨");
  return result.value;
}

describe("지문 과제 — 제한 시간이 끝난 바로 그때", () => {
  it("시간이 끝났으면 유예 안이라도 어느 묶음에서든 제출되고, 유예 안에 보낸 답은 받는다", async () => {
    // 화면은 시계가 0 이 되는 순간 제출한다 — 그때 «아직 풀지 않은 묶음»으로 거절하면 학생이 제출하지 못한 채 선다
    const w = await pair({ timeLimitMinutes: 10 });
    const view = value(await w.both((s) => s.start(w.id, { attempt: 1 })));
    // 끝나기 전에는 첫 묶음에서 제출할 수 없다
    w.at("2026-12-23T01:09:59.000Z");
    const early = await w.both((s) =>
      s.submit(w.id, {
        ...attemptAt(view),
        answers: { s1q1: "4" },
      }),
    );
    expect(early).toMatchObject({ ok: false, code: "NOT_LAST" });
    w.at("2026-12-23T01:10:05.000Z");
    const done = value(
      await w.both((s) =>
        s.submit(w.id, {
          ...attemptAt(view),
          answers: { s1q1: "4" },
        }),
      ),
    );
    expect(done.attempt).toMatchObject({ status: "submitted", correct: 1 });
  });
});

describe("지문 과제 — 서버 없는 원천은 서비스와 같은 답을 낸다", () => {
  it("받기 · 시작 · 묶음 넘기기 · 제출 · 해설 · 오답만 다시 · 막힘", async () => {
    const w = await pair();
    await w.both((s) => s.tasks());
    await w.both((s) => s.view(w.id));
    // 시작 전에는 저장 · 제출 · 해설이 다 거절
    await w.both((s) => s.review(w.id, { attempt: 1 }));
    await w.both((s) =>
      s.submit(w.id, { attempt: 1, revision: 1, answers: {} }),
    );
    let view = value(await w.both((s) => s.start(w.id, { attempt: 1 })));
    // 두 번 눌러도 하나
    await w.both((s) => s.start(w.id, { attempt: 1 }));
    // 뒤 묶음의 문항 · 번호가 아닌 답 · 낡은 판 번호 · 마지막 아닌 제출
    await w.both((s) =>
      s.save(w.id, {
        attempt: 1,
        revision: 1,
        answers: { s1q2: "2" },
        advance: false,
      }),
    );
    await w.both((s) =>
      s.save(w.id, {
        attempt: 1,
        revision: 1,
        answers: { s1q1: "여섯" },
        advance: false,
      }),
    );
    await w.both((s) =>
      s.save(w.id, {
        attempt: 1,
        revision: 9,
        answers: { s1q1: "4" },
        advance: false,
      }),
    );
    await w.both((s) =>
      s.submit(w.id, { attempt: 1, revision: 1, answers: {} }),
    );
    view = value(
      await w.both((s) =>
        s.save(w.id, {
          ...attemptAt(view),
          answers: { s1q1: "3" },
          advance: false,
        }),
      ),
    );
    view = value(
      await w.both((s) =>
        s.save(w.id, {
          ...attemptAt(view),
          answers: { s1q1: "2" },
          advance: true,
        }),
      ),
    );
    expect(view.attempt!.step).toBe(1);
    await w.both((s) => s.tasks());
    // 마지막 묶음에서 «다음»은 거절
    await w.both((s) =>
      s.save(w.id, {
        ...attemptAt(view),
        answers: {},
        advance: true,
      }),
    );
    view = value(
      await w.both((s) =>
        s.submit(w.id, {
          ...attemptAt(view),
          answers: { s1q2: "2", s1q3: "Discover", s1q4: "They want it." },
        }),
      ),
    );
    expect(view.attempt!.status).toBe("submitted");
    await w.both((s) => s.tasks());
    // 해설을 보기 전에는 다시 못 푼다 → 본 뒤에는 틀린 문항만
    await w.both((s) => s.start(w.id, { attempt: 2 }));
    await w.both((s) => s.review(w.id, { attempt: 1 }));
    await w.both((s) => s.review(w.id, { attempt: 1 }));
    // 다시 도착한 1차의 시작 · 아직 없는 차수의 해설 확인 · 차수를 빠뜨린 요청
    const none = {} as { attempt: number };
    for (const refused of [
      await w.both((s) => s.start(w.id, { attempt: 1 })),
      await w.both((s) => s.review(w.id, { attempt: 2 })),
    ])
      expect(refused).toMatchObject({ ok: false, code: "CONFLICT" });
    for (const refused of [
      await w.both((s) => s.start(w.id, none)),
      await w.both((s) => s.review(w.id, none)),
    ])
      expect(refused).toMatchObject({ ok: false, status: 400 });
    view = value(await w.both((s) => s.start(w.id, { attempt: 2 })));
    expect(view.attempt!.ordinal).toBe(2);
    // 2차를 푸는 중에 도착한 1차의 «해설 봄»
    expect(await w.both((s) => s.review(w.id, { attempt: 1 }))).toMatchObject({
      ok: false,
      code: "CONFLICT",
    });
    view = value(
      await w.both((s) =>
        s.submit(w.id, {
          ...attemptAt(view),
          answers: { s1q1: "4" },
        }),
      ),
    );
    // 틀린 것은 없고 판정 대기만 남았다 — 막힘의 까닭까지 같다
    await w.both((s) => s.start(w.id, { attempt: 3 }));
    await w.both((s) => s.view(w.id));
    await w.both((s) => s.tasks());
  });

  it("문항 순서 섞기 — 풀 때의 차례 · 결과도 그 차례 · 다음 차수의 새 차례", async () => {
    const w = await pair({ shuffle: true, retryWrongOnly: false });
    const ids = (view: Awaited<ReturnType<ReadingSource["view"]>>) =>
      view.sets.flatMap((set) =>
        set.bundles.flatMap((bundle) => bundle.questions.map((x) => x.id)),
      );
    /** 첫 묶음을 넘기고 둘째 묶음의 차례를 본 뒤 제출한다 */
    const solve = async (attempt: number) => {
      let view = value(await w.both((s) => s.start(w.id, { attempt })));
      view = value(
        await w.both((s) =>
          s.save(w.id, {
            ...attemptAt(view),
            answers: {},
            advance: true,
          }),
        ),
      );
      const order = ids(view);
      expect(ids(value(await w.both((s) => s.view(w.id))))).toEqual(order);
      const done = value(
        await w.both((s) =>
          s.submit(w.id, { ...attemptAt(view), answers: {} }),
        ),
      );
      expect(ids(done)).toEqual(order);
      return order;
    };
    expect(await solve(1)).toEqual(["s1q1", "s1q3", "s1q4", "s1q2"]);
    await w.both((s) => s.review(w.id, { attempt: 1 }));
    expect(await solve(2)).toEqual(["s1q1", "s1q3", "s1q2", "s1q4"]);
  });

  it("나가고 돌아온 신호 — 판 번호가 그대로라 풀던 화면의 저장이 거절되지 않는다", async () => {
    const w = await pair();
    const view = value(await w.both((s) => s.start(w.id, { attempt: 1 })));
    value(await w.both((s) => s.presence(w.id, { attempt: 1, event: "away" })));
    w.at("2026-12-23T01:01:00.000Z");
    value(await w.both((s) => s.presence(w.id, { attempt: 1, event: "back" })));
    value(
      await w.both((s) =>
        s.save(w.id, {
          ...attemptAt(view),
          answers: { s1q1: "4" },
          advance: true,
        }),
      ),
    );
    // 다른 차수의 신호는 버리고, 꼴이 틀린 신호 · 없는 과제는 거절한다
    value(await w.both((s) => s.presence(w.id, { attempt: 9, event: "away" })));
    await w.both((s) =>
      s.presence(w.id, { attempt: 1, event: "sleep" as "away" }),
    );
    await w.both((s) => s.presence(uuid(777), { attempt: 1, event: "away" }));
  });

  it("받는 기간이 지난 미완료 차수의 표지 · 정답을 열기 전 제출의 «열어 본 묶음까지»", async () => {
    const w = await pair({
      release: "manual",
      retryWrongOnly: false,
      reviewBeforeRetry: false,
    });
    let view = value(await w.both((s) => s.start(w.id, { attempt: 1 })));
    expect(view.attempt!.closed).toBe(false);
    w.at("2027-01-07T01:00:00.000Z");
    view = value(await w.both((s) => s.view(w.id)));
    expect(view.attempt!.closed).toBe(true);
    // 저장된 답(없음)으로만 제출된다 — 첫 묶음에서도
    view = value(
      await w.both((s) =>
        s.submit(w.id, { ...attemptAt(view), answers: { s1q1: "4" } }),
      ),
    );
    expect(view.attempt).toMatchObject({
      status: "submitted",
      closed: false,
      correct: 0,
    });
    expect(
      view.sets.flatMap((set) =>
        set.bundles.flatMap((bundle) => bundle.questions.map((x) => x.id)),
      ),
    ).toEqual(["s1q1"]);
    await w.both((s) => s.view(w.id));
  });

  it("제한 시간 · 받는 기간 · 시작 날 · 없는 과제", async () => {
    const w = await pair({ timeLimitMinutes: 10, reviewBeforeRetry: false });
    // 없는 과제
    await w.both((s) => s.view(uuid(777)));
    let view = value(await w.both((s) => s.start(w.id, { attempt: 1 })));
    expect(view.attempt!.endsAt).toBe("2026-12-23T01:10:00.000Z");
    // 유예 안의 저장은 받고, 넘으면 막힌다
    w.at("2026-12-23T01:10:20.000Z");
    view = value(
      await w.both((s) =>
        s.save(w.id, {
          ...attemptAt(view),
          answers: { s1q1: "4" },
          advance: false,
        }),
      ),
    );
    w.at("2026-12-23T01:10:31.000Z");
    await w.both((s) =>
      s.save(w.id, {
        ...attemptAt(view),
        answers: { s1q1: "1" },
        advance: false,
      }),
    );
    // 시간이 끝나면 첫 묶음에서도 제출되고, 그때 보낸 답은 받지 않는다
    view = value(
      await w.both((s) =>
        s.submit(w.id, {
          ...attemptAt(view),
          answers: { s1q1: "1" },
        }),
      ),
    );
    expect(view.attempt!.correct).toBe(1);
    // 받는 기간(마감 뒤 7일)이 지나면 새로 풀 수 없다 — 읽기는 된다
    w.at("2027-01-07T01:00:00.000Z");
    expect(await w.both((s) => s.start(w.id, { attempt: 2 }))).toMatchObject({
      ok: false,
      code: "CLOSED",
    });
    await w.both((s) => s.view(w.id));
    await w.both((s) => s.tasks());
    // 시작 날 전에는 받은 과제가 아니다
    w.at("2026-12-22T01:00:00.000Z");
    await w.both((s) => s.view(w.id));
    await w.both((s) => s.tasks());
  });
});
