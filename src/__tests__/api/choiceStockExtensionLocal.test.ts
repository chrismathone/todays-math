// @vitest-environment node
import { readFileSync, writeFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { choiceStockAdoptionResponseSchema } from "@/contracts/choiceStockAdoption.contract";
import { readChoiceStockManifest } from "@/lib/examStudy/choiceStock/manifest";
import baseJson from "@/lib/examStudy/choiceStock/review-manifest.json";
import extensionJson from "@/lib/examStudy/choiceStock/review-manifest-extension-20261214.json";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

const fixture = vi.hoisted(() => ({ auth: vi.fn() }));
vi.unmock("@/lib/db");
vi.mock("@/lib/auth", () => ({ auth: fixture.auth }));

it.skipIf(process.env.MCQ_STOCK_EXTENSION_LOCAL !== "1")(
  "keeps prior pending and approved row IDs while registering the entire extension through the real handler",
  async () => {
    const target =
      "postgresql://stock_adoption@127.0.0.1:55493/mcq_adoption_extension_probe";
    expect(process.env.DATABASE_URL).toBe(target);
    expect(process.env.DIRECT_URL).toBe(target);
    const { db } = await import("@/lib/db");
    const origin = "http://localhost";
    vi.stubEnv("AUTH_URL", origin);
    try {
      expect(
        await db.$queryRaw`SELECT current_database() AS db, current_user AS role`,
      ).toEqual([
        { db: "mcq_adoption_extension_probe", role: "stock_adoption" },
      ]);
      const oldEvidence = JSON.parse(
        readFileSync(process.env.MCQ_STOCK_PREVIOUS_EVIDENCE!, "utf8"),
      ) as {
        repeated: unknown;
        approvalRetry: unknown;
        manifestDigest: string;
      };
      const previous = choiceStockAdoptionResponseSchema.shape.data.parse(
        oldEvidence.repeated,
      );
      const previousApproved =
        choiceStockAdoptionResponseSchema.shape.data.parse(
          oldEvidence.approvalRetry,
        );
      const base = readChoiceStockManifest(baseJson);
      const extension = readChoiceStockManifest(extensionJson);
      expect(base.manifestDigest).toBe(oldEvidence.manifestDigest);
      expect(base.entries).toHaveLength(198);
      expect(extension.entries).toHaveLength(30);
      expect(await db.problem.count()).toBe(7);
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
      const { POST } =
        await import("@/app/api/problems/choice-stock/adopt/route");
      const { findEligibleProblems } =
        await import("@/lib/findEligibleProblems");
      const url = origin + "/api/problems/choice-stock/adopt";
      const send = (body: object) =>
        POST(
          new NextRequest(url, {
            method: "POST",
            headers: { origin, "content-type": "application/json" },
            body: JSON.stringify(body),
          }),
        );
      const read = async (response: Response) => {
        expect(response.status).toBe(200);
        return choiceStockAdoptionResponseSchema.parse(await response.json())
          .data;
      };
      const selection = ({
        id,
        candidateDigest,
        proofDigest,
      }: (typeof base.entries)[number]) => ({
        id,
        candidateDigest,
        proofDigest,
      });
      // The first old row was deliberately tampered with in the earlier local
      // test. Use the two unchanged pending rows and the approved fixture.
      const persisted = [...previous.items.slice(1), ...previousApproved.items];
      const oldRequest = {
        manifestDigest: oldEvidence.manifestDigest,
        items: persisted.map(({ externalId }) =>
          selection(base.entries.find(({ id }) => id === externalId)!),
        ),
      };
      expect(await read(await send(oldRequest))).toEqual({
        created: 0,
        existing: 3,
        items: persisted,
      });
      const mixedStatus = (
        await send({
          ...oldRequest,
          items: [...oldRequest.items, selection(extension.entries[0])],
        })
      ).status;
      expect(mixedStatus).toBe(409);

      const curriculum = buildUnitCodePrefixes(CURRICULUM_UNITS);
      for (const { unit } of extension.entries) {
        const info = curriculum.find(
          ({ grade, chapter, section }) =>
            grade === unit.grade &&
            chapter === unit.chapter &&
            section === unit.section,
        )!;
        await db.unit.upsert({
          where: { id: unit.id },
          create: {
            ...unit,
            orderIndex: info.orderIndex,
            problemCodePrefix: info.prefix,
          },
          update: {},
        });
      }
      const newRequest = {
        manifestDigest: extension.manifestDigest,
        items: extension.entries.map(selection),
      };
      const [a, b] = await Promise.all(
        [send(newRequest), send(newRequest)].map(async (response) =>
          read(await response),
        ),
      );
      expect([a.created, b.created].sort((x, y) => x - y)).toEqual([0, 30]);
      expect(a.items).toEqual(b.items);
      const added = new Set(a.items.map(({ problemId }) => problemId));
      expect(added.size).toBe(30);
      const stored = await db.problem.findMany({
        where: { id: { in: [...added] } },
      });
      expect(
        stored.every(
          (row) =>
            row.questionType === "객관식" &&
            row.reviewStatus === "pending" &&
            problemIneligibleCode(row) === "notApproved",
        ),
      ).toBe(true);
      const eligible = await findEligibleProblems({
        unitIds: [...new Set(extension.entries.map(({ unit }) => unit.id))],
      });
      expect(eligible.filter(({ id }) => added.has(id))).toEqual([]);
      const oldAfter = await read(await send(oldRequest));
      expect(oldAfter).toEqual({ created: 0, existing: 3, items: persisted });
      expect(await db.problem.count()).toBe(37);

      if (process.env.MCQ_STOCK_EXTENSION_EVIDENCE)
        writeFileSync(
          process.env.MCQ_STOCK_EXTENSION_EVIDENCE,
          JSON.stringify(
            {
              originalManifest: base.manifestDigest,
              extensionManifest: extension.manifestDigest,
              oldRetry: oldAfter,
              mixedStatus,
              concurrent: [a, b],
              extensionEligible: 0,
              finalRows: 37,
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
  60_000,
);
