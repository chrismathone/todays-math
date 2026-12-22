// @vitest-environment node
/**
 * 직접 만든 듣기를 연습 세트처럼 읽는 길 — 자료 저장 · 음성 · 검수 · 발행은 운영 서비스 그대로(PGlite), 과제 줄은 연습 저장소로 넣는다.
 *
 * 🔴 지키는 것: 목록 · 본문 · 음원 주소(그림도) 셋 다 — 만든 선생님과 그 지점 관리자, 그리고 그 과제를 받은 학생에게만 있다.
 * 다른 지점 · 같은 지점의 다른 선생님 · 배정 안 된 학생에게는 «없는 것»(404)이다.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { EnglishListeningPublication } from "@/contracts/englishListening.contract";
import {
  LISTENING_D166_PROVIDER,
  LISTENING_SOURCE_APPROVAL_D166,
} from "@/contracts/englishListeningSource.contract";
import {
  LISTENING_AI_BASIS,
  LISTENING_AI_RIGHTS,
} from "@/contracts/englishListeningGenerate.contract";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import {
  ownListeningSetSchema,
  ownListeningSetSummarySchema,
  type OwnListeningSet,
  type OwnListeningSetSummary,
} from "@/contracts/listeningPracticeOwn.contract";
import type { ListeningPracticeHomeworkSettings } from "@/contracts/listeningPracticeHttp.contract";
import { createGroupSpeech } from "@/lib/english/listening/generate/speechService";
import { listeningGroupFromItem } from "@/lib/english/listening/generate/toGroup";
import { createListeningMediaService } from "@/lib/english/listening/media/service";
import { PrismaListeningMediaStore } from "@/lib/english/listening/media/prismaStore";
import {
  createPracticeMedia,
  type PracticeAudioGrant,
} from "@/lib/english/listening/practice/media";
import {
  handlePracticeMediaHttp,
  handlePracticePreviewHttp,
} from "@/lib/english/listening/practice/mediaHttp";
import {
  practiceMediaPaths,
  practicePreviewPaths,
} from "@/lib/english/listening/practice/mediaPaths";
import {
  createOwnPracticeSets,
  ownCarrierScope,
} from "@/lib/english/listening/practice/ownSets";
import {
  insertHomework,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import { listeningContentHash } from "@/lib/english/listening/publication";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { studentSession } from "../helpers/listeningPracticeFixture";
import {
  edit,
  fakeVoice,
  listeningRuntimePglite,
  newItem,
} from "../helpers/listeningRuntimePglite";

vi.mock("server-only", () => ({}));

const BRANCH = randomUUID();
const OTHER_BRANCH = randomUUID();
const people = {
  만든선생님: { id: randomUUID(), branchId: BRANCH },
  같은지점관리자: { id: randomUUID(), branchId: BRANCH, isAdmin: true },
  서비스관리자: { id: randomUUID(), branchId: null, isSuperAdmin: true },
  같은지점선생님: { id: randomUUID(), branchId: BRANCH },
  다른지점선생님: { id: randomUUID(), branchId: OTHER_BRANCH },
  다른지점관리자: { id: randomUUID(), branchId: OTHER_BRANCH, isAdmin: true },
};
type Person = keyof typeof people;
const SEES: Person[] = ["만든선생님", "같은지점관리자", "서비스관리자"];
const DENIED: Person[] = ["같은지점선생님", "다른지점선생님", "다른지점관리자"];
const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const listening = listeningRuntimePglite(Object.values(people));
const { pg, runtime } = listening;
const owner = { kind: "teacher", userId: people.만든선생님.id } as const;
const sql = bindPrismaPglite(pg, { int8AsBigInt: true });
const db: PracticeDatabase = {
  ...sql,
  transaction: (run) => pg.transaction((tx) => run(bindPrismaPglite(tx))),
};
const TODAY = "2026-12-23";
let clock = `${TODAY}T03:00:00.000Z`;
let nationalOpen = false;
const own = createOwnPracticeSets(db, { nationalOpen: () => nationalOpen });
const audio = createListeningMediaService<PracticeAudioGrant>({
  store: new PrismaListeningMediaStore(listening.db),
  authorize: async (grant, target) =>
    target.action === "playback" &&
    target.setId === grant.carrierSetId &&
    target.assetId === grant.assetId,
  resolveScope: (_grant, setId) => ownCarrierScope(db, setId),
});
const practice = createPracticeMedia({
  db,
  student: async ({ studentId }) => ({ studentId }),
  teacher: async (userId) => ({
    viewer: Object.values(people).find(({ id }) => id === userId)!,
  }),
  // 전국 세트는 하나도 없다
  current: async () => null,
  version: async () => null,
  list: async () => [],
  serveAudio: null,
  readImage: async () => null,
  own: {
    ...own,
    serveAudio: (grant, request, signal) =>
      audio.serve(
        grant,
        {
          setId: grant.carrierSetId,
          assetId: grant.assetId,
          method: request.method,
          range: request.range,
        },
        { signal },
      ),
  },
  now: () => new Date(clock),
});

const get = (url: string, headers?: HeadersInit) =>
  new Request(`https://example.test${url}`, { headers });
const rest = (url: string, base: string) =>
  new URL(url, "https://example.test").pathname
    .slice(base.length)
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
/** 운영 라우트와 같은 길로 — 주소를 나눠 판정까지 */
const asTeacher = (who: Person, url: string, headers?: HeadersInit) =>
  handlePracticePreviewHttp(
    get(url, headers),
    rest(url, "/api/english/listening/practice/preview"),
    people[who].id,
    { media: practice, enabled: () => true },
  );
const asStudent = (studentId: string, url: string, headers?: HeadersInit) =>
  handlePracticeMediaHttp(
    get(url, headers),
    rest(url, "/api/english/learn/listening/practice/media"),
    studentSession(studentId),
    { media: practice, enabled: () => true },
  );
const list = async (who: Person): Promise<OwnListeningSetSummary[]> =>
  (await (await asTeacher(who, practicePreviewPaths.ownSets())).json()).sets;
const body = async (setId: string): Promise<OwnListeningSet> =>
  (
    await (
      await asTeacher("만든선생님", practicePreviewPaths.ownSet(setId))
    ).json()
  ).set;

async function publish(saved: ListeningSetDetail) {
  let set = saved;
  for (const { id } of set.document.groups)
    for (const kind of ["content", "audio", "alignment"] as const)
      set = await runtime.reviewSet(owner, set.id, {
        expectedRevision: set.revision,
        kind,
        groupId: id,
      });
  return (
    await runtime.publishSet(owner, set.id, { expectedRevision: set.revision })
  ).id;
}
/** 만들기 → 권리 확인 → 묶음 저장 → 음성 */
async function made(title: string, tags: string[], level = "고1") {
  let set = await runtime.createSet(owner, {
    title,
    level,
    rights: LISTENING_AI_RIGHTS,
    basis: LISTENING_AI_BASIS,
  });
  set = await runtime.reviewSet(owner, set.id, {
    expectedRevision: set.revision,
    kind: "rights",
    basis: LISTENING_AI_BASIS,
  });
  set = await runtime.updateSet(owner, set.id, {
    ...edit(set),
    groups: tags.map((tag) =>
      listeningGroupFromItem(newItem(tag), {
        level,
        model: "시험 모델",
        announce: true,
      }),
    ),
  });
  return speak(set);
}
async function speak(saved: ListeningSetDetail) {
  let set = saved;
  for (const { id } of set.document.groups) {
    await createGroupSpeech(
      { runtime, media: listening.media, vendor: fakeVoice(), retryDelayMs: 0 },
      owner,
      {
        setId: set.id,
        groupId: id,
        expectedRevision: set.revision,
        grade: "고1",
        difficulty: "mid",
      },
      new AbortController().signal,
    );
    set = await runtime.setDetail(owner, set.id);
  }
  return set;
}

const settings = (
  startDate: string,
  endDate: string,
): ListeningPracticeHomeworkSettings => ({
  start: { mode: "round", grade: "high1", year: 2026, round: 1 },
  kind: "original",
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  itemsPerDay: 1,
  startDate,
  endDate,
  dictationScope: "wrongOnly",
  dictationForm: "basic",
  passMark: 70,
  retryBelowPass: true,
  afterRounds: "stop",
});
/** 과제 한 벌 — 과제 만들기에 잇기 전이라 저장소에 바로 넣는다 */
async function assign(
  set: OwnListeningSet,
  startDate = TODAY,
  endDate = TODAY,
) {
  const studentId = randomUUID();
  await pg.query("INSERT INTO student(id) VALUES ($1)", [studentId]);
  const id = randomUUID();
  await insertHomework(db, {
    id,
    ownerId: owner.userId,
    branchId: BRANCH,
    requestId: randomUUID(),
    requestDigest: "0".repeat(64),
    settings: settings(startDate, endDate),
    steps: null,
    pickedItems: null,
    sequence: set.items.map(({ itemId }) => ({ setId: set.setId, itemId })),
    now: clock,
    targets: [{ studentId, classId: null }],
  });
  return { id, studentId };
}

/** AI 로 만든 듣기 — 묶음 둘 */
let ai: OwnListeningSet;
let aiSetId: string;
/** 문장이 없는 직접 녹음 — 한 음원에 문항 둘(뒤 문항은 구간과 그림이 있다) */
let recorded: OwnListeningSet;

beforeAll(async () => {
  await listening.setup();
  await pg.exec("CREATE TABLE branch(id uuid PRIMARY KEY);");
  await pg.query("INSERT INTO branch VALUES ($1),($2)", [BRANCH, OTHER_BRANCH]);
  await pg.exec(
    readFileSync("prisma/drafts/listening-practice-tables.sql", "utf8"),
  );
  const set = await made("소풍 준비", ["picnic", "concert"]);
  aiSetId = set.id;
  ai = await body(await publish(set));

  const voice = await made("직접 녹음", ["game"], "성인");
  const change = edit(voice);
  const [group] = change.groups;
  delete group.transcript.lines;
  const [question] = group.questions;
  delete question.evidenceLineIds;
  const choices = question.choices.map(({ text }) => ({
    id: randomUUID() as string,
    text,
  }));
  group.questions.push({
    ...question,
    id: randomUUID(),
    instruction: "표를 보고 답하시오.",
    choices,
    answerChoiceId: choices[4].id,
    audioRange: { startMs: 500, endMs: 4000 },
    image: {
      dataUrl: `data:image/png;base64,${PNG}`,
      width: 1,
      height: 1,
      role: "visual",
    },
  });
  recorded = await body(
    await publish(await runtime.updateSet(owner, voice.id, change)),
  );
}, 60_000);
afterAll(() => pg.close());
beforeEach(() => {
  clock = `${TODAY}T03:00:00.000Z`;
  nationalOpen = false;
});

describe("발행본을 연습 세트로 읽는다", () => {
  it("묶음의 문항을 차례대로 세우고, 문장과 문항 음원을 잇는다", async () => {
    expect(ownListeningSetSchema.parse(ai)).toMatchObject({
      origin: "own",
      title: "소풍 준비",
      grade: "high1",
    });
    expect(
      ai.items.map(({ number, type, answer }) => [number, type, answer]),
    ).toEqual([
      [1, "detail", 2],
      [2, "detail", 2],
    ]);
    const [first, second] = ai.items;
    expect(first.audio.assetId).not.toBe(second.audio.assetId);
    expect(first.audio.startMs).toBe(0);
    // 발문을 읽는 한국어 안내는 다시 듣기 · 받아쓰기의 문장이 아니다
    expect(
      first.sentences.map(({ index, speaker }) => [index, speaker]),
    ).toEqual([
      [0, "M"],
      [1, "W"],
      [2, "M"],
      [3, "W"],
      [4, "M"],
    ]);
    expect(first.sentences[0]).toMatchObject({
      en: "Are you ready for the picnic?",
      ko: "해석",
    });
    expect(first.sentences[0].startMs).toBeGreaterThan(1000);
  });

  it("문장 시각이 없는 직접 녹음은 문장을 지어내지 않고, 구간과 그림을 싣는다", async () => {
    expect(recorded.grade).toBeNull();
    const [whole, part] = recorded.items;
    expect(recorded.items.map(({ sentences }) => sentences)).toEqual([[], []]);
    expect(part.audio).toEqual({
      assetId: whole.audio.assetId,
      startMs: 500,
      endMs: 4000,
    });
    expect(part.stemKo).toBe(`표를 보고 답하시오.\n${whole.stemKo}`);
    expect(part.answer).toBe(5);
    const image = await asTeacher(
      "만든선생님",
      practicePreviewPaths.ownImage(recorded.setId, part.stemImage!.key),
    );
    expect(image.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await image.arrayBuffer()).toString("base64")).toBe(PNG);
  });

  it("목록은 자료마다 가장 새 발행본 하나이고, 본문과 같은 문항을 가리킨다", async () => {
    const again = await made("다시 발행", ["museum"]);
    const before = await publish(again);
    const changed = edit(await runtime.setDetail(owner, again.id));
    changed.title = "다시 발행 2";
    // 음원의 일부만 듣는 문항 — 그 구간에 온전히 든 문장만 다시 듣는다(차례는 0부터)
    const [group] = changed.groups;
    const lines = group.transcript.lines!.filter(
      ({ speaker }) => speaker !== "N",
    );
    group.questions[0].audioRange = {
      startMs: lines[1].time!.startMs,
      endMs: lines[3].time!.endMs - 1,
    };
    const after = await publish(
      await runtime.updateSet(owner, again.id, changed),
    );
    const sets = await list("만든선생님");
    sets.forEach((set) => ownListeningSetSummarySchema.parse(set));
    expect(sets.map(({ title }) => title)).toEqual([
      "다시 발행 2",
      "직접 녹음",
      "소풍 준비",
    ]);
    expect(sets[0].setId).toBe(after);
    const ranged = await body(after);
    expect(
      ranged.items[0].sentences.map(({ index, en }) => [index, en]),
    ).toEqual([
      [0, lines[1].text],
      [1, lines[2].text],
    ]);
    for (const full of [ai, recorded, ranged])
      expect(sets.find(({ setId }) => setId === full.setId)!.items).toEqual(
        full.items.map(({ itemId, number, type, sentences }) => ({
          itemId,
          number,
          type,
          sentences: sentences.length,
        })),
      );
    // 문항 번호는 발행본마다 다르다 — 연습 기록은 문항 번호를 세트를 넘어 열쇠로 쓴다
    const old = await body(before);
    expect(old.title).toBe("다시 발행");
    expect(old.items[0].itemId).not.toBe(sets[0].items[0].itemId);
  });

  it("지운 자료 · 거둔 발행본 · 이용 허락을 거둔 자료는 없는 것이다", async () => {
    const set = await made("거둘 자료", ["library"]);
    const setId = await publish(set);
    const { studentId } = await assign(await body(setId));
    const { assetId } = (await body(setId)).items[0].audio;
    const seen = async () => [
      (await list("만든선생님")).some((one) => one.setId === setId),
      (await asTeacher("만든선생님", practicePreviewPaths.ownSet(setId)))
        .status,
      (await asStudent(studentId, practiceMediaPaths.setAudio(setId, assetId)))
        .status,
    ];
    expect(await seen()).toEqual([true, 200, 200]);
    for (const [close, open] of [
      [
        `UPDATE english_listening_set SET deleted_at = now() WHERE id = '${set.id}'`,
        `UPDATE english_listening_set SET deleted_at = NULL WHERE id = '${set.id}'`,
      ],
      [
        `UPDATE english_listening_set SET document = jsonb_set(document, '{rights,rightsStatus}', '"denied"') WHERE id = '${set.id}'`,
        `UPDATE english_listening_set SET document = jsonb_set(document, '{rights,rightsStatus}', '"approved"') WHERE id = '${set.id}'`,
      ],
      [
        `UPDATE english_listening_publication SET withdrawn_at = now() WHERE id = '${setId}'`,
        `UPDATE english_listening_publication SET withdrawn_at = NULL WHERE id = '${setId}'`,
      ],
    ]) {
      await pg.exec(close);
      expect(await seen(), close).toEqual([false, 404, 404]);
      await pg.exec(open);
      expect(await seen(), open).toEqual([true, 200, 200]);
    }
  });
});

describe("누가 볼 수 있나 — 목록 · 본문 · 음원 · 그림", () => {
  const paths = () => ({
    본문: practicePreviewPaths.ownSet(recorded.setId),
    음원: practicePreviewPaths.ownAudio(
      recorded.setId,
      recorded.items[0].audio.assetId,
    ),
    그림: practicePreviewPaths.ownImage(
      recorded.setId,
      recorded.items[1].stemImage!.key,
    ),
  });

  it.each(SEES)("%s 에게는 있다", async (who) => {
    expect((await list(who)).map(({ setId }) => setId)).toContain(
      recorded.setId,
    );
    for (const [name, url] of Object.entries(paths()))
      expect((await asTeacher(who, url)).status, name).toBe(200);
  });

  it.each(DENIED)("%s 에게는 없는 것이다", async (who) => {
    expect(await list(who)).toEqual([]);
    for (const [name, url] of Object.entries(paths()))
      expect((await asTeacher(who, url)).status, name).toBe(404);
  });

  it("지점을 옮긴 선생님에게 앞 지점의 자료는 없는 것이다", async () => {
    const maker = people.만든선생님;
    maker.branchId = OTHER_BRANCH;
    try {
      expect(await list("만든선생님")).toEqual([]);
      for (const url of Object.values(paths()))
        expect((await asTeacher("만든선생님", url)).status).toBe(404);
    } finally {
      maker.branchId = BRANCH;
    }
  });

  it("전국 세트의 목록 · 본문 길로는 아무에게도 나오지 않는다", async () => {
    const all = await asTeacher("만든선생님", practicePreviewPaths.sets());
    expect(await all.json()).toEqual({ sets: [] });
    for (const url of [
      practicePreviewPaths.set(ai.setId),
      practicePreviewPaths.audio(ai.setId, ai.items[0].audio.assetId),
    ])
      expect((await asTeacher("만든선생님", url)).status).toBe(404);
  });

  it("세트에 없는 음원 · 다른 세트의 음원은 내주지 않는다", async () => {
    for (const assetId of [randomUUID(), ai.items[0].audio.assetId])
      expect(
        (
          await asTeacher(
            "만든선생님",
            practicePreviewPaths.ownAudio(recorded.setId, assetId),
          )
        ).status,
      ).toBe(404);
  });

  it("등록해 둔 전국 원본은 서버 스위치가 켜져 있을 때만, 승인 기록이 없는 외부 원본은 언제나 없다", async () => {
    const setId = await publish(await made("전국 원본", ["market"]));
    const national = {
      assessmentKind: "national_listening" as const,
      provider: LISTENING_D166_PROVIDER,
      year: 2026,
      round: 1,
    };
    /** 발행본은 고칠 수 없는 표라 시험에서만 방아쇠를 끄고 표지를 심는다(지문도 다시 맞춘다) */
    const copy = async (metadata: object) => {
      const { rows } = await pg.query<{
        snapshot: EnglishListeningPublication;
      }>("SELECT snapshot FROM english_listening_publication WHERE id = $1", [
        setId,
      ]);
      const { snapshot } = rows[0];
      const [group] = snapshot.document.groups;
      Object.assign(group.questions[0].metadata!, metadata);
      snapshot.contentHash = listeningContentHash(snapshot.document);
      for (const review of Object.values(group.reviews))
        review!.contentHash = snapshot.contentHash;
      await pg.exec(
        "ALTER TABLE english_listening_publication DISABLE TRIGGER ALL",
      );
      await pg.query(
        "UPDATE english_listening_publication SET snapshot = $1 WHERE id = $2",
        [snapshot, setId],
      );
      await pg.exec(
        "ALTER TABLE english_listening_publication ENABLE TRIGGER ALL",
      );
    };
    const seen = async () => [
      (await list("만든선생님")).some((one) => one.setId === setId),
      (await asTeacher("만든선생님", practicePreviewPaths.ownSet(setId)))
        .status,
    ];
    await copy(national);
    nationalOpen = true;
    expect(await seen()).toEqual([false, 404]);
    await copy({ ...national, approval: LISTENING_SOURCE_APPROVAL_D166 });
    expect(await seen()).toEqual([true, 200]);
    nationalOpen = false;
    expect(await seen()).toEqual([false, 404]);
  });
});

describe("학생은 배정된 과제의 것만", () => {
  const audioOf = (set: OwnListeningSet, at = 0) =>
    practiceMediaPaths.setAudio(set.setId, set.items[at].audio.assetId);
  const imageOf = (version = 1) =>
    practiceMediaPaths.image(
      recorded.setId,
      version,
      recorded.items[1].stemImage!.key,
    );

  it("과제를 받은 학생에게는 전국 세트와 같은 주소로 음원과 그림이 나온다", async () => {
    const { studentId } = await assign(recorded);
    const full = await asStudent(studentId, audioOf(recorded));
    expect(full.status).toBe(200);
    expect(full.headers.get("content-type")).toBe("audio/wav");
    const size = (await full.arrayBuffer()).byteLength;
    const part = await asStudent(studentId, audioOf(recorded), {
      range: "bytes=0-99",
    });
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(`bytes 0-99/${size}`);
    expect((await asStudent(studentId, imageOf())).status).toBe(200);
    expect((await asStudent(studentId, imageOf(2))).status).toBe(404);
  });

  it("배정 안 된 학생 · 다른 자료를 받은 학생에게는 없는 것이다", async () => {
    const other = await assign(ai);
    for (const studentId of [randomUUID(), other.studentId]) {
      expect((await asStudent(studentId, audioOf(recorded))).status).toBe(404);
      expect((await asStudent(studentId, imageOf())).status).toBe(404);
    }
    expect((await asStudent(other.studentId, audioOf(ai))).status).toBe(200);
  });

  it("그날 몫이 되기 전에는 닫혀 있고, 늦은 과제를 받는 7일까지 열려 있다", async () => {
    // 하루 한 문항 · 한 자료의 문항 둘 → 12-23, 12-24 이틀
    const { studentId } = await assign(ai, TODAY, "2026-12-31");
    const at = async (date: string) => {
      clock = `${date}T03:00:00.000Z`;
      return (await asStudent(studentId, audioOf(ai))).status;
    };
    expect(await at("2026-12-22")).toBe(404);
    expect(await at("2026-12-23")).toBe(200);
    expect(await at("2026-12-31")).toBe(200);
    expect(await at("2027-01-01")).toBe(404);
  });

  it("취소하거나 대상에서 뺀 과제는 닫힌다. 이미 연 문항이 있으면 취소해도 이어서 듣는다", async () => {
    const cancelled = await assign(ai);
    const opened = await assign(ai);
    const revoked = await assign(ai);
    for (const { id, studentId } of [opened, revoked])
      await pg.query(
        `INSERT INTO english_listening_practice_run
           (id, student_id, owner_id, branch_id, homework_id, homework_date, set_id, set_version, item_id, state, phase, started_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,1,$8,'{"phase":"listen"}','listen',$9)`,
        [
          randomUUID(),
          studentId,
          owner.userId,
          BRANCH,
          id,
          TODAY,
          ai.setId,
          ai.items[0].itemId,
          clock,
        ],
      );
    await pg.query(
      "UPDATE english_listening_practice_homework SET cancelled_at = $1 WHERE id = ANY($2::uuid[])",
      [clock, [cancelled.id, opened.id]],
    );
    await pg.query(
      "UPDATE english_listening_practice_homework_target SET revoked_at = $1 WHERE homework_id = $2",
      [clock, revoked.id],
    );
    const status = async ({ studentId }: { studentId: string }) =>
      (await asStudent(studentId, audioOf(ai))).status;
    expect(await status(cancelled)).toBe(404);
    expect(await status(opened)).toBe(200);
    expect(await status(revoked)).toBe(404);
  });

  it("발행한 뒤 자료를 고쳐도 과제의 음원은 발행한 때의 것이다", async () => {
    const { studentId } = await assign(ai);
    const before = await (
      await asStudent(studentId, audioOf(ai))
    ).arrayBuffer();
    const change = edit(await runtime.setDetail(owner, aiSetId));
    change.basis = "직접 녹음";
    change.groups.pop();
    change.groups[0].transcript.lines![1].text = "Are you ready for the exam?";
    const edited = await runtime.updateSet(owner, aiSetId, change);
    const after = await asStudent(studentId, audioOf(ai));
    expect(after.status).toBe(200);
    expect(Buffer.from(await after.arrayBuffer())).toEqual(Buffer.from(before));
    // 아직 발행하지 않은 새 음원은 이 발행본의 것이 아니다
    const now = await speak(
      await runtime.reviewSet(owner, aiSetId, {
        expectedRevision: edited.revision,
        kind: "rights",
        basis: change.basis,
      }),
    );
    const { assetId } = now.document.groups[0].audio!;
    expect(assetId).not.toBe(ai.items[0].audio.assetId);
    expect(
      (
        await asStudent(
          studentId,
          practiceMediaPaths.setAudio(ai.setId, assetId),
        )
      ).status,
    ).toBe(404);
  });
});
