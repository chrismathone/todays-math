// @vitest-environment node
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  textbookExchangeSchema,
  textbookProblemPayloadSchema,
} from "@/contracts/textbookExchange.contract";
import {
  canonicalHash,
  contentHash,
  snapshotHash,
} from "@/lib/textbook/hash.server";
import { validateTextbookIntegrity } from "@/lib/textbook/integrity.server";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import type { QuickCreateInput } from "@/contracts/textbookQuickCreate.contract";
import { createQuickTextbook } from "@/lib/textbook/server/quickCreate";
import type { SqlParam, TextbookSql } from "@/lib/textbook/server/sql";
import { previewQuickCreateLesson } from "@/lib/textbook/server/quickCreate/preview";
import { captureLectures } from "@/lib/textbook/server/lectureChecks";
import {
  lectureSource,
  lectureWorld,
  type LectureWorld,
} from "../helpers/textbookLectureChecks";
import { insertBankProblem } from "../helpers/textbookServerWorld";
import config from "../../../next.config";
import { textbookManifest } from "../../../scripts/import/lectureChecks/textbookManifest";
import manifest from "../../../scripts/import/lectureChecks/textbook-manifest.json";

vi.mock("node:fs/promises", { spy: true });

const coordinate = "m1-4-1-coordinate";
const similar = "m2-6-2-similar-triangles";
const frequency = "m1-8-3-frequency-table";
/** 엔진만 고르기 시험이 게시하는 차시 — 다른 시험이 쓰지 않는 차시다 */
const compare = "m1-2-2-compare";
let w: LectureWorld;

beforeAll(async () => {
  w = await lectureWorld();
  await w.post(coordinate, "다른 영상");
  await w.post(coordinate);
  await w.post(similar);
  await w.post(frequency);
  await insertBankProblem(w.pg, w.unit(similar).unitId, {
    content:
      "작은 대응변이 $8$이고 닮음비가 $2:3$인 두 도형의 큰 대응변의 길이를 구하시오.",
    answer: "$12$",
    solution: "$8\\times3\\div2=12$",
  });
  vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await w?.pg.close();
});

async function expectGeneralOnly(input: QuickCreateInput, warnings: string[]) {
  await insertBankProblem(w.pg, input.startUnitId);
  const preview = await previewQuickCreateLesson(w.db, w.actor, input, w.deps);
  const draft = await createQuickTextbook(w.db, w.actor, input, w.deps);
  expect(preview.warnings).toEqual(warnings);
  expect(draft.warnings).toEqual(warnings);
  const saved = await w.read(draft.book.draftEditionId!);
  for (const exchange of [preview.exchange, saved]) {
    expect(exchange.snapshots).toHaveLength(1);
    expect(exchange.snapshots[0].payload).not.toHaveProperty("lectureCheck");
    expect(exchange.units[0]).not.toHaveProperty("lectureChecks");
  }
}

describe("강의가 연결된 차시의 자동 교재", () => {
  it("교재 서버 함수에 비공개 원천과 승인 판을 포함한다", () => {
    expect(textbookManifest(w.batch)).toEqual(manifest);
    expect(Object.keys(manifest)).toHaveLength(130);
    expect(config.outputFileTracingIncludes?.["/api/textbook/**"]).toEqual(
      expect.arrayContaining([
        "./scripts/lecture-pilot/checks/*.json",
        "./scripts/import/lectureChecks/reviews-20261213.json",
      ]),
    );
  });
  it("스위치가 없거나 정확히 켜지지 않으면 일반 문항 확정본 지문과 엄격한 원문이 같다", async () => {
    try {
      const before = [];
      for (const flag of [
        undefined,
        "off",
        "ON",
        "on ",
        randomUUID(),
        `on,${w.actor.id}`,
      ]) {
        vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", flag);
        const { exchange } = await w.make(similar, ["practice"]);
        expect(exchange.snapshots).toHaveLength(1);
        const snapshot = exchange.snapshots[0]!;
        // 선택 칸이 없던 판의 글과 그림, 지문 대상 칸을 그대로 대조한다.
        const original = {
          format: "markdown-latex",
          questionType: null,
          figures: [],
          content:
            "작은 대응변이 $8$이고 닮음비가 $2:3$인 두 도형의 큰 대응변의 길이를 구하시오.",
          answer: "$12$",
          solution: "$8\\times3\\div2=12$",
        };
        expect(snapshot.payload).toStrictEqual(original);
        expect(snapshot.contentHash).toBe(canonicalHash(original));
        expect(snapshot.snapshotHash).toBe(
          canonicalHash({
            source: snapshot.source,
            sourceMetadata: snapshot.sourceMetadata,
            rawSource: snapshot.rawSource,
            contentHash: canonicalHash(original),
          }),
        );
        expect(
          textbookProblemPayloadSchema.parse(snapshot.payload),
        ).toStrictEqual(snapshot.payload);
        expect(exchange.units[0]).not.toHaveProperty("lectureChecks");
        before.push([snapshot.contentHash, snapshot.snapshotHash]);
      }
      expect(new Set(before.map((pair) => JSON.stringify(pair))).size).toBe(1);
      vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", w.actor.id);
      const { exchange } = await w.make(similar, ["practice"]);
      expect(exchange.snapshots).toHaveLength(4);
      const last = exchange.snapshots.at(-1)!;
      expect([last.contentHash, last.snapshotHash]).toEqual(before[0]);
    } finally {
      vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
    }
  });
  it("게시하지 않은 강의만 있는 차시는 경고도 상자도 남기지 않는다", async () => {
    const id = "m1-1-1-prime-power";
    await w.post(id, "초안", "draft");
    const made = await w.make(id);
    expect(made.warnings).toEqual([]);
    expect(made.problemCount).toBe(0);
    expect(made.exchange.units[0]).not.toHaveProperty("lectureChecks");
  });
  it("원천 목록 밖의 초등 차시에 게시 강의가 있어도 일반 문항만 담고 경고하지 않는다", async () => {
    const [unit] = await w.db.query<{
      unitId: string;
      section: string;
      code: string;
    }>(
      `SELECT id AS "unitId", section, problem_code_prefix AS code
       FROM unit WHERE grade='초3' ORDER BY order_index LIMIT 1`,
    );
    expect(Object.hasOwn(manifest, unit.code)).toBe(false);
    await w.postUnit(unit, "초등 강의");
    await expectGeneralOnly(
      {
        ...w.input(coordinate, ["practice"]),
        schoolLevel: "elementary",
        grade: 3,
        semester: 1,
        startUnitId: unit.unitId,
        endUnitId: unit.unitId,
      },
      [],
    );
  });
  it("등록 일감이 다른 게시 강의만 여럿이면 미리보기와 초안에 차시별 경고 한 줄만 남긴다", async () => {
    const id = "m1-1-1-prime-power";
    await w.post(id, "다른 일감");
    await w.post(id, "또 다른 일감");
    await expectGeneralOnly(w.input(id, ["practice"]), [
      "«소수와 거듭제곱» 게시 강의의 일감이 확인 문제 원천과 달라 담지 않았습니다.",
    ]);
    vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "off");
    try {
      expect((await w.make(id, ["practice"])).warnings).toEqual([]);
    } finally {
      vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
    }
  });
  it("한 범위 안에서 등록 일감이 비어 있는 차시만 경고하고 연결된 차시의 문항은 모두 담는다", async () => {
    const id = "m1-4-2-quadrant";
    const unit = w.unit(id);
    const { lectureId } = await w.postUnit(unit, null);
    try {
      const { warnings, exchange } = await w.make(
        coordinate,
        ["unitIntro"],
        1,
        id,
      );
      expect(warnings).toEqual([
        `«${unit.section}» 게시 강의의 일감이 확인 문제 원천과 달라 담지 않았습니다.`,
      ]);
      expect(
        exchange.units
          .flatMap((u) => u.lectureChecks ?? [])
          .map((plan) => plan.lectureId),
      ).toEqual([coordinate]);
      expect(
        exchange.snapshots.map((s) => s.payload.lectureCheck?.lectureId),
      ).toEqual([coordinate, coordinate, coordinate]);
    } finally {
      await w.db.execute("DELETE FROM concept_lecture WHERE id=$1", [
        lectureId,
      ]);
    }
  });
  it("같은 등록 일감의 게시 강의가 두 편이면 차시명과 함께 거절한다", async () => {
    // 등록 일감의 유일 제약은 그대로 두고 서로 다른 게시 영상 두 편의 조회 결과만 바꾼다.
    const sourceJobId = lectureSource(coordinate).video.registrationJobId;
    const duplicate: TextbookSql = {
      ...w.db,
      async query<T>(sql: string, params?: readonly SqlParam[]) {
        const rows = await w.db.query<T>(sql, params);
        if (!sql.includes("FROM concept_lecture")) return rows;
        expect(rows).toHaveLength(2);
        return rows.map((row) => ({ ...row, sourceJobId }));
      },
    };
    await expect(
      captureLectures(duplicate, [w.unit(coordinate).unitId]),
    ).rejects.toThrow(/좌표.*한 편/);
  });
  it("풀이 줄 수는 원천 목록에 있는 강의만 따로 정하고 나머지는 두 줄을 쓴다", async () => {
    const lines = JSON.parse(
      await readFile(
        "scripts/import/lectureChecks/textbook-layout.json",
        "utf8",
      ),
    ) as Record<string, number>;
    const ids = new Set(Object.values(manifest).map(({ id }) => id));
    for (const [id, count] of Object.entries(lines)) {
      expect(ids.has(id), id).toBe(true);
      expect(Number.isInteger(count) && count > 0 && count <= 100, id).toBe(
        true,
      );
    }
    expect(lines[frequency]).toBe(1);
    expect(lines[coordinate]).toBeUndefined();
    for (const [id, count] of [
      [frequency, 1],
      [coordinate, 2],
    ] as const) {
      const { exchange } = await w.make(id);
      expect(exchange.items).toHaveLength(3);
      for (const { layout } of exchange.items) {
        expect(layout).toMatchObject({
          minWorkLines: count,
          preferredWorkLines: count,
          maxWorkLines: count,
        });
      }
    }
  });
  it("개념과 일반 문제를 꺼도 일감이 맞는 강의 한 편의 승인 자료만 지문 계산 전에 합친다", async () => {
    const { exchange, problemCount, warnings } = await w.make(coordinate);
    expect(warnings).toEqual([]);
    expect(problemCount).toBe(3);
    const source = lectureSource(coordinate);
    const snapshot = exchange.snapshots[0]!;
    const { lectureCheck, figures } = snapshot.payload;
    expect(lectureCheck).toMatchObject({
      lectureId: coordinate,
      unitCode: "J10401",
      editionRevision: source.editionRevision,
      video: { sourceJobId: source.video.registrationJobId },
      ordinal: 1,
      displayNumber: "1.",
      answerKind: "figure",
      solutionLayout: "full-width",
    });
    expect(figures[0]).toMatchObject({
      choiceIndex: 0,
      sourceWidthMm: 56,
      altText: source.problems[0].figures[0].altText,
    });
    expect(snapshot.rawSource?.figureSourceMm).toEqual([]);
    expect(lectureCheck?.answerFigures[0].assetId).toBe(
      source.problems[0].answerFigures[0].sha256,
    );
    expect(lectureCheck?.teacherOverlay).toMatchObject({
      targetAssetId: figures[0].assetId,
      sha256: source.problems[0].answerFigures[0].teacherOverlay.sha256,
    });
    expect(exchange.assets).toHaveLength(3);
    expect(exchange.items.map((i) => i.layout.columnSpan)).toEqual([2, 2, 2]);
    expect(snapshot.snapshotHash).toBe(snapshotHash(snapshot));
    expect(snapshot.contentHash).toBe(contentHash(snapshot.payload));
    expect(JSON.stringify(exchange)).not.toMatch(
      /writingEvidence|answerCandidates|drawingEvidence/,
    );
    expect(textbookExchangeSchema.safeParse(exchange).success).toBe(true);
    expect(await validateTextbookIntegrity(exchange)).toEqual([]);
    vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "off");
    try {
      const model = createTextbookRenderModel(exchange, "student");
      const json = JSON.stringify(model);
      expect(model.assets.map((a) => a.assetId)).toEqual([figures[0].assetId]);
      expect(json).not.toContain(lectureCheck!.teacherOverlay!.assetId);
      expect(json).not.toContain(lectureCheck!.answerFigures[0].assetId);
      expect(json).not.toMatch(
        /answerFigures|teacherOverlay|writingEvidence|shortMarkdown|publicWorkedExample/,
      );
      expect(json).not.toContain(JSON.stringify(snapshot.payload.answer));
      const broken = structuredClone(exchange);
      broken.assets = broken.assets.filter(
        (a) => a.assetId === figures[0].assetId,
      );
      expect((await validateTextbookIntegrity(broken)).length).toBeGreaterThan(
        0,
      );
    } finally {
      vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
    }
  });
  it("답 그림을 다른 이름의 학생 그림으로 연결해도 같은 지문을 찾아 거절한다", async () => {
    const { exchange } = await w.make(coordinate);
    const payload = exchange.snapshots[0].payload;
    const privateRef = payload.lectureCheck!.answerFigures[0];
    const asset = exchange.assets.find(
      (a) => a.assetId === privateRef.assetId,
    )!;
    const alias = "alias";
    exchange.assets.push({ ...asset, assetId: alias });
    payload.figures.push({
      ...payload.figures[0],
      assetId: alias,
      sha256: privateRef.sha256,
    });
    expect(
      (await validateTextbookIntegrity(exchange)).some(
        (i) => i.code === "LECTURE_PRIVATE",
      ),
    ).toBe(true);
    const model = createTextbookRenderModel(exchange, "student");
    expect(model.assets.some((a) => a.sha256 === privateRef.sha256)).toBe(
      false,
    );
  });
  it("일반 문항 부족은 그대로 경고하고 미리보기와 완성본 모두 개념 뒤에 강의 묶음을 한 번 놓는다", async () => {
    const args = [similar, ["concepts", "practice"], 3] as const;
    const made = await w.make(args[0], [...args[1]], args[2]);
    expect(
      made.warnings.some((s) => s.includes("3문항 중") && s.includes("1문항")),
    ).toBe(true);
    const preview = await previewQuickCreateLesson(
      w.db,
      w.actor,
      w.input(args[0], [...args[1]], args[2]),
      w.deps,
    );
    for (const exchange of [made.exchange, preview.exchange]) {
      const snapshots = new Map(
        exchange.snapshots.map((s) => [s.snapshotId, s]),
      );
      expect(
        exchange.items.map(
          (i) =>
            snapshots.get(i.snapshotId)?.payload.lectureCheck?.displayNumber,
        ),
      ).toEqual(["1.", "2.", "3.", undefined]);
      expect(exchange.items[3].displayNumber).toBe("1");
      expect(exchange.snapshots[2].payload.figures[0]).toMatchObject({
        sourceWidthMm: 53,
      });
      const blocks = exchange.units[0].sections.flatMap((s) => s.blocks);
      expect(blocks.findIndex((b) => b.kind === "problem")).toBe(
        blocks.findIndex((b) => b.kind === "concept") + 1,
      );
    }
  });
  it("일반 여덟 문항의 유형과 순서를 유지하고 긴 차시를 나눌 때도 확인 세 문항을 한 번 더한다", async () => {
    const unit = w.unit(frequency);
    for (const label of [
      "계급",
      "계급의 크기",
      "자료의 수",
      "도수",
      "최빈값",
      "중앙값",
      "계급값",
      "상대도수",
    ])
      await insertBankProblem(w.pg, unit.unitId, {
        content: `${label}의 뜻을 설명하시오.`,
      });
    const components = [
      "preparation",
      "errorCheck",
      "concepts",
      "conceptStudy",
      "clozeRecall",
      "sentenceRecall",
      "termRecall",
      "conceptMap",
      "conceptBlankTest",
      "explainActivity",
      "practice",
      "review",
    ] as const;
    const make = () => w.make(frequency, [...components], 8);
    let baseline: Awaited<ReturnType<typeof make>>["exchange"];
    vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "off");
    try {
      baseline = (await make()).exchange;
    } finally {
      vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
    }
    expect(baseline.items).toHaveLength(8);
    const { exchange } = await make();
    const ordinary = (edition: typeof exchange) =>
      edition.items.flatMap((item) => {
        const snapshot = edition.snapshots.find(
          (s) => s.snapshotId === item.snapshotId,
        )!;
        return snapshot.payload.lectureCheck
          ? []
          : [[item.learningStage, snapshot.snapshotHash]];
      });
    expect(exchange.items).toHaveLength(11);
    expect(ordinary(exchange)).toEqual(ordinary(baseline));
    expect(exchange.units[0].sections.length).toBeGreaterThan(1);
    expect(exchange.units[0].lectureChecks).toMatchObject([
      { questionCount: 3, generalLimit: 8, generalCount: 8 },
    ]);
    expect(
      (await validateTextbookIntegrity(exchange)).filter(
        (i) => i.severity === "error",
      ),
    ).toEqual([]);
  });
  it("교재가 엔진 문항만 골라도 강의 확인 문제는 그대로 싣는다 — 일반 문항만 엔진으로 거른다(원장님 2026-12-17)", async () => {
    const id = compare;
    await w.post(id);
    const unitId = w.unit(id).unitId;
    const engine = await insertBankProblem(w.pg, unitId, {
      content: "$-3$ 과 $2$ 중 더 큰 수를 쓰시오.",
      answer: "$2$",
    });
    for (const [n, other] of [
      {
        source: "school_textbook" as const,
        externalId: `tb-0123456789abcdef-${randomUUID()}`,
      },
      { familyKey: "native-desc:m3-factor-error-proof-r1" },
      { familyKey: null },
    ].entries())
      await insertBankProblem(w.pg, unitId, {
        content: `엔진이 아닌 문항 ${n + 1}`,
        answer: "1",
        ...other,
      });
    const { exchange } = await w.make(id, ["practice"], 8);
    const snapshots = exchange.items.map((item) =>
      exchange.snapshots.find((s) => s.snapshotId === item.snapshotId)!,
    );
    expect(
      snapshots.filter((s) => s.payload.lectureCheck).map((s) => s.source),
    ).toHaveLength(lectureSource(id).problems.length);
    expect(
      snapshots
        .filter((s) => !s.payload.lectureCheck)
        .map((s) => (s.source as { problemId?: string }).problemId),
    ).toEqual([engine.id]);
    expect(exchange.units[0].lectureChecks).toMatchObject([
      { questionCount: lectureSource(id).problems.length, generalCount: 1 },
    ]);
  });
  it("공통 표에 같은 판의 지문과 적용 범위, 윗첨자를 보존하고 바꿔치기는 거부한다", async () => {
    const { exchange } = await w.make(frequency);
    expect(exchange.snapshots.length).toBe(3);
    const tables = exchange.snapshots.map(
      (s) => s.payload.lectureCheck!.materials[0],
    );
    expect(tables[0]).toMatchObject({
      id: "table-1",
      problemNumbers: [1, 2, 3],
      kind: "table",
    });
    expect(JSON.stringify(tables[0])).toContain("<sup>이상</sup>");
    const { sha256, ...material } = tables[0];
    expect(sha256).toBe(canonicalHash(material));
    expect(tables[1]).toEqual(tables[0]);
    tables[1].sha256 = "a".repeat(64);
    expect(
      (await validateTextbookIntegrity(exchange)).some(
        (i) => i.code === "LECTURE_MATERIAL",
      ),
    ).toBe(true);
  });
  it("독립 승인이 빠지거나 원천 판이 다르면 해당 차시에서 중지한다", async () => {
    const ids = [w.unit(coordinate).unitId];
    const read = vi.mocked(readFile);
    const source = await readFile(
      "scripts/lecture-pilot/checks/" + coordinate + ".json",
    );
    try {
      read.mockResolvedValueOnce(source).mockResolvedValueOnce("[]");
      await expect(captureLectures(w.db, ids)).rejects.toThrow(
        /좌표.*독립 검수 승인/,
      );
      read.mockResolvedValueOnce(Buffer.from("{}"));
      await expect(captureLectures(w.db, ids)).rejects.toThrow(
        /좌표.*원천 파일/,
      );
    } finally {
      read.mockReset();
    }
  });
  it("같은 외부 키여도 은행 행이 틀리면 초안 쓰기를 되돌린다", async () => {
    const unit = w.unit(coordinate);
    const books = () => w.db.query("SELECT id FROM textbook ORDER BY id");
    const before = await books();
    await w.db.execute(
      "UPDATE problem SET answer='틀린 답' WHERE external_id=$1",
      [unit.rows[0].external_id],
    );
    try {
      await expect(w.make(coordinate)).rejects.toThrow(/좌표.*은행/);
      expect(await books()).toEqual(before);
    } finally {
      await w.db.execute("UPDATE problem SET answer=$2 WHERE external_id=$1", [
        unit.rows[0].external_id,
        unit.rows[0].answer,
      ]);
    }
  });
  it("보기 그림을 불러오지 못해도 차시와 번호를 알려 주고 내부 오류는 숨긴다", async () => {
    const id = "m1-4-3-graph";
    const posted = await w.post(id);
    try {
      await expect(
        captureLectures(w.db, [w.unit(id).unitId], {
          loadFigure: async () => {
            throw new Error("저장소 내부 오류");
          },
        }),
      ).rejects.toThrow(/그래프의 이해.*[1-3]번.*그림/);
    } finally {
      await w.db.execute("DELETE FROM concept_lecture WHERE id=$1", [
        posted.lectureId,
      ]);
    }
  });
  it("게시된 130차시 400문항의 은행과 판, 학생·교사용 그림 및 칠판 번호를 빠짐없이 대조한다", async () => {
    const ids = w.batch.lectures.map((l) => l.id);
    for (const id of ids)
      if (![coordinate, similar, frequency, compare].includes(id))
        await w.post(id);
    const checked = await captureLectures(
      w.db,
      ids.map((id) => w.unit(id).unitId),
    );
    expect(checked.size).toBe(130);
    const all = [...checked.values()].flatMap((u) => u.snapshots);
    expect(all).toHaveLength(400);
    expect(
      all.filter((s) => s.payload.lectureCheck?.displayNumber === null),
    ).toHaveLength(5);
    const students = new Set(
      all.flatMap((s) => s.payload.figures.map((f) => f.sha256)),
    );
    const answers = all.flatMap((s) => s.payload.lectureCheck!.answerFigures);
    const overlays = all.flatMap(
      (s) => s.payload.lectureCheck!.teacherOverlay ?? [],
    );
    expect(students.size).toBe(36);
    expect(answers).toHaveLength(2);
    expect(overlays).toHaveLength(1);
    expect(
      [...answers, ...overlays].filter((a) => students.has(a.sha256)),
    ).toEqual([]);
    const byGrade = new Map<string, number>();
    for (const s of all)
      byGrade.set(
        s.sourceMetadata.grade,
        1 + (byGrade.get(s.sourceMetadata.grade) ?? 0),
      );
    expect(byGrade.size).toBe(3);
  }, 60_000);
});
