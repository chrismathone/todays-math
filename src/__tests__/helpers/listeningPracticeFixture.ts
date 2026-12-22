/**
 * 듣기평가 연습 시험의 공용 바탕 — 미적용 초안 SQL 을 PGlite 에 그대로 적용하고, Prisma 6 의 매개변수 형을
 * 흉내 내어 돈다(교훈 2026-11-25). 세트는 계약을 지나는 합성 세트(D-166 승인 기록 포함)다.
 *
 * 문항: 음원 30초 · 문장 셋(2초 · 3초 · 2초). «듣기 끝»은 시작 + 29초부터, «들음»은 앞 표시 + (문장 길이 − 1초)부터 받는다.
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect } from "vitest";
import { bindPrismaPglite } from "./prismaPglite";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import {
  practiceDatabaseError,
  PracticeError,
  type PracticeDatabase,
  type PracticeSql,
} from "@/lib/english/listening/practice/store";

export const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ASSET = uuid(20);

export function practiceItem(n: number, type: string, answer: number) {
  const base = n * 60_000;
  return {
    itemId: uuid(100 + n),
    number: n,
    type,
    stemKo: `${n}번 발문`,
    choices: ["one", "two", "three", "four", "five"].map((text) => ({
      kind: "text" as const,
      text: `${text} choice`,
    })),
    answer,
    audio: { assetId: ASSET, startMs: base, endMs: base + 30_000 },
    sentences: [
      {
        index: 0,
        speaker: "M",
        en: "Do you like apples?",
        ko: "사과 좋아해?",
        startMs: base + 1_000,
        endMs: base + 3_000,
      },
      {
        index: 1,
        speaker: "W",
        en: "I bought a new backpack yesterday.",
        ko: "어제 새 가방을 샀어.",
        startMs: base + 3_000,
        endMs: base + 6_000,
      },
      {
        index: 2,
        speaker: "M",
        en: "Yes, it is.",
        ko: "응, 그래.",
        startMs: base + 6_000,
        endMs: base + 8_000,
      },
    ],
  };
}

/** 중2 · 2026 · 2회 원본 — 1번 reply(정답 2) · 2번 number(3) · 3번 gist(1) */
export const SET: ListeningPracticeSet = {
  setId: uuid(50),
  grade: "middle2",
  year: 2026,
  round: 2,
  kind: "original",
  approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
  items: [
    practiceItem(1, "reply", 2),
    practiceItem(2, "number", 3),
    practiceItem(3, "gist", 1),
  ] as ListeningPracticeSet["items"],
};
export const SET_ITEMS = SET.items.map((i) => i.itemId);

export const studentSession = (studentId: string) => ({
  studentId,
  accountId: uuid(900),
  name: "학생",
  mustChangePassword: false,
});

/** 시험이 갈아 끼울 수 있는 자리 — 한 번 숨기기(경주 흉내) 등 */
export type QueryHook = (
  sql: string,
  values: readonly unknown[] | undefined,
  next: PracticeSql["query"],
) => Promise<object[]>;

export const PRACTICE_TEMPLATE_MIGRATION =
  "prisma/migrations/20261222150000_listening_practice_templates/migration.sql";

export const LISTENING_BANK_MIGRATION =
  "prisma/migrations/20261222180000_listening_bank/migration.sql";

export async function practicePglite(
  rows: {
    users: readonly string[];
    branches: readonly string[];
    classes: readonly string[];
    students: readonly string[];
  },
  options: {
    setTables?: boolean;
    /** 과제 틀 · 단계 구성의 마이그레이션(2026-12-22)까지 — 끄면 그 표 · 칸이 아직 없는 서버 */
    templates?: boolean;
  } = {},
) {
  const pg = new PGlite();
  const values = (ids: readonly string[]) =>
    ids.map((id) => `('${id}')`).join(", ");
  await pg.exec(`
    CREATE TABLE "user"(id uuid PRIMARY KEY);
    CREATE TABLE branch(id uuid PRIMARY KEY);
    CREATE TABLE class(id uuid PRIMARY KEY);
    CREATE TABLE student(id uuid PRIMARY KEY);
    ${rows.users.length ? `INSERT INTO "user" VALUES ${values(rows.users)};` : ""}
    ${rows.branches.length ? `INSERT INTO branch VALUES ${values(rows.branches)};` : ""}
    ${rows.classes.length ? `INSERT INTO class VALUES ${values(rows.classes)};` : ""}
    ${rows.students.length ? `INSERT INTO student VALUES ${values(rows.students)};` : ""}
  `);
  // 세트 저장소(세트 · 판 · 그림)를 먼저 — 초안 머리말의 적용 차례
  if (options.setTables) {
    await pg.exec(
      readFileSync("prisma/drafts/listening-practice-set-tables.sql", "utf8"),
    );
    await pg.exec(readFileSync(LISTENING_BANK_MIGRATION, "utf8"));
  }
  await pg.exec(
    readFileSync("prisma/drafts/listening-practice-tables.sql", "utf8"),
  );
  if (options.templates)
    await pg.exec(readFileSync(PRACTICE_TEMPLATE_MIGRATION, "utf8"));
  let hook: QueryHook | null = null;
  const wrap = (sql: PracticeSql): PracticeSql => ({
    query: <T extends object>(text: string, params?: readonly unknown[]) =>
      (hook
        ? (hook(text, params, sql.query.bind(sql)) as Promise<T[]>)
        : sql.query<T>(text, params)
      ).catch(practiceDatabaseError),
  });
  const db: PracticeDatabase = {
    // 운영처럼 int8 결과는 BigInt 로(검토 2차 F8 N11)
    ...wrap(bindPrismaPglite(pg, { int8AsBigInt: true })),
    transaction: (run) =>
      pg
        .transaction((tx) =>
          run(wrap(bindPrismaPglite(tx, { int8AsBigInt: true }))),
        )
        .catch(practiceDatabaseError),
  };
  return {
    pg,
    db,
    setHook(next: QueryHook | null) {
      hook = next;
    },
  };
}

/** 세트 저장소 표(회차 세트 · 은행 묶음)까지 깐 바탕 — SQL 을 그대로 적용한다 */
export const practiceSetPglite = (rows: Parameters<typeof practicePglite>[0]) =>
  practicePglite(rows, { setTables: true });

/** 서비스 오류의 꼴 — 상태 · 까닭 코드를 보고, 오류를 돌려준다(본문 검사용) */
export async function rejects(
  promise: Promise<unknown>,
  status: number,
  code: string,
): Promise<PracticeError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(PracticeError);
  expect(error).toMatchObject({ status, code });
  return error as PracticeError;
}
