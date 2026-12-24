// @vitest-environment node
/** 은행 문항으로 과제 내기 — 서비스와 주소. 표본은 실제 은행의 글이고, 과제의 표는 마이그레이션 SQL 그대로다. */
import { beforeEach, describe, expect, it } from "vitest";

import FIXTURE from "@/app/dev/english-reading/bankFixture.json";
import type { ReadingSourceSet } from "@/lib/english/reading/freeze";
import {
  handleReadingHttp,
  type ReadingHttpDeps,
} from "@/lib/english/reading/http";
import {
  createReadingService,
  readingRequestDigest,
  type ReadingTeacherAccess,
} from "@/lib/english/reading/service";
import { ReadingError } from "@/lib/english/reading/store";
import { readingUnitId } from "@/lib/english/reading-bank/ids";
import type { StoredReadingUnit } from "@/lib/english/reading-bank/store";
import { readingBankUnitSchema } from "@/lib/english/reading-bank/unit";

import {
  attemptAt,
  readingPglite,
  readingSourceSet,
  uuid,
} from "../helpers/englishReadingFixture";

const TEACHER = uuid(1);
const CLASS = uuid(10);
const KIM = uuid(21);
const SET = readingSourceSet(1);
const stored = new Map<string, StoredReadingUnit>(
  FIXTURE.map((raw) => {
    const unit = readingBankUnitSchema.parse(raw);
    const id = readingUnitId(unit.slot.id);
    return [
      id,
      { id, version: 2, unit, updatedAt: "2026-12-25T00:00:00.000Z" },
    ];
  }),
);
const item = (name: string, q: number, version = 2) => ({
  store: "reading_unit",
  setId: readingUnitId(name),
  version,
  itemId: `q${q}`,
});

async function world() {
  const { db } = await readingPglite({
    users: [TEACHER],
    classes: [CLASS],
    students: [KIM],
  });
  const units = new Map(stored);
  let seq = 1000;
  const access: ReadingTeacherAccess = {
    viewer: { id: TEACHER, branchId: null },
    sets: async (ids): Promise<ReadingSourceSet[]> =>
      ids.includes(SET.id) ? [structuredClone(SET)] : [],
    units: async (ids) => ids.flatMap((id) => units.get(id) ?? []),
    setOptions: async () => [],
    classStudentIds: async (id) => (id === CLASS ? [KIM] : null),
    students: async (ids) => ids.map((id) => ({ id, name: "김하나" })),
    branches: async () => [null],
    classes: async () => [],
  };
  const service = createReadingService({
    db,
    now: () => new Date("2026-12-25T01:00:00.000Z"),
    newId: () => uuid(seq++),
    random: () => 0,
  });
  const input = (patch: Record<string, unknown> = {}) => ({
    requestId: uuid(900),
    title: "은행 과제",
    classIds: [CLASS],
    startDate: "2026-12-25",
    endDate: "2026-12-31",
    ...patch,
  });
  return { access, service, units, input };
}
let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  w = await world();
});
const refused = async (promise: Promise<unknown>) => {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ReadingError);
  return error as ReadingError;
};

describe("은행 문항으로 과제 내기", () => {
  it("지문은 처음 고른 차례로, 문항은 지문의 차례로 세트 뒤에 선다", async () => {
    const { task } = await w.service.createTask(
      w.access,
      w.input({
        setIds: [SET.id],
        items: [item("고1-5-37", 6), item("고1-5-15", 1), item("고1-5-37", 2)],
      }),
    );
    expect(task.snapshot.version).toBe(2);
    expect(task.snapshot.sets.map(({ source }) => source)).toEqual([
      { setId: SET.id, revision: 1 },
      { unitId: readingUnitId("고1-5-37"), version: 2, items: ["q2", "q6"] },
      { unitId: readingUnitId("고1-5-15"), version: 2, items: ["q1"] },
    ]);
  });

  it("학생이 풀어 내면 채점되고, 은행 지문의 이름은 학생에게 가지 않는다", async () => {
    const { task } = await w.service.createTask(
      w.access,
      w.input({ items: [item("고1-5-07", 1), item("고1-5-15", 1)] }),
    );
    const kim = { studentId: KIM };
    const view = await w.service.start(kim, task.id, { attempt: 1 });
    for (const { title } of task.snapshot.sets)
      expect(JSON.stringify(view)).not.toContain(title);
    expect(view.sets[0]!.bundles.map(({ state }) => state)).toEqual([
      "open",
      "open",
    ]);
    const answers = Object.fromEntries(
      task.snapshot.sets.flatMap(({ questions }) =>
        questions.map(({ id, key }) => [
          id,
          key.kind === "choice" ? String(key.choice) : key.accepted[0]!,
        ]),
      ),
    );
    const done = await w.service.submit(kim, task.id, {
      ...attemptAt(view),
      answers,
    });
    expect(done.attempt).toMatchObject({ status: "submitted", score: 100 });
  });

  it("고른 뒤에 새 판이 실렸거나 거둔 지문이면 과제를 내지 않고 자리를 알린다", async () => {
    const items = [item("고1-5-07", 1), item("고1-5-15", 1)];
    const id = readingUnitId("고1-5-15");
    const now = w.units.get(id)!;
    for (const change of [
      () => w.units.set(id, { ...now, version: 3 }),
      () => w.units.delete(id),
    ]) {
      change();
      const error = await refused(
        w.service.createTask(w.access, w.input({ setIds: [SET.id], items })),
      );
      expect(error).toMatchObject({
        status: 409,
        code: "ITEM_CHANGED",
        detail: { issues: [{ set: 2, question: null }] },
      });
      expect(error.message).toMatch(/다시 골라/);
    }
    expect(await w.service.listTasks(w.access)).toEqual([]);
  });

  it("그 지문에 없는 문항은 받지 않는다", async () => {
    for (const bad of [
      item("고1-5-15", 8),
      { ...item("고1-5-15", 1), itemId: "1" },
    ])
      expect(
        await refused(
          w.service.createTask(w.access, w.input({ items: [bad] })),
        ),
      ).toMatchObject({ status: 400, code: "SET_INVALID" });
  });

  it("같은 열쇠로 다른 문항을 보내면 409, 같은 문항이면 처음 과제를 돌려준다", async () => {
    const first = w.input({ items: [item("고1-5-07", 1)] });
    const { task } = await w.service.createTask(w.access, first);
    expect(await w.service.createTask(w.access, first)).toMatchObject({
      created: false,
      task: { id: task.id },
    });
    expect(
      await refused(
        w.service.createTask(
          w.access,
          w.input({ items: [item("고1-5-15", 1)] }),
        ),
      ),
    ).toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  });

  it("🔴 세트만 담은 요청의 지문은 옛 배포판이 셈한 것과 같다 — 배포 앞뒤로 다시 보낸 요청이 어긋나지 않는다", () => {
    expect(
      readingRequestDigest({
        title: "개구리 과제",
        setIds: [uuid(501)],
        items: [],
        classIds: [uuid(10)],
        studentIds: [],
        startDate: "2026-12-23",
        endDate: "2026-12-30",
        rules: OLD_RULES,
      }),
    ).toBe(OLD_DIGEST);
  });
});

/** 67eb1ae06(은행 문항 전)의 `readingRequestDigest` 로 셈한 값 */
const OLD_RULES = {
  passMark: 80,
  maxAttempts: 3,
  retryWrongOnly: true,
  reviewBeforeRetry: true,
  release: "afterSubmit",
  answerOnly: false,
  shuffle: false,
  timeLimitMinutes: null,
} as const;
const OLD_DIGEST =
  "d657f04f3d194c6aadb9f633c54d6be780835c0e7c913e5402cfbafcd62705e2";

describe("은행 지문 미리보기 주소", () => {
  const call = async (id: string) => {
    const deps = {
      service: w.service,
      enabled: () => true,
      sameOrigin: () => true,
      teacher: async () => w.access,
    } as unknown as ReadingHttpDeps;
    const response = await handleReadingHttp(
      new Request(`https://app.test/api/english/reading/bank/${id}`),
      ["bank", id],
      { kind: "teacher", userId: TEACHER },
      deps,
    );
    return { status: response.status, body: await response.json() };
  };
  it("지금 판의 지문 한 벌을 준다", async () => {
    const id = readingUnitId("고1-5-37");
    const { status, body } = await call(id);
    expect(status).toBe(200);
    expect(body.data).toEqual(stored.get(id));
  });
  it("거둔 지문은 404 다", async () => {
    expect(await call(uuid(77))).toMatchObject({
      status: 404,
      body: { error: { code: "NOT_FOUND" } },
    });
  });
});
