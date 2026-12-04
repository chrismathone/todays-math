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
