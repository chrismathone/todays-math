// @vitest-environment node
/**
 * AI 듣기 음성 — 저장까지 끝에서 끝까지. 운영 마이그레이션을 PGlite 에 세우고 운영과 같은 저장 서비스 · 음원 저장소 · 권한으로 돈다.
 * 목소리만 가짜다(유료 API 를 부르지 않는다): 글자 수만큼 길고 화자마다 높이가 다른 소리를 준다.
 */
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import type { Prisma, PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  englishListeningDocumentSchema,
  type ListeningSpeechPace,
} from "@/contracts/englishListening.contract";
import {
  LISTENING_AI_BASIS,
  LISTENING_AI_RIGHTS,
  LISTENING_SPEECH_MAX_CHARS,
  listeningSpeechResponseSchema,
  type ListeningScriptItem,
} from "@/contracts/englishListeningGenerate.contract";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import { msToSamples, pcmFromWav } from "@/lib/english/listening/generate/pcm";
import { createGroupSpeech } from "@/lib/english/listening/generate/speechService";
import {
  listeningGroupFromItem,
  newListeningLine,
} from "@/lib/english/listening/generate/toGroup";
import {
  ListeningVoiceError,
  type ListeningSpeechRequest as VoiceRequest,
  type ListeningVoiceVendor,
} from "@/lib/english/listening/generate/voices/types";
import { PrismaListeningMediaStore } from "@/lib/english/listening/media/prismaStore";
import { createListeningMediaService } from "@/lib/english/listening/media/service";
import {
  ListeningRuntimeError,
  type ListeningActor,
} from "@/lib/english/listening/runtime/database";
import { createListeningMediaAccess } from "@/lib/english/listening/runtime/mediaAccess";
import { createListeningRuntime } from "@/lib/english/listening/runtime/service";

vi.mock("server-only", () => ({}));

const OWNER = randomUUID();
const STRANGER = randomUUID();
const BRANCH = randomUUID();
const OTHER_BRANCH = randomUUID();
const owner: ListeningActor = { kind: "teacher", userId: OWNER };
const stranger: ListeningActor = { kind: "teacher", userId: STRANGER };

const pg = new PGlite();
/** Prisma 의 원시 질의 몫만 PGlite 로 — 한 번에 하나씩 도는 연결이라 거래도 차례대로다. */
const raw = (
  query: TemplateStringsArray | Prisma.Sql,
  values: unknown[],
): [string, unknown[]] =>
  "raw" in query
    ? [query.reduce((sql, part, i) => `${sql}$${i}${part}`), values]
    : [query.text, query.values];
const client = {
  $queryRaw: async (query: TemplateStringsArray, ...values: unknown[]) =>
    (await pg.query(...raw(query, values))).rows,
  $executeRaw: async (query: TemplateStringsArray, ...values: unknown[]) =>
    (await pg.query(...raw(query, values))).affectedRows ?? 0,
  $executeRawUnsafe: (sql: string) => pg.exec(sql),
  user: {
    findUnique: async ({ where: { id } }: { where: { id: string } }) => {
      const branchId = { [OWNER]: BRANCH, [STRANGER]: OTHER_BRANCH }[id];
      return branchId
        ? {
            id,
            branchId,
            branch: {
              disabledMenus: [],
              ownerDisabledMenus: [],
              menuRevision: 1,
            },
            disabledMenus: [],
            approvalStatus: "approved",
            isAdmin: false,
            isSuperAdmin: false,
          }
        : null;
    },
  },
  class: { findMany: async () => [] },
};
let queue: Promise<unknown> = Promise.resolve();
const db = {
  ...client,
  $transaction: (run: (tx: unknown) => Promise<unknown>) => {
    const next = queue.then(async () => {
      await pg.exec("BEGIN");
      try {
        const value = await run(client);
        await pg.exec("COMMIT");
        return value;
      } catch (cause) {
        await pg.exec("ROLLBACK");
        throw cause;
      }
    });
    queue = next.catch(() => {});
    return next;
  },
} as unknown as PrismaClient;
const runtime = createListeningRuntime(db);
const media = createListeningMediaService({
  store: new PrismaListeningMediaStore(db),
  ...createListeningMediaAccess(db),
  limits: { chunkBytes: 1024 * 1024, maxTotalBytes: 50 * 1024 * 1024 },
});

/** 글자마다 60ms 인 소리. 부른 글을 적어 둔다. */
function fakeVoice(
  answer?: (request: VoiceRequest, call: number) => unknown,
): ListeningVoiceVendor & { said: string[] } {
  const said: string[] = [];
  const pitch = { M: 110, W: 210, B: 150, G: 250, N: 180 };
  return {
    said,
    id: "elevenlabs",
    model: "가짜 목소리",
    voices: { M: "m", W: "w", B: "b", G: "g", N: "n" },
    wpm: { normal: 200, slow: 165 },
    concurrency: 2,
    estimateUsd: () => 0,
    synthesize: async (request) => {
      said.push(request.text);
      const extra = answer?.(request, said.length);
      const pcm = Int16Array.from(
        { length: msToSamples(request.text.length * 60) },
        (_, i) =>
          6000 * Math.sin((2 * Math.PI * pitch[request.speaker] * i) / 24_000),
      );
      return { pcm, usd: 0.001, ...(extra as object) };
    },
  };
}
const line = (speaker: "M" | "W", text: string) => ({
  id: randomUUID(),
  speaker,
  text,
  translation: "해석",
});
const newItem = (tag: string): ListeningScriptItem => {
  const lines = [
    line("M", `Are you ready for the ${tag}?`),
    line("W", "Almost, but I need a blanket."),
    line("M", "Can you bring some juice?"),
    line("W", "Sure, I will buy two bottles."),
    line("M", "Great, see you at the gate."),
  ];
  return {
    type: "detail",
    prompt: "대화를 듣고, 여자가 가져올 물건을 고르시오.",
    lines,
    choices: ["담요", "주스", "빵", "카메라", "모자"],
    answer: 2,
    explanation: "여자는 주스를 사 오겠다고 했습니다.",
    evidenceLineIds: [lines[2].id, lines[3].id],
  };
};
const edit = (set: ListeningSetDetail) => ({
  expectedRevision: set.revision,
  title: set.document.title,
  level: set.document.level,
  examId: set.document.examId,
  rights: set.document.rights,
  basis: set.document.provenance.basis,
  groups: structuredClone(set.document.groups).map(
    ({ reviews: _reviews, ...group }) => group,
  ),
});
/** 화면이 할 일 그대로 — 자료 만들기 → 권리 확인 → 초안의 문항들을 묶음으로 저장 */
async function savedSet(
  tags = ["picnic"],
  {
    reviewed = true,
    announce = false,
    pace,
  }: {
    reviewed?: boolean;
    announce?: boolean;
    pace?: ListeningSpeechPace;
  } = {},
) {
  let set = await runtime.createSet(owner, {
    title: "AI 듣기",
    level: "고1",
    rights: LISTENING_AI_RIGHTS,
    basis: LISTENING_AI_BASIS,
  });
  if (reviewed)
    set = await runtime.reviewSet(owner, set.id, {
      expectedRevision: set.revision,
      kind: "rights",
      basis: LISTENING_AI_BASIS,
    });
  return runtime.updateSet(owner, set.id, {
    ...edit(set),
    groups: tags.map((tag) =>
      listeningGroupFromItem(newItem(tag), {
        level: "고1",
        model: "시험 모델",
        announce,
        pace,
      }),
    ),
  });
}
const speak = (
  set: ListeningSetDetail,
  vendor: ListeningVoiceVendor,
  {
    actor = owner,
    at = 0,
    signal = new AbortController().signal,
    difficulty = "mid" as ListeningSpeechPace["difficulty"],
  } = {},
) =>
  createGroupSpeech(
    { runtime, media, vendor, retryDelayMs: 0 },
    actor,
    {
      setId: set.id,
      groupId: set.document.groups[at].id,
      expectedRevision: set.revision,
      grade: "고1",
      difficulty,
    },
    signal,
  );
const read = (id: string) => runtime.setDetail(owner, id);
async function audioOf(set: ListeningSetDetail, at = 0) {
  const response = await media.serve(
    { actor: owner },
    {
      setId: set.id,
      assetId: set.document.groups[at].audio!.assetId,
      method: "GET",
      range: null,
    },
  );
  return pcmFromWav(new Uint8Array(await response.arrayBuffer()));
}
const audits = async (id: string) =>
  (
    await pg.query<{ payload: { chars: number; lines: number } }>(
      "SELECT payload FROM english_listening_audit WHERE resource_id=$1 AND kind='speech_bought' ORDER BY created_at",
      [id],
    )
  ).rows.map(({ payload }) => payload);
const assetCount = async (id: string) =>
  (
    await pg.query(
      'SELECT 1 FROM english_listening_media_asset WHERE "setId"=$1',
      [id],
    )
  ).rows.length;

beforeAll(async () => {
  await pg.exec(
    'CREATE TABLE "user"(id uuid PRIMARY KEY); CREATE TABLE "class"(id uuid PRIMARY KEY); CREATE TABLE student(id uuid PRIMARY KEY);',
  );
  await pg.query('INSERT INTO "user"(id) VALUES ($1),($2)', [OWNER, STRANGER]);
  await pg.exec(
    readFileSync(
      "prisma/migrations/20261003120000_english_listening/migration.sql",
      "utf8",
    ),
  );
}, 60_000);
afterAll(() => pg.close());

describe("AI 듣기 음성", () => {
  it("저장된 문장을 읽어 음원 · 문장 시각 · 근거 시각을 매달고, 검수와 발행까지 간다", async () => {
    const set = await savedSet(["picnic"], { announce: true });
    const vendor = fakeVoice();
    const result = listeningSpeechResponseSchema.parse({
      data: await speak(set, vendor),
    }).data;
    expect(vendor.said).toHaveLength(6);
    expect(result).toMatchObject({ boughtLines: 6, reusedLines: 0 });
    const { group } = result;
    const lines = group.transcript.lines!;
    // 차례대로, 겹치지 않고, 음원 안에
    lines.forEach(({ time, clipKey }, i) => {
      expect(clipKey).toMatch(/^[a-f0-9]{64}$/);
      if (i) expect(time!.startMs).toBeGreaterThan(lines[i - 1].time!.endMs);
    });
    expect(lines.at(-1)!.time!.endMs).toBeLessThan(group.audio!.durationMs);
    // 안내 뒤 1초 · 화자가 바뀌면 0.45초
    expect(lines[1].time!.startMs - lines[0].time!.endMs).toBe(1000);
    expect(lines[2].time!.startMs - lines[1].time!.endMs).toBe(450);
    // 이어진 근거 두 문장은 한 구간
    expect(group.questions[0].evidence).toEqual([
      { startMs: lines[3].time!.startMs, endMs: lines[4].time!.endMs },
    ]);
    expect((await audits(set.id))[0]).toMatchObject({
      lines: 6,
      chars: result.boughtChars,
      vendor: "elevenlabs",
    });

    let saved = await read(set.id);
    expect(saved.revision).toBe(result.revision);
    expect((await audioOf(saved)).length).toBe(
      msToSamples(group.audio!.durationMs),
    );
    for (const kind of ["content", "audio", "alignment"] as const)
      saved = await runtime.reviewSet(owner, set.id, {
        expectedRevision: saved.revision,
        kind,
        groupId: group.id,
      });
    const publication = await runtime.publishSet(owner, set.id, {
      expectedRevision: saved.revision,
    });
    expect(publication.document.groups[0].transcript.lines).toHaveLength(6);
  });

  it("고친 문장만 다시 사고, 나머지는 앞 음원의 소리 그대로다", async () => {
    const set = await savedSet();
    await speak(set, fakeVoice());
    const first = await read(set.id);
    const before = await audioOf(first);
    const change = edit(first);
    const oldLines = first.document.groups[0].transcript.lines!;
    change.groups[0].transcript.lines = oldLines.map((one, i) =>
      i === 1 ? { ...one, text: "Almost, but I still need two hats." } : one,
    );
    const edited = await runtime.updateSet(owner, set.id, change);
    // 대본 글은 서버가 문장에서 다시 짓고, 음성이 옛것이라고 적는다
    expect(edited.document.groups[0].transcript.text).toContain("two hats");
    expect(edited.document.groups[0].transcript.linesStale).toBe(true);
    const vendor = fakeVoice();
    const result = await speak(edited, vendor);
    expect(vendor.said).toEqual(["Almost, but I still need two hats."]);
    expect(result).toMatchObject({ boughtLines: 1, reusedLines: 4 });
    expect(result.boughtChars).toBe(34);
    const saved = await read(set.id);
    const { transcript } = saved.document.groups[0];
    expect(transcript.linesStale).toBeUndefined();
    const after = await audioOf(saved);
    const cut = (pcm: Int16Array, time: { startMs: number; endMs: number }) =>
      Buffer.from(
        pcm.slice(msToSamples(time.startMs), msToSamples(time.endMs)).buffer,
      );
    for (const i of [0, 2, 3, 4])
      expect(
        cut(after, transcript.lines![i].time!).equals(
          cut(before, oldLines[i].time!),
        ),
      ).toBe(true);
  });

  it("음성을 만든 빠르기를 묶음에 적어, 다시 열어도 고친 문장만 산다", async () => {
    const set = await savedSet(["picnic"], {
      pace: { grade: "고1", difficulty: "high" },
    });
    // 음성을 만들기 전에는 만들 때 고른 난이도가 남는다
    expect(set.document.groups[0].transcript.speechPace).toEqual({
      grade: "고1",
      difficulty: "high",
    });
    // 실제로 만든 빠르기가 이긴다
    const made = await speak(set, fakeVoice(), { difficulty: "low" });
    const pace = { grade: "고1", difficulty: "low" };
    expect(made.group.transcript.speechPace).toEqual(pace);

    const change = edit(await read(set.id));
    const { transcript } = change.groups[0];
    transcript.lines = transcript.lines!.map((one, i) =>
      i === 1 ? { ...one, text: "Almost, but I still need two hats." } : one,
    );
    // 옛 화면이 칸을 빼고 보내거나 다른 값을 적어도 음원이 그대로면 서버의 값을 지킨다
    delete transcript.speechPace;
    let edited = await runtime.updateSet(owner, set.id, change);
    expect(edited.document.groups[0].transcript.speechPace).toEqual(pace);
    const other = edit(edited);
    other.groups[0].transcript.speechPace = {
      grade: "고1",
      difficulty: "high",
    };
    edited = await runtime.updateSet(owner, set.id, other);
    const saved = edited.document.groups[0].transcript.speechPace!;
    expect(saved).toEqual(pace);
    const vendor = fakeVoice();
    expect(await speak(edited, vendor, saved)).toMatchObject({
      boughtLines: 1,
      reusedLines: 4,
    });
    // 이 칸이 없던 때의 증상 — «중»으로 다시 만들면 전부 산다
    expect(
      await speak(await read(set.id), fakeVoice(), { difficulty: "mid" }),
    ).toMatchObject({ boughtLines: 5, reusedLines: 0 });
  });

  it("차례를 바꾸거나 지운 것은 사지 않고 다시 잇는다. 되돌리면 앞 음원을 그대로 쓴다", async () => {
    const set = await savedSet();
    await speak(set, fakeVoice());
    const first = await read(set.id);
    const removed = edit(first);
    removed.groups[0].transcript.lines!.splice(1, 1);
    const shorter = await runtime.updateSet(owner, set.id, removed);
    // 음원에는 아직 지운 문장이 있다 — 검수로 가지 못한다
    expect(shorter.document.groups[0].transcript.linesStale).toBe(true);
    await expect(
      runtime.reviewSet(owner, set.id, {
        expectedRevision: shorter.revision,
        kind: "content",
        groupId: shorter.document.groups[0].id,
      }),
    ).rejects.toThrow();
    const back = edit(shorter);
    back.groups[0].transcript.lines = first.document.groups[0].transcript.lines;
    const restored = await runtime.updateSet(owner, set.id, back);
    const silent = fakeVoice();
    const same = await speak(restored, silent);
    expect(silent.said).toEqual([]);
    expect(same.group.audio).toEqual(first.document.groups[0].audio);
    expect(await assetCount(set.id)).toBe(1);

    const again = edit(await read(set.id));
    again.groups[0].transcript.lines!.splice(1, 1);
    const rejoined = await speak(
      await runtime.updateSet(owner, set.id, again),
      silent,
    );
    expect(silent.said).toEqual([]);
    expect(rejoined).toMatchObject({ boughtLines: 0, reusedLines: 4 });
    expect(rejoined.group.audio!.durationMs).toBeLessThan(
      first.document.groups[0].audio!.durationMs,
    );
    expect(await audits(set.id)).toHaveLength(1);
  });

  it("문항마다 따로 만든다 — 다른 문항의 음원과 문장 시각은 그대로다", async () => {
    const set = await savedSet(["picnic", "concert"]);
    const one = await speak(set, fakeVoice());
    const two = await speak(await read(set.id), fakeVoice(), { at: 1 });
    const saved = await read(set.id);
    expect(saved.document.groups.map(({ audio }) => audio)).toEqual([
      one.group.audio,
      two.group.audio,
    ]);
    expect(saved.document.groups[0].transcript).toEqual(one.group.transcript);
  });

  it("남의 자료 · 권리 확인 전 · 옛 판은 사기 전에 돌려보낸다", async () => {
    const vendor = fakeVoice();
    const set = await savedSet();
    await expect(speak(set, vendor, { actor: stranger })).rejects.toMatchObject(
      { status: 404 },
    );
    await expect(
      speak({ ...set, revision: set.revision - 1 }, vendor),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      speak(await savedSet(["trip"], { reviewed: false }), vendor),
    ).rejects.toMatchObject({ status: 400 });
    expect(vendor.said).toEqual([]);
  });

  it("한 번에 살 글자 수를 넘으면 사지 않는다", async () => {
    const set = await savedSet();
    const long = edit(set);
    long.groups[0].transcript.lines = Array.from({ length: 6 }, (_, i) =>
      newListeningLine({
        speaker: "M",
        text: `${i} ${"word ".repeat(100)}end.`,
        translation: null,
      }),
    );
    const vendor = fakeVoice();
    await expect(
      speak(await runtime.updateSet(owner, set.id, long), vendor),
    ).rejects.toThrow(`${LISTENING_SPEECH_MAX_CHARS}자까지`);
    expect(vendor.said).toEqual([]);
  });

  it("잠깐의 실패와 원고와 다르게 읽은 것은 다시 부르고, 끝내 안 되면 저장하지 않는다", async () => {
    const set = await savedSet();
    const flaky = fakeVoice((request, call) => {
      if (call === 1) throw new ListeningVoiceError("바쁨", 429, true);
      return {
        spokenText: call === 2 ? "Sure! How can I help?" : request.text,
      };
    });
    await speak(set, flaky);
    expect(flaky.said).toHaveLength(7);

    const other = await savedSet(["trip"]);
    // 첫 문장만 거절된다 — 나란히 돌던 쪽이 남은 문장을 계속 사면 안 된다
    const broken = fakeVoice((_request, call) => {
      if (call === 1) throw new ListeningVoiceError("거절", 400);
    });
    await expect(speak(other, broken)).rejects.toBeInstanceOf(
      ListeningVoiceError,
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(broken.said.length).toBeLessThanOrEqual(2);
    expect((await read(other.id)).revision).toBe(other.revision);
    expect(await assetCount(other.id)).toBe(0);
  });

  it("합성하는 사이 제목이 바뀌면 새 판에 얹고, 읽힌 글이 바뀌면 409 로 돌려보낸다", async () => {
    const set = await savedSet();
    /** 첫 문장을 합성하는 사이 다른 화면이 저장한다 */
    const during = (
      update: (value: ReturnType<typeof edit>) => void,
    ): ListeningVoiceVendor => {
      const voice = fakeVoice();
      let done = false;
      return {
        ...voice,
        synthesize: async (request) => {
          if (!done) {
            done = true;
            const value = edit(await read(set.id));
            update(value);
            await runtime.updateSet(owner, set.id, value);
          }
          return voice.synthesize(request);
        },
      };
    };
    await speak(
      set,
      during((value) => (value.title = "새 제목")),
    );
    const renamed = await read(set.id);
    expect(renamed.document.title).toBe("새 제목");
    expect(renamed.document.groups[0].audio).not.toBeNull();

    const change = edit(renamed);
    change.groups[0].transcript.lines![0].text = "Is everything ready now?";
    const edited = await runtime.updateSet(owner, set.id, change);
    await expect(
      speak(
        edited,
        during((value) => {
          value.groups[0].transcript.lines![4].text = "Bye for now.";
        }),
      ),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("이미 끊긴 요청은 사지 않는다", async () => {
    const vendor = fakeVoice();
    await expect(
      speak(await savedSet(), vendor, { signal: AbortSignal.abort() }),
    ).rejects.toThrow();
    expect(vendor.said).toEqual([]);
  });
});

describe("문장이 있는 묶음의 저장", () => {
  it("요청이 적은 시각과 표지를 믿지 않는다", async () => {
    const set = await savedSet();
    await speak(set, fakeVoice());
    const forged = edit(await read(set.id));
    forged.groups[0].transcript.lines![0].time = { startMs: 0, endMs: 10 };
    const saved = await runtime.updateSet(owner, set.id, forged);
    expect(saved.document.groups[0].transcript.linesStale).toBe(true);
    // 표지를 떼어 보내도 남는다
    const { linesStale: _gone, ...transcript } =
      saved.document.groups[0].transcript;
    const cleared = edit(saved);
    cleared.groups[0].transcript = transcript;
    const kept = await runtime.updateSet(owner, set.id, cleared);
    expect(kept.document.groups[0].transcript.linesStale).toBe(true);
  });
  it("음원을 갈아 끼우면 옛 음원의 문장 시각을 지운다", async () => {
    const set = await savedSet();
    await speak(set, fakeVoice());
    const swapped = edit(await read(set.id));
    swapped.groups[0].audio = {
      assetId: randomUUID(),
      sha256: "b".repeat(64),
      durationMs: 60_000,
    };
    const saved = await runtime.updateSet(owner, set.id, swapped);
    for (const one of saved.document.groups[0].transcript.lines!)
      expect(one).toMatchObject({ time: null, clipKey: null });
    expect(
      englishListeningDocumentSchema.safeParse(saved.document).success,
    ).toBe(false);
  });
  it("글 칸만 고친 저장은 말없이 버리지 않고 돌려보낸다", async () => {
    const set = await savedSet();
    const typed = edit(set);
    typed.groups[0].transcript.text += "\nM: One more line.";
    const failure = await runtime
      .updateSet(owner, set.id, typed)
      .catch((cause: unknown) => cause);
    expect(failure).toBeInstanceOf(ListeningRuntimeError);
    expect((failure as Error).message).toContain("문장별로");
  });
  it("문장 나눔을 풀면 빠르기도 지운다", async () => {
    const set = await savedSet(["picnic"], {
      pace: { grade: "고1", difficulty: "high" },
    });
    const change = edit(set);
    delete change.groups[0].transcript.lines;
    delete change.groups[0].questions[0].evidenceLineIds;
    const saved = await runtime.updateSet(owner, set.id, change);
    expect(saved.document.groups[0].transcript).not.toHaveProperty(
      "speechPace",
    );
  });

  it("문장이 없는 직접 쓴 묶음은 지금과 같다", async () => {
    const set = await savedSet();
    const plain = edit(set);
    const { lines: _lines, ...transcript } = plain.groups[0].transcript;
    plain.groups[0].transcript = { ...transcript, text: "직접 적은 대본" };
    const saved = await runtime.updateSet(owner, set.id, plain);
    expect(saved.document.groups[0].transcript).toMatchObject({
      text: "직접 적은 대본",
    });
    await expect(speak(saved, fakeVoice())).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe("시험지로 묶을 때의 문장", () => {
  const compose = async (set: ListeningSetDetail, questionIds: string[]) => {
    const { detail, documentHash } = await runtime.composeSource(owner, set.id);
    return runtime.composeSet(owner, {
      title: "묶은 시험지",
      selections: [
        {
          setId: set.id,
          expectedRevision: detail.revision,
          documentHash,
          groupId: set.document.groups[0].id,
          questionIds,
        },
      ],
    });
  };
  it("통째로 담으면 새 이름표로 문장 · 시각 · 근거를 옮기고, 거기서 고친 문장만 다시 산다", async () => {
    const set = await savedSet();
    await speak(set, fakeVoice());
    const from = await read(set.id);
    const [source] = from.document.groups;
    const made = await compose(from, [source.questions[0].id]);
    const [group] = made.document.groups;
    const before = source.transcript.lines!;
    const lines = group.transcript.lines!;
    const strip = ({ id: _id, ...rest }: (typeof lines)[number]) => rest;
    expect(lines.map(strip)).toEqual(before.map(strip));
    expect(lines.some(({ id }, i) => id === before[i].id)).toBe(false);
    const at = (group_: typeof group) =>
      group_.questions[0].evidenceLineIds!.map((id) =>
        group_.transcript.lines!.findIndex((one) => one.id === id),
      );
    expect(at(group)).toEqual(at(source));
    expect(at(group)).toEqual([2, 3]);
    expect(group.transcript.speechPace).toEqual({
      grade: "고1",
      difficulty: "mid",
    });

    const reviewed = await runtime.reviewSet(owner, made.id, {
      expectedRevision: made.revision,
      kind: "rights",
      basis: LISTENING_AI_BASIS,
    });
    const changed = edit(reviewed);
    changed.groups[0].transcript.lines![0].text = "Are you ready to go now?";
    const vendor = fakeVoice();
    const result = await speak(
      await runtime.updateSet(owner, made.id, changed),
      vendor,
    );
    expect(vendor.said).toEqual(["Are you ready to go now?"]);
    expect(result).toMatchObject({ boughtLines: 1, reusedLines: 4 });
  });
  it("음원을 잘라 담으면 맞지 않는 문장 시각을 옮기지 않는다", async () => {
    const set = await savedSet();
    const two = edit(set);
    const [question] = two.groups[0].questions;
    const choices = question.choices.map((choice) => ({
      ...choice,
      id: randomUUID(),
    }));
    two.groups[0].questions.push({
      ...question,
      id: randomUUID(),
      choices,
      answerChoiceId: choices[1].id,
    });
    await speak(await runtime.updateSet(owner, set.id, two), fakeVoice());
    const ranged = edit(await read(set.id));
    const { lines } = ranged.groups[0].transcript;
    for (const one of ranged.groups[0].questions)
      one.audioRange = {
        startMs: lines![1].time!.startMs,
        endMs: lines![3].time!.endMs,
      };
    const from = await runtime.updateSet(owner, set.id, ranged);
    const [source] = from.document.groups;
    const made = await compose(from, [source.questions[0].id]);
    const [group] = made.document.groups;
    expect(group.audio!.durationMs).toBeLessThan(source.audio!.durationMs);
    expect(group.transcript).not.toHaveProperty("lines");
    expect(group.transcript).not.toHaveProperty("speechPace");
    expect(group.questions[0]).not.toHaveProperty("evidenceLineIds");
  });
});
