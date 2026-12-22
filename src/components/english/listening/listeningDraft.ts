import type { z } from "zod";
import {
  listeningLinesTranscript,
  type ListeningTranscriptLine,
} from "@/contracts/englishListening.contract";
import {
  LISTENING_AI_BASIS,
  LISTENING_AI_RIGHTS,
} from "@/contracts/englishListeningGenerate.contract";
import type {
  ListeningDraft,
  listeningUpdateSetSchema,
} from "@/contracts/englishListeningHttp.contract";

export type ListeningEdit = Omit<
  z.infer<typeof listeningUpdateSetSchema>,
  "expectedRevision"
>;
export type ListeningEditGroup = ListeningEdit["groups"][number];
export type ListeningEditQuestion = ListeningEditGroup["questions"][number];

export function emptyListeningEdit(): ListeningEdit {
  return {
    title: "",
    level: null,
    examId: null,
    basis: "",
    rights: { rightsStatus: "unknown", allowedUses: [] },
    groups: [],
  };
}

export function editListeningDraft(document: ListeningDraft): ListeningEdit {
  return {
    title: document.title,
    level: document.level,
    examId: document.examId,
    basis: document.provenance.basis,
    rights: document.rights,
    groups: document.groups.map((group) => ({
      id: group.id,
      audio: group.audio,
      transcript: { ...group.transcript },
      questions: group.questions.map((question) => ({
        ...question,
        choices: question.choices.map((choice) => ({ ...choice })),
        evidence: question.evidence.map((range) => ({ ...range })),
      })),
    })),
  };
}

export function newListeningQuestion(choices = 2): ListeningEditQuestion {
  return {
    id: crypto.randomUUID(),
    prompt: "",
    explanation: "",
    answerChoiceId: null,
    choices: Array.from({ length: choices }, () => ({
      id: crypto.randomUUID(),
      text: "",
    })),
    evidence: [],
  };
}

export function newListeningGroup(choices?: number): ListeningEditGroup {
  return {
    id: crypto.randomUUID(),
    audio: null,
    transcript: { revision: 1, text: "", spokenText: "", translation: null },
    questions: [newListeningQuestion(choices)],
  };
}

/** AI 로 만든 자료의 출처 그대로인가 — 우리가 새로 쓴 글이라 권리 확인을 선생님에게 묻지 않는다 */
export function isListeningAiSource(
  value: Pick<ListeningEdit, "basis" | "rights">,
): boolean {
  return (
    value.basis === LISTENING_AI_BASIS &&
    value.rights.rightsStatus === LISTENING_AI_RIGHTS.rightsStatus &&
    [...value.rights.allowedUses].sort().join() ===
      [...LISTENING_AI_RIGHTS.allowedUses].sort().join()
  );
}

/** 근거 문장의 음원 구간 — 이어진 문장은 한 구간이다. 시각이 없는 문장이 있으면 비운다 */
export function listeningLineEvidence(
  lines: readonly ListeningTranscriptLine[],
  ids: readonly string[],
): { startMs: number; endMs: number }[] {
  const evidence: { startMs: number; endMs: number }[] = [];
  let last = -2;
  for (const [index, { id, time }] of lines.entries()) {
    if (!ids.includes(id)) continue;
    if (!time) return [];
    if (last === index - 1) evidence[evidence.length - 1].endMs = time.endMs;
    else evidence.push({ ...time });
    last = index;
  }
  return evidence;
}

/** 문장을 바꾼 묶음 — 대본 글은 문장에서 짓고, 없어진 문장은 근거에서도 뺀다 */
export function withListeningLines(
  group: ListeningEditGroup,
  lines: ListeningTranscriptLine[],
): ListeningEditGroup {
  return {
    ...group,
    transcript: {
      ...group.transcript,
      ...listeningLinesTranscript(lines),
      lines,
    },
    questions: group.questions.map((question) =>
      question.evidenceLineIds
        ? {
            ...question,
            evidenceLineIds: question.evidenceLineIds.filter((id) =>
              lines.some((line) => line.id === id),
            ),
          }
        : question,
    ),
  };
}

/** 저장하기 앞서 빈 문장을 뺀다 — 서버는 글 없는 문장을 받지 않는다 */
export function tidyListeningLines(value: ListeningEdit): ListeningEdit {
  return {
    ...value,
    groups: value.groups.map((group) => {
      const { lines } = group.transcript;
      const filled = lines?.filter((line) => line.text.trim());
      if (!lines || !filled || filled.length === lines.length) return group;
      if (filled.length) return withListeningLines(group, filled);
      return withoutListeningLines(group);
    }),
  };
}

/** 문장 나눔을 푼 묶음 — 직접 녹음한 음원을 쓸 때 */
export function withoutListeningLines(
  group: ListeningEditGroup,
): ListeningEditGroup {
  const { lines, ...transcript } = group.transcript;
  delete transcript.linesStale;
  delete transcript.speechPace;
  return {
    ...group,
    transcript: lines?.some((line) => line.text.trim())
      ? transcript
      : { ...transcript, text: "", spokenText: "", translation: null },
    questions: group.questions.map((question) => {
      const next = { ...question };
      delete next.evidenceLineIds;
      return next;
    }),
  };
}

/** 음성을 만들 차례인가 — 아직 없거나, 만든 뒤에 읽힐 글을 고쳤다 */
export function needsListeningSpeech(
  group: ListeningEditGroup,
  saved: ListeningEditGroup | undefined,
): boolean {
  const { lines, linesStale } = group.transcript;
  if (!lines) return false;
  if (!group.audio || linesStale || !saved) return true;
  const said = (value: readonly ListeningTranscriptLine[] | undefined) =>
    JSON.stringify(value?.map(({ id, speaker, text }) => [id, speaker, text]));
  return said(lines) !== said(saved.transcript.lines);
}
