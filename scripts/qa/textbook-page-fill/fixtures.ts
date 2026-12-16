import { randomUUID } from "node:crypto";
import type {
  QuickCreateComponents,
  QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import { RECOMMENDED_QUICK_CREATE_COMPONENTS } from "@/contracts/textbookQuickCreate.contract";
import { defaultComponentOrder } from "@/contracts/textbookQuickCreateLayout.contract";
import { QUICK_CREATE_COMPONENT_LIST } from "@/components/textbook/quickCreateComponentList";
import { distinctArithmetic } from "@/__tests__/helpers/textbookArithmeticFixtures";
import { openTextbookDb, type Db } from "@/__tests__/helpers/textbookPglite";
import {
  insertBankProblem,
  insertBranch,
  insertTeacher,
  pgliteTextbookDb,
} from "@/__tests__/helpers/textbookServerWorld";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { createQuickTextbook } from "@/lib/textbook/server/quickCreate";
import { DEFAULT_QUICK_CREATE_CAST } from "@/lib/textbook/server/quickCreate/context";
import { prepareQuickCreateVisuals } from "@/lib/textbook/server/quickCreate/visuals";
import type { TextbookDb } from "@/lib/textbook/server/sql";
import { assembleExchange } from "@/lib/textbook/server/exchange";

export const grades = ["초3", "초5", "중1", "중2"] as const;
export const formats = ["dialogue", "lecture", "book"] as const;
const all = Object.fromEntries(
  QUICK_CREATE_COMPONENT_LIST.map(({ key }) => [key, true]),
) as QuickCreateComponents;
const practiceOnly = Object.fromEntries(
  QUICK_CREATE_COMPONENT_LIST.map(({ key }) => [key, key === "practice"]),
) as QuickCreateComponents;
type Grade = (typeof grades)[number];
export type AuditCase = {
  id: string;
  grade: Grade;
  size: 1 | 3;
  difficulty: "standard" | "basic";
  format: (typeof formats)[number];
  quota: number;
  profile: "all" | "recommended" | "practice";
  stock?: "scarce";
};
export const censusCases: AuditCase[] = grades.flatMap((grade, gi) =>
  formats.map((format, fi) => ({
    id: `g${gi + 1}-${format}`,
    grade,
    size: (gi + fi) % 2 === 0 ? 1 : 3,
    difficulty: (gi + (fi === 2 ? 1 : 0)) % 2 === 0 ? "standard" : "basic",
    format,
    quota: [8, 14, 28][(gi + fi) % 3],
    profile: "all",
  })),
);
export const controlCases: AuditCase[] = [
  {
    id: "recommended-short",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 8,
    profile: "recommended",
  },
  {
    id: "recommended-many",
    grade: "초3",
    size: 3,
    difficulty: "standard",
    format: "dialogue",
    quota: 8,
    profile: "recommended",
  },
  {
    id: "recommended-scarce",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 8,
    profile: "recommended",
    stock: "scarce",
  },
  {
    id: "practice-2",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 2,
    profile: "practice",
  },
  {
    id: "practice-14",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 14,
    profile: "practice",
  },
  {
    id: "practice-scarce",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 14,
    profile: "practice",
    stock: "scarce",
  },
];

async function seedProblems(
  pg: Db,
  unitId: string,
  grade: Grade,
  offset: number,
) {
  const prefix = grade.startsWith("초") ? "elem" : "mid";
  // Same family/stem, different numeric values only inside each fixture example/confirmation pair.
  for (const [tierIndex, difficulty] of ["연산", "기본", "응용"].entries()) {
    for (let family = 0; family < 16; family++) {
      const written = family >= 6 && family % 2 === 0;
      const applied = family >= 7 && family % 2 === 1;
      const variants = family < 4 ? 2 : 1;
      for (let variant = 0; variant < variants; variant++) {
        // Basic overlaps both tier filters. Use a different operation tree/blank for each tier.
        const stem = distinctArithmetic(
          (family + 9 * tierIndex) % 32,
          offset + variant * 37,
        );
        const content = written
          ? `두 학생이 다음 식의 값을 비교하고 있습니다. 먼저 각 연산에서 어떤 수를 더하거나 빼는지 살펴보세요.\n\n${stem.content} 풀이 과정과 답을 쓰시오.`
          : applied
            ? `계산 결과를 수직선 위 위치로 확인하려고 합니다.\n\n${stem.content} 결과를 구하는 방법을 설명하시오.`
            : stem.content;
        const row = await insertBankProblem(pg, unitId, {
          ...stem,
          content,
          difficulty,
          questionType: written ? "서술형" : "단답형",
        });
        await pg.query(
          'UPDATE "problem" SET "family_key"=$2, "problem_type"=$3 WHERE "id"=$1',
          [
            row.id,
            `${prefix}:qa-${tierIndex}-${family}`,
            written ? "서술형" : applied ? "활용" : "단답형",
          ],
        );
      }
    }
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
      const selected = CURRICULUM_UNITS.filter(
        (unit) => unit.grade === grade,
      ).slice(0, 3);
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
        options?: { db?: TextbookDb; deadline?: number; actor?: typeof actor },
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
          components:
            spec.profile === "all"
              ? all
              : spec.profile === "practice"
                ? practiceOnly
                : {
                    ...RECOMMENDED_QUICK_CREATE_COMPONENTS,
                    learningPlan: true,
                  },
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
              loadFigure: async () => {
                throw new Error("Unexpected fixture figure URL");
              },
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
