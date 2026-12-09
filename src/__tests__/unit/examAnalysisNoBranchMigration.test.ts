// @vitest-environment node
/**
 * 기출분석 «지점 없음» 마이그레이션(`20261208170000_mathlab_exam_no_branch`) — 원장님 2026-12-08
 * «슈퍼 관리자 지점없이 가능하게 세팅». 지점 없는 최고관리자가 올린 시험지는 지점 칸이 빈다.
 *
 * 마이그레이션 사슬 전부를 PGlite 에 적용해(공유 DB 와 같은 모양) 칸 · 제약을 읽는다. 운영 · 공유 DB 에 닿지 않는다.
 * 지키는 것: 시험지의 지점을 따르는 칸 셋만 비울 수 있다 · 외래 키(RESTRICT)는 그대로 · 지점 설정 표는 그대로 ·
 * schema.prisma 가 같은 모양이다(옵션 관계의 기본 SetNull 로 새지 않는다).
 */
import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { openCopyTargetDb } from "../helpers/examAnalysisCopyDb";

let target: Awaited<ReturnType<typeof openCopyTargetDb>>;
beforeAll(async () => {
  target = await openCopyTargetDb();
}, 120_000);
afterAll(async () => {
  await target?.pg.close();
});

const nullable = async (table: string) =>
  (
    await target.pg.query<{ is_nullable: string }>(
      `SELECT is_nullable FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1 AND column_name = 'branch_id'`,
      [table],
    )
  ).rows[0]?.is_nullable;

describe("지점 칸 — 시험지를 따르는 것만 비울 수 있다", () => {
  it("시험지 · 학교 경향 · 피드백은 비울 수 있다(교정 기록 · 문항은 처음부터 비울 수 있었다)", async () => {
    for (const table of [
      "mathlab_exam_paper",
      "mathlab_exam_school_trend",
      "mathlab_exam_feedback",
      "mathlab_metadata_correction_log",
      "mathlab_question",
    ])
      expect(await nullable(table), table).toBe("YES");
  });

  it("주변 학교 묶음은 지점이 정하는 설정 — 그대로 NOT NULL", async () => {
    expect(await nullable("mathlab_tenant_nearby_group")).toBe("NO");
  });

  it("시험지 → 지점 외래 키는 그대로 RESTRICT(지점을 지워도 시험지가 «지점 없음»으로 새지 않는다)", async () => {
    const { rows } = await target.pg.query<{ def: string }>(
      `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint
        WHERE conname = 'mathlab_exam_paper_branch_id_fkey'`,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.def).toContain("REFERENCES branch(id)");
    expect(rows[0]!.def).toContain("ON DELETE RESTRICT");
    expect(rows[0]!.def).toContain("ON UPDATE CASCADE");
  });

  it("지점 칸이 빈 시험지 · 학교 경향 줄 · 피드백을 넣을 수 있다", async () => {
    await target.pg.transaction(async (tx) => {
      // 사람 표의 외래 키는 이 시험의 일이 아니다 — 이 트랜잭션 안에서만 끈다(NOT NULL 은 그대로 검사된다)
      await tx.exec(`SET LOCAL session_replication_role = replica;`);
      await tx.exec(`INSERT INTO "mathlab_exam_paper"
          ("id", "branch_id", "teacher_id", "title", "grade", "file_urls", "file_type", "updated_at")
        VALUES ('pn', NULL, '40000000-0000-4000-8000-000000000004', 't', '중1', 'k', 'pdf', now());`);
      await tx.exec(`INSERT INTO "mathlab_exam_school_trend"
          ("id", "branch_id", "subject", "grade", "period", "trend_data", "updated_at")
        VALUES ('insight-mark:none:MATH', NULL, 'MATH', '*', 'ai-insight', '{}', now());`);
      await tx.exec(`INSERT INTO "mathlab_exam_feedback"
          ("id", "branch_id", "exam_paper_id", "feedback_type", "teacher_id")
        VALUES ('fn', NULL, 'pn', 'other', '40000000-0000-4000-8000-000000000004');`);
    });
    for (const table of [
      "mathlab_exam_paper",
      "mathlab_exam_school_trend",
      "mathlab_exam_feedback",
    ]) {
      const { rows } = await target.pg.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM "${table}" WHERE "branch_id" IS NULL`,
      );
      expect(rows[0]!.n, table).toBe(1);
    }
  });

  it("지점 설정 표에는 여전히 지점 없이 못 넣는다", async () => {
    await expect(
      target.pg.exec(`INSERT INTO "mathlab_tenant_nearby_group"
          ("id", "branch_id", "school_id", "group_id")
        VALUES ('g', NULL, 's', 'grp');`),
    ).rejects.toThrow(/null value|not-null/i);
  });
});

describe("schema.prisma 가 마이그레이션과 같은 모양", () => {
  const field = (model: string, name: string) =>
    Prisma.dmmf.datamodel.models
      .find((m) => m.name === model)!
      .fields.find((f) => f.name === name)!;

  it("지점 칸 셋은 선택 칸 · 주변 학교 묶음은 필수 칸", () => {
    for (const model of [
      "MathlabExamPaper",
      "MathlabExamSchoolTrend",
      "MathlabExamFeedback",
    ])
      expect(field(model, "branchId").isRequired, model).toBe(false);
    expect(field("MathlabTenantNearbyGroup", "branchId").isRequired).toBe(true);
  });

  it("시험지 → 지점 관계는 Restrict 로 적었다 — 선택 관계의 기본값(SetNull)으로 새지 않는다", () => {
    expect(field("MathlabExamPaper", "branch").relationOnDelete).toBe(
      "Restrict",
    );
  });
});
