import "server-only";
import type { TextbookConfig } from "@/contracts/textbookExchange.contract";
import type { TextbookActor } from "../access";
import {
  academyConfigEntry,
  branchTextbookAcademy,
  type BranchAcademySource,
  type TextbookAcademy,
} from "../academy";
import type { TextbookSql } from "./sql";

/**
 * 행위자의 지점이 정한 교재 학원 이름 — 초안을 만드는 길(교재 만들기 · 구성 미리보기 · 새 교재 · 가져오기)이
 * 판본 설정에 얼리기 전에 읽는다. 지점은 `authorizeTextbook` 이 요청마다 다시 읽은 지금의 값이다.
 *
 * 🔴 새 칸을 읽는다 — DB 먼저(`20261221120000_branch_textbook_academy`) · 코드 나중.
 */
export async function actorTextbookAcademy(
  sql: Pick<TextbookSql, "query">,
  actor: Pick<TextbookActor, "branchId">,
): Promise<TextbookAcademy> {
  if (!actor.branchId) return branchTextbookAcademy(null);
  const [row] = await sql.query<BranchAcademySource>(
    `SELECT "name", "textbook_academy_name" AS "textbookAcademyName", "textbook_academy_latin" AS "textbookAcademyLatin"
       FROM "branch" WHERE "id" = $1::uuid`,
    [actor.branchId],
  );
  return branchTextbookAcademy(row ?? null);
}

/**
 * 화면 · 꾸러미가 보낸 설정의 `academy` 를 버리고 행위자의 지점 값으로 다시 적는다(이름은 서버가 정한다).
 */
export async function withActorAcademy(
  sql: Pick<TextbookSql, "query">,
  actor: Pick<TextbookActor, "branchId">,
  config: TextbookConfig,
): Promise<TextbookConfig> {
  return withAcademy(config, await actorTextbookAcademy(sql, actor));
}

/** 설정의 `academy` 를 이 이름으로 — 기본 이름이면 키를 지운다. */
export function withAcademy(
  config: TextbookConfig,
  academy: TextbookAcademy | TextbookConfig["academy"] | undefined,
): TextbookConfig {
  const { academy: _dropped, ...rest } = config;
  void _dropped;
  return academy ? { ...rest, ...academyConfigEntry(academy) } : rest;
}
