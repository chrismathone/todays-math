/**
 * 원본 문서 → 문항마다 한 줄의 초안 — 연습 세트 · 듣기 자료 · 지문 세트. 순수 함수다(DB · 모델 없음).
 *
 * 여기서 채우는 것은 글과 시각에서 **재는** 칸과 원본이 이미 아는 칸(출처 · 만든 조건)뿐이다. 읽어야 아는 칸은 null 로 두고
 * AI 분류(`classified`)와 교사(`edits`)가 뒤에 얹는다(`compose.ts`). 칸의 근거는 `docs/planning/english-item-metadata-20261222.md` §3.
 *
 * 🔴 대본과 정답 글은 싣지 않는다 — 정답은 번호의 자리(`answer.position`)까지다. 영영풀이 · 공통 빈칸처럼 묻는 낱말이 곧 정답인
 * 유형은 `vocabularyTargets` 를 비워 둔다.
 */
import { createHash } from "node:crypto";
import {
  ENGLISH_GRADES,
  ENGLISH_OPEN_TYPES,
  type EnglishGrade,
  type EnglishQuestion,
  type EnglishQuestionType,
  type EnglishSetMeta,
  type EnglishSetSource,
} from "@/contracts/english.contract";
import {
  englishItemMetadataSchema,
  type EnglishItemMetadata,
  type EnglishItemOrigin,
  type EnglishItemRef,
  type EnglishItemRow,
} from "@/contracts/englishItem.contract";
import type { ListeningDraft } from "@/contracts/englishListeningHttp.contract";
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  LISTENING_PRACTICE_SET_KINDS,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  isBankSet,
  listeningBankTitle,
  type ListeningBankSet,
  type SharedPracticeSet,
} from "@/contracts/listeningPracticeBank.contract";
import { isKnownExternalListeningDocument } from "../listening/externalSourcePolicy";
import { carriesNationalListening } from "../listening/nationalImport";
import { canonicalJson } from "../listening/practice/setStore";
import { writtenLines } from "../listening/script";
import {
  countNumbers,
  readingGrade,
  sentencesOf,
  textShape,
  vocabularyOf,
  wordCount,
  wordOverlap,
} from "../text/measure";
import { withEstimatedDifficulty } from "./difficulty";

/** 재는 규칙의 판 — 규칙을 고치면 올린다. 채우기 도구가 낮은 판의 줄을 다시 잰다. */
export const ENGLISH_ITEM_MEASURE_VERSION = 1;

type Ability = EnglishItemMetadata["ability"];
type ItemType = EnglishItemRow["type"];
export interface EnglishItemDraft {
  itemId: string;
  number: number;
  type: ItemType;
  difficulty: EnglishItemRow["difficulty"];
  /** 만들 때 정한 소재 — 없으면 분류가 채운다 */
  theme?: EnglishItemRow["theme"];
  origin: EnglishItemOrigin;
  prompt: string;
  assignable: boolean;
  blockedReason: string | null;
  /** 아직 고치는 중이다(듣기 — 보기 · 정답 · 음성이 덜 됐다). 저장할 때의 분류는 끝난 뒤에만 한다 · 표에는 넣지 않는다 */
  unfinished?: true;
  metadata: EnglishItemMetadata;
  /** 분류가 읽는 글(발문 · 보기 · 정답 자리 · 지문이나 대본)의 지문 — 바뀌면 다시 분류한다. 시각은 넣지 않는다 */
  contentSha256: string;
  /** 분류가 읽는 글. 표에는 넣지 않는다 */
  text: {
    material: string;
    question: string;
    options: string[];
    answer: string;
  };
}
export interface EnglishItemSetDraft {
  store: EnglishItemRef["store"];
  setId: string;
  version: number;
  /** 연습 세트 · 은행 묶음 · 은행 지문은 서비스 전체의 것이라 null */
  ownerId: string | null;
  branchId: string | null;
  /** 실제 기출이 들어 있다 — `ENGLISH_LISTENING_NATIONAL_IMPORT` 가 켜졌을 때만 보인다 */
  national: boolean;
  skill: EnglishItemRow["skill"];
  grade: EnglishGrade;
  title: string;
  family: string | null;
  /** family 안의 차례 — 실제 기출 0 · 변형 하 1 · 중 2 · 상 3 */
  familyOrder: number;
  durationMs: number | null;
  updatedAt: string;
  items: EnglishItemDraft[];
  /** 줄을 만들지 못한 문항과 까닭 — 채우기 도구가 찍는다 */
  dropped: { number: number; reason: string }[];
}
export type EnglishItemDraftResult =
  { ok: true; set: EnglishItemSetDraft } | { ok: false; reason: string };

const sha256 = (value: unknown) =>
  createHash("sha256").update(canonicalJson(value)).digest("hex");
const round = (value: number, digits = 3) =>
  Math.round(value * 10 ** digits) / 10 ** digits;
const mean = (values: number[]) =>
  values.length
    ? round(values.reduce((sum, value) => sum + value, 0) / values.length)
    : null;

/**
 * 유형이 곧 평가 요소다(수능 이원분류표의 행동영역 — `exam-analysis/english/prompt-builder.ts` 의 가름과 같게).
 * 은행에만 있는 유형은 지문 엔진의 유형표(`passage-engine/types.ts`)와 같다 — 시험이 지킨다.
 */
const ABILITY: Partial<Record<ItemType, Ability>> = {
  gist: "main_idea",
  purpose: "main_idea",
  opinion: "main_idea",
  detail: "detail",
  number: "detail",
  visual: "detail",
  sequence: "detail",
  inference: "inference",
  relationship: "inference",
  location: "inference",
  emotion: "inference",
  reply: "production",
  주제: "main_idea",
  "내용 일치": "detail",
  "언급 없음": "detail",
  "답할 수 없는 질문": "detail",
  해석: "detail",
  "빈칸 추론": "inference",
  "문장 삽입": "inference",
  어법: "form",
  어휘: "form",
  영영풀이: "form",
  "공통 빈칸": "form",
  "원문 복원": "form",
  서술형: "production",
  "문장 전환": "production",
  "단어 배열": "production",
  목적: "main_idea",
  요지: "main_idea",
  제목: "main_idea",
  요약문: "main_idea",
  도표: "detail",
  "지칭 추론": "detail",
  심경: "inference",
  "함축 의미": "inference",
  "무관한 문장": "inference",
  "글의 순서": "inference",
  "어형 바꾸기": "form",
  "대화·상황 표현": "production",
  "조건 영작": "production",
  "요약문 완성": "production",
};
export const abilityOf = (type: ItemType): Ability => ABILITY[type] ?? null;

export const NEGATIVE_STEM =
  /(?:않는|않은|아닌|없는|틀린|어색한|잘못된)\s*(?:것|문장|부분|낱말|단어|표현|내용|질문)/;

type ChoiceKind = EnglishItemMetadata["answer"]["choiceKind"];
/** 보기 글의 갈래 — 한글이 있으면 한국어, 숫자 · 금액 · 시각뿐이면 수, 번호나 기호뿐이면 표지, 그 밖의 영어 */
export function choiceKindOf(choices: readonly string[]): ChoiceKind {
  if (!choices.length) return null;
  const all = (test: (choice: string) => boolean) => choices.every(test);
  const mark = /^[\s(（[]*(?:[①-⑤ⓐ-ⓔ㉠-㉤]|[A-Ea-e1-5])[\s)）\].]*$/;
  if (all((choice) => mark.test(choice) && !/^\s*[1-5]\s*$/.test(choice)))
    return "mark";
  const number =
    /^[\s$₩€£]*\d[\d,.:\s]*(?:%|[ap]\.?\s?m\.?|dollars?|won|minutes?|hours?|개|명|원|시|분|달러)?[\s.]*$/i;
  if (all((choice) => number.test(choice))) return "number";
  if (choices.some((choice) => /[가-힣]/.test(choice))) return "korean";
  return all((choice) => /[A-Za-z]/.test(choice)) ? "english" : null;
}

/** 정답 · 오답 보기의 낱말이 글에 그대로 나오는 몫 — 글을 가리키는 보기(어법 · 어휘 · 자리 표지)에는 쓰지 않는다 */
export function overlaps(
  choices: readonly string[],
  answer: number | null,
  texts: readonly string[],
) {
  if (choiceKindOf(choices) !== "english" || answer === null)
    return { answerOverlap: null, distractorOverlap: null };
  const each = choices.map((choice) => wordOverlap(choice, texts));
  return {
    answerOverlap: each[answer - 1] ?? null,
    distractorOverlap: mean(
      each.filter(
        (value, index): value is number =>
          index !== answer - 1 && value !== null,
      ),
    ),
  };
}

const choiceCountOf = (count: number) =>
  count >= 2 && count <= 5 ? count : null;
const cut = (text: string, max: number) => text.trim().slice(0, max).trim();

/* ───────────── 듣기 ───────────── */

interface ScriptLine {
  speaker: string | null;
  text: string;
  time: { startMs: number; endMs: number } | null;
}
type ListeningMetadata = Extract<EnglishItemMetadata, { skill: "listening" }>;

function voicesOf(speakers: ReadonlySet<string>) {
  const female = speakers.has("W") || speakers.has("G");
  const male = speakers.has("M") || speakers.has("B");
  return female && male ? "mixed" : female ? "female" : male ? "male" : null;
}

/** 이보다 좁으면 두 문장의 시각이 붙어 있다고 본다 */
const JOINED_GAP_MS = 100;
/**
 * 문장 시각 사이에 쉼이 따로 나와 있는가 — 자료 하나를 통째로 본다. 음원에 대본을 맞춰 얻은 시각(실제 기출)은 앞 문장의 끝이 곧 뒤
 * 문장의 시작이라 쉼이 문장 안에 들어 있다(2026-12-22 실측 — 기출 7세트 1,566곳의 68%가 0, 변형 72세트는 한 곳도 없다). 그런
 * 시각으로 빠르기를 재면 기출이 «변형 하»보다 느리게 나온다.
 */
function pausesApart(items: readonly (readonly ScriptLine[])[]): boolean {
  const gaps = items
    .flatMap((lines) =>
      lines.flatMap(({ time }, index) => {
        const before = index ? lines[index - 1].time : null;
        return time && before ? [time.startMs - before.endMs] : [];
      }),
    )
    .sort((a, b) => a - b);
  return !gaps.length || gaps[Math.floor(gaps.length / 2)] >= JOINED_GAP_MS;
}

/** 분당 낱말은 말하는 시간만으로, 쉼은 문장 시각 사이로 잰다. 시각이 빠졌거나 쉼이 따로 나와 있지 않으면 둘 다 null */
function paceOf(lines: readonly ScriptLine[], apart: boolean) {
  const times = lines.flatMap((line) => (line.time ? [line.time] : []));
  if (!apart || !lines.length || times.length !== lines.length)
    return { wordsPerMinute: null, pauseMs: null };
  const spoken = times.reduce(
    (sum, time) => sum + (time.endMs - time.startMs),
    0,
  );
  const words = lines.reduce((sum, line) => sum + wordCount(line.text), 0);
  const speed = spoken > 0 ? Math.round((words * 60_000) / spoken) : 0;
  return {
    wordsPerMinute: speed >= 20 && speed <= 400 ? speed : null,
    pauseMs: times.reduce(
      (sum, time, index) =>
        index ? sum + Math.max(0, time.startMs - times[index - 1].endMs) : 0,
      0,
    ),
  };
}

/** 근거 문장이 대본의 어디쯤인가 — 낱말로 센 자리의 평균 */
function evidenceIn(lines: readonly ScriptLine[], evidence: readonly number[]) {
  if (!evidence.length) return { evidenceAt: null, evidenceSentences: null };
  const words = lines.map((line) => wordCount(line.text));
  const total = words.reduce((sum, count) => sum + count, 0);
  const center = (index: number) =>
    words.slice(0, index).reduce((sum, count) => sum + count, 0) +
    words[index] / 2;
  return {
    evidenceAt: total ? mean(evidence.map((at) => center(at) / total)) : null,
    evidenceSentences: evidence.length,
  };
}

function respondentOf(stem: string) {
  const said = [...stem.matchAll(/(남자|여자)의\s*(?:응답|말)(?:으로|로)/g)];
  const who = said.at(-1)?.[1];
  return who === "여자" ? "female" : who === "남자" ? "male" : null;
}

function listeningMetadata(input: {
  type: ItemType;
  stem: string;
  choices: readonly ({ text: string } | "image")[];
  answer: number | null;
  /** 안내(N)를 뺀 대본 */
  lines: readonly ScriptLine[];
  /** 그 자료의 문장 시각 사이에 쉼이 따로 나와 있는가(`pausesApart`) */
  apart: boolean;
  /** `lines` 안의 자리 */
  evidence: readonly number[];
  audio: Pick<ListeningMetadata["audio"], "durationMs" | "voice">;
  topics?: string[];
  keywords?: string[];
  source: Partial<ListeningMetadata["source"]>;
  generation: ListeningMetadata["generation"];
  provenance: ListeningMetadata["provenance"];
}): ListeningMetadata {
  const texts = input.lines.map((line) => line.text);
  const speakers = new Set(
    input.lines.flatMap((line) => (line.speaker ? [line.speaker] : [])),
  );
  const pictures = input.choices.some((choice) => choice === "image");
  const choices = input.choices.flatMap((choice) =>
    choice === "image" ? [] : [choice.text],
  );
  return {
    schemaVersion: 1,
    skill: "listening",
    ability: abilityOf(input.type),
    standards: [],
    answer: {
      format: "choice",
      choiceCount: choiceCountOf(input.choices.length),
      choiceKind: pictures ? "image" : choiceKindOf(choices),
      position: input.answer,
      negativeStem: NEGATIVE_STEM.test(input.stem),
    },
    topics: input.topics ?? [],
    keywords: input.keywords ?? [],
    source: {
      label: null,
      provider: null,
      school: null,
      textbook: null,
      year: null,
      round: null,
      month: null,
      number: null,
      parentCode: null,
      ...input.source,
    },
    generation: input.generation,
    provenance: input.provenance,
    audio: {
      ...input.audio,
      ...paceOf(input.lines, input.apart),
      voiceVendor: null,
      accent: null,
      sentenceTimed:
        input.lines.length > 0 && input.lines.every((line) => line.time),
    },
    script: {
      format:
        speakers.size > 1 ? "dialogue" : speakers.size ? "monologue" : null,
      register: null,
      situation: null,
      relationship: null,
      speakers: speakers.size ? Math.min(6, speakers.size) : null,
      voices: voicesOf(speakers),
      turns: input.lines.filter(
        (line, index) =>
          index === 0 || line.speaker !== input.lines[index - 1].speaker,
      ).length,
      ...textShape(texts),
      numbers: countNumbers(texts),
      changesMind: null,
      functions: [],
      vocabulary: vocabularyOf(texts),
      grammar: [],
    },
    question: {
      path: {
        explicitness: null,
        ...evidenceIn(input.lines, input.evidence),
        // 그림 · 표를 고르는 문항의 보기는 표의 한 줄이라 글의 낱말과 견줄 것이 아니다
        ...overlaps(
          choices,
          pictures || input.type === "visual" ? null : input.answer,
          texts,
        ),
      },
      calculationSteps: null,
      image: pictures ? "picture" : null,
      respondent: input.type === "reply" ? respondentOf(input.stem) : null,
    },
  };
}

const KIND_LABEL = {
  original: "실제 기출",
  low: "변형 하",
  mid: "변형 중",
  high: "변형 상",
} as const;
const scriptText = (lines: readonly ScriptLine[]) =>
  lines
    .map(({ speaker, text }) => (speaker ? `${speaker}: ${text}` : text))
    .join("\n");
const NATIONAL_LABEL = "전국 영어듣기능력평가";

/** 묶음의 이름과 출처 — 회차 세트 */
function roundIdentity(set: ListeningPracticeSet) {
  const original = set.kind === "original";
  return {
    store: "practice_set" as const,
    title: `${LISTENING_PRACTICE_GRADE_LABELS[set.grade]} ${set.year} ${set.round}회 · ${KIND_LABEL[set.kind]}`,
    family: `national:${set.grade}:${set.year}-${set.round}`,
    familyOrder: LISTENING_PRACTICE_SET_KINDS.indexOf(set.kind),
    origin: original ? ("national" as const) : ("national_variant" as const),
    source: {
      label: original ? NATIONAL_LABEL : `${NATIONAL_LABEL} 변형`,
      year: set.year,
      round: set.round,
    },
    mode: original ? null : "variant",
  };
}
/** 은행 묶음 — 하 · 중 · 상은 서로의 변형이 아니라 따로 쓴 문항이다(이어 놓지 않는다) */
const bankIdentity = (set: ListeningBankSet) => ({
  store: "bank_set" as const,
  title: listeningBankTitle(set),
  family: null,
  familyOrder: 0,
  origin: "bank" as const,
  source: { label: "듣기 문항 은행" },
  mode: "bank",
});

/** 연습 세트 · 은행 묶음 한 판 — 서비스 전체의 것(소유자 없음) */
export function practiceItemDrafts(stored: {
  set: SharedPracticeSet;
  version: number;
  updatedAt: string;
}): EnglishItemSetDraft {
  const { set } = stored;
  const { origin, source, mode, ...identity } = isBankSet(set)
    ? bankIdentity(set)
    : roundIdentity(set);
  const original = origin === "national";
  const scripts = set.items.map((item) =>
    item.sentences
      .filter((sentence) => sentence.speaker !== "N")
      .map((sentence) => ({
        speaker: sentence.speaker,
        text: sentence.en,
        time: { startMs: sentence.startMs, endMs: sentence.endMs },
      })),
  );
  const apart = pausesApart(scripts);
  return {
    ...identity,
    setId: set.setId,
    version: stored.version,
    ownerId: null,
    branchId: null,
    national: original,
    skill: "listening",
    grade: LISTENING_PRACTICE_GRADE_LABELS[set.grade],
    durationMs: set.items.reduce(
      (sum, { audio }) => sum + (audio.endMs - audio.startMs),
      0,
    ),
    updatedAt: stored.updatedAt,
    dropped: [],
    items: set.items.map((item, index) => {
      const lines = scripts[index];
      return withEstimatedDifficulty(
        LISTENING_PRACTICE_GRADE_LABELS[set.grade],
        {
          itemId: item.itemId,
          number: item.number,
          type: item.type,
          difficulty: set.kind === "original" ? null : set.kind,
          origin,
          prompt: item.stemKo.trim(),
          assignable: true,
          blockedReason: null,
          metadata: englishItemMetadataSchema.parse(
            listeningMetadata({
              type: item.type,
              stem: item.stemKo,
              choices: item.choices.map((choice) =>
                choice.kind === "image" ? "image" : { text: choice.text },
              ),
              answer: item.answer,
              lines,
              apart,
              evidence: [],
              audio: {
                durationMs: item.audio.endMs - item.audio.startMs,
                voice: original ? "recorded" : "synthetic",
              },
              source: { ...source, number: item.number },
              generation: mode
                ? {
                    model: null,
                    promptVersion: null,
                    mode,
                    generatedAt: null,
                  }
                : null,
              provenance: {
                type: "source",
                source: "source",
                ...(original ? {} : { difficulty: "source" }),
              },
            }),
          ),
          contentSha256: sha256({
            prompt: item.stemKo,
            choices: item.choices.map((choice) =>
              choice.kind === "image" ? (choice.image.alt ?? "") : choice.text,
            ),
            answer: item.answer,
            script: lines.map(({ speaker, text }) => [speaker, text]),
          }),
          text: {
            material: scriptText(lines),
            question: item.stemKo,
            options: item.choices.map((choice) =>
              choice.kind === "image"
                ? (choice.image.alt ?? "(그림)")
                : choice.text,
            ),
            answer: String(item.answer),
          },
        },
      );
    }),
  };
}

type DraftGroup = ListeningDraft["groups"][number];
/** 손으로 적은 학년 — «중학교 1학년 · A2» 는 중1, «중학교 2~3학년» 처럼 하나가 아니면 고르지 않는다 */
function gradeOf(value: string | null | undefined): EnglishGrade | null {
  const written =
    /^(중|고)(?:학교|등학교|등)?\s*([1-3])(?:\s*학년)?(?!\s*[~∼–,·/-]\s*[1-3])(?!\d)/.exec(
      value?.trim() ?? "",
    );
  return (
    ENGLISH_GRADES.find(
      (grade) => written && grade === `${written[1]}${written[2]}`,
    ) ?? null
  );
}
function listeningGrade(document: ListeningDraft): EnglishGrade | null {
  const level = gradeOf(document.level);
  if (level) return level;
  for (const group of document.groups) {
    if (group.transcript.speechPace) return group.transcript.speechPace.grade;
    for (const { metadata } of group.questions) {
      const grade = gradeOf(metadata?.level);
      if (grade) return grade;
    }
  }
  return null;
}

/** 아직 고치는 중인 까닭 */
function listeningUnfinished(
  group: DraftGroup,
  question: DraftGroup["questions"][number],
): string | null {
  if (
    question.choices.length < 2 ||
    question.choices.some((choice) => !choice.text.trim()) ||
    !question.choices.some((choice) => choice.id === question.answerChoiceId)
  )
    return "보기나 정답이 비어 있습니다.";
  if (!group.audio) return "음성을 아직 만들지 않았습니다.";
  if (group.transcript.linesStale)
    return "대본을 고친 뒤 음성을 다시 만들지 않았습니다.";
  return null;
}
/** 다 만들었어도 과제로 내지 못하는 까닭 — 앞의 것부터 하나만 */
function listeningBlock(
  document: ListeningDraft,
  published: boolean,
): string | null {
  if (
    document.rights.rightsStatus !== "approved" ||
    !document.rights.allowedUses.some((use) => use === "distribution")
  )
    return "학생에게 내도 되는 자료인지 아직 확인하지 않았습니다.";
  // 과제는 발행본으로만 나간다(`practice/ownSets.ts` `picked`) — 사람이 듣고 확인한 판이다
  if (!published)
    return "아직 확인하지 않은 자료입니다. 문제 제작에서 «확인 끝 · 과제에 쓰기»를 눌러 주세요.";
  return null;
}

const NUMBER_MAX = 100;

/** 선생님이 만든 듣기 자료(직접 쓰기 · AI · 문제지) */
export function listeningItemDrafts(stored: {
  document: ListeningDraft;
  /** 지금 판(`document.revision`)을 발행했고 거두지 않았는가 */
  published: boolean;
  updatedAt: string;
}): EnglishItemDraftResult {
  const { document, published } = stored;
  if (isKnownExternalListeningDocument(document))
    return { ok: false, reason: "더 쓰지 않는 외부 원본입니다." };
  const grade = listeningGrade(document);
  if (!grade)
    return {
      ok: false,
      reason: document.level?.trim()
        ? "학년을 하나로 읽을 수 없습니다."
        : "학년이 적혀 있지 않습니다.",
    };
  const national = carriesNationalListening(document);
  const all = document.groups.flatMap((group) =>
    group.questions.map((question) => ({ group, question })),
  );
  const apart = pausesApart(
    document.groups.map(({ transcript }) =>
      (transcript.lines ?? []).filter(({ speaker }) => speaker !== "N"),
    ),
  );
  const dropped: EnglishItemSetDraft["dropped"] = [];
  const items = all.flatMap(({ group, question }, at): EnglishItemDraft[] => {
    const number = at + 1;
    const stem = [question.instruction, question.prompt]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join("\n");
    if (!stem || number > NUMBER_MAX) {
      dropped.push({
        number,
        reason: stem
          ? `${NUMBER_MAX}번까지만 목록에 넣습니다.`
          : "발문이 비어 있습니다.",
      });
      return [];
    }
    const range = question.audioRange;
    const spoken = (group.transcript.lines ?? []).filter(
      ({ speaker, time }) =>
        speaker !== "N" &&
        (!range ||
          !time ||
          (time.startMs >= range.startMs && time.endMs <= range.endMs)),
    );
    const lines: ScriptLine[] = group.transcript.lines
      ? spoken
      : writtenLines(group.transcript.text || group.transcript.spokenText).map(
          (line) => ({ ...line, time: null }),
        );
    const { metadata } = question;
    const type = metadata?.questionType ?? "unknown";
    const ai = metadata?.classification.method === "ai";
    const origin: EnglishItemOrigin =
      metadata?.assessmentKind === "national_listening" ||
      document.source?.kind === "national_listening"
        ? "national"
        : ai
          ? "ai"
          : document.provenance.kind === "uploaded_assessment"
            ? "pdf"
            : "authored";
    const answer =
      question.choices.findIndex(({ id }) => id === question.answerChoiceId) +
        1 || null;
    const unfinished = listeningUnfinished(group, question);
    const blockedReason = unfinished ?? listeningBlock(document, published);
    const difficulty = group.transcript.speechPace?.difficulty ?? null;
    const known = ai ? ("generated" as const) : ("source" as const);
    return [
      {
        itemId: question.id,
        number,
        type,
        difficulty,
        origin,
        prompt: cut(stem, 2000),
        assignable: blockedReason === null,
        blockedReason,
        ...(unfinished ? { unfinished: true as const } : {}),
        metadata: englishItemMetadataSchema.parse(
          listeningMetadata({
            type,
            stem,
            choices: question.choices.map(({ text }) => ({ text })),
            answer,
            lines,
            apart,
            evidence: (question.evidenceLineIds ?? []).flatMap((id) => {
              const index = spoken.findIndex((line) => line.id === id);
              return index < 0 ? [] : [index];
            }),
            audio: {
              durationMs: !group.audio
                ? null
                : range
                  ? range.endMs - range.startMs
                  : group.audio.durationMs,
              voice: !group.audio
                ? null
                : group.transcript.lines?.some((line) => line.clipKey)
                  ? "synthetic"
                  : origin === "national"
                    ? "recorded"
                    : null,
            },
            topics: metadata?.topics,
            keywords: metadata?.keywords,
            source: {
              provider: metadata?.provider ?? null,
              year: metadata?.year ?? null,
              round: metadata?.round ?? null,
              month: metadata?.month ?? null,
              number: metadata?.sourceNumber ?? question.sourceNumber ?? null,
            },
            generation: ai
              ? {
                  model: metadata.classification.model?.slice(0, 80) ?? null,
                  promptVersion: null,
                  mode: "new",
                  generatedAt: null,
                }
              : null,
            provenance: {
              ...(metadata ? { type: known } : {}),
              ...(metadata?.topics.length ? { topics: known } : {}),
              ...(metadata?.keywords.length ? { keywords: known } : {}),
              ...(difficulty ? { difficulty: known } : {}),
              source: "source",
            },
          }),
        ),
        contentSha256: sha256({
          prompt: stem,
          choices: question.choices.map(({ text }) => text),
          answer,
          script: lines.map(({ speaker, text }) => [speaker, text]),
        }),
        text: {
          material: scriptText(lines),
          question: stem,
          options: question.choices.map(({ text }) => text),
          answer: answer ? String(answer) : "",
        },
      },
    ];
  });
  return {
    ok: true,
    set: {
      store: "listening_set",
      setId: document.id,
      version: document.revision,
      ownerId: document.ownerId,
      branchId: document.branchId,
      national,
      skill: "listening",
      grade,
      title: cut(document.title, 200) || "이름 없는 듣기 자료",
      family: null,
      familyOrder: 0,
      durationMs: document.groups.some((group) => group.audio)
        ? document.groups.reduce(
            (sum, group) => sum + (group.audio?.durationMs ?? 0),
            0,
          )
        : null,
      updatedAt: stored.updatedAt,
      items: items.map((item) =>
        withEstimatedDifficulty(
          grade,
          item,
          items.some(
            (other) =>
              other !== item && other.text.material === item.text.material,
          ),
        ),
      ),
      dropped,
    },
  };
}

/* ───────────── 지문 ───────────── */

const SET_ORIGIN: Record<EnglishSetSource, EnglishItemOrigin> = {
  chatgpt: "ai",
  deepseek: "ai",
  cloze: "restored",
  manual: "authored",
};
const SET_DIFFICULTY = { 기본: "low", 표준: "mid", 심화: "high" } as const;
const PASSAGE_TEXT = {
  new: "new",
  original: "original",
  variation: "modified",
} as const;
const squash = (text: string) => text.replace(/\s+/g, " ").trim();
const plain = (text: string) => text.replace(/<\/?u>/gi, "");

/** 발문만 — 문제용 지문(영어 줄)이 시작되면 끊는다. 앞줄에 한글이 없으면 첫 줄만 */
export function stemOf(prompt: string): string {
  const lines = plain(prompt)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const end = lines.findIndex((line) => !/[가-힣]/.test(line));
  return cut(lines.slice(0, end < 0 ? undefined : end || 1).join(" "), 2000);
}

const ANSWER_FORMAT: Partial<
  Record<EnglishQuestionType, EnglishItemMetadata["answer"]["format"]>
> = {
  서술형: "sentence",
  해석: "translation",
  영영풀이: "short",
  "공통 빈칸": "short",
  "문장 전환": "sentence",
  "단어 배열": "word_order",
  "원문 복원": "restore",
};
/** 보기가 글의 내용을 다시 말하는 유형 — 여기서만 낱말 겹침이 뜻을 가진다 */
const PARAPHRASED: readonly EnglishQuestionType[] = [
  "주제",
  "내용 일치",
  "언급 없음",
  "빈칸 추론",
];

function blankUnitOf(question: EnglishQuestion) {
  if (question.type === "원문 복원") return "word";
  if (question.type === "공통 빈칸")
    return wordCount(question.answer) === 1 ? "word" : "phrase";
  if (question.type !== "빈칸 추론" || !question.options.length) return null;
  if (question.options.every((option) => wordCount(option) === 1))
    return "word";
  return question.options.every((option) =>
    /^[A-Z].*[.!?]$/.test(squash(option)),
  )
    ? "sentence"
    : null;
}

/** «조건» 뒤에 매긴 번호의 수 — 조건 칸이 없으면 0 */
function conditionsIn(prompt: string): number {
  const at = prompt.search(/조\s*건/);
  if (at < 0) return 0;
  const marks = prompt
    .slice(at)
    .match(/(?:^|\n|\s)(?:[(（]?\d{1,2}[)）.]|[①-⑩]|[-•·])\s*(?=\S)/g);
  return Math.max(1, marks?.length ?? 0);
}

export interface EnglishQuestionSetSource {
  id: string;
  revision: number;
  ownerId: string;
  branchId: string | null;
  grade: EnglishGrade;
  school: string;
  examTitle: string;
  title: string;
  source: EnglishSetSource;
  passage: string;
  questions: readonly EnglishQuestion[];
  meta: EnglishSetMeta | null;
  updatedAt: string;
}

/**
 * 지문 세트 — 문항에 번호가 없어 `itemId` 는 `q{자리}` 로 둔다. 저장할 때 이미 있는 줄과 맞대어 앞서 붙인 이름으로 바꾼다
 * (`store.ts` `keepQuestionIds`).
 */
export function questionItemDrafts(
  stored: EnglishQuestionSetSource,
): EnglishItemSetDraft {
  const { meta } = stored;
  const passage = plain(stored.passage);
  const words = squash(passage);
  const origin = SET_ORIGIN[stored.source];
  const difficulty = meta?.difficulty ? SET_DIFFICULTY[meta.difficulty] : null;
  const known = origin === "ai" ? ("generated" as const) : ("source" as const);
  const shared = {
    key: createHash("sha256").update(words).digest("hex"),
    questionCount: stored.questions.length,
    textType: null,
    organization: null,
    abstractness: null,
    paragraphs: passage.split(/\n+/).filter((line) => line.trim()).length,
    readingGrade: readingGrade([passage]),
    ...textShape([passage]),
    vocabulary: vocabularyOf([passage]),
    grammar: [],
    text: meta?.mode
      ? PASSAGE_TEXT[meta.mode]
      : stored.source === "cloze"
        ? ("original" as const)
        : null,
  };
  return {
    store: "question_set",
    setId: stored.id,
    version: stored.revision,
    ownerId: stored.ownerId,
    branchId: stored.branchId,
    national: false,
    skill: "reading",
    grade: stored.grade,
    title: cut(stored.title, 200),
    family: null,
    familyOrder: 0,
    durationMs: null,
    updatedAt: stored.updatedAt,
    dropped: [],
    items: stored.questions.map((question, index) => {
      const open = ENGLISH_OPEN_TYPES.includes(question.type);
      const position = /^[1-5]$/.test(question.answer)
        ? Number(question.answer)
        : null;
      const options = question.options.map(plain);
      const evidence = squash(plain(question.evidence));
      const start = evidence ? words.indexOf(evidence) : -1;
      return {
        itemId: `q${index + 1}`,
        number: index + 1,
        type: question.type,
        difficulty,
        origin,
        prompt: stemOf(question.prompt),
        assignable: false,
        blockedReason: "지문 문항은 아직 과제로 낼 수 없습니다.",
        metadata: englishItemMetadataSchema.parse({
          schemaVersion: 1,
          skill: "reading",
          ability: abilityOf(question.type),
          standards: [],
          answer: {
            format: ANSWER_FORMAT[question.type] ?? "choice",
            choiceCount: open ? null : choiceCountOf(options.length),
            choiceKind: open ? null : choiceKindOf(options),
            position: open ? null : position,
            negativeStem: NEGATIVE_STEM.test(stemOf(question.prompt)),
          },
          topics: meta?.topic ? [cut(meta.topic, 100)] : [],
          keywords: [],
          source: {
            label: cut(stored.examTitle, 200) || null,
            provider: null,
            school: cut(stored.school, 80) || null,
            textbook: null,
            year: null,
            round: null,
            month: null,
            number: null,
            parentCode: null,
          },
          generation:
            origin === "ai"
              ? {
                  model: meta?.model || null,
                  promptVersion: meta?.promptVersion || null,
                  mode: meta?.mode ?? null,
                  generatedAt: null,
                }
              : null,
          provenance: {
            type: known,
            source: "source",
            ...(difficulty ? { difficulty: known } : {}),
            ...(meta?.topic ? { topics: "source" as const } : {}),
            ...(shared.text ? { "passage.text": "source" as const } : {}),
          },
          passage: { ...shared, questionIndex: index + 1 },
          question: {
            path: {
              explicitness: null,
              evidenceAt:
                start < 0
                  ? null
                  : round((start + evidence.length / 2) / words.length),
              evidenceSentences:
                start < 0 ? null : sentencesOf(evidence).length,
              ...(PARAPHRASED.includes(question.type)
                ? overlaps(options, position, [passage])
                : { answerOverlap: null, distractorOverlap: null }),
            },
            grammarTargets: [],
            vocabularyTargets:
              question.type === "어휘" &&
              options.every((option) => wordCount(option) <= 2)
                ? options.flatMap((option) => {
                    const word = option.replace(/[^A-Za-z' -]/g, "").trim();
                    return word ? [word.toLowerCase()] : [];
                  })
                : [],
            blankUnit: blankUnitOf(question),
            open: open
              ? {
                  conditions: conditionsIn(question.prompt),
                  wordsGiven:
                    question.type === "단어 배열" ||
                    /보\s*기|주어진\s*(?:단어|낱말|말|어구)/.test(
                      question.prompt,
                    ),
                  answerWords: wordCount(question.answer),
                }
              : null,
          },
        }),
        contentSha256: sha256({
          passage: words,
          type: question.type,
          prompt: question.prompt,
          options: question.options,
          answer: question.answer,
        }),
        text: {
          material: passage,
          question: plain(question.prompt),
          options,
          answer: question.answer,
        },
      };
    }),
  };
}
