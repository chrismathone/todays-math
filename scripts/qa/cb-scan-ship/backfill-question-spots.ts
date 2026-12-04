/**
 * 옛 발행 지면에 문항 번호 자리를 채운다 — 사진 위 ○·△·× 를 번호에 쓰려고(원장님 2026-12-04 «문항위에다가»).
 *
 * 저장된 지면 HTML(render_artifact)을 발행 때와 같은 Chromium 에서 다시 재고, 다시 잰 답 칸 · 표식이
 * 저장된 것과 0.3mm 안에서 같을 때만 `layout.pages[].questions` 를 더한다. 다른 칸은 건드리지 않는다.
 * 기본은 읽기만(무엇을 바꿀지 출력). 쓰려면 `--write`.
 *
 *   npx tsx --conditions react-server scripts/qa/cb-scan-ship/backfill-question-spots.ts [--write]
 *
 * 🔴 읽는 쪽(`questions` 를 아는 계약)이 배포된 뒤에 `--write` 한다 — 옛 배포판은 이 칸을 모른다.
 */
import { PrismaClient } from "@prisma/client";
import {
  scanIssuedLayoutSchema,
  scanPaperArtifactSchema,
  type ScanIssuedLayout,
} from "@/contracts/conceptBlankScanIssued.contract";
import { scanSnapshotSchema } from "@/contracts/conceptBlankScan.contract";
import { measureIssuedScanArtifact } from "@/lib/concept-blank/scan/paperPage.server";

const TOLERANCE_MM = 0.3;
const write = process.argv.includes("--write");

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
      }[]
    >(
      `SELECT id::text,created_at,snapshot,layout,render_artifact FROM concept_blank_printed_sheet ORDER BY created_at`,
    );
    let changed = 0;
    for (const row of rows) {
      const tag = `${row.id.slice(0, 8)} ${row.created_at.toISOString().slice(0, 16)}`;
      try {
        const stored = scanIssuedLayoutSchema.parse(row.layout);
        if (
          stored.pages
            .filter((p) => p.part === "student")
            .every((p) => p.questions?.length)
        ) {
          console.log(`${tag} 이미 있음`);
          continue;
        }
        const snapshot = scanSnapshotSchema.parse(row.snapshot);
        const artifact = scanPaperArtifactSchema.parse(row.render_artifact);
        const measured = await measureIssuedScanArtifact(artifact, snapshot);
        const gap = worstGap(stored, measured.layout);
        const questions = measured.layout.pages.flatMap(
          (p) => p.questions ?? [],
        );
        const numbered = questions.filter((q) => q.number).length;
        if (!(gap <= TOLERANCE_MM)) {
          console.log(
            `${tag} 건너뜀 — 다시 잰 답 칸이 저장된 것과 ${gap.toFixed(2)}mm 다르다`,
          );
          continue;
        }
        const next = scanIssuedLayoutSchema.parse({
          ...stored,
          pages: stored.pages.map((page, i) =>
            page.part === "student"
              ? { ...page, questions: measured.layout.pages[i].questions ?? [] }
              : page,
          ),
        });
        console.log(
          `${tag} 차이 ${gap.toFixed(3)}mm · 문항 ${questions.length} · 번호 ${numbered}${write ? " · 씀" : ""}`,
        );
        if (write) {
          const updated = await db.$executeRawUnsafe(
            `UPDATE concept_blank_printed_sheet SET layout=$1::jsonb WHERE id=$2::uuid AND layout=$3::jsonb`,
            JSON.stringify(next),
            row.id,
            JSON.stringify(row.layout),
          );
          if (updated !== 1) console.log(`${tag} 쓰지 못함(그새 바뀜)`);
          else changed++;
        }
      } catch (cause) {
        console.log(
          `${tag} 실패 — ${cause instanceof Error ? cause.message : String(cause)}`,
        );
      }
    }
    console.log(`끝 · ${rows.length}장 · 씀 ${changed}`);
  } finally {
    await db.$disconnect();
  }
}
void main();
