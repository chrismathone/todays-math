/**
 * 번호 자리를 재기 전(2026-12-04 20:09 전)에 발행한 지면의 문항 번호 자리를 곁 표 `concept_blank_printed_sheet_spot` 에 적는다
 * — 사진 위 ○·△·× 를 옛 지면에서도 문항 번호 위에 쓰려고(원장님 2026-12-04 «지금 첨삭도 해줄 수 있음 해줘»).
 *
 * 발행 지면 행은 고칠 수 없다(트리거 cb_scan_issued_immutable — 처음 판은 그 행을 고치려다 14장 모두 거절됐다).
 * 저장된 지면 HTML(render_artifact)을 발행 때와 같은 Chromium 에서 다시 재고, 다시 잰 답 칸 · 표식이 저장된 것과
 * 0.3mm 안에서 같을 때만 학생지 쪽의 `questions` 를 곁 표에 한 행으로 넣는다. 이미 있는 행은 건너뛴다.
 *
 *   npx tsx --conditions react-server scripts/qa/cb-scan-ship/backfill-question-spots.ts            # 읽기만
 *   ALLOW_SHARED_IMPORT=1 npx tsx --conditions react-server scripts/qa/cb-scan-ship/backfill-question-spots.ts --write
 *
 * 🔴 곁 표(마이그레이션 20261204230000)가 먼저 있어야 한다. 읽는 코드는 행이 없으면 첫 답 칸 곁에 쓴다 — 순서는 상관없다.
 */
import { PrismaClient } from "@prisma/client";
import {
  scanIssuedLayoutSchema,
  scanPaperArtifactSchema,
  scanSheetSpotPagesSchema,
  type ScanIssuedLayout,
} from "@/contracts/conceptBlankScanIssued.contract";
import { scanSnapshotSchema } from "@/contracts/conceptBlankScan.contract";
import { measureIssuedScanArtifact } from "@/lib/concept-blank/scan/paperPage.server";

const TOLERANCE_MM = 0.3;
const write = process.argv.includes("--write");
if (write && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error(
    "공유 DB 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --write 가 둘 다 필요하다.",
  );
  process.exit(1);
}

function worstGap(stored: ScanIssuedLayout, measured: ScanIssuedLayout) {
  let worst = 0;
  for (const [i, page] of stored.pages.entries()) {
    const again = measured.pages[i];
    if (!again || again.part !== page.part || again.number !== page.number)
      return Infinity;
    if (again.slots.length !== page.slots.length) return Infinity;
    for (const [j, slot] of page.slots.entries()) {
      const other = again.slots[j];
      if (other.slotId !== slot.slotId) return Infinity;
      for (const k of ["x", "y", "width", "height"] as const)
        worst = Math.max(worst, Math.abs(other.box[k] - slot.box[k]));
    }
    for (const [j, marker] of (page.markers ?? []).entries()) {
      const other = again.markers?.[j];
      if (!other) return Infinity;
      worst = Math.max(
        worst,
        Math.abs(other.x - marker.x),
        Math.abs(other.y - marker.y),
      );
    }
  }
  return worst;
}

async function main() {
  const db = new PrismaClient();
  try {
    const rows = await db.$queryRawUnsafe<
      {
        id: string;
        created_at: Date;
        snapshot: unknown;
        layout: unknown;
        render_artifact: unknown;
        has_spot: boolean;
      }[]
    >(
      `SELECT p.id::text,p.created_at,p.snapshot,p.layout,p.render_artifact,
         EXISTS (SELECT 1 FROM concept_blank_printed_sheet_spot s WHERE s.printed_sheet_id=p.id) AS has_spot
       FROM concept_blank_printed_sheet p ORDER BY p.created_at`,
    );
    let written = 0;
    for (const row of rows) {
      const tag = `${row.id.slice(0, 8)} ${row.created_at.toISOString().slice(0, 16)}`;
      try {
        const stored = scanIssuedLayoutSchema.parse(row.layout);
        const students = stored.pages.filter((p) => p.part === "student");
        if (students.every((p) => p.questions?.length)) {
          console.log(`${tag} 발행 때 잰 자리 있음`);
          continue;
        }
        if (row.has_spot) {
          console.log(`${tag} 곁 표에 이미 있음`);
          continue;
        }
        const snapshot = scanSnapshotSchema.parse(row.snapshot);
        const artifact = scanPaperArtifactSchema.parse(row.render_artifact);
        const measured = await measureIssuedScanArtifact(artifact, snapshot);
        const gap = worstGap(stored, measured.layout);
        if (!(gap <= TOLERANCE_MM)) {
          console.log(
            `${tag} 건너뜀 — 다시 잰 답 칸이 저장된 것과 ${gap.toFixed(2)}mm 다르다`,
          );
          continue;
        }
        const pages = scanSheetSpotPagesSchema.parse(
          measured.layout.pages
            .filter((p) => p.part === "student")
            .map((p) => ({ number: p.number, questions: p.questions ?? [] })),
        );
        const questions = pages.flatMap((p) => p.questions);
        const numbered = questions.filter((q) => q.number).length;
        console.log(
          `${tag} 차이 ${gap.toFixed(3)}mm · 문항 ${questions.length} · 번호 ${numbered}${write ? " · 씀" : ""}`,
        );
        if (write) {
          const inserted = await db.$executeRawUnsafe(
            `INSERT INTO concept_blank_printed_sheet_spot (printed_sheet_id,pages,gap_mm)
             VALUES ($1::uuid,$2::jsonb,$3::double precision) ON CONFLICT (printed_sheet_id) DO NOTHING`,
            row.id,
            JSON.stringify(pages),
            gap,
          );
          if (inserted === 1) written++;
          else console.log(`${tag} 쓰지 않음(그새 생김)`);
        }
      } catch (cause) {
        console.log(
          `${tag} 실패 — ${cause instanceof Error ? cause.message : String(cause)}`,
        );
      }
    }
    console.log(`끝 · ${rows.length}장 · 씀 ${written}`);
  } finally {
    await db.$disconnect();
  }
}
void main();
