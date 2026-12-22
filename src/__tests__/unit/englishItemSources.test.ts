// @vitest-environment node
/** 원본을 다시 읽어 문항 표에 맞추기 — 저장 뒤와 채우기 도구가 같은 길을 쓴다. */
import { beforeEach, describe, expect, it } from "vitest";
import {
  listEnglishItemSets,
  listExamItemSets,
  readEnglishItemSource,
  refreshEnglishItems,
  type EnglishItemSetRef,
} from "@/lib/english/items/sources";
import {
  englishItemPglite,
  listeningDocument,
  practiceSet,
  question,
  questionSet,
  TEACHER,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const LISTENING = { store: "listening_set", setId: uuid(1) } as const;
const READING = { store: "question_set", setId: uuid(3) } as const;

describe("문항 표의 원본", () => {
  let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
  beforeEach(async () => {
    fixture = await englishItemPglite();
  });
  const run = (ref: EnglishItemSetRef, write = true) =>
    refreshEnglishItems(fixture.db, ref, { write });
  const live = async () =>
    (
      await fixture.pg.query<{ set_id: string; number: number; at: string }>(
        `SELECT set_id::text, number, to_char(source_updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS.MS') AS at
         FROM english_item WHERE removed_at IS NULL ORDER BY set_id, number`,
      )
    ).rows;

  it("세 원본을 읽어 넣고, 다시 돌리면 그대로다", async () => {
    const set = practiceSet("mid", 100);
    await fixture.putPracticeSet(set);
    await fixture.putListeningSet(listeningDocument({ id: LISTENING.setId }));
    await fixture.putQuestionSet(
      questionSet({ id: READING.setId, questions: [question(), question()] }),
    );
    const refs: [EnglishItemSetRef, number][] = [
      [{ store: "practice_set", setId: set.setId }, 3],
      [LISTENING, 1],
      [READING, 2],
    ];
    for (const [ref, count] of refs) {
      expect(await run(ref, false)).toMatchObject({ added: count });
      expect(await run(ref)).toMatchObject({ state: "ready", added: count });
      expect(await run(ref)).toMatchObject({
        added: 0,
        changed: 0,
        same: count,
      });
    }
    expect(await live()).toHaveLength(6);
  });

  it("시간대 없는 칸도 있는 칸도 UTC 로 읽는다", async () => {
    await fixture.pg.exec(`SET TIME ZONE 'Asia/Seoul'`);
    const set = practiceSet("mid", 100);
    await fixture.putPracticeSet(set);
    await fixture.putListeningSet(listeningDocument({ id: LISTENING.setId }));
    await fixture.pg.exec(
      `UPDATE english_listening_set SET updated_at = '2026-12-01 03:04:05.678';
       UPDATE english_listening_practice_set SET updated_at = '2026-12-01T03:04:05.678Z'`,
    );
    await run(LISTENING);
    await run({ store: "practice_set", setId: set.setId });
    for (const row of await live())
      expect(row.at).toBe("2026-12-01 03:04:05.678");
  });

  it("지운 자료 · 세트의 문항은 거둔다", async () => {
    await fixture.putListeningSet(listeningDocument({ id: LISTENING.setId }));
    await fixture.putQuestionSet(questionSet({ id: READING.setId }));
    await run(LISTENING);
    await run(READING);
    await fixture.pg.exec(
      `UPDATE english_listening_set SET deleted_at = now(); DELETE FROM english_question_set`,
    );
    expect(await run(LISTENING, false)).toEqual({ state: "gone", removed: 1 });
    expect(await live()).toHaveLength(2);
    expect(await run(LISTENING)).toEqual({ state: "gone", removed: 1 });
    expect(await run(READING)).toEqual({ state: "gone", removed: 1 });
    expect(await run(READING)).toEqual({ state: "gone", removed: 0 });
    expect(await live()).toHaveLength(0);
  });

  it("학년을 지운 자료 · 읽을 수 없는 자료는 까닭을 돌려주고 있던 줄은 거둔다", async () => {
    const document = listeningDocument({ id: LISTENING.setId });
    await fixture.putListeningSet(document);
    await run(LISTENING);
    document.level = null;
    document.revision = 2;
    document.groups[0].questions[0].metadata!.level = null;
    delete document.groups[0].transcript.speechPace;
    await fixture.putListeningSet(document);
    expect(await run(LISTENING)).toEqual({
      state: "skipped",
      reason: "학년이 적혀 있지 않습니다.",
      removed: 1,
    });
    await fixture.pg.exec(
      `UPDATE english_listening_set SET document = document - 'groups'`,
    );
    expect(await readEnglishItemSource(fixture.db, LISTENING)).toMatchObject({
      state: "skipped",
    });
  });

  it("만든 조건이 옛 꼴이어도 문항은 읽는다", async () => {
    await fixture.putQuestionSet(questionSet({ id: READING.setId }));
    await fixture.pg.exec(
      `UPDATE english_question_set SET meta = '{"옛칸": 1}'`,
    );
    expect(await run(READING)).toMatchObject({ added: 1 });
  });

  it("목록은 실제 기출이 앞이고, 원본이 사라진 줄의 세트도 든다", async () => {
    const [low, original] = [
      practiceSet("low", 100),
      practiceSet("original", 200),
    ];
    await fixture.putPracticeSet(low);
    await fixture.putPracticeSet(original);
    expect(await listEnglishItemSets(fixture.db, "practice_set")).toEqual([
      original.setId,
      low.setId,
    ]);
    await fixture.putQuestionSet(questionSet({ id: READING.setId }));
    await run(READING);
    await fixture.pg.exec(`DELETE FROM english_question_set`);
    expect(await listEnglishItemSets(fixture.db, "question_set")).toEqual([
      READING.setId,
    ]);
    await run(READING);
    expect(await listEnglishItemSets(fixture.db, "question_set")).toEqual([]);
  });

  it("시험 하나의 세트와, 시험째 지워져 표에만 남은 세트를 찾는다", async () => {
    const examId = await fixture.putQuestionSet(
      questionSet({ id: READING.setId }),
    );
    await fixture.putQuestionSet(questionSet({ id: uuid(4) }));
    await run(READING);
    const find = () => listExamItemSets(fixture.db, examId, TEACHER);
    expect(await find()).toEqual([READING.setId]);
    await fixture.pg.query(`DELETE FROM english_exam WHERE id = $1`, [examId]);
    expect(await find()).toEqual([READING.setId]);
    expect(await listExamItemSets(fixture.db, examId, uuid(812))).toEqual([]);
  });
});
