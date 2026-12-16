// @vitest-environment node
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type PrismaClient } from "@prisma/client";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { readStudentLearningMenus } from "@/lib/learn/studentLearningMenusStore";
import * as studentMenuManagement from "@/lib/learn/manageStudentLearningMenus";
import { compareStudentPin } from "@/lib/learn/pinHash";
import {
  printClasses,
  printRoster,
} from "@/lib/concept-blank/scan/printAccess";
import { teacherFeatureEnabled } from "@/lib/teacherFeatureSwitch.server";
import {
  runReviewSetup,
  type SetupRequest,
} from "../../../scripts/qa/review-account/provision";
import { credentialsSchema } from "../../../scripts/qa/review-account/credentials";
import { openScanPostgres } from "../helpers/conceptBlankPostgres";

const local = vi.hoisted(() => ({ prisma: null as PrismaClient | null }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get(_target, property) {
        if (!local.prisma) throw new Error("No local test database");
        const value = Reflect.get(local.prisma, property);
        return typeof value === "function" ? value.bind(local.prisma) : value;
      },
    },
  ),
}));

describe.skipIf(process.env.REVIEW_ACCOUNT_POSTGRES_TEST !== "1")(
  "review accounts on private PostgreSQL",
  () => {
    let pg: Awaited<ReturnType<typeof openScanPostgres>>;
    let root: string;
    let pilot: SetupRequest;
    let branchId: string;
    let file: string;

    async function createBranchOwner(name: string, login: string, id?: string) {
      const branch = await pg.prisma.branch.create({ data: { name } });
      return pg.prisma.user.create({
        data: {
          id,
          name: login,
          email: `${login}@example.test`,
          branchId: branch.id,
          branchRole: "owner",
          isAdmin: true,
          approvalStatus: "approved",
        },
      });
    }

    beforeAll(async () => {
      pg = await openScanPostgres({ serviceClient: true });
      local.prisma = pg.prisma;
      root = await mkdtemp(join(tmpdir(), "review-account-test-"));
      file = join(root, "review-account.json");
      const owner = await createBranchOwner(
        "데모 지점",
        "test_o",
        "f941f157-468f-4fea-aa85-4bff29dcc670",
      );
      branchId = owner.branchId!;
      pilot = {
        ownerId: owner.id,
        actorId: owner.id,
        teacherEmail: "review-teacher@aywa.invalid",
        grade: "중2",
        mode: "dry-run",
      };
    }, 60_000);
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.restoreAllMocks();
    });
    afterAll(async () => {
      await pg?.close();
      if (root) await rm(root, { recursive: true, force: true });
    });

    it("plans without a write, applies once, and prints the two locally registered students", async () => {
      const counts = () =>
        Promise.all([
          pg.prisma.user.count(),
          pg.prisma.class.count(),
          pg.prisma.student.count(),
          pg.prisma.studentAccount.count(),
          pg.prisma.appSetting.count(),
          pg.prisma.accountAuditLog.count(),
        ]);
      const before = await counts();
      await pg.prisma.branch.update({
        where: { id: branchId },
        data: { disabledMenus: ["concept"] },
      });
      await expect(
        runReviewSetup({ ...pilot, mode: "apply" }, file),
      ).rejects.toThrow(
        "지점 상한 또는 원장 메뉴에서 검수에 필요한 메뉴가 닫혀 있습니다.",
      );
      expect(await counts()).toEqual(before);
      await expect(stat(file)).rejects.toMatchObject({ code: "ENOENT" });
      await pg.prisma.branch.update({
        where: { id: branchId },
        data: { disabledMenus: [] },
      });
      const plan = await runReviewSetup(pilot, file);
      expect(plan.map(({ action }) => action)).toEqual([
        "만들기",
        "만들기",
        "배정",
        "만들기",
        "발급",
        "설정",
        "만들기",
        "발급",
        "설정",
      ]);
      expect(await counts()).toEqual(before);
      await expect(stat(file)).rejects.toMatchObject({ code: "ENOENT" });

      const first = await runReviewSetup({ ...pilot, mode: "apply" }, file);
      expect((await stat(file)).mode & 0o777).toBe(0o600);
      const bytes = await readFile(file, "utf8");
      const saved = credentialsSchema.parse(JSON.parse(bytes));
      expect(saved.branchId).toBe(branchId);
      for (const secret of [saved.teacher, ...saved.students]) {
        expect(JSON.stringify(first).includes(secret.password)).toBe(false);
        expect(JSON.stringify(first).includes(secret.login)).toBe(false);
      }
      expect((await counts()).map((value, i) => value - before[i])).toEqual([
        1, 1, 2, 2, 2, 8,
      ]);

      const after = await counts();
      const second = await runReviewSetup({ ...pilot, mode: "apply" }, file);
      expect(second.every(({ action, id }) => action === "있음" && id)).toBe(
        true,
      );
      expect(await counts()).toEqual(after);
      expect((await readFile(file, "utf8")) === bytes).toBe(true);

      const teacher = await pg.prisma.user.findUniqueOrThrow({
        where: { id: saved.teacher.id },
      });
      expect(teacher).toMatchObject({
        branchId,
        branchRole: "teacher",
        approvalStatus: "approved",
        isAdmin: false,
      });
      expect(
        await compareStudentPin(saved.teacher.password, teacher.passwordHash),
      ).toBe(true);
      expect(await printClasses(pg.first, teacher)).toEqual([
        { id: saved.classId, name: "검수반(인쇄 검수 전용)", grade: "중2" },
      ]);
      const roster = await printRoster(pg.first, teacher, saved.classId);
      expect(new Set(roster.students.map((student) => student.id))).toEqual(
        new Set(saved.students.map(({ id }) => id)),
      );
      expect(new Set(roster.students.map((student) => student.name))).toEqual(
        new Set(["검수학생 하나", "검수학생 둘"]),
      );
      expect(
        roster.students.every((student) => student.enrollmentId === null),
      ).toBe(true);
      for (const student of saved.students) {
        expect(await readStudentLearningMenus(student.id)).toMatchObject({
          enabled: ["lectures", "textbook"],
        });
        expect(
          await pg.prisma.student.findUnique({ where: { id: student.id } }),
        ).toMatchObject({
          isTest: false,
          eywaBindingId: null,
          eywaStudentId: null,
        });
        const account = await pg.prisma.studentAccount.findUniqueOrThrow({
          where: { studentId: student.id },
        });
        expect(account.mustChangePassword).toBe(true);
        expect(
          await compareStudentPin(student.password, account.passwordHash),
        ).toBe(true);
      }
      for (const flag of [
        "TEXTBOOK_PAGE_FLOW",
        "TEXTBOOK_EXERCISE_FILL",
        "TEXTBOOK_LECTURE_CHECKS",
        "CONCEPT_BLANK_ASSIGNED_PRINT",
      ] as const) {
        vi.stubEnv(flag, teacher.id);
        expect(teacherFeatureEnabled(flag, teacher.id)).toBe(true);
        expect(teacherFeatureEnabled(flag, pilot.ownerId)).toBe(false);
      }

      const teardown = await runReviewSetup(
        { ...pilot, mode: "teardown" },
        file,
      );
      expect(
        teardown.filter(({ action }) => action.startsWith("삭제 후보")),
      ).toHaveLength(3);
      await pg.prisma.conceptBlankPrintBatch.create({
        data: {
          id: randomUUID(),
          userId: teacher.id,
          branchId,
          classId: saved.classId,
          className: "검수반(인쇄 검수 전용)",
          requestId: randomUUID(),
          requestSha256: "a".repeat(64),
          studentCount: 2,
          spareCount: 0,
          variants: false,
          printName: false,
        },
      });
      expect(
        await runReviewSetup({ ...pilot, mode: "teardown" }, file),
      ).toContainEqual({
        resource: "검수 전용 반",
        id: saved.classId,
        action: expect.stringMatching(/^보존/u),
      });
      expect(await counts()).toEqual(after);
      expect((await readFile(file, "utf8")) === bytes).toBe(true);
    }, 30_000);

    it("stops before writing if a review class is linked to Eywa", async () => {
      const owner = await createBranchOwner(
        "연동 후보 시험 지점",
        "owner-linked",
      );
      await pg.prisma.class.create({
        data: {
          name: "검수반(인쇄 검수 전용)",
          userId: owner.id,
          branchId: owner.branchId,
          grade: "중2",
          difficultyRatio: { easy: 3, mid: 4, hard: 1 },
          eywaClassId: randomUUID(),
        },
      });
      const blockedFile = join(root, "linked.json");
      const request = {
        ...pilot,
        ownerId: owner.id,
        actorId: owner.id,
        teacherEmail: "blocked-review@example.test",
        mode: "apply",
      } as const;
      await expect(runReviewSetup(request, blockedFile)).rejects.toThrow(
        "에이와 연동 대상",
      );
      expect(
        await pg.prisma.user.findUnique({
          where: { email: request.teacherEmail },
        }),
      ).toBeNull();
      await expect(stat(blockedFile)).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("does not adopt a teacher with the same email without the credentials file", async () => {
      const owner = await createBranchOwner(
        "중복 시험 지점",
        "owner-collision",
      );
      const request = {
        ...pilot,
        ownerId: owner.id,
        actorId: owner.id,
        teacherEmail: "existing-review@aywa.invalid",
        mode: "apply",
      } as const;
      const existing = await pg.prisma.user.create({
        data: {
          name: "검수 교사",
          email: request.teacherEmail,
          branchId: owner.branchId,
          branchRole: "teacher",
          approvalStatus: "approved",
        },
      });
      const missingFile = join(root, "collision.json");
      const audits = await pg.prisma.accountAuditLog.count({
        where: { actorId: owner.id },
      });
      await expect(runReviewSetup(request, missingFile)).rejects.toThrow(
        "기록된 검수 교사와 일치하지 않는 계정",
      );
      expect(
        await pg.prisma.user.findUnique({ where: { id: existing.id } }),
      ).toEqual(existing);
      expect(
        await pg.prisma.class.count({ where: { branchId: owner.branchId } }),
      ).toBe(0);
      expect(
        await pg.prisma.accountAuditLog.count({ where: { actorId: owner.id } }),
      ).toBe(audits);
      await expect(stat(missingFile)).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("resumes a partial apply with the same accounts and completes the missing setup", async () => {
      const owner = await createBranchOwner("재개 시험 지점", "owner-resume");
      const request = {
        ...pilot,
        ownerId: owner.id,
        actorId: owner.id,
        teacherEmail: "resume-review@aywa.invalid",
        mode: "apply",
      } as const;
      const resumeFile = join(root, "resume.json");
      vi.spyOn(
        studentMenuManagement,
        "saveManagedStudentLearningMenus",
      ).mockRejectedValueOnce(
        Object.assign(new Error("synthetic sensitive values"), {
          name: "PrismaClientKnownRequestError",
          code: "P2028",
        }),
      );
      await expect(runReviewSetup(request, resumeFile)).rejects.toThrow(
        /^메뉴 · PrismaClientKnownRequestError · P2028$/u,
      );
      const bytes = await readFile(resumeFile, "utf8");
      const saved = credentialsSchema.parse(JSON.parse(bytes));
      const firstStudent = saved.students[0].id;
      const firstLogin = await pg.prisma.studentAccount.findUniqueOrThrow({
        where: { studentId: firstStudent },
      });
      expect(await readStudentLearningMenus(firstStudent)).toMatchObject({
        enabled: [],
      });
      expect(
        await pg.prisma.student.findUnique({
          where: { id: saved.students[1].id },
        }),
      ).toBeNull();

      const resumed = await runReviewSetup(request, resumeFile);
      expect(resumed.map(({ action }) => action)).toEqual([
        "있음",
        "있음",
        "있음",
        "있음",
        "있음",
        "설정 완료",
        "만들기 완료",
        "발급 완료",
        "설정 완료",
      ]);
      expect((await readFile(resumeFile, "utf8")) === bytes).toBe(true);
      expect(
        (
          await pg.prisma.studentAccount.findUniqueOrThrow({
            where: { studentId: firstStudent },
          })
        ).id,
      ).toBe(firstLogin.id);
      const teacher = await pg.prisma.user.findUniqueOrThrow({
        where: { id: saved.teacher.id },
      });
      const roster = await printRoster(pg.first, teacher, saved.classId);
      expect(new Set(roster.students.map(({ id }) => id))).toEqual(
        new Set(saved.students.map(({ id }) => id)),
      );
      for (const { id } of saved.students)
        expect(await readStudentLearningMenus(id)).toMatchObject({
          enabled: ["lectures", "textbook"],
        });
      expect(
        await pg.prisma.accountAuditLog.count({ where: { actorId: owner.id } }),
      ).toBe(8);
    });
  },
);
