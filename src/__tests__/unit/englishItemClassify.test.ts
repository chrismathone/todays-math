// @vitest-environment node
/** 읽어야 아는 칸 — 목록에 없는 값은 비우고, 글이 바뀌면 다시 묻고, 글 하나에 세 번까지만 산다. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildEnglishItemClassifyPrompt,
  classifyEnglishItemSet,
  readEnglishItemClassifications,
} from "@/lib/english/items/classify";
import { questionItemDrafts } from "@/lib/english/items/draft";
import { refreshEnglishItems } from "@/lib/english/items/sources";
import { editEnglishItem } from "@/lib/english/items/store";
import {
  classifyingModel,
  englishItemPglite,
  listeningDocument,
  practiceSet,
  question,
  questionSet,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

type Sent = {
  grade: string;
  materials: {
    id: number;
    text: string;
    questions: { id: number; type: string; options: string[] }[];
  }[];
};
const answering = () => vi.fn(classifyingModel());

describe("답 읽기", () => {
  const text = (over: object = {}) => ({
    type: "detail" as const,
    text: {
      material: "M: Are you ready for the picnic?",
      question: "발문",
      options: ["가", "나"],
      answer: "1",
      ...over,
    },
  });
  const read = (material: object, item: object = {}) =>
    readEnglishItemClassifications(
      "listening",
      [text()],
      JSON.stringify({
        materials: [{ id: 1, ...material, questions: [{ id: 1, ...item }] }],
      }),
    )[0];

  it("목록에 없는 값 · 꼴이 틀린 값은 비우고 나머지는 살린다", () => {
    expect(
      read(
        {
          theme: "sports",
          topics: "소풍",
          keywords: ["Picnic", "camping", 3],
          grammar: ["modal", "모름", "modal"],
          format: "phone",
          register: null,
          situation: "",
          relationship: "친구",
          changesMind: "아니요",
          functions: ["부탁하기"],
        },
        { explicitness: "hidden", calculationSteps: -1 },
      ),
    ).toEqual({
      skill: "listening",
      theme: null,
      topics: [],
      // 글에 없는 핵심어는 버린다
      keywords: ["Picnic"],
      grammar: ["modal"],
      format: "phone",
      register: null,
      situation: null,
      relationship: "친구",
      changesMind: null,
      functions: ["부탁하기"],
      explicitness: null,
      calculationSteps: null,
    });
  });

  it("같은 글의 문항은 한 자료로 묻고, 답은 번호로 맞댄다", () => {
    const items = [
      text(),
      text({ material: "W: It is raining." }),
      text({ question: "다른 발문" }),
    ];
    const sent = JSON.parse(
      buildEnglishItemClassifyPrompt("listening", "중2", items).prompt,
    ) as Sent;
    expect(
      sent.materials.map((m) => [m.id, m.questions.map((q) => q.id)]),
    ).toEqual([
      [1, [1, 3]],
      [2, [2]],
    ]);
    const answers = readEnglishItemClassifications(
      "listening",
      items,
      JSON.stringify({
        materials: [
          { id: 2, theme: "nature", questions: [{ id: 2 }] },
          { id: 1, theme: "leisure", questions: [{ id: 3 }] },
        ],
      }),
    );
    expect(answers.map((answer) => answer?.theme ?? null)).toEqual([
      null,
      "nature",
      "leisure",
    ]);
  });

  it("묻는 문법 항목은 어법에만, 빈칸의 크기는 빈칸에만, 근거의 드러남은 뜻을 묻는 문항에만", () => {
    const { items } = questionItemDrafts(
      questionSet({
        id: uuid(3),
        questions: [
          question(),
          question({ type: "어법" }),
          question({ type: "빈칸 추론" }),
        ],
      }),
    );
    const answers = readEnglishItemClassifications(
      "reading",
      items,
      JSON.stringify({
        materials: [
          {
            id: 1,
            questions: [1, 2, 3].map((id) => ({
              id,
              explicitness: "explicit",
              grammarTargets: ["tense"],
              blankUnit: "phrase",
            })),
          },
        ],
      }),
    );
    expect(
      answers.map(
        (a) =>
          a?.skill === "reading" && [
            a.explicitness,
            a.grammarTargets,
            a.blankUnit,
          ],
      ),
    ).toEqual([
      ["explicit", [], null],
      [null, ["tense"], null],
      ["explicit", [], "phrase"],
    ]);
  });

  it("🔴 성취기준은 묻지 않는다", () => {
    for (const skill of ["listening", "reading"] as const)
      expect(
        JSON.stringify(buildEnglishItemClassifyPrompt(skill, "중2", [text()])),
      ).not.toMatch(/성취기준|standard/i);
  });
});

describe("표에 적기", () => {
  const LISTENING = { store: "listening_set", setId: uuid(1) } as const;
  const PRACTICE = { store: "practice_set", setId: uuid(100) } as const;
  let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
  beforeEach(async () => {
    fixture = await englishItemPglite();
  });
  const document = listeningDocument({ id: LISTENING.setId });
  const put = async (next = document) => {
    await fixture.putListeningSet(next);
    await refreshEnglishItems(fixture.db, LISTENING, { write: true });
  };
  const rows = async () =>
    (
      await fixture.pg.query<{
        code: string;
        state: string;
        tries: number;
        theme: string | null;
        metadata: { keywords: string[]; provenance: Record<string, string> };
      }>(
        `SELECT code, classify_state AS state, classify_tries AS tries, theme, metadata FROM english_item ORDER BY number`,
      )
    ).rows;
  const later = () =>
    fixture.pg.exec(
      `UPDATE english_item SET updated_at = now() - interval '6 minutes'`,
    );

  it("가른 값이 줄에 합쳐지고, 다시 부르지 않는다", async () => {
    await put();
    const call = answering();
    expect(await classifyEnglishItemSet(fixture.db, LISTENING, call)).toEqual({
      classified: 1,
      missed: 0,
      calls: 1,
    });
    expect(await rows()).toMatchObject([
      {
        state: "done",
        theme: "leisure",
        metadata: {
          keywords: ["picnic"],
          provenance: { theme: "ai", keywords: "ai" },
        },
      },
    ]);
    await later();
    expect(
      await classifyEnglishItemSet(fixture.db, LISTENING, call),
    ).toMatchObject({ calls: 0 });
    // 원본이 그대로면 채우기 도구가 다시 돌아도 분류가 남는다
    expect(
      await refreshEnglishItems(fixture.db, LISTENING, { write: true }),
    ).toMatchObject({ same: 1 });
  });

  it("🔴 교사가 고친 칸은 분류가 덮지 않는다", async () => {
    await put();
    const [{ code }] = await rows();
    await editEnglishItem(fixture.db, code, {
      theme: "food_shopping",
      keywords: [],
    });
    await classifyEnglishItemSet(fixture.db, LISTENING, answering());
    expect((await rows())[0]).toMatchObject({
      state: "done",
      theme: "food_shopping",
      metadata: {
        keywords: [],
        provenance: { theme: "teacher", keywords: "teacher", topics: "ai" },
      },
    });
  });

  it("🔴 글 하나에 세 번까지만 산다 — 그동안에도 잇달아 사지 않는다", async () => {
    await put();
    const call = vi.fn(async () => {
      throw new Error("끊김");
    });
    const run = () => classifyEnglishItemSet(fixture.db, LISTENING, call);
    await expect(run()).rejects.toThrow("끊김");
    // 방금 물은 것은 5분 동안 다시 묻지 않는다
    expect(await run()).toMatchObject({ calls: 0 });
    for (let n = 0; n < 2; n++) {
      await later();
      await expect(run()).rejects.toThrow("끊김");
    }
    expect((await rows())[0]).toMatchObject({ state: "failed", tries: 3 });
    await later();
    expect(await run()).toMatchObject({ calls: 0 });
    expect(call).toHaveBeenCalledTimes(3);
    // 글을 고치면 새로 센다
    const next = structuredClone(document);
    next.revision = 2;
    next.groups[0].transcript.lines![1].text = "Are you hungry now?";
    await put(next);
    expect((await rows())[0]).toMatchObject({ state: "waiting", tries: 0 });
  });

  it("부르는 동안 글이 바뀌었으면 적지 않는다", async () => {
    await put();
    const next = structuredClone(document);
    next.revision = 2;
    next.groups[0].transcript.lines![1].text = "Are you hungry now?";
    const answer = answering();
    const call = vi.fn(async (input: { system: string; prompt: string }) => {
      await put(next);
      return answer(input);
    });
    await classifyEnglishItemSet(fixture.db, LISTENING, call);
    expect((await rows())[0]).toMatchObject({ state: "waiting", theme: null });
  });

  it("답에서 빠진 문항은 다음에 다시 묻는다 · 한도를 지킨다", async () => {
    await fixture.putPracticeSet(practiceSet("mid", 100));
    await refreshEnglishItems(fixture.db, PRACTICE, { write: true });
    const partial = vi.fn(async (input: { system: string; prompt: string }) => {
      const answer = JSON.parse(await answering()(input)) as {
        materials: { questions: unknown[] }[];
      };
      answer.materials[0].questions.shift();
      return JSON.stringify(answer);
    });
    expect(
      await classifyEnglishItemSet(fixture.db, PRACTICE, partial, { limit: 2 }),
    ).toEqual({ classified: 1, missed: 1, calls: 1 });
    expect((await rows()).map((row) => row.state)).toEqual([
      "waiting",
      "done",
      "waiting",
    ]);
    await later();
    expect(
      await classifyEnglishItemSet(fixture.db, PRACTICE, answering()),
    ).toMatchObject({ classified: 2 });
  });

  it("고치는 중인 듣기 대본은 «끝난 것만»에서 빠진다", async () => {
    const draft = structuredClone(document);
    draft.groups[0].audio = null;
    await put(draft);
    const call = answering();
    const finished = { finishedOnly: true };
    await classifyEnglishItemSet(fixture.db, LISTENING, call, finished);
    expect(call).not.toHaveBeenCalled();
    await put();
    await classifyEnglishItemSet(fixture.db, LISTENING, call, finished);
    expect(call).toHaveBeenCalledTimes(1);
    // 지문은 저장이 곧 끝이다
    const reading = { store: "question_set", setId: uuid(3) } as const;
    await fixture.putQuestionSet(questionSet({ id: reading.setId }));
    await refreshEnglishItems(fixture.db, reading, { write: true });
    await classifyEnglishItemSet(fixture.db, reading, call, finished);
    expect(call).toHaveBeenCalledTimes(2);
  });
});
