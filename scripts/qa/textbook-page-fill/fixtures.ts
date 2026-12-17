import { randomUUID } from "node:crypto";
import type { QuickCreateInput } from "@/contracts/textbookQuickCreate.contract";
import { defaultComponentOrder } from "@/contracts/textbookQuickCreateLayout.contract";
import { openTextbookDb, type Db } from "@/__tests__/helpers/textbookPglite";
import {
  insertBankProblem,
  insertBranch,
  insertTeacher,
  pgliteTextbookDb,
} from "@/__tests__/helpers/textbookServerWorld";
import { createQuickTextbook } from "@/lib/textbook/server/quickCreate";
import { DEFAULT_QUICK_CREATE_CAST } from "@/lib/textbook/server/quickCreate/context";
import { prepareQuickCreateVisuals } from "@/lib/textbook/server/quickCreate/visuals";
import type { TextbookDb } from "@/lib/textbook/server/sql";
import type { FigureLoader } from "@/lib/textbook/snapshotFromProblem";
import { assembleExchange } from "@/lib/textbook/server/exchange";

import {
  auditBankProblems,
  auditComponents,
  auditUnits,
  grades,
  type AuditCase,
  type Grade,
} from "./auditCases";
export {
  censusCases,
  controlCases,
  grades,
  formats,
  type AuditCase,
} from "./auditCases";

async function seedProblems(
  pg: Db,
  unitId: string,
  grade: Grade,
  offset: number,
) {
  for (const { familyKey, problemType, ...input } of auditBankProblems(
    grade,
    offset,
  )) {
    const row = await insertBankProblem(pg, unitId, input);
    await pg.query(
      'UPDATE "problem" SET "family_key"=$2, "problem_type"=$3 WHERE "id"=$1',
      [row.id, familyKey, problemType],
    );
  }
}

export async function localFixture() {
  const pg = await openTextbookDb();
  try {
    const actor = await insertTeacher(pg);
    const db = pgliteTextbookDb(pg);
    const units = new Map<
      string,
      { id: string; chapter: string; section: string }[]
    >();
    for (const grade of grades) {
      const selected = auditUnits(grade, 3);
      const entries = [];
      const schoolCode = grade.startsWith("초") ? "E" : "J";
      for (const [index, unit] of selected.entries()) {
        const id = randomUUID();
        await pg.query(
          'INSERT INTO "unit" ("id","grade","chapter","section","order_index","problem_code_prefix") VALUES ($1,$2,$3,$4,$5,$6)',
          [
            id,
            grade,
            unit.chapter,
            unit.section,
            unit.orderIndex,
            `${schoolCode}${grade[1]}${unit.orderIndex.toString().padStart(4, "0")}`,
          ],
        );
        await seedProblems(pg, id, grade, index * 13);
        entries.push({ id, chapter: unit.chapter, section: unit.section });
      }
      units.set(grade, entries);
    }
    return {
      db,
      actor,
      close: () => pg.close(),
      async teacherPair() {
        const branchId = await insertBranch(pg);
        const pilot = await insertTeacher(pg, { branchId });
        const colleague = await insertTeacher(pg, { branchId });
        return { pilot, colleague };
      },
      async assemble(
        spec: AuditCase,
        configure?: (input: QuickCreateInput) => void,
        options?: {
          db?: TextbookDb;
          deadline?: number;
          actor?: typeof actor;
          loadFigure?: FigureLoader;
        },
      ) {
        const selected = units.get(spec.grade)!.slice(0, spec.size);
        const input: QuickCreateInput = {
          schoolLevel: spec.grade.startsWith("초") ? "elementary" : "middle",
          grade: Number(spec.grade[1]),
          semester: 1,
          startUnitId: selected[0].id,
          endUnitId: selected.at(-1)!.id,
          requestId: randomUUID(),
          difficulty: spec.difficulty,
          conceptFormat: spec.format,
          cast: DEFAULT_QUICK_CREATE_CAST,
          includeConcepts: spec.profile !== "practice",
          components: auditComponents(spec.profile),
          componentOrder: defaultComponentOrder(),
          problemCountPerUnit: spec.quota,
          title: "개념과 유형",
        };
        configure?.(input);
        const scope = selected.map(({ chapter, section }) => ({
          chapter,
          section,
        }));
        const blocked =
          spec.stock === "scarce"
            ? (
                await pg.query<{ id: string }>(
                  'SELECT "id" FROM "problem" WHERE "unit_id"=$1::uuid AND "family_key" !~ \'-[01]$\' AND "direct_use_allowed"',
                  [selected[0].id],
                )
              ).rows.map(({ id }) => id)
            : [];
        const setEligible = async (eligible: boolean) => {
          if (blocked.length)
            await pg.query(
              'UPDATE "problem" SET "direct_use_allowed"=$2 WHERE "id"=ANY($1::uuid[])',
              [blocked, eligible],
            );
        };
        await setEligible(false);
        try {
          const made = await createQuickTextbook(
            options?.db ?? db,
            options?.actor ?? actor,
            input,
            {
              prepareVisuals: prepareQuickCreateVisuals,
              loadFigure:
                options?.loadFigure ??
                (async () => {
                  throw new Error("Unexpected fixture figure URL");
                }),
            },
            options?.deadline,
          );
          const exchange = await assembleExchange(
            db,
            made.book.draftEditionId!,
            { exportedAt: new Date().toISOString() },
          );
          const assetBytes = new Map<string, Uint8Array>();
          for (const { assetId, sha256 } of exchange.assets) {
            const [row] = await db.query<{ bytes: Uint8Array }>(
              'SELECT "bytes" FROM "textbook_blob" WHERE "sha256"=$1::text',
              [sha256],
            );
            assetBytes.set(assetId, row.bytes);
          }
          return {
            exchange,
            made,
            scope,
            input,
            readAsset: async (assetId: string) => {
              const bytes = assetBytes.get(assetId);
              if (!bytes) throw new Error("Unknown local fixture asset");
              return bytes;
            },
          };
        } finally {
          await setEligible(true);
        }
      },
    };
  } catch (error) {
    await pg.close();
    throw error;
  }
}
