// @vitest-environment node
/**
 * **그림 · 본문을 바꾸는 도구는 부가 정보 트리거를 안다** — `src/lib/problem/metadata/keep.ts`.
 *
 * 사고(2026-12-18): `refresh-engine-content --figure-families` 가 엔진 문항 1,975행의 **그림 칸만** 덮었는데,
 * DB 트리거 `invalidate_problem_metadata` 가 그 행들의 `problem_metadata`(유형 키 · 유형 이름 · 내용 영역 · 생성 씨앗)를
 * 지웠다. 갱신 도구도 되돌리기 원장도 그 칸을 몰랐다 — 12-21 에 backfill → enrich 로 1,979행을 다시 채웠다.
 *
 * 규칙: 그림 칸만 바뀌면(분류가 그대로) 같은 거래에서 바꾸기 전 행을 그대로 되넣는다. 본문 · 정답 · 풀이 · 단원 · 문항류가
 * 바뀌면 트리거의 뜻대로 비우고, 커밋 뒤 되읽어 빈 행을 세어 정본 도구 이름과 함께 크게 알린다.
 * DB 시험은 **실제 마이그레이션의 트리거**를 PGlite 에 깔고 **Prisma 엔진 경로**로 쓴다(`pglitePrisma`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  FIGURE_ONLY_FIELDS,
  METADATA_TRIGGER_FIELDS,
  metadataFate,
  metadataRefillAlert,
  missingProblemMetadata,
  readProblemMetadata,
} from "@/lib/problem/metadata/keep";
import {
  writeSnapshotsCas,
  writeSnapshotsKeepingMetadata,
  type Snapshot,
} from "../../../scripts/qa/refreshEngineContentCore";
import { pglitePrisma } from "../helpers/pglitePrisma";

const MIGRATIONS = path.join(process.cwd(), "prisma", "migrations");
const TRIGGER_MIGRATION = "20261216170000_problem_metadata";

describe("트리거가 보는 칸 — 마이그레이션과 한 목록", () => {
  it("METADATA_TRIGGER_FIELDS 는 트리거의 `AFTER UPDATE OF` 목록을 Prisma 칸 이름으로 옮긴 것과 같다", () => {
    const sql = readFileSync(
      path.join(MIGRATIONS, TRIGGER_MIGRATION, "migration.sql"),
      "utf8",
    );
    const list = /AFTER UPDATE OF ([\s\S]*?)\s+ON public\.problem\b/.exec(sql);
    expect(list).not.toBeNull();
    const dbNames = list![1]!.split(",").map((name) => name.trim());
    const model = Prisma.dmmf.datamodel.models.find(
      (m) => m.name === "Problem",
    )!;
    const fieldOf = new Map(
      model.fields.map((f) => [f.dbName ?? f.name, f.name]),
    );
    expect(dbNames.every((name) => fieldOf.has(name))).toBe(true);
    expect([...METADATA_TRIGGER_FIELDS].sort()).toEqual(
      dbNames.map((name) => fieldOf.get(name)!).sort(),
    );
    // WHEN 의 OLD · NEW 줄도 같은 칸이다(하나라도 빠지면 그 칸은 트리거를 «안 부르는» 칸이 된다)
    const when = /WHEN \(ROW\(([\s\S]*?)\)\s+IS DISTINCT FROM/.exec(sql)![1]!;
    expect(
      when
        .split(",")
        .map((part) => part.trim().replace(/^OLD\./, ""))
        .sort(),
    ).toEqual([...dbNames].sort());
  });

  it("트리거를 다시 정의한 마이그레이션이 생기면 운다 — 그때는 이 목록을 그 파일에서 다시 읽는다", () => {
    const definers = readdirSync(MIGRATIONS).filter((dir) => {
      const file = path.join(MIGRATIONS, dir, "migration.sql");
      return (
        existsSync(file) &&
        /TRIGGER\s+invalidate_problem_metadata\b/.test(
          readFileSync(file, "utf8"),
        )
      );
    });
    expect(definers).toEqual([TRIGGER_MIGRATION]);
  });

  it("«그림 칸»은 트리거 칸의 일부다", () => {
    for (const field of FIGURE_ONLY_FIELDS)
      expect(METADATA_TRIGGER_FIELDS).toContain(field);
  });
});

describe("metadataFate — 이 변경 뒤 부가 정보는 어떻게 되나", () => {
  const base = {
    content: "그림과 같이 …",
    answer: "$3$",
    solution: "풀이",
    figureSvg: "<svg>옛</svg>",
  };

  it("트리거 칸이 그대로면 kept — 트리거가 안 돈다", () => {
    expect(metadataFate(base, { ...base })).toBe("kept");
    // 트리거 밖 칸(잠금 · 그림 출처 · 치수)은 목록에 없다
    expect(
      metadataFate(
        { ...base, directUseAllowed: true } as never,
        { ...base, directUseAllowed: false } as never,
      ),
    ).toBe("kept");
  });

  it("그림 칸만 바뀌면 restore — 분류(내용 영역 · 유형 · 생성 씨앗)는 그대로다", () => {
    expect(metadataFate(base, { ...base, figureSvg: "<svg>새</svg>" })).toBe(
      "restore",
    );
    expect(metadataFate(base, { ...base, figureSvg: null })).toBe("restore");
    expect(
      metadataFate(
        { figureUrls: ["/a.png"], choiceFigureIndex: [0] },
        { figureUrls: ["/a.svg"], choiceFigureIndex: [0] },
      ),
    ).toBe("restore");
    expect(
      metadataFate(
        { choiceFigureIndex: [0, 1] },
        { choiceFigureIndex: [1, 0] },
      ),
    ).toBe("restore");
  });

  it("본문 · 정답 · 풀이 · 단원 · 문항류가 하나라도 바뀌면 dropped — 그림이 같이 바뀌어도", () => {
    expect(metadataFate(base, { ...base, content: "다른 발문" })).toBe(
      "dropped",
    );
    expect(
      metadataFate(base, {
        ...base,
        answer: "$4$",
        figureSvg: "<svg>새</svg>",
      }),
    ).toBe("dropped");
    expect(metadataFate(base, { ...base, solution: null })).toBe("dropped");
    expect(metadataFate({ unitId: "u1" }, { unitId: "u2" })).toBe("dropped");
    expect(metadataFate({ familyKey: "a" }, { familyKey: "b" })).toBe(
      "dropped",
    );
  });

  it("쓰지 않는 칸은 견주지 않는다(after 에 없는 칸)", () => {
    expect(
      metadataFate({ ...base, unitId: "u1" }, { figureSvg: base.figureSvg }),
    ).toBe("kept");
  });
});

describe("알림 — 빈 행은 정본 도구 이름과 함께 크게", () => {
  it("빈 행이 없으면 아무 줄도 없다", () => {
    expect(metadataRefillAlert([])).toEqual([]);
  });

  it("수 · 출처 · 정본 도구 둘(backfill → enrich) 순서를 적는다", () => {
    const snapshot = (provenance: string) =>
      JSON.stringify({ problem_id: "x", provenance });
    const text = metadataRefillAlert([
      { id: "a", label: "J1-A01-001", snapshot: snapshot("existing_bank") },
      { id: "b", label: "J1-A01-002", snapshot: snapshot("existing_bank") },
      { id: "c", label: "J1-A01-003", snapshot: snapshot("engine") },
    ]).join("\n");
    expect(text).toContain("3행");
    expect(text).toContain("existing_bank 2");
    expect(text).toContain("engine 1");
    expect(text).toContain("J1-A01-001");
    const backfill = text.indexOf("scripts/db/backfill-problem-metadata.ts");
    const enrich = text.indexOf(
      "scripts/db/enrich-legacy-engine-problem-metadata.ts",
    );
    expect(backfill).toBeGreaterThan(-1);
    expect(enrich).toBeGreaterThan(backfill);
    // engine 출처는 정본 도구가 existing_bank 로만 되살린다 — 그 사실을 같이 적는다
    expect(text).toContain("existing_bank 로만");
  });
});

describe("DB — 실제 트리거 위에서(PGlite · Prisma 경로) · 갱신 도구의 쓰기", () => {
  const pg = new PGlite();
  const { client } = pglitePrisma(pg, "problem-metadata-keep");
  const id = (n: number) =>
    `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

  const OLD_SVG = '<svg viewBox="0 0 10 10"><text data-mj="A">A</text></svg>';
  const NEW_SVG = '<svg viewBox="0 0 20 10"><text data-mj="A">A</text></svg>';
  const A: Snapshot = {
    content: "그림과 같이 선분 AB 의 길이는?",
    answer: "$3$",
    solution: "풀이",
    figureSvg: OLD_SVG,
    directUseAllowed: true,
    figureSource: "engine",
  };

  beforeAll(async () => {
    await pg.exec(`
      CREATE TYPE problem_source AS ENUM ('manual', 'past_exam', 'transformed', 'ai_generated', 'school_textbook');
      CREATE TABLE problem (
        id uuid PRIMARY KEY,
        content text NOT NULL,
        answer text NOT NULL DEFAULT '',
        solution text,
        figure_urls text[] NOT NULL DEFAULT '{}',
        choice_figure_index integer[] NOT NULL DEFAULT '{}',
        direct_use_allowed boolean NOT NULL DEFAULT true,
        updated_at timestamp(3) NOT NULL DEFAULT now(),
        unit_id uuid,
        difficulty integer,
        family_key text, question_group_key text, actual_format text, actual_format_version text, actual_format_digest text,
        question_type text,
        problem_type text,
        figure_svg text,
        figure_source text,
        origin_problem_id uuid,
        source_material_id uuid,
        source problem_source
      );
      CREATE ROLE anon;
      CREATE ROLE authenticated;`);
    await pg.exec(
      readFileSync(
        path.join(MIGRATIONS, TRIGGER_MIGRATION, "migration.sql"),
        "utf8",
      ),
    );
  });
  afterAll(async () => {
    await client.$disconnect();
    await pg.close();
  });
  beforeEach(async () => {
    await pg.exec("DELETE FROM problem_metadata; DELETE FROM problem;");
  });

  async function seed(n: number, s: Snapshot, provenance = "existing_bank") {
    await pg.query(
      `INSERT INTO problem (id, content, answer, solution, figure_svg, figure_source, direct_use_allowed)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id(n),
        s.content,
        s.answer,
        s.solution,
        s.figureSvg,
        s.figureSource,
        s.directUseAllowed,
      ],
    );
    // 2026-12-18 에 지워진 꼴 그대로 — 유형 키 · 유형 이름 · 생성 씨앗 · 내용 영역(큰 정수 · 마이크로초까지 바이트로 견준다)
    await pg.query(
      `INSERT INTO problem_metadata
         (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details, updated_at)
       VALUES ($1, 1, 'shape_measure', NULL, '1-1|선분의 길이|01', $2,
         '{"typeLabel":"선분의 길이","generation":{"engine":"legacy-math","familyId":"1-1|선분의 길이|01","seed":9007199254740993,"variant":3}}',
         '2026-12-16T08:00:00.123456Z')`,
      [id(n), provenance],
    );
  }
  const metadata = async (n: number) =>
    (await readProblemMetadata(client, [id(n)])).get(id(n));
  const row = async (n: number) =>
    (
      await pg.query<{
        content: string;
        figure_svg: string | null;
        open: boolean;
      }>(
        "SELECT content, figure_svg, direct_use_allowed AS open FROM problem WHERE id = $1",
        [id(n)],
      )
    ).rows[0];

  it("사고 재현 — CAS 쓰기만 부르면 그림만 바꿔도 트리거가 부가 정보를 지운다", async () => {
    await seed(1, A);
    expect(await metadata(1)).toBeDefined();
    await client.$transaction((tx) =>
      writeSnapshotsCas(tx, [
        { problemId: id(1), from: A, to: { ...A, figureSvg: NEW_SVG } },
      ]),
    );
    expect((await row(1))!.figure_svg).toBe(NEW_SVG);
    expect(await metadata(1)).toBeUndefined();
  });

  it("그림만 바뀐 행은 같은 거래에서 바꾸기 전 행을 바이트까지 그대로 되넣는다", async () => {
    await seed(1, A);
    const before = await metadata(1);
    const kept = await client.$transaction((tx) =>
      writeSnapshotsKeepingMetadata(tx, [
        { problemId: id(1), from: A, to: { ...A, figureSvg: NEW_SVG } },
      ]),
    );
    expect(kept.result).toBe(1);
    const { fillMissingActualFormats }=await import("@/lib/problem/writeActualFormat");
    expect((await pg.query("SELECT actual_format FROM problem WHERE id=$1",[id(1)])).rows).toEqual([{actual_format:null}]);
    await fillMissingActualFormats(client,[id(1)]);
    const proof = await pg.query(
      "SELECT actual_format, actual_format_version, actual_format_digest FROM problem WHERE id=$1",
      [id(1)],
    );
    expect(proof.rows[0]).toMatchObject({
      actual_format: expect.any(String),
      actual_format_version: expect.stringMatching(/^format-v1:4632f774/),
      actual_format_digest: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
    expect(kept.restored).toEqual([id(1)]);
    expect(kept.dropped).toEqual([]);
    expect((await row(1))!.figure_svg).toBe(NEW_SVG);
    expect(await metadata(1)).toBe(before);
    expect(before).toContain("9007199254740993");
  });

  it("본문이 바뀐 행은 비우고 dropped 로 알린다 · 잠금만 바뀐 행 · 부가 정보가 없던 행은 건드리지 않는다", async () => {
    await seed(1, A);
    await seed(2, A, "engine");
    await seed(3, A);
    await pg.query(
      "INSERT INTO problem (id, content, answer, figure_svg) VALUES ($1, $2, $3, $4)",
      [id(4), A.content, A.answer, A.figureSvg],
    );
    const before2 = await metadata(2);
    const before3 = await metadata(3);
    const kept = await client.$transaction((tx) =>
      writeSnapshotsKeepingMetadata(tx, [
        { problemId: id(1), from: A, to: { ...A, figureSvg: NEW_SVG } },
        {
          problemId: id(2),
          from: A,
          to: { ...A, content: `${A.content} (고침)`, figureSvg: NEW_SVG },
        },
        { problemId: id(3), from: A, to: { ...A, directUseAllowed: false } },
        {
          problemId: id(4),
          from: {
            ...A,
            solution: null,
            figureSource: null,
            directUseAllowed: true,
          },
          to: { ...A, solution: null, figureSource: null, figureSvg: NEW_SVG },
        },
      ]),
    );
    expect(kept.result).toBe(4);
    expect(kept.restored).toEqual([id(1)]);
    expect(kept.dropped).toEqual([{ id: id(2), snapshot: before2 }]);
    expect(await metadata(2)).toBeUndefined();
    expect(await metadata(3)).toBe(before3);
    expect((await row(3))!.open).toBe(false);
    // 없던 행은 지어내지 않는다
    expect(await metadata(4)).toBeUndefined();

    // 커밋 뒤 되읽기 — 바꾸기 전에 있던 행 가운데 지금 빈 것만
    expect(await missingProblemMetadata(client, [id(1), id(2), id(3)])).toEqual(
      [id(2)],
    );
    expect(await missingProblemMetadata(client, [])).toEqual([]);
  });

  it("되돌림도 같은 함수 — 그림만 되돌리면 부가 정보가 남는다", async () => {
    await seed(1, A);
    const before = await metadata(1);
    const B = { ...A, figureSvg: NEW_SVG };
    await client.$transaction((tx) =>
      writeSnapshotsKeepingMetadata(tx, [{ problemId: id(1), from: A, to: B }]),
    );
    await client.$transaction((tx) =>
      writeSnapshotsKeepingMetadata(tx, [{ problemId: id(1), from: B, to: A }]),
    );
    expect((await row(1))!.figure_svg).toBe(OLD_SVG);
    expect(await metadata(1)).toBe(before);
  });

  it("한 행이라도 CAS 가 어긋나면 그림도 부가 정보도 반쪽 없이 되돌린다", async () => {
    await seed(1, A);
    await seed(2, A);
    const before1 = await metadata(1);
    const before2 = await metadata(2);
    await pg.query(
      "UPDATE problem SET direct_use_allowed = false WHERE id = $1",
      [id(2)],
    );
    await expect(
      client.$transaction((tx) =>
        writeSnapshotsKeepingMetadata(tx, [
          { problemId: id(1), from: A, to: { ...A, figureSvg: NEW_SVG } },
          { problemId: id(2), from: A, to: { ...A, figureSvg: NEW_SVG } },
        ]),
      ),
    ).rejects.toThrow(/CAS_MISMATCH/);
    expect((await row(1))!.figure_svg).toBe(OLD_SVG);
    expect(await metadata(1)).toBe(before1);
    expect(await metadata(2)).toBe(before2);
  });
});

describe("배선 — 갱신 도구의 쓰기 두 곳(적용 · 되돌림)이 부가 정보를 지키는 함수를 부른다", () => {
  const source = readFileSync(
    path.join(process.cwd(), "scripts", "qa", "refresh-engine-content.ts"),
    "utf8",
  );

  it("CAS 쓰기를 맨손으로 부르지 않는다", () => {
    expect(source).not.toMatch(/\bwriteSnapshotsCas\s*\(/);
    expect(
      source.match(/\bwriteSnapshotsKeepingMetadata\s*\(/g) ?? [],
    ).toHaveLength(2);
  });

  it("커밋 뒤 되읽어 빈 행을 세고 정본 도구 알림을 낸다", () => {
    expect(source).toMatch(/\bmissingProblemMetadata\s*\(/);
    expect(source).toMatch(/\bmetadataRefillAlert\s*\(/);
  });
});
