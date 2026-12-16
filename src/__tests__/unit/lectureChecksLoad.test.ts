// @vitest-environment node
import { createHash, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  projectQuestion,
  type Lecture,
} from "../../../scripts/import/lectureChecks/projection";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  loadLectureChecks,
  parseOptions,
} from "../../../scripts/import/lectureChecks/load";
import {
  buildLectureBatch,
  parseReviews,
  projectLecture,
  type LectureBatch,
} from "../../../scripts/import/lectureChecks/source";
import {
  preparePublicFigures,
  verifiedFigureReader,
} from "../../../scripts/import/lectureChecks/figures";
import {
  manifestSha256,
  objectPathFor,
} from "../../../scripts/storage/shared-figures.mjs";
import {
  createQuickTextbook,
  scopedUnits,
} from "@/lib/textbook/server/quickCreate";
import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  type QuickCreateComponents,
} from "@/contracts/textbookQuickCreate.contract";
import { previewQuickCreateLesson } from "@/lib/textbook/server/quickCreate/preview";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import { problemEligibleWhere } from "@/lib/problemEligibility";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { planChoiceFigures } from "@/lib/problem/choiceFigureIndex";
import {
  textbookFigureSchema,
  textbookProblemPayloadSchema,
} from "@/contracts/textbookExchange.contract";
import {
  openTextbookDb,
  publishedEdition,
  seedWorld,
  type Db,
} from "../helpers/textbookPglite";
import {
  insertBankProblem,
  insertTeacher,
  pgliteTextbookDb,
} from "../helpers/textbookServerWorld";

// 변환 함수를 다시 호출하지 않고 정본의 칸·문장·보기 순서가 은행 본문에 남았는지 확인한다.
function verifyContent(file: Lecture, ordinal: number, content: string) {
  const q = file.problems[ordinal - 1];
  let index = 0;
  const next = (text: string) => {
    const offset = content.indexOf(text, index);
    expect(offset, q.id + " · 본문 또는 순서").toBeGreaterThanOrEqual(index);
    index = offset + text.length;
  };
  for (const material of file.sharedMaterials) {
    if (!material.problemNumbers.includes(ordinal)) continue;
    if (material.caption?.problemNumbers.includes(ordinal))
      next(material.caption.markdown);
    if ("markdown" in material) next(material.markdown);
    if (material.kind === "table") {
      for (const cells of material.rows)
        for (const cell of cells) next(cell.markdown);
    }
  }
  const location = file.textbookSupplements?.find(
    (part) => part.kind === "position" && part.ordinal === ordinal,
  );
  if (location?.kind === "position") {
    const [before, after] = q.prompt.split(location.token);
    next(before);
    next(
      location.target === "figure"
        ? location.alternatives.next
        : location.alternatives.before!,
    );
    next(after);
  } else
    next(
      q.presentation?.kind === "numbered"
        ? (q.presentation.prompt ?? q.prompt)
        : q.prompt,
    );
  const choices = q.choiceSourceOrdinal
    ? file.problems[q.choiceSourceOrdinal - 1].choices
    : q.choices;
  if (q.choicePresentation === "inline" && !q.presentation) {
    for (const choice of choices) expect(q.prompt).toContain(choice.markdown);
  } else {
    for (const [i, choice] of choices.entries()) {
      if (q.presentation?.kind === "numbered")
        next(String.fromCodePoint(0x2460 + i));
      else if (choice.label) next(choice.label);
      if (choice.markdown) next(choice.markdown);
    }
  }
  for (const f of q.answerFigures) {
    expect(digest(f.svg)).toBe(f.sha256);
    if (f.teacherOverlay)
      expect(digest(f.teacherOverlay.svg)).toBe(f.teacherOverlay.sha256);
  }
}

const root = "scripts/lecture-pilot/checks";
const read = (file: string) =>
  JSON.parse(readFileSync(join(root, file + ".json"), "utf8"));
const digest = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
// 이 승인은 격리 DB 시험에만 쓰고 원천과 실제 검수 기록에는 쓰지 않는다.
const reviews = Object.fromEntries(
  readdirSync(root)
    .filter((name) => name.endsWith(".json"))
    .map((name) => {
      const id = name.slice(0, -5);
      return [
        id,
        {
          status: "approved",
          reviewedBy: "격리 시험",
          reviewedEditionRevision: read(id).editionRevision,
        },
      ];
    }),
);
async function installTestManifest() {
  // 임시 경로에서만 목록과 영수증의 일치·불일치를 검증한다.
  const config = join(repo, "src/config");
  await mkdir(config, { recursive: true });
  const entries = Object.fromEntries(
    [...batch.publicFigures].map(([url, svg]) => [
      url,
      {
        objectPath: objectPathFor(url, digest(svg)),
        sha256: digest(svg),
        mimeType: "image/svg+xml",
        size: Buffer.byteLength(svg),
      },
    ]),
  );
  const manifest = {
    schemaVersion: 1,
    sourceCommit: "a".repeat(40),
    entries,
  };
  const receipt = {
    schemaVersion: 1,
    status: "verified",
    sourceCommit: manifest.sourceCommit,
    manifestSha256: manifestSha256(manifest),
    totalBytes: Object.values(entries).reduce((sum, e) => sum + e.size, 0),
    count: 6,
    target: { supabaseUrl: "https://example.test", bucket: "test" },
    publicBaseUrl: "https://example.test/storage/v1/object/public/test",
    verifiedAt: "2026-12-13T00:00:00Z",
  };
  const receiptPath = join(config, "shared-figures.receipt.json");
  await writeFile(
    join(config, "shared-figures.manifest.json"),
    JSON.stringify(manifest),
  );
  const url = Object.keys(entries)[0];
  await writeFile(receiptPath, JSON.stringify(receipt));
  return { receiptPath, receipt, url };
}

let fixture: Awaited<ReturnType<typeof installTestManifest>>;
let pg: Db;
let prepared: number;
let batch: LectureBatch;
let repo: string;
const readFigure = (url: string) => readFile(join(repo, "public", url));
const run = (apply = false) =>
  loadLectureChecks(pgliteTextbookDb(pg), batch, {
    apply,
    readFigure: verifiedFigureReader(repo),
  });
const bank = async () =>
  (
    await pg.query<{
      id: string;
      problem_code: string;
      external_id: string;
      family_key: string;
      content: string;
      answer: string;
      solution: string;
      figure_svg: string | null;
      figure_urls: string[];
      choice_figure_index: number[];
      figure_source_mm: number[];
      figure_dims: number[];
      source_file: string;
      question_number: number;
    }>(
      "SELECT * FROM problem WHERE external_id LIKE 'lecture:%' ORDER BY external_id",
    )
  ).rows;

beforeAll(async () => {
  vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
  repo = await mkdtemp(join(tmpdir(), "lecture-checks-"));
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  await pg.query(
    `INSERT INTO unit(id,grade,chapter,section,order_index,problem_code_prefix)
    SELECT gen_random_uuid(),grade,chapter,section,"orderIndex",prefix
    FROM jsonb_to_recordset($1::jsonb) AS u(grade text, chapter text, section text,"orderIndex" int,prefix text)`,
    [
      JSON.stringify(
        buildUnitCodePrefixes(CURRICULUM_UNITS).filter((u) =>
          /^중[123]$/.test(u.grade),
        ),
      ),
    ],
  );
  batch = buildLectureBatch(reviews);
  prepared = await preparePublicFigures(repo, batch);
  fixture = await installTestManifest();
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await pg?.close();
  if (repo) await rm(repo, { recursive: true, force: true });
});

describe("적재 전 원천과 승인 대조", () => {
  it("기본은 드라이런이고 허용값과 적용 요청이 모두 있어야 쓴다", async () => {
    expect(parseOptions([]).apply).toBe(false);
    expect(() => parseOptions(["--aply"])).toThrow();
    vi.stubEnv("ALLOW_SHARED_IMPORT", "0");
    try {
      expect(() => parseOptions(["--apply"])).toThrow(/ALLOW_SHARED_IMPORT/);
      expect(() => parseOptions(["--prepare-figures"])).toThrow(/--apply/);
      await expect(preparePublicFigures(repo, batch)).rejects.toThrow(
        /ALLOW_SHARED_IMPORT/,
      );
      await expect(run(true)).rejects.toThrow(/ALLOW_SHARED_IMPORT/);
    } finally {
      vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
    }
    expect(await bank()).toHaveLength(0);
  });

  it("검수 대기인 원천을 그대로 보존하고 실제 쓰기는 거절한다", async () => {
    const pending = buildLectureBatch();
    expect(pending.stats.pending).toBe(130);
    expect(
      await loadLectureChecks(pgliteTextbookDb(pg), pending, {
        apply: false,
        readFigure,
      }),
    ).toEqual({
      otherEditionRows: 0,
      planned: 400,
      inserted: 0,
      skipped: 0,
      verified: 0,
    });
    await expect(preparePublicFigures(repo, pending)).rejects.toThrow(/승인/);
    await expect(
      loadLectureChecks(pgliteTextbookDb(pg), pending, {
        apply: true,
        readFigure,
      }),
    ).rejects.toThrow(/승인/);
    const file = read("m1-1-1-prime-power");
    expect(() =>
      projectLecture(file, { ...reviews[file.lecture.id], reviewedBy: " " }),
    ).toThrow();
    expect(() =>
      projectLecture(file, {
        ...reviews[file.lecture.id],
        reviewedEditionRevision: "b".repeat(64),
      }),
    ).toThrow();
    const record = { lectureId: file.lecture.id, ...reviews[file.lecture.id] };
    expect(parseReviews([record])[record.lectureId]).toEqual(
      reviews[file.lecture.id],
    );
    expect(() => parseReviews([record, record])).toThrow(/중복/);
    expect(() =>
      buildLectureBatch({ unknown: reviews[record.lectureId] }),
    ).toThrow(/정본/);
    expect(file.review.reviewedBy).toBeNull();
    expect(await bank()).toHaveLength(0);
  });

  it("투영 자체가 외부 키와 문항류의 강의·순번·수록 판을 각각 확인한다", () => {
    const { file } = projectLecture(read("m1-1-1-prime-power"));
    const q = file.problems[0];
    for (const externalId of [
      q.externalId.slice(8),
      q.externalId.replace(":1:", ":2:"),
      q.externalId + "a",
    ])
      expect(() => projectQuestion(file, { ...q, externalId })).toThrow(
        /외부 키/,
      );
    for (const id of [q.id.slice(8), q.id + "0"])
      expect(() => projectQuestion(file, { ...q, id })).toThrow(/문항류/);
  });

  it("원천의 승인과 다른 별첨 검수자는 거절한다", () => {
    const file = read("m1-1-1-prime-power");
    const review = reviews[file.lecture.id];
    expect(() =>
      projectLecture(
        { ...file, review },
        { ...review, reviewedBy: "다른 검수자" },
      ),
    ).toThrow(/원천과 별첨/);
  });

  it("판을 다시 쓰지 않은 보기·표·답·풀이·겹침층 변이를 거절한다", () => {
    const graph = read("m1-4-3-graph");
    graph.problems[1].choices.reverse();
    expect(() => projectLecture(graph)).toThrow();
    const table = read("m1-8-3-frequency-table");
    table.sharedMaterials[0].rows[1][0].markdown = "0 ~ 10";
    expect(() => projectLecture(table)).toThrow();
    for (const key of ["answer", "solution", "overlay"]) {
      const file = read("m1-4-1-coordinate");
      const q = file.problems[0];
      if (key === "answer") q.answer.shortMarkdown = "오염";
      if (key === "solution") q.solution.markdown = "오염";
      if (key === "overlay") q.answerFigures[0].teacherOverlay.svg += " ";
      expect(() => projectLecture(file)).toThrow();
    }
  });

  it("엄격한 계약에 폭과 대체 글을 담되 비어 있는 강의 확인 정보는 거절한다", () => {
    for (const [id, index, mm] of [
      ["m1-4-1-coordinate", 0, 56],
      ["m2-6-2-similar-triangles", 2, 53],
    ] as const) {
      const { sha256, sourceWidthMm, altText } =
        read(id).problems[index].figures[0];
      const figure = textbookFigureSchema.parse({
        assetId: sha256,
        sha256,
        sourceWidthMm,
        altText,
        choiceIndex: 0,
      });
      expect(figure.sourceWidthMm).toBe(mm);
      expect(figure.altText).toBeTruthy();
      const payload = {
        format: "markdown-latex",
        content: "문항",
        answer: "답",
        solution: "풀이",
        questionType: "서술형",
        figures: [figure],
      };
      expect(textbookProblemPayloadSchema.safeParse(payload).success).toBe(
        true,
      );
      expect(
        textbookProblemPayloadSchema.safeParse({ ...payload, lectureCheck: {} })
          .success,
      ).toBe(false);
    }
  });
});

describe("강의 확인 문제 130편 전체 · 저장소 마이그레이션을 적용한 격리 Postgres", () => {
  it("공개 대상은 보기 SVG 여섯 장뿐이고 영수증이 없는 운영 그림은 거절한다", async () => {
    expect(batch.stats).toMatchObject({
      lectures: 130,
      problems: 400,
      studentFigures: 36,
      answerFigures: 2,
      teacherOverlays: 1,
      publicFigures: 6,
      pending: 0,
    });
    expect(prepared).toBe(6);
    expect(await preparePublicFigures(repo, batch)).toBe(0);
    const reader = verifiedFigureReader(join(repo, "목록_없음"));
    for (const [url, svg] of batch.publicFigures) {
      expect(url).toBe("/figures-svg/lecture-checks/" + digest(svg) + ".svg");
      expect((await readFigure(url)).toString()).toBe(svg);
      await expect(reader(url)).rejects.toThrow(/목록/);
    }
    const { receiptPath, receipt, url } = fixture;
    await writeFile(receiptPath, JSON.stringify({ ...receipt, count: 5 }));
    try {
      await expect(run(true)).rejects.toThrow(/영수증/);
      await expect(verifiedFigureReader(repo)(url)).rejects.toThrow(/영수증/);
    } finally {
      await writeFile(receiptPath, JSON.stringify(receipt));
    }
    const verified = verifiedFigureReader(repo);
    for (const [path, svg] of batch.publicFigures)
      expect(await verified(path)).toEqual(Buffer.from(svg));
  });

  it("같은 강의의 다른 판만 행별로 세고 쓰기 전 멈춘다", async () => {
    const lecture = batch.lectures[0];
    const {
      rows: [unit],
    } = await pg.query<{ id: string }>(
      "SELECT id FROM unit WHERE problem_code_prefix = $1",
      [lecture.unitCode],
    );
    const version = lecture.rows[0].external_id.split(":")[3];
    const prefix = "lecture:" + lecture.id;
    const other = version === "b".repeat(24) ? "c".repeat(24) : "b".repeat(24);
    const ids: string[] = [];
    try {
      for (const external of [
        prefix + ":1:" + other,
        prefix + ":12:" + other,
        prefix + ":8", // 판 지문이 없는 옛 행도 같은 강의에 섞이면 안 된다.
        prefix + "-extra:1:" + other,
        prefix + ":99:" + version,
      ]) {
        const { id } = await insertBankProblem(pg, unit.id, {
          pool: "private",
          directUseAllowed: false,
        });
        ids.push(id);
        await pg.query("UPDATE problem SET external_id = $2 WHERE id = $1", [
          id,
          external,
        ]);
      }
      const before = await bank();
      expect(await run()).toMatchObject({
        otherEditionRows: 3,
        planned: 400,
        inserted: 0,
      });
      const db = pgliteTextbookDb(pg);
      const execute = vi.fn();
      await expect(
        loadLectureChecks(
          {
            ...db,
            transaction: (run) =>
              db.transaction((tx) => run({ ...tx, execute })),
          },
          batch,
          { apply: true, readFigure },
        ),
      ).rejects.toThrow(/다른 판 3/);
      expect(execute).not.toHaveBeenCalled();
      expect(await bank()).toEqual(before);
    } finally {
      await pg.query("DELETE FROM problem WHERE id = ANY($1::uuid[])", [ids]);
    }
  });

  it("INSERT가 끝난 뒤에 그림이 달라지면 이미 넣은 400건도 모두 되돌린다", async () => {
    const db = pgliteTextbookDb(pg);
    let reads = 0;
    const replaced = async (url: string) =>
      ++reads > batch.publicFigures.size
        ? Buffer.from("<svg/>")
        : readFigure(url);
    await expect(
      loadLectureChecks(db, batch, { apply: true, readFigure: replaced }),
    ).rejects.toThrow(/그림/);
    expect(reads).toBe(7);
    expect(await bank()).toHaveLength(0);
  });

  it("드라이런 400건 후 400건을 쓰고 모두 되읽는다. 재실행 후 행·시각·문항 코드까지 같다", async () => {
    expect(await run()).toMatchObject({
      otherEditionRows: 0,
      planned: 400,
      inserted: 0,
      skipped: 0,
      verified: 0,
    });
    expect(await bank()).toHaveLength(0);
    expect(await run(true)).toMatchObject({
      inserted: 400,
      skipped: 0,
      verified: 400,
    });
    const loaded = await bank();
    expect(loaded).toHaveLength(400);
    expect(await run(true)).toMatchObject({
      otherEditionRows: 0,
      planned: 0,
      inserted: 0,
      skipped: 400,
      verified: 400,
    });
    expect(await bank()).toEqual(loaded);
    expect(await run()).toMatchObject({
      otherEditionRows: 0,
      planned: 0,
      inserted: 0,
      skipped: 400,
      verified: 400,
    });
    for (const row of loaded) {
      const file = read(row.source_file.split("/").at(-1)!.slice(0, -5));
      const question = file.problems[row.question_number - 1];
      verifyContent(file, row.question_number, row.content);
      expect(row).toMatchObject({
        difficulty: question.difficulty,
        problem_type: question.problemType,
        question_type: question.questionType,
        external_id: question.externalId,
        family_key: question.id + ":" + file.editionRevision,
        solution:
          question.presentation?.kind === "numbered"
            ? question.presentation.solution.markdown
            : question.solution.markdown,
        answer:
          question.presentation?.kind === "numbered"
            ? question.presentation.answer.shortMarkdown
            : question.answer.shortMarkdown,
        pool: "private",
        source: "manual",
        direct_use_allowed: false,
        review_status: "approved",
        solution_source: "original",
        origin_problem_id: null,
      });
      expect(row.problem_code.startsWith(file.lecture.unitCode + "-")).toBe(
        true,
      );
      expect(row.content).not.toMatch(
        /⟦|answerCandidates|writingEvidence|teacherOverlay|verification/,
      );
      const expected: {
        choiceIndex: number;
        sha256: string;
        widthPx: number;
        heightPx: number;
        sourceWidthMm: number;
      }[] = [
        ...file.sharedMaterials
          .filter((m: { problemNumbers: number[] }) =>
            m.problemNumbers.includes(row.question_number),
          )
          .map((m: { figure?: unknown }) => m.figure)
          .filter(Boolean),
        ...question.figures,
      ];
      const inline = expected.find((figure) => !figure.choiceIndex);
      expect(row.figure_svg && digest(row.figure_svg)).toBe(
        inline?.sha256 ?? null,
      );
      const extra = expected.filter((figure) => figure !== inline);
      expect(
        await Promise.all(
          row.figure_urls.map(async (url) => digest(await readFigure(url))),
        ),
      ).toEqual(extra.map((figure) => figure.sha256));
      expect(row.choice_figure_index).toEqual(
        extra.map((figure) => figure.choiceIndex),
      );
      expect(row.figure_source_mm).toEqual(
        extra.map((figure) => figure.sourceWidthMm),
      );
      expect(row.figure_dims).toEqual(
        extra.flatMap((figure) => [figure.widthPx, figure.heightPx]),
      );
      if (question.presentation?.kind === "numbered") {
        expect(parseProblemContent(row.content).choices).toHaveLength(
          question.choices.length,
        );
      }
      if (question.presentation?.kind === "box" && row.figure_urls.length) {
        expect(row.content.match(/> [ㄱ-ㅎ]\. \[그림\d+\]/g)).toEqual([
          "> ㄱ. [그림1]",
          "> ㄴ. [그림2]",
          "> ㄷ. [그림3]",
        ]);
      } else if (row.figure_urls.length) {
        const choices = parseProblemContent(row.content).choices;
        expect(
          planChoiceFigures(
            row.figure_urls.length,
            row.choice_figure_index,
            choices,
          )?.byChoice,
        ).toEqual({ 1: 0, 2: 1, 3: 2 });
        expect(row.content).toMatch(/ㄱ.*ㄴ.*ㄷ/);
      }
    }
    const rowsFor = (id: string) =>
      loaded.filter((row) => row.source_file.endsWith("/" + id + ".json"));
    for (const row of rowsFor("m1-8-3-frequency-table")) {
      expect(row.content).toContain("이상");
      expect(row.content).toContain("미만");
      expect(row.content).toContain("| 20 ~ 30 | $A$ |");
    }
    expect(
      rowsFor("m1-8-2-stem-leaf").filter((row) =>
        row.content.includes("| 줄기 | 잎 |"),
      ),
    ).toHaveLength(3);
    expect(rowsFor("m1-2-1-integer-rational")[1].content).toContain("$+1.7$");
    expect(rowsFor("m1-1-3-gcd")[3].content).toMatch(
      /① 12, 27\n② 14, 25\n③ 16, 30/,
    );
    expect(rowsFor("m3-7-1-dispersion")[0].content).toContain(
      "A : 7, 8, 8, 8, 9\nB : 4, 6, 8, 10, 12",
    );
    expect(
      loaded.filter((row) =>
        row.content.includes("어느 반 학생들의 키를 나타낸 히스토그램"),
      ),
    ).toHaveLength(3);
    expect(
      loaded.filter((row) =>
        row.content.includes(
          "어느 반 학생들의 하루 수면 시간을 나타낸 도수분포다각형",
        ),
      ),
    ).toHaveLength(3);
    expect(loaded.filter((row) => row.figure_svg)).toHaveLength(36);
    expect(rowsFor("m1-4-1-coordinate")[0].figure_svg).not.toContain("#8A3B12");
    expect(rowsFor("m2-2-2-solve")[0].figure_svg).toBeNull();
  });
});

describe("적재가 끝난 은행의 격리와 불변성", () => {
  beforeAll(async () => {
    await run(true);
  });

  it("자동 교재 단계·유형 색인·완성본에서 풀린 강의와 문항류 상속 변형까지 뺀다", async () => {
    const db = pgliteTextbookDb(pg);
    const scope = { schoolLevel: "middle", grade: 1, semester: 1 } as const;
    const units = await scopedUnits(db, scope);
    expect(units.length).toBeGreaterThan(1);
    expect(units.every((unit) => unit.problemCount === 0)).toBe(true);
    const unit = units[0]!;
    const {
      rows: [original],
    } = await pg.query<{ id: string; family_key: string }>(
      "SELECT id, family_key FROM problem WHERE unit_id = $1 AND external_id LIKE 'lecture:%' LIMIT 1",
      [unit.id],
    );
    const ordinary = await insertBankProblem(pg, unit.id, {
      content: "다음 중 소수인 수를 쓰시오. 2, 6, 8, 9",
      answer: "2",
    });
    const child = await insertBankProblem(pg, unit.id, {
      content: "직접 변형",
      answer: "11",
    });
    const inherited = await insertBankProblem(pg, unit.id, {
      content: "문항류 상속 변형",
      answer: "13",
    });
    try {
      await pg.query(
        "UPDATE problem SET problem_type = '전용유형', external_id = $1, origin_problem_id = $2 WHERE id = $3",
        ["lecture:lifted:1:" + "a".repeat(24), original.id, child.id],
      );
      await pg.query(
        "UPDATE problem SET source = 'transformed', family_key = $1 WHERE id = $2",
        [original.family_key, inherited.id],
      );
      expect((await scopedUnits(db, scope))[0].problemCount).toBe(1);
      const predicate = questionPredicateSql(problemEligibleWhere());
      expect(
        (
          await pg.query(
            "SELECT p.id FROM problem p WHERE " + predicate.text,
            predicate.values,
          )
        ).rows,
      ).toEqual([{ id: ordinary.id }]);
      const components = Object.fromEntries(
        Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((k) => [
          k,
          k === "practice",
        ]),
      ) as QuickCreateComponents;
      const actor = await insertTeacher(pg);
      const input = {
        ...scope,
        requestId: randomUUID(),
        startUnitId: unit.id,
        endUnitId: unit.id,
        difficulty: "standard" as const,
        problemCountPerUnit: 3,
        includeConcepts: false,
        components,
      };
      const deps = { loadFigure: async () => null };
      const index = await previewQuickCreateLesson(
        db,
        actor,
        {
          ...input,
          components: { ...components, practice: false, typeIndex: true },
        },
        deps,
      );
      const labels = JSON.stringify(index.exchange.units);
      expect(labels).toContain("단답형");
      expect(labels).not.toContain("전용유형");
      // 뒤의 문항 재조회가 잘못 읽은 후보를 가리기 전에 첫 단계가 넘긴 실제 ID를 본다.
      const query = vi.spyOn(db, "query");
      await previewQuickCreateLesson(db, actor, input, deps);
      const candidateRead = query.mock.calls.findIndex(([sql]) =>
        sql.includes('SELECT "id" FROM "problem" p'),
      );
      expect(candidateRead).toBeGreaterThanOrEqual(0);
      expect(await query.mock.results[candidateRead].value).toEqual([
        { id: ordinary.id },
      ]);
      query.mockRestore();
      const made = await createQuickTextbook(db, actor, input, deps);
      expect(made.problemCount).toBe(1);
      const { rows } = await pg.query(
        "SELECT s.problem_id FROM textbook_item i JOIN textbook_problem_snapshot s ON s.id = i.snapshot_id WHERE i.edition_id = $1",
        [made.book.draftEditionId],
      );
      expect(rows).toEqual([{ problem_id: ordinary.id }]);
    } finally {
      await pg.query("DELETE FROM problem WHERE id = ANY($1::uuid[])", [
        [child.id, inherited.id],
      ]);
    }
  });

  it("같은 키의 다른 전체 해시·본문·정답·풀이·보기 그림 짝과 발행 판 참조 행을 고치지 않는다", async () => {
    const world = await seedWorld(pg);
    const row = (await bank()).find((item) => item.figure_urls.length)!;
    await publishedEdition(pg, {
      ...world,
      problem1: { id: row.id, code: row.problem_code },
    });
    expect((await run(true)).skipped).toBe(400);
    for (const [column, mismatch] of [
      ["family_key", row.family_key.slice(0, -1) + "x"],
      ["answer", "값 변경"],
      ["content", "발문 변경"],
      ["solution", "풀이 변경"],
      ["choice_figure_index", [3, 2, 1]],
    ] as const) {
      await pg.query("UPDATE problem SET " + column + " = $1 WHERE id = $2", [
        mismatch,
        row.id,
      ]);
      const before = await bank();
      await expect(run(true)).rejects.toThrow(/불일치/);
      expect(await bank()).toEqual(before);
      await pg.query("UPDATE problem SET " + column + " = $1 WHERE id = $2", [
        row[column],
        row.id,
      ]);
    }
  });

  it("한 차시만 바뀌어도 적용 전 중지하고 경로가 같은 다른 SVG를 덮어쓰지 않는다", async () => {
    const url = [...batch.publicFigures.keys()][0]!;
    const path = join(repo, "public", url);
    await writeFile(path, "<svg/>");
    await expect(preparePublicFigures(repo, batch)).rejects.toThrow();
    await expect(run(true)).rejects.toThrow(/그림/);
    expect((await readFile(path)).toString()).toBe("<svg/>");
    await writeFile(path, batch.publicFigures.get(url)!);
    await pg.query(
      "UPDATE unit SET section='바뀐 차시' WHERE problem_code_prefix='J10101'",
    );
    await expect(run(true)).rejects.toThrow(/차시/);
    expect(await bank()).toHaveLength(400);
  });
});
