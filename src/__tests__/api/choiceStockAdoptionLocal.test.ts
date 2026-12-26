// @vitest-environment node
import { writeFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { choiceStockAdoptionResponseSchema } from "@/contracts/choiceStockAdoption.contract";
import manifest from "@/lib/examStudy/choiceStock/review-manifest.json";
import { readChoiceStockManifest } from "@/lib/examStudy/choiceStock/manifest";
import { loadStockReplay } from "@/lib/examStudy/choiceStock/replay";
import {
  ACTUAL_FORMAT_VERSION,
  actualFormatDigest,
} from "@/lib/problem/actualFormat";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

const fixture = vi.hoisted(() => ({ auth: vi.fn() }));
vi.unmock("@/lib/db");
vi.mock("@/lib/auth", () => ({ auth: fixture.auth }));

it.skipIf(process.env.MCQ_STOCK_ADOPTION_LOCAL !== "1")(
  "enforces manifest authorization, concurrent adoption and pending review on the real PostgreSQL handler",
  async () => {
    const target =
      "postgresql://stock_adoption@127.0.0.1:55493/mcq_adoption_probe";
    expect(process.env.DATABASE_URL).toBe(target);
    expect(process.env.DIRECT_URL).toBe(target);
    const { db } = await import("@/lib/db");
    const origin = "http://localhost";
    vi.stubEnv("AUTH_URL", origin);
    try {
      expect(
        await db.$queryRaw`SELECT current_database() AS db, current_user AS role`,
      ).toEqual([{ db: "mcq_adoption_probe", role: "stock_adoption" }]);
      expect(await db.problem.count()).toBe(0);
      const { POST } =
        await import("@/app/api/problems/choice-stock/adopt/route");
      const { POST: manual } = await import("@/app/api/problems/route");
      const { POST: basket } = await import("@/app/api/basket/route");
      const { findEligibleProblems } =
        await import("@/lib/findEligibleProblems");
      const user = await db.user.upsert({
        where: { email: "choice-adoption-probe@example.test" },
        create: {
          email: "choice-adoption-probe@example.test",
          name: "격리 검수 원장",
          approvalStatus: "approved",
        },
        update: {},
      });
      const director = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: "director",
        approvalStatus: "approved",
        menus: ["bank"],
      };
      const pack = readChoiceStockManifest(manifest);
      expect(pack.entries).toHaveLength(198);
      const recipes = [
        ...new Map(pack.entries.map((entry) => [entry.origin, entry])).values(),
      ];
      for (const entry of pack.entries) {
        if (recipes.length === 7) break;
        if (recipes.every((chosen) => chosen.unit.id !== entry.unit.id))
          recipes.push(entry);
      }
      const units = buildUnitCodePrefixes(CURRICULUM_UNITS);
      for (const { unit } of recipes) {
        const identity = units.find(
          (row) =>
            row.grade === unit.grade &&
            row.chapter === unit.chapter &&
            row.section === unit.section,
        )!;
        await db.unit.upsert({
          where: { id: unit.id },
          create: {
            ...unit,
            orderIndex: identity.orderIndex,
            problemCodePrefix: identity.prefix,
          },
          update: {},
        });
      }
      const requestBody = (selected = recipes.slice(0, 3)) => ({
        manifestDigest: pack.manifestDigest,
        items: selected.map(({ id, candidateDigest, proofDigest }) => ({
          id,
          candidateDigest,
          proofDigest,
        })),
      });
      const url = origin + "/api/problems/choice-stock/adopt";
      const headers = { origin, "content-type": "application/json" };
      const send = (body: object = requestBody(), overrides = {}) =>
        POST(
          new NextRequest(url, {
            method: "POST",
            headers: { ...headers, ...overrides },
            body: JSON.stringify(body),
          }),
        );
      fixture.auth.mockResolvedValue(null);
      const unauthorized = (await send()).status;
      expect(unauthorized).toBe(401);
      const denied = [];
      for (const settings of [
        { role: "reviewer" },
        { approvalStatus: "pending" },
        { menus: ["studio"] },
        { menus: [] },
      ]) {
        fixture.auth.mockResolvedValue({ user: { ...director, ...settings } });
        denied.push((await send()).status);
      }
      expect(denied).toEqual([403, 403, 403, 403]);
      fixture.auth.mockResolvedValue({ user: director });
      expect(
        (await send(requestBody(), { origin: "https://elsewhere.invalid" }))
          .status,
      ).toBe(403);
      expect(
        (await send({ ...requestBody(), reviewStatus: "approved" })).status,
      ).toBe(400);
      expect((await send({ ...requestBody(), source: "manual" })).status).toBe(
        400,
      );
      expect(
        (await send({ ...requestBody(), ownerId: director.id })).status,
      ).toBe(400);
      expect(
        (await send({ ...requestBody(), grade: "중1", difficulty: "기본" }))
          .status,
      ).toBe(400);
      expect(
        (
          await POST(
            new NextRequest(url, {
              method: "POST",
              headers,
              body: " ".repeat(16_385) + JSON.stringify(requestBody()),
            }),
          )
        ).status,
      ).toBe(400);
      const edited = requestBody();
      edited.items[0].candidateDigest = "0".repeat(64);
      const badCandidateDigest = (await send(edited)).status;
      expect(badCandidateDigest).toBe(409);
      const wrongProof = requestBody();
      wrongProof.items[0].proofDigest = "0".repeat(64);
      const badProofDigest = (await send(wrongProof)).status;
      expect(badProofDigest).toBe(409);
      const outsideManifest = requestBody();
      outsideManifest.items[0].id = "mcq-stock-" + "f".repeat(64);
      expect((await send(outsideManifest)).status).toBe(409);
      expect(
        (await send({ ...requestBody(), manifestDigest: "0".repeat(64) }))
          .status,
      ).toBe(409);
      expect(await db.problem.count()).toBe(0);

      const { replay } = await loadStockReplay();
      const read = async (response: Response) => {
        expect(response.status).toBe(200);
        return choiceStockAdoptionResponseSchema.parse(await response.json())
          .data;
      };
      // The actual Prisma pool uses independent PostgreSQL connections.
      const concurrent = await Promise.all([send(), send()]);
      const [a, b] = await Promise.all(concurrent.map(read));
      expect([a.created, b.created].sort()).toEqual([0, 3]);
      expect(a.items).toEqual(b.items);
      const repeated = await read(await send());
      expect(repeated).toEqual({ created: 0, existing: 3, items: a.items });
      const unitIds = recipes.slice(0, 3).map(({ unit }) => unit.id);
      const eligibleBeforeReview = await findEligibleProblems({ unitIds });
      expect(eligibleBeforeReview).toEqual([]);
      const basketStatuses = [];
      for (const [index, item] of repeated.items.entries()) {
        const proof = replay(recipes[index]);
        const stored = await db.problem.findUniqueOrThrow({
          where: { id: item.problemId },
        });
        expect(stored).toMatchObject({
          ...proof.body,
          externalId: proof.id,
          familyKey: proof.selectionFamilyKey,
          questionType: "객관식",
          actualFormat: "multiple_choice",
          reviewStatus: "pending",
          userId: director.id,
          solutionSource: "original",
        });
        expect(problemIneligibleCode(stored)).toBe("notApproved");
        const result = await basket(
          new NextRequest(origin + "/api/basket", {
            method: "POST",
            headers,
            body: JSON.stringify({ problemId: item.problemId }),
          }),
        );
        basketStatuses.push(result.status);
        expect(result.status).toBe(422);
      }

      // A row that was already approved by another review flow is a fixture,
      // so the adoption call must neither write it nor change its status.
      const approved = replay(recipes[3]);
      const approvedFields = {
        ...approved.body,
        externalId: approved.id,
        familyKey: approved.selectionFamilyKey,
        questionType: approved.questionType,
        actualFormat: approved.actualFormat,
        reviewStatus: "approved" as const,
        solutionSource: "original" as const,
      };
      // exam-wiring: 테스트 — 채택 전후를 비교하는 로컬 기준 문항이다.
      const frozen = await db.problem.create({
        data: {
          ...approvedFields,
          userId: director.id,
          actualFormatVersion: ACTUAL_FORMAT_VERSION,
          actualFormatDigest: actualFormatDigest(approvedFields),
        },
      });
      const approvalRetry = await read(await send(requestBody([recipes[3]])));
      expect(approvalRetry).toEqual({
        created: 0,
        existing: 1,
        items: [
          {
            externalId: recipes[3].id,
            problemId: frozen.id,
            reviewStatus: "approved",
          },
        ],
      });
      expect(await db.problem.findUnique({ where: { id: frozen.id } })).toEqual(
        frozen,
      );

      const affected = repeated.items[0].problemId;
      const tampered = await db.problem.update({
        where: { id: affected },
        data: { solution: "격리 시험에서 변경한 풀이" },
      });
      const retryTampered = (await send(requestBody([recipes[4], recipes[0]])))
        .status;
      expect(retryTampered).toBe(409);
      expect(await db.problem.findUnique({ where: { id: affected } })).toEqual(
        tampered,
      );
      expect(
        await db.problem.findFirst({ where: { externalId: recipes[4].id } }),
      ).toBeNull();

      const body = replay(recipes[5]).body;
      const changed = body.content.replace(/\d+/, (value) =>
        String(Number(value) + 2),
      );
      expect(changed).not.toBe(body.content);
      const manualVariant = await manual(
        new NextRequest(origin + "/api/problems", {
          method: "POST",
          headers,
          body: JSON.stringify({ ...body, content: changed }),
        }),
      );
      expect(manualVariant.status).toBe(201);
      const bankConflict = (await send(requestBody([recipes[5]]))).status;
      expect(bankConflict).toBe(409);
      expect(
        await db.problem.findFirst({ where: { externalId: recipes[5].id } }),
      ).toBeNull();

      const late = await read(await send(requestBody([recipes[6]])));
      const postAfterAdoption = await manual(
        new NextRequest(origin + "/api/problems", {
          method: "POST",
          headers,
          body: JSON.stringify(replay(recipes[6]).body),
        }),
      );
      expect(postAfterAdoption.status).toBe(201);
      const retryAfterManualDuplicate = (await send(requestBody([recipes[6]])))
        .status;
      expect(retryAfterManualDuplicate).toBe(409);
      expect(await db.problem.count()).toBe(7);
      if (process.env.MCQ_STOCK_ADOPTION_EVIDENCE)
        writeFileSync(
          process.env.MCQ_STOCK_ADOPTION_EVIDENCE,
          JSON.stringify(
            {
              database: "mcq_adoption_probe",
              manifestDigest: pack.manifestDigest,
              unauthorized,
              denied,
              badCandidateDigest,
              badProofDigest,
              concurrent: [a, b],
              repeated,
              eligibleBeforeReview: eligibleBeforeReview.length,
              basketStatuses,
              approvalRetry,
              retryTampered,
              bankConflict,
              late,
              postAfterAdoption: postAfterAdoption.status,
              retryAfterManualDuplicate,
              finalRows: 7,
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
