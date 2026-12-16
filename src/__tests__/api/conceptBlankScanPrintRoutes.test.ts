// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { assignmentWorld } from "../helpers/conceptBlankAssignment";
import { GET as nameGet } from "@/app/api/concept-blank/scan/name-captures/[id]/route";
import { scanNameCaptureViewSchema } from "@/contracts/conceptBlankScanName.contract";
import { SCAN_ASSIGNMENT_HEADER } from "@/contracts/conceptBlankScanApi.contract";

const mock = vi.hoisted(() => ({
  auth: vi.fn(),
  log: vi.fn(async () => true),
  runtime: vi.fn(),
  query: vi.fn(),
  tx: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: mock.auth }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: mock.log }));
vi.mock("@/lib/concept-blank/scan/runtime.server", () => ({
  scanRuntime: mock.runtime,
}));
vi.mock("@/lib/concept-blank/scan/database.server", () => ({
  scanDatabase: { query: mock.query, transaction: mock.tx },
}));
import { POST as resolve } from "@/app/api/concept-blank/scan/assignments/route";
import { POST as submit } from "@/app/api/concept-blank/scan/submissions/route";
import {
  GET as get,
  DELETE as cancel,
} from "@/app/api/concept-blank/scan/submissions/[id]/route";
import {
  GET as setup,
  POST as print,
} from "@/app/api/concept-blank/scan/print-batches/route";

const origin = "https://math.example.test";
let l: Awaited<ReturnType<typeof openScanTestDb>>;
let w: Awaited<ReturnType<typeof assignmentWorld>>;
const call = (
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
) =>
  new Request(origin + "/api/concept-blank/scan/" + path, {
    method: body ? "POST" : "GET",
    headers: { origin, "content-type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
const student = (studentId: string, mustChangePassword = false) => ({
  student: { studentId, mustChangePassword },
});
beforeAll(async () => {
  l = await openScanTestDb();
  w = await assignmentWorld(l);
}, 30000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await l.pg.close();
});
beforeEach(() => {
  vi.stubEnv("AUTH_URL", origin);
  vi.stubEnv("NEXTAUTH_URL", "");
  vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", undefined);
  mock.auth.mockResolvedValue({
    user: {
      id: w.userA,
      role: "director",
      approvalStatus: "approved",
      menus: ["conceptBlank"],
    },
  });
  mock.log.mockClear();
  mock.runtime.mockReturnValue({ db: l.db, origin });
  mock.query.mockImplementation(l.db.query);
  mock.tx.mockImplementation(l.db.transaction);
});
it("부별 참조와 이름은 거절 응답·오류 로그에 넣지 않는다. 본인 및 같은 출처를 확인한다", async () => {
  const body = { assignmentId: w.assigned };
  const denied = async (status: number, headers?: Record<string, string>) => {
    const response = await resolve(call("assignments", body, headers));
    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const text = await response.text();
    for (const token of [w.assigned, w.studentA, "강하린", "솔빛반"])
      expect(text).not.toContain(token);
  };
  await denied(403, { origin: "https://other.example.test" });
  mock.auth.mockResolvedValue(null);
  await denied(401);
  mock.auth.mockResolvedValue(student(w.other));
  await denied(403);
  mock.auth.mockResolvedValue(student(w.studentA, true));
  await denied(403);
  mock.auth.mockResolvedValue(student(w.studentA));
  const ok = await resolve(call("assignments", body));
  expect((await ok.json()).data).toMatchObject({
    assignment: { kind: "assigned" },
    students: [{ name: "강하린" }],
  });
  expect(
    (await resolve(call("assignments", { ...body, studentId: w.other })))
      .status,
  ).toBe(400);
  expect(mock.log).toHaveBeenCalled();
  for (const token of [w.assigned, w.studentA, "강하린", "솔빛반"])
    expect(JSON.stringify(mock.log.mock.calls)).not.toContain(token);
});
it("스위치를 닫아도 서버가 배정 학생으로 시작한다. 구판 탭에 새 필드를 섞지 않는다", async () => {
  const body = {
    printedSheetId: w.sheet,
    assignmentId: w.assigned,
    requestId: randomUUID(),
  };
  expect(
    (await submit(call("submissions", { ...body, studentId: w.other }))).status,
  ).toBe(403);
  const start = await submit(call("submissions", body));
  expect(start.status).toBe(201);
  const {
    data: { id },
  } = await start.json();
  const load = async (headers?: Record<string, string>) =>
    (
      await (
        await get(call("submissions/" + id, undefined, headers), {
          params: Promise.resolve({ id }),
        })
      ).json()
    ).data;
  const old = await load();
  expect(old).not.toHaveProperty("studentLinkMethod");
  expect(old).not.toHaveProperty("assignmentId");
  expect(await load({ [SCAN_ASSIGNMENT_HEADER]: "1" })).toMatchObject({
    assignmentId: w.assigned,
    studentLinkMethod: "assigned-qr",
    student: { id: w.studentA },
  });
});
it("배정지의 사진 없는 제출 취소는 같은 출처 · 같은 교사 · 같은 부만 받는다", async () => {
  const world = await assignmentWorld(l);
  const teacher = await mock.auth();
  mock.auth.mockResolvedValue({
    ...teacher,
    user: { ...teacher.user, id: world.userA },
  });
  const {
    data: { id },
  } = await (
    await submit(
      call("submissions", {
        assignmentId: world.assigned,
        printedSheetId: world.sheet,
        requestId: randomUUID(),
      }),
    )
  ).json();
  const remove = (assignmentId = world.assigned, site = origin) =>
    cancel(
      new Request(origin + "/api/concept-blank/scan/submissions/" + id, {
        method: "DELETE",
        headers: { origin: site, "content-type": "application/json" },
        body: JSON.stringify({ assignmentId }),
      }),
      { params: Promise.resolve({ id }) },
    );
  mock.auth.mockResolvedValueOnce(student(world.studentA));
  expect((await remove()).status).toBe(403);
  expect((await remove(undefined, "https://else.example.test")).status).toBe(
    403,
  );
  expect((await remove(world.spare)).status).toBe(403);
  const removed = await remove();
  expect(removed.status).toBe(200);
  expect(removed.headers.get("cache-control")).toBe("private, no-store");
  expect(await removed.json()).toEqual({ data: { id } });
  expect(JSON.stringify(mock.log.mock.calls)).not.toContain(world.assigned);
});
it.each([
  ["옛 지면", false, false],
  ["옛 지면", false, true],
  ["여분", true, false],
  ["여분", true, true],
] as const)(
  "%s 이름 촬영 상세 · 부별 참조 요청 %s/%s",
  async (_label, spare, newReader) => {
    const id = randomUUID();
    await l.db.query(
      `INSERT INTO concept_blank_scan_name_capture(id,printed_sheet_id,teacher_id,request_id,photo,assignment_id)
    VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'{}'::jsonb,$5::uuid)`,
      [
        id,
        spare ? w.sheet : w.issued.id,
        w.userA,
        randomUUID(),
        spare ? w.spare : null,
      ],
    );
    const result = await nameGet(
      call(
        "name-captures/" + id,
        undefined,
        newReader ? { [SCAN_ASSIGNMENT_HEADER]: "1" } : {},
      ),
      { params: Promise.resolve({ id }) },
    );
    expect(result.status).toBe(200);
    const { data } = await result.json();
    const contract = newReader
      ? scanNameCaptureViewSchema
      : scanNameCaptureViewSchema.omit({ assignmentId: true });
    expect(contract.parse(data)).toMatchObject({
      id,
      printedSheetId: spare ? w.sheet : w.issued.id,
    });
    if (newReader && spare) expect(data.assignmentId).toBe(w.spare);
    else expect(data).not.toHaveProperty("assignmentId");
  },
);
it("인쇄의 기본값은 꺼짐이다. 교사만 명단을 볼 수 있으며 쓰기를 닫은 뒤에도 발행 기록을 읽는다", async () => {
  const getSetup = () => setup(call("print-batches"));
  const post = (input: unknown) => print(call("print-batches", input));
  const roster = { action: "roster", classId: w.classA };
  expect(await (await getSetup()).json()).toEqual({ data: { enabled: false } });
  expect((await post(roster)).status).toBe(404);
  expect((await post({ action: "records", id: w.batch })).status).toBe(200);
  vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", "on");
  const on = await getSetup();
  expect(on.headers.get("cache-control")).toBe("private, no-store");
  expect((await on.json()).data).toMatchObject({
    enabled: true,
    classes: [{ name: "솔빛반" }],
  });
  expect((await (await post(roster)).json()).data.students).toEqual([
    { id: w.studentA, name: "강하린" },
    { id: w.other, name: "나도윤" },
  ]);
  mock.auth.mockResolvedValue(student(w.studentA));
  expect((await getSetup()).status).toBe(403);
  expect((await post(roster)).status).toBe(403);
  expect((await post({ action: "records", id: w.batch })).status).toBe(403);
});

it("운영 검수 목록을 교사 역할이나 다른 계정의 요청으로 넘지 않는다", async () => {
  vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", w.userA);
  const roster = { action: "roster", classId: w.classA };
  const teacher = (id: string, extra: object = {}) => ({
    user: {
      id,
      role: "director",
      approvalStatus: "approved",
      menus: ["conceptBlank"],
      ...extra,
    },
  });
  mock.auth
    .mockResolvedValueOnce(teacher(w.userA))
    .mockResolvedValueOnce(teacher(w.userB));
  const [owner, colleague] = await Promise.all([
    setup(call("print-batches")),
    setup(call("print-batches", undefined, { "x-teacher-id": w.userA })),
  ]);
  expect((await owner.json()).data.enabled).toBe(true);
  expect((await colleague.json()).data).toEqual({ enabled: false });
  for (const role of [
    { isAdmin: true, branchId: w.branchId },
    { isSuperAdmin: true },
  ]) {
    mock.auth.mockResolvedValue(teacher(w.userB, role));
    expect((await (await setup(call("print-batches"))).json()).data).toEqual({
      enabled: false,
    });
    const reply = await print(
      call("print-batches", roster, { "x-teacher-id": w.userA }),
    );
    expect(reply.status).toBe(404);
  }
  expect(
    (await print(call("print-batches", { ...roster, teacherId: w.userA })))
      .status,
  ).toBe(400);
  mock.auth.mockResolvedValue(teacher(w.userA, { approvalStatus: "pending" }));
  expect((await print(call("print-batches", roster))).status).toBe(403);
  mock.auth.mockResolvedValue(teacher(w.userA, { menus: [] }));
  expect((await print(call("print-batches", roster))).status).toBe(403);
  vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", "off");
  mock.auth.mockResolvedValue(teacher(w.userA));
  expect(
    (await print(call("print-batches", { action: "records", id: w.batch })))
      .status,
  ).toBe(200);
  mock.auth.mockResolvedValue(student(w.studentA));
  expect(
    (await resolve(call("assignments", { assignmentId: w.assigned }))).status,
  ).toBe(200);
});
