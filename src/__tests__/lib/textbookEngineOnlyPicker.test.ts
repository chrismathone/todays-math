// @vitest-environment node
/**
 * 교재 «직접 만들기»의 문항 목록은 엔진 문항만 보인다 — 원장님 2026-12-17
 * «애초에 담을 수가 없게 막을 건데 경고가 왜 뜨지?».
 *
 * - 목록은 학습지의 «엔진만» 길(`/api/studio/problems?engineOnly=1` → `engineProblemWhere` + 출제 자격)을 그대로 쓴다.
 *   새로 한 벌 짓지 않는다. 학습지 · 시험지 출제의 문제은행 목록은 그대로다.
 * - 화면의 정상 흐름에서는 «담을 수 없는 문항» 경고가 나올 일이 없다 — 그 길이 낸 문항은 담기가 전부 받는다.
 *   서버의 거절은 옛 탭 · 직접 API 를 위한 마지막 문으로 남는다.
 * - 시험지를 통째로 가져올 때 엔진이 아닌 문항이 섞이면 그 문항은 빼고 담고, 한 줄로 알린다.
 */
import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// 목록의 조건만 만든다(`resolveUnifiedBankQuery`) — 단원 · 엔진 · 자격 조건은 DB 를 읽지 않는다
vi.mock("@/lib/db", () => ({ db: {} }));

import { captureExclusionNotice } from "@/components/textbook/model";
import { unifiedBankQuerySchema } from "@/contracts/bankSource.contract";
import { TEXTBOOK_ENGINE_ONLY_REASON } from "@/contracts/textbook.contract";
import { MISSING_ANSWER } from "@/lib/missingAnswer";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import type { TextbookActor } from "@/lib/textbook/access";
import { createTextbookApi } from "@/lib/textbook/client";
import { createBook } from "@/lib/textbook/server/books";
import {
  getEditionDetail,
  saveStructure,
} from "@/lib/textbook/server/editions";
import { captureItems } from "@/lib/textbook/server/items";
import { saveSection } from "@/lib/textbook/server/sections";
import type { TextbookDb } from "@/lib/textbook/server/sql";
import { resolveUnifiedBankQuery } from "@/lib/unifiedPreview";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import {
  insertBankProblem,
  insertTeacher,
  pgliteTextbookDb,
  requestKey,
  sampleConfig,
} from "../helpers/textbookServerWorld";

/** 교재 클라이언트가 실제로 묻는 주소들 — 가짜 fetch 가 받아 적는다 */
async function pickerUrls(
  unitId: string,
  pages: { id: string; problemCode: string }[][],
) {
  const urls: URL[] = [];
  const total = pages.flat().length;
  const api = createTextbookApi(async (input) => {
    const url = new URL(String(input), "http://local.test");
    urls.push(url);
    const page = Number(url.searchParams.get("page"));
    return Response.json({
      problems: pages[page - 1] ?? [],
      total,
      page,
      pageSize: 100,
      grades: [],
      chapters: [],
    });
  });
  const rows = await api.listUnitProblems(unitId);
  return { urls, rows };
}

describe("교재 직접 만들기의 목록 — 학습지 «엔진만» 길을 그대로 쓴다", () => {
  it("문제은행(학습지)의 엔진만 조회로 묻고, 문항 코드를 이름으로 보인다 · 쪽을 이어 읽는다", async () => {
    const unitId = randomUUID();
    const { urls, rows } = await pickerUrls(unitId, [
      [
        { id: randomUUID(), problemCode: "J39002-A01-001" },
        { id: randomUUID(), problemCode: "J39002-A01-002" },
      ],
      [{ id: randomUUID(), problemCode: "J39002-A02-001" }],
    ]);
    expect(rows.map((row) => row.label)).toEqual([
      "J39002-A01-001",
      "J39002-A01-002",
      "J39002-A02-001",
    ]);
    expect(urls).toHaveLength(2);
    for (const [i, url] of urls.entries()) {
      expect(url.pathname).toBe("/api/studio/problems");
      expect(Object.fromEntries(url.searchParams)).toEqual({
        unitIds: unitId,
        engineOnly: "1",
        page: String(i + 1),
        pageSize: "100",
      });
      // 그 길의 계약이 받는 조회다(모르는 칸이 있으면 400 이다)
      expect(
        unifiedBankQuerySchema.safeParse(Object.fromEntries(url.searchParams))
          .success,
      ).toBe(true);
    }
  });
});

describe("시험지 통째 가져오기의 알림 — 엔진이 아닌 문항은 한 줄로", () => {
  it("엔진 사유는 수를 센 한 줄로 묶고, 다른 사유는 문항마다 그대로 둔다", () => {
    const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
    expect(
      captureExclusionNotice([
        { problemId: a, reason: TEXTBOOK_ENGINE_ONLY_REASON },
        { problemId: b, reason: "검수를 통과하지 않은 문항입니다." },
        { problemId: c, reason: TEXTBOOK_ENGINE_ONLY_REASON },
      ]),
    ).toBe(
      `엔진 문항이 아닌 2문항은 담지 않았습니다. ${b}: 검수를 통과하지 않은 문항입니다.`,
    );
    expect(
      captureExclusionNotice([
        { problemId: a, reason: TEXTBOOK_ENGINE_ONLY_REASON },
      ]),
    ).toBe("엔진 문항이 아닌 1문항은 담지 않았습니다.");
    expect(captureExclusionNotice([])).toBeNull();
  });
});

describe("목록에 나온 문항은 전부 담긴다 — 실제 마이그레이션 DB", () => {
  let pg: Db;
  let db: TextbookDb;
  let owner: TextbookActor;
  let unitId: string;
  const engine: string[] = [];

  beforeAll(async () => {
    pg = await openTextbookDb();
    db = pgliteTextbookDb(pg);
    owner = await insertTeacher(pg, { name: "주인" });
    const seed = CURRICULUM_UNITS.find((unit) => unit.grade === "중1")!;
    unitId = randomUUID();
    await pg.query(
      `INSERT INTO "unit" ("id","grade","chapter","section","order_index","problem_code_prefix") VALUES ($1,$2,$3,$4,$5,'J39002')`,
      [unitId, seed.grade, seed.chapter, seed.section, seed.orderIndex],
    );
    const add = (n: number, input: Parameters<typeof insertBankProblem>[2]) =>
      insertBankProblem(pg, unitId, {
        content: `$${n + 3} + ${n + 20}$ 을 계산하시오.`,
        answer: String(2 * n + 23),
        ...input,
      });
    // 엔진이고 낼 수 있다 — 목록에 나와야 하고, 담기가 받아야 한다
    for (const [n, input] of [
      {},
      { familyKey: "elem:e30104|f01" },
      {
        familyKey: "reasoning:reasoning-m1-fixture",
        questionType: "서술형",
      },
    ].entries())
      engine.push((await add(n, input)).id);
    // 엔진이지만 낼 수 없다 · 엔진이 아니다 · 강의 확인 문제 — 목록에 나오지 않는다
    for (const [n, input] of [
      { reviewStatus: "pending" as const },
      { directUseAllowed: false },
      { pool: "private" as const },
      { answer: MISSING_ANSWER },
      {
        source: "school_textbook" as const,
        externalId: `tb-0123456789abcdef-${randomUUID()}`,
      },
      { familyKey: null },
      { familyKey: "native-desc:m3-factor-error-proof-r1" },
      { source: "ai_generated" as const },
      {
        familyKey: "lecture:fixture",
        externalId: `lecture:fixture:1:${"a".repeat(24)}`,
      },
    ].entries())
      await add(n + 10, input);
  }, 120_000);
  afterAll(async () => {
    await pg?.close();
  });

  async function draft() {
    const { book } = await createBook(
      db,
      owner,
      requestKey(owner, "book-create"),
      { config: sampleConfig() },
    );
    const editionId = book.draftEditionId!;
    const detail = await getEditionDetail(db, owner, editionId);
    await saveStructure(
      db,
      owner,
      editionId,
      requestKey(owner, "structure-save"),
      {
        expectedRevision: detail.structureRevision,
        config: detail.config,
        outline: [
          {
            unitKey: "u1",
            title: "정수",
            sourceUnitIds: [],
            prerequisites: [],
            goals: [],
            conceptLectureRefs: [],
            sections: [],
          },
        ],
      },
    );
    const sectionId = randomUUID();
    const saved = await saveSection(
      db,
      owner,
      editionId,
      sectionId,
      requestKey(owner, "section-save"),
      {
        expectedRevision: 0,
        unitKey: "u1",
        section: {
          sectionKey: "main",
          title: "유형",
          templateKey: "basic",
          startPolicy: "even-left",
          blocks: [],
        },
      },
    );
    return { editionId, sectionId, revision: saved.aggregateRevision };
  }

  it("교재가 묻는 조회의 조건이 고른 문항을 담으면 하나도 빠지지 않는다 — 엔진이고 낼 수 있는 문항이 전부다", async () => {
    const { urls } = await pickerUrls(unitId, [[]]);
    const { where } = await resolveUnifiedBankQuery(urls[0]!.searchParams);
    const predicate = questionPredicateSql(where);
    const { rows } = await pg.query<{ id: string }>(
      `SELECT p.id FROM problem p WHERE ${predicate.text} ORDER BY p.problem_code`,
      predicate.values,
    );
    const listed = rows.map((row) => row.id);
    expect(new Set(listed)).toEqual(new Set(engine));

    const target = await draft();
    const result = await captureItems(
      db,
      owner,
      target.editionId,
      requestKey(owner, "capture"),
      {
        expectedRevision: target.revision,
        sectionId: target.sectionId,
        source: { kind: "problems", problemIds: listed },
      },
      async () => null,
    );
    expect(result.excluded).toEqual([]);
    expect(result.items).toHaveLength(listed.length);
  });
});
