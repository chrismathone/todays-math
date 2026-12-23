/**
 * 듣기 자료의 운영 저장 서비스 · 음원 저장소 · 권한을 PGlite 위에 세운다(운영 마이그레이션 그대로). 목소리만 가짜다.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Prisma, PrismaClient } from "@prisma/client";
import type { ListeningScriptItem } from "@/contracts/englishListeningGenerate.contract";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import { msToSamples } from "@/lib/english/listening/generate/pcm";
import type {
  ListeningSpeechRequest as VoiceRequest,
  ListeningVoiceVendor,
} from "@/lib/english/listening/generate/voices/types";
import { PrismaListeningMediaStore } from "@/lib/english/listening/media/prismaStore";
import { createListeningMediaService } from "@/lib/english/listening/media/service";
import { createListeningMediaAccess } from "@/lib/english/listening/runtime/mediaAccess";
import { createListeningRuntime } from "@/lib/english/listening/runtime/service";

export interface ListeningPerson {
  id: string;
  branchId: string | null;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
}

export function listeningRuntimePglite(people: readonly ListeningPerson[]) {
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
        const person = people.find((one) => one.id === id);
        return person
          ? {
              branch: {
                disabledMenus: [],
                ownerDisabledMenus: [],
                menuRevision: 1,
              },
              disabledMenus: [],
              approvalStatus: "approved",
              isAdmin: false,
              isSuperAdmin: false,
              ...person,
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

  return {
    pg,
    db,
    runtime,
    media,
    async setup() {
      await pg.exec(
        'CREATE TABLE "user"(id uuid PRIMARY KEY); CREATE TABLE "class"(id uuid PRIMARY KEY); CREATE TABLE student(id uuid PRIMARY KEY);',
      );
      for (const { id } of people)
        await pg.query('INSERT INTO "user"(id) VALUES ($1)', [id]);
      await pg.exec(
        readFileSync(
          "prisma/migrations/20261003120000_english_listening/migration.sql",
          "utf8",
        ),
      );
    },
  };
}

/** 글자마다 60ms 인 소리. 부른 글을 적어 둔다. */
export function fakeVoice(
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
export const scriptLine = (speaker: "M" | "W", text: string) => ({
  id: randomUUID(),
  speaker,
  text,
  translation: "해석",
});
export const newItem = (tag: string): ListeningScriptItem => {
  const lines = [
    scriptLine("M", `Are you ready for the ${tag}?`),
    scriptLine("W", "Almost, but I need a blanket."),
    scriptLine("M", "Can you bring some juice?"),
    scriptLine("W", "Sure, I will buy two bottles."),
    scriptLine("M", "Great, see you at the gate."),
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
/** 저장된 자료 → 고칠 저장 요청 */
export const edit = (set: ListeningSetDetail) => ({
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
