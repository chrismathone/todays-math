// @vitest-environment node
/** 지문 세트 · 시험을 저장하고 지우는 라우트가 문항 표에 알린다 — 저장이 거절되면 알리지 않는다. */
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ set: vi.fn(), exam: vi.fn(), user: "" }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/session", () => ({
  getSessionUser: async () => ({
    id: mocks.user,
    email: "teacher@example.com",
    name: "선생님",
    isAdmin: false,
    menus: ["english-school", "english-maker", "english-library"],
  }),
}));
vi.mock("@/lib/db", async () => {
  const { prismaTestDouble } = await import("@/mocks/prismaTestDouble");
  const { composeEnglishDb } = await import("@/mocks/englishTestDouble");
  return { db: composeEnglishDb(prismaTestDouble) };
});
vi.mock("@/lib/english/items/capture", () => ({
  englishItemSetChanged: mocks.set,
  englishExamChanged: mocks.exam,
}));

import {
  DELETE as deleteExam,
  PATCH as patchExam,
} from "@/app/api/english/exams/[id]/route";
import { POST as createSet } from "@/app/api/english/exams/[id]/sets/route";
import {
  DELETE as deleteSet,
  PUT as putSet,
} from "@/app/api/english/sets/[id]/route";
import { USER_TEACHER_ID } from "@/mocks/data";
import { seedEnglishExam } from "@/mocks/englishTestDouble";
import { PASSAGE, question } from "../helpers/englishItemFixture";

let examId: string;
beforeEach(() => {
  vi.stubEnv("AUTH_URL", "");
  vi.stubEnv("NEXTAUTH_URL", "");
  mocks.set.mockClear();
  mocks.exam.mockClear();
  mocks.user = USER_TEACHER_ID;
  examId = seedEnglishExam({
    userId: USER_TEACHER_ID,
    school: "가나고",
    grade: "고1",
    title: "기말",
  }).id;
});
afterEach(() => vi.unstubAllEnvs());
type Handler = (
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) => Promise<Response>;
const call = (handler: unknown, method: string, id: string, body?: unknown) => {
  // 메뉴 관문이 주소를 본다
  const path = (value: string) =>
    handler === createSet
      ? `exams/${value}/sets`
      : handler === putSet || handler === deleteSet
        ? `sets/${value}`
        : `exams/${value}`;
  return (handler as Handler)(
    new NextRequest(`http://localhost/api/english/${path(id)}`, {
      method,
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
    { params: Promise.resolve({ id }) },
  );
};
const draft = {
  title: "벌",
  source: "chatgpt",
  passage: PASSAGE,
  questions: [question()],
};

it("세트를 저장 · 수정 · 삭제하면 그 세트를 알린다", async () => {
  const created = await call(createSet, "POST", examId, draft);
  expect(created.status).toBe(201);
  const { id } = (await created.json()).data;
  const ref = { store: "question_set", setId: id };
  expect(mocks.set.mock.calls).toEqual([[ref]]);
  const edit = {
    title: "벌과 꽃",
    status: "초안",
    passage: PASSAGE,
    questions: [question()],
    revision: 1,
  };
  expect((await call(putSet, "PUT", id, edit)).status).toBe(200);
  expect(mocks.set).toHaveBeenCalledTimes(2);
  // 다른 곳에서 먼저 저장했다
  expect((await call(putSet, "PUT", id, edit)).status).toBe(409);
  expect(mocks.set).toHaveBeenCalledTimes(2);
  expect((await call(deleteSet, "DELETE", id)).status).toBe(200);
  expect(mocks.set.mock.calls[2]).toEqual([ref]);
  expect((await call(deleteSet, "DELETE", id)).status).toBe(404);
  expect(mocks.set).toHaveBeenCalledTimes(3);
});

it("검증에서 거절된 초안은 알리지 않는다", async () => {
  const response = await call(createSet, "POST", examId, {
    ...draft,
    questions: [question({ evidence: "지문에 없는 문장" })],
  });
  expect(response.status).toBe(422);
  expect(mocks.set).not.toHaveBeenCalled();
});

it("시험은 이름을 바꿀 때와 지울 때 알린다", async () => {
  expect(
    (await call(patchExam, "PATCH", examId, { types: ["주제"] })).status,
  ).toBe(200);
  expect(mocks.exam).not.toHaveBeenCalled();
  await call(patchExam, "PATCH", examId, { title: "2학기 기말" });
  await call(deleteExam, "DELETE", examId);
  expect(mocks.exam).toHaveBeenCalledTimes(2);
  for (const [exam] of mocks.exam.mock.calls)
    expect(exam).toMatchObject({ id: examId, userId: USER_TEACHER_ID });
});
