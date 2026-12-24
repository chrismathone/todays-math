/**
 * 영어 문항 표 시험의 공용 바탕 — 운영 마이그레이션을 PGlite 에 그대로 깔고(연습 세트 · 듣기 자료 · 지문 세트 · 문항), 세 저장소의
 * 작은 원본을 짓는다. 매개변수 형은 Prisma 6 을 흉내 낸다(`listeningPracticeFixture.ts`).
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  listeningLinesTranscript,
  type ListeningTranscriptLine,
} from "@/contracts/englishListening.contract";
import { LISTENING_AI_RIGHTS } from "@/contracts/englishListeningGenerate.contract";
import type { ListeningDraft } from "@/contracts/englishListeningHttp.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import type { ListeningBankSet } from "@/contracts/listeningPracticeBank.contract";
import type { EnglishQuestionSetSource } from "@/lib/english/items/draft";
import type { EnglishItemAccess } from "@/lib/english/items/search";
import { practiceSetPglite, SET, uuid } from "./listeningPracticeFixture";

export const BRANCH_A = uuid(801);
export const BRANCH_B = uuid(802);
/** 가 · 나는 A 지점의 선생님, 다는 B 지점, 라는 지점 없음 */
export const TEACHER = uuid(811);
export const COLLEAGUE = uuid(812);
export const OUTSIDER = uuid(813);
export const LONER = uuid(814);
const STUDENTS = Array.from({ length: 7 }, (_, n) => uuid(850 + n));
export const students = STUDENTS;

const migration = (name: string) =>
  readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8");

export async function englishItemPglite() {
  const fixture = await practiceSetPglite({
    users: [TEACHER, COLLEAGUE, OUTSIDER, LONER],
    branches: [BRANCH_A, BRANCH_B],
    classes: [],
    students: STUDENTS,
  });
  const { pg } = fixture;
  await pg.exec(migration("20261003120000_english_listening"));
  await pg.exec(migration("20260930120000_english_studio"));
  await pg.exec(migration("20261001120000_english_set_meta"));
  await pg.exec(`ALTER TABLE english_exam ADD COLUMN branch_id uuid`);
  await pg.exec(migration("20261222150000_english_item"));
  await pg.exec(migration("20261222180100_english_item_bank"));
  await pg.exec(migration("20261224033000_english_reading_task"));
  await pg.exec(migration("20261225120000_english_reading_bank"));

  return {
    ...fixture,
    async putPracticeSet(set: ListeningPracticeSet, version = 1) {
      // 세트 줄과 판은 서로를 가리킨다 — 한 거래에서
      await pg.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO english_listening_practice_set VALUES ($1,$2,$3,$4,$5,$6,$7,now(),now())
           ON CONFLICT (id) DO UPDATE SET current_version = EXCLUDED.current_version`,
          [
            set.setId,
            set.grade,
            set.year,
            set.round,
            set.kind,
            set.kind === "original" ? "original" : "variant",
            version,
          ],
        );
        await tx.query(
          `INSERT INTO english_listening_practice_set_version VALUES ($1,$2,$3,$4,'{}',$5,'{}',now(),$6)`,
          [
            set.setId,
            version,
            JSON.stringify(set),
            JSON.stringify(set.approval),
            "c".repeat(64),
            TEACHER,
          ],
        );
      });
    },
    async putBankSet(set: ListeningBankSet) {
      await pg.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO english_listening_bank_set VALUES ($1,$2,$3,$4,1,NULL,now(),now())`,
          [set.setId, set.grade, set.bank, set.kind],
        );
        await tx.query(
          `INSERT INTO english_listening_bank_set_version VALUES ($1,1,$2,'{}',$3,'{}',now(),$4)`,
          [set.setId, JSON.stringify(set), "c".repeat(64), TEACHER],
        );
      });
    },
    async putListeningSet(document: ListeningDraft) {
      await pg.query(
        `INSERT INTO english_listening_set(id, owner_id, branch_id, revision, document) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (id) DO UPDATE SET revision = EXCLUDED.revision, document = EXCLUDED.document`,
        [
          document.id,
          document.ownerId,
          document.branchId,
          document.revision,
          JSON.stringify(document),
        ],
      );
    },
    /** 자료를 발행한다 — 과제에는 이 발행본의 번호가 적힌다 */
    async publish(document: ListeningDraft, publicationId: string) {
      await pg.query(
        `INSERT INTO english_listening_publication(id, set_id, source_revision, snapshot) VALUES ($1,$2,$3,$4)`,
        [
          publicationId,
          document.id,
          document.revision,
          JSON.stringify({ id: publicationId, document }),
        ],
      );
    },
    async putQuestionSet(source: EnglishQuestionSetSource) {
      const examId = uuid(Number(BigInt(`0x${source.id.slice(-8)}`)) + 5_000);
      await pg.query(
        `INSERT INTO english_exam(id, user_id, branch_id, school, grade, title, updated_at) VALUES ($1,$2,$3,$4,$5,$6,now())
         ON CONFLICT (id) DO NOTHING`,
        [
          examId,
          source.ownerId,
          source.branchId,
          source.school,
          source.grade,
          source.examTitle,
        ],
      );
      await pg.query(
        `INSERT INTO english_question_set(id, exam_id, title, source, passage, questions, meta, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,now()) ON CONFLICT (id) DO NOTHING`,
        [
          source.id,
          examId,
          source.title,
          source.source,
          source.passage,
          JSON.stringify(source.questions),
          source.meta && JSON.stringify(source.meta),
        ],
      );
      return examId;
    },
  };
}

/** 회차 하나 — 종류마다 세트 번호와 문항 번호가 다르다 */
export function practiceSet(
  kind: ListeningPracticeSet["kind"],
  base: number,
  over: Partial<Pick<ListeningPracticeSet, "grade" | "year" | "round">> = {},
): ListeningPracticeSet {
  return {
    ...structuredClone(SET),
    ...over,
    kind,
    setId: uuid(base),
    items: SET.items.map((item, index) => ({
      ...structuredClone(item),
      itemId: uuid(base + index + 1),
    })),
  };
}

/** 은행 묶음 하나(중2) */
export function bankSet(
  bank: number,
  kind: ListeningBankSet["kind"],
  base: number,
): ListeningBankSet {
  const { setId, items } = practiceSet(kind, base);
  return { setId, grade: "middle2", bank, kind, items };
}

const said = (
  speaker: ListeningTranscriptLine["speaker"],
  text: string,
  time: [number, number] | null,
): ListeningTranscriptLine => ({
  id: randomUUID(),
  speaker,
  text,
  translation: "해석",
  time: time && { startMs: time[0], endMs: time[1] },
  clipKey: time && "a".repeat(64),
});

/** 음성까지 만든 AI 듣기 자료 — 안내 한 줄과 네 문장, 문항 하나(정답 2번 · 근거는 뒤의 두 문장) */
export function listeningDocument(over: {
  id: string;
  ownerId?: string;
  branchId?: string | null;
  revision?: number;
  title?: string;
}): ListeningDraft {
  const lines = [
    said("N", "대화를 듣고, 여자가 가져올 물건을 고르시오.", [0, 2_000]),
    said("M", "Are you ready for the picnic?", [3_000, 5_000]),
    said("W", "Almost, but I need a blanket.", [6_000, 8_000]),
    said("M", "Can you bring some juice?", [9_000, 11_000]),
    said("W", "Sure, I will buy two bottles.", [12_000, 14_000]),
  ];
  const choices = ["담요", "주스", "빵", "카메라", "모자"].map((text) => ({
    id: randomUUID(),
    text,
  }));
  const ownerId = over.ownerId ?? TEACHER;
  return {
    schemaVersion: 1,
    id: over.id,
    ownerId,
    branchId: over.branchId === undefined ? BRANCH_A : over.branchId,
    revision: over.revision ?? 1,
    title: over.title ?? "소풍 듣기",
    level: "중2",
    examId: null,
    provenance: {
      kind: "teacher_authored",
      recordedBy: ownerId,
      recordedAt: "2026-12-22T00:00:00.000Z",
      basis: "시험",
    },
    rights: structuredClone(LISTENING_AI_RIGHTS),
    rightsReview: null,
    groups: [
      {
        id: randomUUID(),
        audio: {
          assetId: randomUUID(),
          sha256: "b".repeat(64),
          durationMs: 15_000,
        },
        transcript: {
          revision: 1,
          ...listeningLinesTranscript(lines),
          lines,
          speechPace: { grade: "중2", difficulty: "high" },
        },
        questions: [
          {
            id: randomUUID(),
            prompt: "대화를 듣고, 여자가 가져올 물건을 고르시오.",
            metadata: {
              schemaVersion: 1,
              origin: "teacher_authored",
              sourceRecordId: null,
              assessmentKind: null,
              provider: null,
              year: null,
              round: null,
              month: null,
              level: "중2",
              sourceNumber: null,
              sourceAudioSha256: null,
              sourceQuestionSha256: null,
              questionType: "detail",
              topics: [],
              keywords: [],
              classification: {
                method: "ai",
                model: "claude-sonnet-5-5",
                confidence: null,
              },
              reconstruction: null,
            },
            choices,
            answerChoiceId: choices[1].id,
            explanation: "여자는 주스를 사 오겠다고 했습니다.",
            evidence: [{ startMs: 9_000, endMs: 14_000 }],
            evidenceLineIds: [lines[3].id, lines[4].id],
          },
        ],
        reviews: { content: null, audio: null, alignment: null },
      },
    ],
  };
}

export const PASSAGE =
  "Bees are small, but they are not weak. They carry pollen from flower to flower.\n\nWithout bees, many plants could not make seeds. Farmers know this well.";
export const question = (
  over: Partial<EnglishQuestion> = {},
): EnglishQuestion => ({
  type: "주제",
  prompt: "다음 글의 주제로 가장 적절한 것은?",
  options: [
    "why bees matter to plants",
    "how to keep bees at home",
    "the history of farming",
    "colors of flowers",
    "small animals in danger",
  ],
  answer: "1",
  explanation: "벌이 식물에 꼭 필요하다는 글입니다.",
  evidence: "Without bees, many plants could not make seeds.",
  ...over,
});
export const questionSet = (
  over: Partial<EnglishQuestionSetSource> & { id: string },
): EnglishQuestionSetSource => ({
  revision: 1,
  ownerId: TEACHER,
  branchId: BRANCH_A,
  grade: "고1",
  school: "가나고",
  examTitle: "2학기 기말",
  title: "벌과 식물",
  source: "deepseek",
  passage: PASSAGE,
  questions: [question()],
  meta: {
    path: "api",
    mode: "variation",
    difficulty: "심화",
    model: "claude-sonnet-5-5",
    promptVersion: "v7",
  },
  updatedAt: "2026-12-22T03:00:00.000Z",
  ...over,
});

export const accessOf = (
  viewer: EnglishItemAccess["viewer"],
  over: Partial<EnglishItemAccess> = {},
): EnglishItemAccess => ({
  viewer,
  skills: ["reading", "listening"],
  nationalOpen: true,
  practiceOpen: true,
  ...over,
});

/** 물은 문항에 모두 답하는 분류 모델 */
export const classifyingModel =
  (over: { material?: object; question?: object } = {}) =>
  async ({ prompt }: { system: string; prompt: string }) =>
    JSON.stringify({
      materials: (
        JSON.parse(prompt) as {
          materials: { id: number; questions: { id: number }[] }[];
        }
      ).materials.map((material) => ({
        id: material.id,
        theme: "leisure",
        topics: ["소풍 준비"],
        keywords: ["picnic"],
        grammar: ["modal"],
        ...over.material,
        questions: material.questions.map(({ id }) => ({
          id,
          explicitness: "explicit",
          ...over.question,
        })),
      })),
    });
