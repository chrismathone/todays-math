/**
 * 그때 반 고르기 — 원장님 2026-12-07 «채점 기록이 학생에게 남을 수 있게 · 가능한 모든 팩터들로».
 * 맞는 반이 하나일 때만 적는다. 여럿이면 고르지 않는다 — 대표 반 · 가나다순 첫 반은 그때 수업의 증거가 아니다(Codex 협의 (나)).
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  pickScanClass,
  scanLinkMethod,
} from "@/lib/concept-blank/scan/submissionContext";

const BRANCH = "b0000000-0000-4000-8000-000000000001";
const OTHER = "b0000000-0000-4000-8000-000000000002";
const row = (id: string, user: string, branch: string | null = BRANCH) => ({
  id,
  name: `반 ${id}`,
  grade: "중1",
  branch_id: branch,
  user_id: user,
  eywa_class_id: null,
  enrollment_id: null,
});
const teacher = (id: string) => ({
  id,
  branchId: BRANCH,
  branchRole: "teacher" as const,
});
const manager = (id: string) => ({
  id,
  isAdmin: true,
  branchId: BRANCH,
  branchRole: "owner" as const,
});

describe("the class a published answer belonged to", () => {
  it("records the one class both the issuer and the capturing teacher can see, in the sheet's branch", () => {
    const rows = [row("c1", "t1"), row("c2", "t2")];
    expect(
      pickScanClass(rows, {
        managed: true,
        sheetBranchId: BRANCH,
        scopes: [teacher("t1")],
      }),
    ).toEqual({ basis: "single", row: rows[0] });
    // 촬영 교사의 범위도 같이 — 발행 교사만 보는 반은 아니다
    expect(
      pickScanClass(rows, {
        managed: true,
        sheetBranchId: BRANCH,
        scopes: [manager("m1"), teacher("t2")],
      }).row?.id,
    ).toBe("c2");
  });

  it("does not pick between several fitting classes, and says none when nothing fits", () => {
    const rows = [row("c1", "t1"), row("c2", "t1")];
    expect(
      pickScanClass(rows, {
        managed: true,
        sheetBranchId: BRANCH,
        scopes: [teacher("t1")],
      }),
    ).toEqual({ basis: "ambiguous", row: null });
    expect(
      pickScanClass(rows, {
        managed: true,
        sheetBranchId: BRANCH,
        scopes: [teacher("t9")],
      }),
    ).toEqual({ basis: "none", row: null });
  });

  it("ignores another branch's class and counts two enrollments in one class once", () => {
    const rows = [
      row("c1", "t1"),
      { ...row("c1", "t1"), enrollment_id: "e2" },
      row("c3", "t1", OTHER),
    ];
    expect(
      pickScanClass(rows, {
        managed: true,
        sheetBranchId: BRANCH,
        scopes: [teacher("t1")],
      }),
    ).toEqual({ basis: "single", row: rows[0] });
  });

  it("marks a student outside the eywa link as local", () => {
    expect(
      pickScanClass([row("c1", "t1", null)], {
        managed: false,
        sheetBranchId: null,
        scopes: [{ id: "t1" }],
      }).basis,
    ).toBe("local");
  });

  it("names the link the same way as the screen's name line", () => {
    expect(
      scanLinkMethod({
        name_match_method: "name-exact",
        captured_student_id: null,
      }),
    ).toBe("name-exact");
    expect(
      scanLinkMethod({ name_match_method: null, captured_student_id: "s1" }),
    ).toBe("student-account");
    expect(
      scanLinkMethod({
        name_match_method: "모르는 값",
        captured_student_id: null,
      }),
    ).toBe("teacher-selected");
  });
});
