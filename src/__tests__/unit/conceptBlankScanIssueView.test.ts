// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { scanWorld } from "../helpers/conceptBlankScanFixture";
import { randomUUID } from "node:crypto";
import { getScanIssueView } from "@/lib/concept-blank/scan/issuance";
import {
  beginScanSubmission,
  getScanSubmission,
} from "@/lib/concept-blank/scan/submission";
import { scanIssueViewSchema } from "@/contracts/conceptBlankScanApi.contract";

let local: Awaited<ReturnType<typeof openScanTestDb>>;
let world: Awaited<ReturnType<typeof scanWorld>>;
beforeAll(async () => {
  local = await openScanTestDb();
  world = await scanWorld(local);
}, 60_000);
afterAll(async () => {
  await local?.pg.close();
});

describe("what the in-app camera gets from the issued sheet", () => {
  it("sends each student page's four marks and QR box — the camera finds corners on the phone with them", async () => {
    // 원장님 2026-12-04 «전용 카메라 앱» — 찍기 전에 네 모서리 · QR 을 화면에서 알린다(Wire B · H5+H1).
    const view = await getScanIssueView(
      world.teacher,
      world.issued.id,
      local.db,
    );
    const student = world.layout.pages.filter((p) => p.part === "student");
    expect(view.capture).toEqual(
      student.map((p) => ({
        number: p.number,
        width: p.width,
        height: p.height,
        markers: p.markers,
        qr: p.qr,
      })),
    );
    // 답 칸 자리 · 정답은 내려보내지 않는다 — 카메라에 필요한 것은 표식과 QR 뿐이다.
    expect(JSON.stringify(view.capture)).not.toContain("slot");
    expect(scanIssueViewSchema.safeParse(view).success).toBe(true);
  });
  it("gives the student the same geometry — students take their own pages too", async () => {
    const view = await getScanIssueView(
      world.student,
      world.issued.id,
      local.db,
    );
    expect(view.capture?.map((p) => p.number)).toEqual(
      world.layout.pages
        .filter((p) => p.part === "student")
        .map((p) => p.number),
    );
  });
});

describe("where the photo's ○ · △ · × go", () => {
  it("sends the printed number spot of every question — the verdict is written on the number", async () => {
    // 원장님 2026-12-04 «동그라미 세모 엑스 … 실제 색연필처럼 … 문항위에다가»
    const { id } = await beginScanSubmission(
      world.student,
      { printedSheetId: world.issued.id, requestId: randomUUID() },
      local.db,
    );
    const view = await getScanSubmission(world.student, id, local.db);
    const expected = world.layout.pages.flatMap((p) =>
      (p.questions ?? []).map((q) => ({
        page: p.number,
        questionId: q.questionId,
        ...q.number,
      })),
    );
    expect(expected.length).toBeGreaterThan(0);
    expect(view.questionSpots).toEqual(expected);
    // 문항 상자 전체 · 답 칸은 사진 맞춤(registration)이 따로 준다 — 번호 자리만
    expect(JSON.stringify(view.questionSpots)).not.toContain("box");
  });
});

describe("sheets issued before the number spot was measured (원장님 2026-12-04 «지금 첨삭도 해줄 수 있음 해줘»)", () => {
  it("reads the spot measured again later from the side table — the issued row itself cannot change", async () => {
    // 옛 지면 — 같은 지면을 `questions` 없이 발행한 행(2026-12-04 20:09 전의 꼴)
    const [issued] = await local.db.query<Record<string, unknown>>(
      `SELECT * FROM concept_blank_printed_sheet WHERE id=$1::uuid`,
      [world.issued.id],
    );
    const legacyId = randomUUID();
    const legacyLayout = {
      ...world.layout,
      pages: world.layout.pages.map((page) => {
        const legacy = { ...page };
        delete legacy.questions;
        return legacy;
      }),
    };
    await local.db.query(
      `INSERT INTO concept_blank_printed_sheet (id,user_id,created_by,branch_id,request_id,sheet_code,snapshot,layout,render_artifact,artifact_sha256)
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,NULL,$6::jsonb,$7::jsonb,$8::jsonb,$9)`,
      [
        legacyId,
        issued.user_id,
        issued.created_by,
        issued.branch_id,
        randomUUID(),
        JSON.stringify(issued.snapshot),
        JSON.stringify(legacyLayout),
        JSON.stringify(issued.render_artifact),
        issued.artifact_sha256,
      ],
    );
    const { id } = await beginScanSubmission(
      world.student,
      { printedSheetId: legacyId, requestId: randomUUID() },
      local.db,
    );
    // 곁 표에 아직 없으면 번호 자리 없음 — 화면은 첫 답 칸 곁에 쓴다
    expect(
      (await getScanSubmission(world.student, id, local.db)).questionSpots,
    ).toEqual([]);

    const pages = world.layout.pages
      .filter((p) => p.part === "student")
      .map((p) => ({ number: p.number, questions: p.questions ?? [] }));
    await local.db.query(
      `INSERT INTO concept_blank_printed_sheet_spot (printed_sheet_id,pages,gap_mm) VALUES ($1::uuid,$2::jsonb,0)`,
      [legacyId, JSON.stringify(pages)],
    );
    const expected = world.layout.pages.flatMap((p) =>
      (p.questions ?? []).map((q) => ({
        page: p.number,
        questionId: q.questionId,
        ...q.number,
      })),
    );
    expect(expected.length).toBeGreaterThan(0);
    expect(
      (await getScanSubmission(world.student, id, local.db)).questionSpots,
    ).toEqual(expected);

    // 한 번 적은 자리는 고치지 않는다 · 다시 잰 답 칸이 0.3mm 넘게 어긋난 지면은 적지 못한다
    await expect(
      local.db.query(
        `UPDATE concept_blank_printed_sheet_spot SET gap_mm=0.1 WHERE printed_sheet_id=$1::uuid`,
        [legacyId],
      ),
    ).rejects.toThrow(/immutable/);
    await expect(
      local.db.query(
        `INSERT INTO concept_blank_printed_sheet_spot (printed_sheet_id,pages,gap_mm) VALUES ($1::uuid,'[]'::jsonb,0.5)`,
        [world.issued.id],
      ),
    ).rejects.toThrow();
  });

  it("does not look at the side table for a sheet that carries its own spots", async () => {
    // 발행 때 잰 자리가 이긴다 — 곁 표에 다른 값이 있어도
    await local.db.query(
      `INSERT INTO concept_blank_printed_sheet_spot (printed_sheet_id,pages,gap_mm) VALUES ($1::uuid,'[]'::jsonb,0)`,
      [world.issued.id],
    );
    const [submission] = await local.db.query<{ id: string }>(
      `SELECT id::text FROM concept_blank_scan_submission WHERE printed_sheet_id=$1::uuid`,
      [world.issued.id],
    );
    const view = await getScanSubmission(
      world.student,
      submission.id,
      local.db,
    );
    expect(view.questionSpots?.length).toBeGreaterThan(0);
  });
});
