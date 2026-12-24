/**
 * 시험용 학생(`isTest`)의 수강 판정 — 에이와에 묶이지 않은 학생은 시험용이어도 제 반이 있다.
 * `studentClassIds` · `studentsInClassWhere` 와 같은 규칙(시연 학생 2026-12-23). 출제 직전 검사
 * `assertStudentEnrollment` 만 시험용을 먼저 막아, 시연반의 자동 초안이 전부 «failed» 였다(2026-12-24).
 */
import type { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { assertStudentEnrollment, ClassAccessDenied } from "@/lib/classAccess";

const CLASS_ID = "2908d3d3-a34e-4040-a983-1706df7e26fc";

function txWith(student: Record<string, unknown> | null) {
  return {
    student: { findUnique: async () => student },
    studentEnrollment: { findFirst: async () => null },
  } as unknown as Prisma.TransactionClient;
}

describe("assertStudentEnrollment — 시험용 학생", () => {
  it("에이와에 묶이지 않은 시험용 학생은 제 반이면 통과한다", async () => {
    await expect(
      assertStudentEnrollment(
        txWith({
          id: "s",
          classId: CLASS_ID,
          isTest: true,
          eywaBindingId: null,
          eywaWithdrawnAt: null,
        }),
        "s",
        CLASS_ID,
      ),
    ).resolves.toBeUndefined();
  });

  it("에이와에 묶인 시험용 학생은 여전히 막는다", async () => {
    await expect(
      assertStudentEnrollment(
        txWith({
          id: "s",
          classId: CLASS_ID,
          isTest: true,
          eywaBindingId: "b",
          eywaWithdrawnAt: null,
        }),
        "s",
        CLASS_ID,
      ),
    ).rejects.toBeInstanceOf(ClassAccessDenied);
  });

  it("시험용이어도 남의 반이면 막는다", async () => {
    await expect(
      assertStudentEnrollment(
        txWith({
          id: "s",
          classId: "other",
          isTest: true,
          eywaBindingId: null,
          eywaWithdrawnAt: null,
        }),
        "s",
        CLASS_ID,
      ),
    ).rejects.toBeInstanceOf(ClassAccessDenied);
  });
});
