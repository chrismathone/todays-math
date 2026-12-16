// @vitest-environment node
import { writeFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

import { choiceStockAdoptionRequestSchema } from "@/contracts/choiceStockAdoption.contract";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { sectionKeyOf } from "@/lib/concept-blank/sections";
import { reviewedDemand } from "@/lib/examStudy/choiceStock/distinctDemands";
import {
  choiceStockRecipe,
  manifestDigest,
  readChoiceStockManifest,
} from "@/lib/examStudy/choiceStock/manifest";
import { proveRegistration } from "@/lib/examStudy/choiceStock/registration";
import { loadStockReplay } from "@/lib/examStudy/choiceStock/replay";
import {
  candidateId,
  selectionKey,
  verifyCandidate,
} from "@/lib/examStudy/choiceStock/verifyCandidate";
import { M1_LINE_RELATIONSHIP_MCQ } from "@/lib/examStudy/families/multipleChoice/m1LineRelationships";
import { M1_POLYGON_ANGLE_MCQ } from "@/lib/examStudy/families/multipleChoice/m1PolygonAngles";
import { M1_INCIDENCE_MCQ } from "@/lib/examStudy/families/multipleChoice/m1Incidence";
import { M2_SIMILARITY_CONDITION_MCQ } from "@/lib/examStudy/families/multipleChoice/m2SimilarityConditions";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

const fixture = vi.hoisted(() => ({ auth: vi.fn() }));
vi.unmock("@/lib/db");
vi.mock("@/lib/auth", () => ({ auth: fixture.auth }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));

const selection = process.env.MCQ_GEOMETRY_LOCAL;
const incidenceAndSimilarity = selection === "incidence-similarity";

it.skipIf(selection !== "1" && !incidenceAndSimilarity)(
  "replays practice questions into the existing choice review writer and the approved DB selector",
  async () => {
    const database = incidenceAndSimilarity
      ? "mcq_incidence_similarity_probe"
      : "mcq_geometry_practice_probe";
    const target = `postgresql://stock_adoption@127.0.0.1:55536/${database}`;
    expect(process.env.DATABASE_URL).toBe(target);
    expect(process.env.DIRECT_URL).toBe(target);
    const { db } = await import("@/lib/db");
    const origin = "http://localhost";
    vi.stubEnv("AUTH_URL", origin);
    vi.stubEnv("NEXTAUTH_URL", "");
    try {
      expect(
        await db.$queryRaw`SELECT current_database() AS db, current_user AS role`,
      ).toEqual([{ db: database, role: "stock_adoption" }]);
      const user = await db.user.findUniqueOrThrow({
        where: { email: "choice-adoption-probe@example.test" },
      });
      fixture.auth.mockResolvedValue({
        user: {
          ...user,
          role: "director",
          approvalStatus: "approved",
          menus: ["bank"],
        },
      });

      const { POST: practice } = await import("@/app/api/exam/practice/route");
      const { POST: adoption } =
        await import("@/app/api/problems/choice-stock/adopt/route");
      const { PATCH: review } =
        await import("@/app/api/problems/[id]/review-status/route");
      const { storeChoiceStockAdoption } =
        await import("@/lib/examStudy/choiceStock/adopt");
      const { findEligibleProblems } =
        await import("@/lib/findEligibleProblems");
      const curriculum = buildUnitCodePrefixes(CURRICULUM_UNITS);
      const { replay, registered, authored } = await loadStockReplay();
      const evidence: {
        recipe: ExamStudyGeneration["recipe"];
        digest: string;
      }[] = [];
      const entries = [];
      const previewFigures = new Map<string, string | null>();
      const unitIds: string[] = [];
      const difficulty = "심화하";
      const request = (path: string, body: unknown, method = "POST") =>
        new NextRequest(origin + path, {
          method,
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify(body),
        });
      const groups = incidenceAndSimilarity
        ? [M1_INCIDENCE_MCQ, M2_SIMILARITY_CONDITION_MCQ]
        : [M1_LINE_RELATIONSHIP_MCQ, M1_POLYGON_ANGLE_MCQ];
      for (const group of groups) {
        const {
          course,
          unitSections: [section],
        } = group[0];
        const placement = curriculum.find(
          (u) => u.grade === course && u.section === section,
        )!;
        const { grade, chapter, orderIndex, prefix } = placement;
        const unit = await db.unit.upsert({
          where: { problemCodePrefix: prefix },
          create: {
            grade,
            chapter,
            section,
            orderIndex,
            problemCodePrefix: prefix,
          },
          update: {},
        });
        unitIds.push(unit.id);
        const response = await practice(
          request("/api/exam/practice", {
            course,
            difficulty,
            format: "객관식",
            familyIds: group.map((family) => family.id),
            seed: 54,
            count: group.length,
            maxPerFamily: 1,
          }),
        );
        expect(response.status).toBe(200);
        const { data }: { data: ExamStudyGeneration } = await response.json();
        expect(data.status).toBe("complete");
        evidence.push({ recipe: data.recipe, digest: data.digest });
        for (const item of data.questions) {
          const family = registered.get(item.familyId)!;
          const verified = verifyCandidate(
            family,
            item,
            item.seed,
            item.variant,
            difficulty,
            false,
            incidenceAndSimilarity,
          )!;
          expect(verified).toBeDefined();
          const demand = reviewedDemand(family.id, verified.question);
          const id = candidateId(
            sectionKeyOf(grade, chapter, section) + "::" + difficulty,
            family,
            verified.question,
            verified.choices,
          );
          previewFigures.set(id, item.figureSvg);
          entries.push(
            proveRegistration(
              {
                id,
                unitId: unit.id,
                grade: course as "중1" | "중2",
                chapter,
                lesson: section,
                tier: difficulty,
                format: "객관식",
                status: "pending-review",
                familyKey: family.id,
                familyVersion: family.version,
                selectionFamilyKey: selectionKey(family.id, demand),
                ...(demand && { distinctDemand: demand }),
                seed: item.seed,
                variant: item.variant,
                question: verified.question,
                choices: verified.choices,
                answer: verified.item.answer as "①" | "②" | "③" | "④" | "⑤",
                correctChoice: verified.correctChoice,
                solution: item.solution,
                difficultyBasis: [...item.difficultyBasis],
              },
              registered,
              authored,
              new Set(),
            ),
          );
        }
      }
      expect(entries).toHaveLength(4);
      expect(entries.map(({ origin }) => origin)).toEqual(
        Array(4).fill("registered-replay"),
      );
      const body = {
        version: 1 as const,
        stockSnapshot: new Date().toISOString(),
        entries: entries
          .map(choiceStockRecipe)
          .sort((a, b) => a.id.localeCompare(b.id)),
      };
      const manifest = readChoiceStockManifest({
        ...body,
        manifestDigest: manifestDigest(body),
      });
      const intake = choiceStockAdoptionRequestSchema.parse({
        manifestDigest: manifest.manifestDigest,
        items: manifest.entries.map(({ id, candidateDigest, proofDigest }) => ({
          id,
          candidateDigest,
          proofDigest,
        })),
      });
      // The real endpoint still requires reviewed manifests to be allowlisted.
      expect(
        (await adoption(request("/api/problems/choice-stock/adopt", intake)))
          .status,
      ).toBe(409);

      const replayed = manifest.entries.map(replay);
      if (incidenceAndSimilarity) {
        expect(replayed.filter((entry) => entry.figureSpec)).toHaveLength(2);
        await expect(
          storeChoiceStockAdoption(
            user.id,
            replayed.map((entry) =>
              entry.figureSpec
                ? { ...entry, figureSpec: { version: -1 } }
                : entry,
            ),
          ),
        ).rejects.toThrow("MCQ_REVIEW_FIGURE_UNAVAILABLE");
        expect(
          await db.problem.count({
            where: { externalId: { in: replayed.map(({ id }) => id) } },
          }),
        ).toBe(0);
      }
      const first = await storeChoiceStockAdoption(user.id, replayed);
      expect(first.created).toBe(4);
      expect(first.items.every((item) => item.reviewStatus === "pending")).toBe(
        true,
      );
      const retry = await storeChoiceStockAdoption(user.id, replayed);
      expect(retry).toEqual({ created: 0, existing: 4, items: first.items });
      const ids = first.items.map(({ problemId }) => problemId);
      const rows = await db.problem.findMany({ where: { id: { in: ids } } });
      for (const row of rows) {
        expect(row.figureSvg).toBe(previewFigures.get(row.externalId!));
        if (row.figureSvg) expect(row.figureSource).toBe("engine");
      }
      expect(new Set(rows.map((row) => row.familyKey))).toEqual(
        new Set(entries.map((entry) => entry.selectionFamilyKey)),
      );
      expect(
        rows.every(
          (row) =>
            row.reviewStatus === "pending" &&
            row.pool === "shared" &&
            row.actualFormat === "multiple_choice",
        ),
      ).toBe(true);
      const selector = { unitIds, difficulty } as const;
      expect(
        (await findEligibleProblems(selector)).filter((row) =>
          ids.includes(row.id),
        ),
      ).toEqual([]);
      const fixtureId = incidenceAndSimilarity
        ? rows.find((row) => row.figureSvg)!.id
        : ids[0];
      const approved = await review(
        request(
          `/api/problems/${fixtureId}/review-status`,
          { reviewStatus: "approved" },
          "PATCH",
        ),
        { params: Promise.resolve({ id: fixtureId }) },
      );
      expect(approved.status).toBe(200);
      const eligible = (await findEligibleProblems(selector)).filter((row) =>
        ids.includes(row.id),
      );
      expect(eligible.map((row) => row.id)).toEqual([fixtureId]);

      const path = process.env.MCQ_GEOMETRY_LOCAL_EVIDENCE;
      if (path)
        writeFileSync(
          path,
          JSON.stringify(
            {
              source: "isolated-local-only",
              evidence,
              manifest,
              intake,
              first,
              retry,
              savedFigures: rows
                .filter((row) => row.figureSvg)
                .map(({ externalId, figureSvg }) => ({
                  externalId,
                  figureSvg,
                })),
              eligibleBefore: 0,
              approvedFixture: fixtureId,
              eligibleAfter: eligible.map((row) => row.id),
            },
            null,
            2,
          ) + "\n",
          { mode: 0o600 },
        );
    } finally {
      vi.unstubAllEnvs();
      await db.$disconnect();
    }
  },
  30_000,
);
