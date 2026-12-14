import { readFileSync, writeFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { problemResponseSchema } from "@/contracts/problem.contract";
import { classifyFormat } from "@/lib/problem/provenance";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  collisionDecisions,
  type Registration,
} from "../../../scripts/qa/mcq-stock/registration";

vi.unmock("@/lib/db");
vi.mock("@/lib/session", () => ({
  getSessionUser: async () => ({
    id: "ff970000-0000-4000-8000-000000000001",
    email: "stock-review-probe@example.test",
    name: "객관식 검수 실험",
  }),
}));

it.skipIf(process.env.MCQ_STOCK_LOCAL_PROBE !== "1")(
  "registers three verified stock specimens through the actual POST with pending publication gates",
  async () => {
    const address = "postgresql://stock_probe@127.0.0.1:55492/mcq_review_probe";
    expect(process.env.DATABASE_URL).toBe(address);
    expect(process.env.DIRECT_URL).toBe(address);
    const { db } = await import("@/lib/db");
    try {
      const targets = await db.$queryRaw<{ database: string; role: string }[]>`
        SELECT current_database() AS database, current_user AS role`;
      expect(targets).toEqual([
        { database: "mcq_review_probe", role: "stock_probe" },
      ]);
      const { POST } = await import("@/app/api/problems/route");
      const { POST: basket } = await import("@/app/api/basket/route");
      const { findEligibleProblems } =
        await import("@/lib/findEligibleProblems");
      const { getSessionUser } = await import("@/lib/session");
      const teacher = (await getSessionUser())!;
      const samples: Registration[] = JSON.parse(
        readFileSync(process.env.MCQ_STOCK_LOCAL_SAMPLES!, "utf8"),
      );
      expect(new Set(samples.map(({ origin }) => origin)).size).toBe(3);
      expect(samples).toHaveLength(3);
      expect(await db.problem.count()).toBe(0);
      await db.user.upsert({
        where: { id: teacher.id },
        create: { id: teacher.id, email: teacher.email, name: teacher.name! },
        update: {},
      });
      const units = [
        ...new Map(samples.map(({ unit }) => [unit.id, unit])).values(),
      ];
      const prefixes = buildUnitCodePrefixes(CURRICULUM_UNITS);
      for (const unit of units) {
        const exact = prefixes.find(
          (record) =>
            record.grade === unit.grade &&
            record.chapter === unit.chapter &&
            record.section === unit.section,
        );
        expect(exact).toBeDefined();
        const data = {
          ...unit,
          orderIndex: exact!.orderIndex,
          problemCodePrefix: exact!.prefix,
        };
        await db.unit.upsert({
          where: { id: unit.id },
          create: data,
          update: data,
        });
      }
      expect(
        collisionDecisions(samples, units, []).every(
          ({ state }) => state === "manual-pending-input",
        ),
      ).toBe(true);
      const post = (body: object) =>
        POST(
          new NextRequest("http://localhost/api/problems", {
            method: "POST",
            body: JSON.stringify(body),
          }),
        );
      expect(
        (await post({ ...samples[0].body, familyKey: samples[0].familyKey }))
          .status,
      ).toBe(400);
      expect(
        (await post({ ...samples[0].body, idempotencyKey: samples[0].id }))
          .status,
      ).toBe(400);
      expect(
        (await post({ ...samples[0].body, reviewStatus: "approved" })).status,
      ).toBe(400);
      expect(
        (
          await post({
            ...samples[0].body,
            unitId: "ff970000-0000-4000-8000-000000000099",
          })
        ).status,
      ).toBe(404);

      const observed = [];
      for (const sample of samples) {
        const response = await post(sample.body);
        expect(response.status).toBe(201);
        const { data } = problemResponseSchema.parse(await response.json());
        const stored = await db.problem.findUniqueOrThrow({
          where: { id: data.id },
        });
        expect(stored).toMatchObject({
          ...sample.body,
          reviewStatus: "pending",
          questionType: "객관식",
          externalId: null,
        });
        expect(stored.familyKey).toMatch(/^solo:/);
        expect(classifyFormat(stored)).toBe("multiple_choice");
        expect(problemIneligibleCode(stored)).toBe("notApproved");
        const basketResponse = await basket(
          new NextRequest("http://localhost/api/basket", {
            method: "POST",
            body: JSON.stringify({ problemId: stored.id }),
          }),
        );
        expect(basketResponse.status).toBe(422);
        observed.push({
          candidateId: sample.id,
          candidateDigest: sample.candidateDigest,
          origin: sample.origin,
          unitId: stored.unitId,
          localProblemId: stored.id,
          registrationStatus: response.status,
          reviewStatus: stored.reviewStatus,
          questionType: stored.questionType,
          externalId: stored.externalId,
          familyKey: stored.familyKey,
          basketStatus: basketResponse.status,
        });
      }
      const matches = collisionDecisions(
        samples,
        units,
        await db.problem.findMany(),
      );
      expect(matches.map(({ state }) => state)).toEqual(
        samples.map(() => "existing-pending-confirm-manually"),
      );
      const repeated = await post(samples[0].body);
      expect(repeated.status).toBe(201);
      const { data: second } = problemResponseSchema.parse(
        await repeated.json(),
      );
      expect(second.id).not.toBe(observed[0].localProblemId);
      const afterRetry = collisionDecisions(
        samples,
        units,
        await db.problem.findMany(),
      );
      expect(afterRetry[0]).toMatchObject({
        state: "bank-conflict",
        matches: 2,
      });
      const selectable = await findEligibleProblems({
        unitIds: units.map(({ id }) => id),
      });
      expect(selectable).toEqual([]);
      expect(
        await db.problem.count({ where: { reviewStatus: "pending" } }),
      ).toBe(4);

      if (process.env.MCQ_STOCK_LOCAL_EVIDENCE)
        writeFileSync(
          process.env.MCQ_STOCK_LOCAL_EVIDENCE,
          JSON.stringify(
            {
              target: targets[0],
              observed,
              matches,
              afterRetry,
              duplicatePost: {
                status: repeated.status,
                localProblemId: second.id,
              },
              eligibleCount: selectable.length,
              pendingCount: 4,
            },
            null,
            2,
          ) + "\n",
          { mode: 0o600 },
        );
    } finally {
      await db.$disconnect();
    }
  },
  30_000,
);
