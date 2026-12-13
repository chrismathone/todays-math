import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { vi } from "vitest";
import type { QuickCreateComponents } from "@/contracts/textbookQuickCreate.contract";
import { DEFAULT_QUICK_CREATE_COMPONENTS } from "@/contracts/textbookQuickCreate.contract";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import {
  createQuickTextbook,
  quickCreateSemester,
} from "@/lib/textbook/server/quickCreate";
import { assembleExchange } from "@/lib/textbook/server/exchange";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { loadLectureChecks } from "../../../scripts/import/lectureChecks/load";
import {
  buildLectureBatch,
  parseReviews,
} from "../../../scripts/import/lectureChecks/source";
import { openTextbookDb } from "./textbookPglite";
import { insertTeacher, pgliteTextbookDb } from "./textbookServerWorld";

export const lectureSource = (id: string) =>
  JSON.parse(
    readFileSync("scripts/lecture-pilot/checks/" + id + ".json", "utf8"),
  );

/** 실제 1단계 적재기와 같은 승인 자료를 격리한 메모리 데이터베이스에서만 쓴다. */
export async function lectureWorld() {
  const pg = await openTextbookDb();
  const db = pgliteTextbookDb(pg);
  const actor = await insertTeacher(pg);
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
        buildUnitCodePrefixes(CURRICULUM_UNITS).filter(
          (u) => u.grade === "초3" || /^중[123]$/.test(u.grade),
        ),
      ),
    ],
  );
  const batch = buildLectureBatch(
    parseReviews(
      JSON.parse(
        readFileSync(
          "scripts/import/lectureChecks/reviews-20261213.json",
          "utf8",
        ),
      ),
    ),
  );
  const readFigure = async (url: string) =>
    Buffer.from(batch.publicFigures.get(url)!);
  vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
  try {
    await loadLectureChecks(db, batch, { apply: true, readFigure });
  } finally {
    vi.unstubAllEnvs();
  }
  const rows = await db.query<{ id: string; code: string }>(
    "SELECT id, problem_code_prefix AS code FROM unit",
  );
  function unit(id: string) {
    const source = batch.lectures.find((entry) => entry.id === id)!;
    return {
      ...source,
      unitId: rows.find((r) => r.code === source.unitCode)!.id,
    };
  }
  function post(id: string, job = "lecture-pilot:" + id, status = "published") {
    return postUnit(
      unit(id),
      job,
      status,
      id === "m1-8-3-frequency-table" ? 339 : 396,
    );
  }
  async function postUnit(
    lecture: { unitId: string; section: string },
    job: string | null,
    status = "published",
    seconds = 396,
  ) {
    const lectureId = randomUUID();
    const videoId = lectureId.slice(0, 8) + "abc";
    await db.execute(
      `INSERT INTO concept_lecture(id,unit_id,title,video_url,seconds,source_job_id,disclosure,status,published_at,updated_at)
       VALUES ($1::uuid,$2::uuid,$3,$4,$5::int,$6,'격리 시험',$7::concept_lecture_status,now(),now())`,
      [
        lectureId,
        lecture.unitId,
        lecture.section,
        "https://www.youtube.com/watch?v=" + videoId,
        seconds,
        job,
        status,
      ],
    );
    return { lectureId, videoId };
  }
  const deps = { loadFigure: readFigure };
  function input(
    id: string,
    enabled: (keyof QuickCreateComponents)[] = ["unitIntro"],
    count = 1,
    end = id,
  ) {
    const first = unit(id);
    const components = Object.fromEntries(
      Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [
        key,
        enabled.includes(key as keyof QuickCreateComponents),
      ]),
    ) as QuickCreateComponents;
    return {
      schoolLevel: "middle" as const,
      grade: Number(first.grade[1]),
      semester: quickCreateSemester(first)!,
      requestId: randomUUID(),
      startUnitId: first.unitId,
      endUnitId: unit(end).unitId,
      difficulty: "standard" as const,
      problemCountPerUnit: count,
      includeConcepts: enabled.includes("concepts"),
      components,
    };
  }
  async function read(editionId: string) {
    return assembleExchange(db, editionId, {
      exportedAt: new Date().toISOString(),
      qrStates: ["active", "reserved"],
    });
  }
  async function make(...args: Parameters<typeof input>) {
    const made = await createQuickTextbook(db, actor, input(...args), deps);
    const editionId = made.book.draftEditionId!;
    return { ...made, editionId, exchange: await read(editionId) };
  }
  return {
    db,
    pg,
    actor,
    deps,
    batch,
    unit,
    post,
    postUnit,
    input,
    read,
    make,
  };
}
export type LectureWorld = Awaited<ReturnType<typeof lectureWorld>>;
