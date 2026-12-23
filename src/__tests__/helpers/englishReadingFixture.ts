/**
 * 지문 과제 시험의 공용 바탕 — 마이그레이션(`prisma/migrations/20261224033000_english_reading_task/migration.sql`)을 PGlite 에 그대로 적용하고,
 * Prisma 6 의 매개변수 형을 흉내 내어 돈다(교훈 2026-11-25 — 듣기 연습 바탕 `listeningPracticeFixture.ts` 와 같은 방식).
 */
import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";

import type { EnglishQuestion } from "@/contracts/english.contract";
import type { ReadingSourceSet } from "@/lib/english/reading/freeze";
import {
  readingDatabaseError,
  type ReadingDatabase,
  type ReadingSql,
} from "@/lib/english/reading/store";

import { bindPrismaPglite } from "./prismaPglite";

export const READING_TABLES_DRAFT =
  "prisma/migrations/20261224033000_english_reading_task/migration.sql";

export const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** 반 · 학생 한 줄 — id 만 주면 지점이 없다. `cls` 는 학생의 반(`student.class_id`)이다 */
type BranchedRow = string | { id: string; branch: string | null; cls?: string };

export async function readingPglite(
  rows: {
    users: readonly string[];
    branches?: readonly string[];
    classes?: readonly BranchedRow[];
    students: readonly BranchedRow[];
  },
  options: { tables?: boolean } = {},
) {
  const pg = new PGlite();
  const insert = (table: string, ids: readonly string[] = []) =>
    ids.length
      ? `INSERT INTO ${table} VALUES ${ids.map((id) => `('${id}')`).join(", ")};`
      : "";
  const insertBranched = (table: string, list: readonly BranchedRow[] = []) =>
    list
      .map((row) => {
        const { id, branch, cls } =
          typeof row === "string" ? { id: row, branch: null } : row;
        const value = (text: string | null) => (text ? `'${text}'` : "NULL");
        return cls
          ? `INSERT INTO ${table}(id, branch_id, class_id) VALUES ('${id}', ${value(branch)}, '${cls}');`
          : `INSERT INTO ${table}(id, branch_id) VALUES ('${id}', ${value(branch)});`;
      })
      .join("\n");
  // 반 · 학생의 칸 이름은 `prisma/schema.prisma` 의 `@map` 그대로다 — 과제를 넣는 트랜잭션이 지점을 다시 읽는다
  await pg.exec(`
    CREATE TABLE "user"(id uuid PRIMARY KEY);
    CREATE TABLE branch(id uuid PRIMARY KEY);
    CREATE TABLE class(id uuid PRIMARY KEY, branch_id uuid NULL REFERENCES branch(id));
    CREATE TABLE student(id uuid PRIMARY KEY, branch_id uuid NULL REFERENCES branch(id), class_id uuid NULL REFERENCES class(id));
    ${readFileSync("prisma/migrations/20260930020000_app_setting/migration.sql", "utf8")}
    ${insert('"user"', rows.users)}
    ${insert("branch", rows.branches)}
    ${insertBranched("class", rows.classes)}
    ${insertBranched("student", rows.students)}
  `);
  if (options.tables !== false)
    await pg.exec(readFileSync(READING_TABLES_DRAFT, "utf8"));
  const wrap = (sql: ReadingSql): ReadingSql => ({
    query: <T extends object>(text: string, params?: readonly unknown[]) =>
      sql.query<T>(text, params).catch(readingDatabaseError),
  });
  const db: ReadingDatabase = {
    ...wrap(bindPrismaPglite(pg, { int8AsBigInt: true })),
    transaction: (run) =>
      pg
        .transaction((tx) =>
          run(wrap(bindPrismaPglite(tx, { int8AsBigInt: true }))),
        )
        .catch(readingDatabaseError),
  };
  return { pg, db };
}

// ── 합성 세트 ───────────────────────────────────────────────────────────

export const READING_PASSAGE =
  "Scientists discovered a new kind of frog in the mountains. " +
  "It seems that the frog sleeps during the day. " +
  "The frog, which is smaller than a coin, lives near cold streams. " +
  "Many people want to protect its home.";

const FIVE = ["보기 가", "보기 나", "보기 다", "보기 라", "보기 마"];

const question = (
  type: EnglishQuestion["type"],
  answer: string,
  extra: Partial<EnglishQuestion> = {},
): EnglishQuestion => ({
  type,
  prompt: `${type} 발문`,
  options: [],
  answer,
  explanation: `해설-${type}-비밀`,
  evidence: "Scientists discovered a new kind of frog in the mountains.",
  ...extra,
});

/** 그 화면이 보고 있는 차수와 판 — 저장 · 제출에 같이 보낸다 */
export const attemptAt = (view: {
  attempt: { ordinal: number; revision: number } | null;
}) => ({
  attempt: view.attempt!.ordinal,
  revision: view.attempt!.revision,
});

/** «시작»에 보낼 차수 — 푸는 중이면 그 차수, 아니면 다음 차수 */
export const startAt = (view: {
  attempt: { ordinal: number; status: string } | null;
}) => ({
  attempt: view.attempt
    ? view.attempt.ordinal + (view.attempt.status === "open" ? 0 : 1)
    : 1,
});

/**
 * q1 어법(정답 4 — 변형 묶음, 첫 걸음) · q2 주제(정답 2) · q3 영영풀이(discovered / discover) · q4 서술형(판정 대기) — 뒤 셋은
 * 원 지문이 든 독해 묶음(둘째 걸음)이다. 지문은 세트마다 다르다 — 같은 지문의 세트 둘은 한 과제에 담을 수 없다.
 */
export const readingSourceSet = (
  n = 1,
  questions?: EnglishQuestion[],
): ReadingSourceSet => ({
  id: uuid(500 + n),
  revision: 1,
  title: `개구리 지문 ${n}`,
  passage:
    n === 1 ? READING_PASSAGE : `${READING_PASSAGE} This is story number ${n}.`,
  passageId: null,
  questions: questions ?? [
    question("어법", "4", {
      options: ["discovered", "seems", "is", "want", "its"],
      prompt:
        "Scientists ①<u>discovered</u> a new kind of frog. It ②<u>seems</u> that the frog sleeps. The frog ③<u>is</u> small. Many people ④<u>wants</u> to protect ⑤<u>its</u> home.",
    }),
    question("주제", "2", { options: FIVE }),
    question("영영풀이", "discovered / discover"),
    question("서술형", "They want to protect the frog's home."),
  ],
});

/** 학생에게 가는 응답에 있으면 안 되는 글자 */
export const READING_SECRETS = [
  "해설-",
  "discovered / discover",
  "protect the frog's home",
  "evidence",
  "accepted",
  '"key"',
  '"grading"',
  '"source"',
  uuid(501),
];
