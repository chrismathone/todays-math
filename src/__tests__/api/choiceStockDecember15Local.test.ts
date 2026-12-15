// @vitest-environment node
import { readFileSync, writeFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import {
  choiceStockAdoptionRequestSchema,
  choiceStockAdoptionResponseSchema,
} from "@/contracts/choiceStockAdoption.contract";
import { readChoiceStockManifest } from "@/lib/examStudy/choiceStock/manifest";
import manifestJson from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215.json";
import round2Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round2.json";
import round3Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round3.json";
import round4Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round4.json";
import round5Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round5.json";
import round6Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round6.json";
import round7Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round7.json";
import round8Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round8.json";
import round9Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round9.json";
import round10Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round10.json";
import round11Json from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215-round11.json";
import baseJson from "@/lib/examStudy/choiceStock/review-manifest.json";
import extensionJson from "@/lib/examStudy/choiceStock/review-manifest-extension-20261214.json";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

const fixture = vi.hoisted(() => ({ auth: vi.fn() }));
vi.unmock("@/lib/db");
vi.mock("@/lib/auth", () => ({ auth: fixture.auth }));

it.skipIf(process.env.MCQ_DECEMBER15_LOCAL !== "1")(
  "stores the request as pending once under concurrent retry and preserves earlier manifests",
  async () => {
    const rounds = [
      manifestJson,
      round2Json,
      round3Json,
      round4Json,
      round5Json,
      round6Json,
      round7Json,
      round8Json,
      round9Json,
      round10Json,
      round11Json,
    ];
    const round = Number(process.env.MCQ_DECEMBER15_ROUND ?? 1);
    expect(
      Number.isInteger(round) && round >= 1 && round <= rounds.length,
    ).toBe(true);
    const database =
      round === 1
        ? "mcq_december15_probe"
        : `mcq_december15_round${round}_probe`;
    const target = `postgresql://stock_adoption@127.0.0.1:55496/${database}`;
    expect(process.env.DATABASE_URL).toBe(target);
    expect(process.env.DIRECT_URL).toBe(target);
    const { db } = await import("@/lib/db");
    vi.stubEnv("AUTH_URL", "http://localhost");
    try {
      expect(
        await db.$queryRaw`SELECT current_database() AS db, current_user AS role`,
      ).toEqual([{ db: database, role: "stock_adoption" }]);
      const manifest = readChoiceStockManifest(rounds[round - 1]);
      const request = choiceStockAdoptionRequestSchema.parse(
        JSON.parse(readFileSync(process.env.MCQ_DECEMBER15_REQUEST!, "utf8")),
      );
      expect(request.manifestDigest).toBe(manifest.manifestDigest);
      expect(request.items).toHaveLength(manifest.entries.length);
      expect(
        await db.problem.count({
          where: { externalId: { in: request.items.map(({ id }) => id) } },
        }),
      ).toBe(0);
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
      const send = (body: object) =>
        POST(
          new NextRequest("http://localhost/api/problems/choice-stock/adopt", {
            method: "POST",
            headers: {
              origin: "http://localhost",
              "content-type": "application/json",
            },
            body: JSON.stringify(body),
          }),
        );
      const success = async (pending: Promise<Response>) => {
        const response = await pending;
        const body = await response.json();
        expect(response.status, JSON.stringify(body)).toBe(200);
        return choiceStockAdoptionResponseSchema.parse(body).data;
      };
      const selection = ({
        id,
        candidateDigest,
        proofDigest,
      }: (typeof manifest.entries)[number]) => ({
        id,
        candidateDigest,
        proofDigest,
      });
      const oldRetries = [];
      const previousLists = [
        baseJson,
        extensionJson,
        ...rounds.slice(0, round - 1),
      ];
      for (const previous of previousLists.map(readChoiceStockManifest)) {
        const saved = await db.problem.findFirstOrThrow({
          where: {
            externalId: { in: previous.entries.map(({ id }) => id) },
            reviewStatus: "pending",
          },
          orderBy: { externalId: "desc" },
          select: { id: true, externalId: true },
        });
        const oldEntry = previous.entries.find(
          ({ id }) => id === saved.externalId,
        )!;
        const oldRequest = {
          manifestDigest: previous.manifestDigest,
          items: [selection(oldEntry)],
        };
        const oldRetry = await success(send(oldRequest));
        expect(oldRetry).toEqual({
          created: 0,
          existing: 1,
          items: [
            {
              externalId: saved.externalId,
              problemId: saved.id,
              reviewStatus: "pending",
            },
          ],
        });
        oldRetries.push(oldRetry);
        expect(
          (
            await send({
              ...request,
              items: [...request.items, selection(oldEntry)],
            })
          ).status,
        ).toBe(409);
      }
      const curriculum = buildUnitCodePrefixes(CURRICULUM_UNITS);
      const units = [
        ...new Map(
          manifest.entries.map(({ unit }) => [unit.id, unit]),
        ).values(),
      ];
      for (const unit of units) {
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
      const before = await db.problem.count();
      const [first, retry] = await Promise.all([
        success(send(request)),
        success(send(request)),
      ]);
      expect([first.created, retry.created].sort((a, b) => a - b)).toEqual([
        0,
        manifest.entries.length,
      ]);
      expect(first.items).toEqual(retry.items);
      const after = await success(send(request));
      expect(after).toEqual({
        created: 0,
        existing: manifest.entries.length,
        items: first.items,
      });
      const added = new Set(after.items.map(({ problemId }) => problemId));
      const stored = await db.problem.findMany({
        where: { id: { in: [...added] } },
      });
      expect(stored).toHaveLength(manifest.entries.length);
      expect(
        stored.every(
          (row) =>
            row.questionType === "객관식" &&
            row.actualFormat === "multiple_choice" &&
            row.reviewStatus === "pending" &&
            problemIneligibleCode(row) === "notApproved",
        ),
      ).toBe(true);
      const eligible = await findEligibleProblems({
        unitIds: units.map(({ id }) => id),
      });
      expect(eligible.filter(({ id }) => added.has(id))).toEqual([]);
      expect(await db.problem.count()).toBe(before + manifest.entries.length);
      if (process.env.MCQ_DECEMBER15_LOCAL_EVIDENCE) {
        writeFileSync(
          process.env.MCQ_DECEMBER15_LOCAL_EVIDENCE,
          JSON.stringify(
            {
              manifestDigest: manifest.manifestDigest,
              previousManifestRetries: oldRetries,
              concurrent: [first, retry],
              subsequent: after,
              storedPending: stored.length,
              newEligible: 0,
            },
            null,
            2,
          ) + "\n",
          { mode: 0o600 },
        );
      }
    } finally {
      vi.unstubAllEnvs();
      await db.$disconnect();
    }
  },
  60_000,
);
