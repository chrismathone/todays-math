/**
 * 저장한 뒤 문항 표에 맞추고, 새 글이면 AI 로 가른다(2026-12-22) — 듣기 자료 · 지문 세트를 저장 · 삭제하는 라우트가 부른다.
 *
 * 🔴 응답이 나간 뒤(`after`)에 돌고 절대 던지지 않는다 — 표가 없거나 맞추지 못해도 저장은 그대로다. 빠진 줄은 채우기 도구
 *    (`scripts/english-items/backfill.ts`)가 메운다. 표가 아직 없는 것은 조용히 넘기고, 그 밖의 실패는 오류 기록에 남긴다.
 */
import { after } from "next/server";
import { AiConfigError } from "@/lib/ai/errors";
import { recordErrorLog } from "@/lib/errorLog/record";
import type { EnglishGenerationTransport } from "../generate";
import type {
  PracticeDatabase,
  PracticeSql,
} from "../listening/practice/store";
import { PracticeUnavailableError } from "../listening/practice/store";
import { classifyEnglishItemSet } from "./classify";
import {
  listExamItemSets,
  refreshEnglishItems,
  type EnglishItemSetRef,
} from "./sources";

/** 저장 한 번에 가르는 문항 수 — 넘친 것은 다음 저장이나 채우기 도구가 이어서 한다 */
const CLASSIFY_PER_SAVE = 30;

export async function refreshSavedEnglishItems(
  open: () => Promise<PracticeDatabase>,
  find: (db: PracticeSql) => Promise<readonly EnglishItemSetRef[]>,
  /** 가르는 전송 — 없거나 null 이면 가르지 않는다 */
  transport?: () => Promise<EnglishGenerationTransport | null>,
): Promise<void> {
  let ref: EnglishItemSetRef | null = null;
  let action = "english-item-refresh";
  try {
    const db = await open();
    const ready: EnglishItemSetRef[] = [];
    for (ref of await find(db)) {
      const result = await refreshEnglishItems(db, ref, { write: true });
      if (result.state === "ready") ready.push(ref);
    }
    if (!transport || !ready.length) return;
    action = "english-item-classify";
    const call = await transport();
    if (!call) return;
    for (ref of ready)
      await classifyEnglishItemSet(db, ref, call, {
        finishedOnly: true,
        limit: CLASSIFY_PER_SAVE,
      });
  } catch (error) {
    // 표가 아직 없거나 AI 를 이어 두지 않은 곳이다 — 저장마다 같은 기록을 쌓지 않는다
    if (
      error instanceof PracticeUnavailableError ||
      error instanceof AiConfigError
    )
      return;
    await recordErrorLog({
      source: "server",
      kind: "api-error",
      action,
      message: error instanceof Error ? error.message : String(error),
      context: { ...ref },
    });
  }
}

function later(
  find: (db: PracticeSql) => Promise<readonly EnglishItemSetRef[]>,
  classify: boolean,
): void {
  try {
    after(() =>
      refreshSavedEnglishItems(
        // 저장하는 라우트마다 연습 쪽 · AI 쪽 모듈을 미리 싣지 않는다
        async () =>
          (await import("../listening/practice/runtime.server"))
            .practiceDatabase,
        find,
        classify
          ? async () =>
              (await import("./transport")).englishItemClassifyTransport()
          : undefined,
      ),
    );
  } catch {
    // 요청 밖(시험 · 스크립트)이면 `after` 가 던진다 — 채우기 도구가 메운다
  }
}

/** 자료 하나를 저장했거나 지웠다 */
export const englishItemSetChanged = (ref: EnglishItemSetRef): void =>
  later(async () => [ref], true);

/** 시험의 이름을 바꿨거나 시험째 지웠다 — 그 안의 세트가 모두 바뀐다. 글은 그대로라 가르지 않는다 */
export const englishExamChanged = (exam: {
  id: string;
  userId: string;
}): void =>
  later(
    async (db) =>
      (await listExamItemSets(db, exam.id, exam.userId)).map((setId) => ({
        store: "question_set",
        setId,
      })),
    false,
  );
