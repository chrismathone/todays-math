import { randomUUID } from "node:crypto";
import { seedWorld } from "./textbookPglite";
import type { openScanTestDb } from "./conceptBlankScanDb";
import { createScanSnapshot } from "@/lib/concept-blank/scan/snapshot";
import { FIXTURE_BANK } from "@/lib/concept-blank/fixture";
import { issueScanPaper } from "@/lib/concept-blank/scan/issuance";
import type { ScanIssuedLayout } from "@/contracts/conceptBlankScanIssued.contract";
import type { ConceptBlankForm } from "@/contracts/conceptBlank.contract";

/** Small real-bank issue for persistence tests. The renderer is tested separately against PDFs. */
export async function scanWorld(
  local: Awaited<ReturnType<typeof openScanTestDb>>,
  forms: ConceptBlankForm[] = ["term"],
) {
  const world = await seedWorld(local.pg);
  await local.db.query(
    `UPDATE "user" SET approval_status='approved',branch_id=$1::uuid,branch_role='teacher' WHERE id IN ($2::uuid,$3::uuid)`,
    [world.branchId, world.userA, world.userB],
  );
  await local.db.query(
    `UPDATE "class" SET branch_id=$1::uuid WHERE id=$2::uuid`,
    [world.branchId, world.classA],
  );
  const selection = {
    sections: [FIXTURE_BANK.concepts[0].section],
    forms: forms.map((form) => ({
      form,
      counts: { 하: 2, 중: 1, 상: 1 },
      extras: { 하: 0, 중: 0, 상: 0 },
    })),
  };
  const snapshot = createScanSnapshot(selection, FIXTURE_BANK);
  const layout: ScanIssuedLayout = {
    version: 1,
    pages: snapshot.pages.map((p) => ({
      part: "student",
      number: p.number,
      width: 210,
      height: 297,
      markers: [
        { id: "tl", x: 6.5, y: 6.5 },
        { id: "tr", x: 203.5, y: 6.5 },
        { id: "br", x: 203.5, y: 290.5 },
        { id: "bl", x: 6.5, y: 290.5 },
      ],
      qr: { x: 175, y: 10, width: 20, height: 20 },
      slots: p.slots.map((s, i) => ({
        slotId: s.id,
        box: { x: 20, y: 50 + i * 25, width: 160, height: 20 },
      })),
      // 문항 번호는 그 문항 첫 답 칸 왼쪽 위 — 사진 위 ○·△·× 자리(원장님 2026-12-04)
      questions: p.questions.map((q) => {
        const first = p.slots.findIndex((s) => s.questionId === q.id);
        return {
          questionId: q.id,
          box: { x: 12, y: 44 + first * 25, width: 170, height: 26 },
          number: { x: 12, y: 44 + first * 25, width: 8, height: 5 },
        };
      }),
    })),
  };
  const teacher = { kind: "teacher" as const, id: world.userA },
    student = { kind: "student" as const, id: world.studentA };
  const issued = await issueSheet(local, teacher, selection, snapshot, layout);
  return {
    ...world,
    teacher,
    student,
    issued,
    snapshot,
    layout,
    selection,
  };
}

function issueSheet(
  local: Awaited<ReturnType<typeof openScanTestDb>>,
  teacher: { kind: "teacher"; id: string },
  selection: Parameters<typeof createScanSnapshot>[0],
  snapshot: ReturnType<typeof createScanSnapshot>,
  layout: ScanIssuedLayout,
  publicationEdition?: string,
) {
  return issueScanPaper(
    teacher,
    { requestId: randomUUID(), selection },
    {
      db: local.db,
      publicationEdition,
      render: async () => ({
        snapshot,
        layout,
        artifact: {
          version: 1,
          css: "section { color: black; }",
          pages: snapshot.pages.map((p) => ({
            part: "student",
            number: p.number,
            html: "<section>blank</section>",
          })),
        },
      }),
    },
  );
}

/**
 * 같은 교사 · 같은 내용의 시험지를 한 장 더 발행한다. 시험지 하나 · 학생 하나에 제출은 하나라
 * (2026-12-02), 한 학생으로 새 제출이 필요한 시험은 새 시험지를 쓴다. `world.issued` 를 바꾼다 —
 * 그 뒤의 QR · 시작 요청은 새 시험지로 간다.
 */
export async function nextScanSheet(
  local: Awaited<ReturnType<typeof openScanTestDb>>,
  world: Awaited<ReturnType<typeof scanWorld>>,
) {
  world.issued = await issueSheet(
    local,
    world.teacher,
    world.selection,
    world.snapshot,
    world.layout,
  );
  // 같은 고르기를 다시 인쇄해도 새 시험지다(원장님 2026-12-02 «나»).
  return world.issued;
}
