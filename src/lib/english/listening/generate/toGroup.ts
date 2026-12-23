/**
 * 초안의 문항 하나 → 듣기 자료의 묶음 하나(저장 요청의 꼴). 화면과 서버가 같이 쓴다 — 서버 전용 모듈을 부르지 않는다.
 *
 * 고칠 때: `transcript.lines` 의 글 · 화자 · 차례만 바꾸고 `audio` · `time` · `clipKey` 는 받은 그대로 보낸다. 대본 글은 서버가
 * 문장에서 다시 짓고, 음성이 옛것이 됐는지(`linesStale`)도 서버가 매긴다. 더한 문장은 `newListeningLine` 으로 만든다.
 */
import {
  listeningLinesTranscript,
  type ListeningSpeechPace,
  type ListeningTranscriptLine,
} from "@/contracts/englishListening.contract";
import type { ListeningScriptItem } from "@/contracts/englishListeningGenerate.contract";
import type { ListeningDraftGroupInput } from "@/contracts/englishListeningHttp.contract";

export const newListeningLine = (
  line: Pick<ListeningTranscriptLine, "speaker" | "text" | "translation"> & {
    id?: string;
  },
): ListeningTranscriptLine => ({
  id: line.id ?? crypto.randomUUID(),
  speaker: line.speaker,
  text: line.text,
  translation: line.translation,
  time: null,
  clipKey: null,
});

export function listeningGroupFromItem(
  item: ListeningScriptItem,
  options: {
    /** 자료의 학년 글자(문항 정보에 남는다) */
    level: string | null;
    /** 발문을 한국어 목소리로 먼저 읽힌다 */
    announce?: boolean;
    /** 만들 때 고른 학년 · 난이도 — 음성을 만들기 전에 저장하고 다시 열어도 빠르기가 남는다 */
    pace?: ListeningSpeechPace;
    /** 대본을 쓴 모델(`ListeningGenerateResponse.model.name`) */
    model: string;
  },
): ListeningDraftGroupInput {
  const lines = [
    ...(options.announce
      ? [
          newListeningLine({
            speaker: "N",
            text: item.prompt,
            translation: null,
          }),
        ]
      : []),
    ...item.lines.map(newListeningLine),
  ];
  const choices = item.choices.map((text) => ({
    id: crypto.randomUUID() as string,
    text,
  }));
  return {
    id: crypto.randomUUID(),
    audio: null,
    transcript: {
      revision: 1,
      ...listeningLinesTranscript(lines),
      lines,
      ...(options.pace ? { speechPace: options.pace } : {}),
    },
    questions: [
      {
        id: crypto.randomUUID(),
        prompt: item.prompt,
        choices,
        answerChoiceId: choices[item.answer - 1].id,
        explanation: item.explanation,
        evidence: [],
        evidenceLineIds: item.evidenceLineIds,
        metadata: {
          schemaVersion: 1,
          origin: "teacher_authored",
          sourceRecordId: null,
          assessmentKind: null,
          provider: null,
          year: null,
          round: null,
          month: null,
          level: options.level,
          sourceNumber: null,
          sourceAudioSha256: null,
          sourceQuestionSha256: null,
          questionType: item.type,
          topics: [],
          keywords: [],
          classification: {
            method: "ai",
            model: options.model,
            confidence: null,
          },
          reconstruction: null,
        },
      },
    ],
  };
}
