/**
 * 듣기평가 연습 — 학생에게 보내는 꼴(D-166). 🔴 차례 전에 정답 · 대본 · 해석 · 받아쓰기 답이 새지 않게 여기서만 고른다.
 *
 *  - 듣기: 음원 구간만(글자 없음 — 서일의 LISTEN 화면처럼).
 *  - 문제부터: 발문 · 보기. 정답 번호는 끝난 뒤에만.
 *  - 다시 듣기: 문장 영문 · 문장 구간. 해석은 켰을 때만(두 번째로 틀린 뒤부터 켤 수 있다).
 *  - 받아쓰기: 빈칸 지면만(답 없음). 다시 쓰기 중에는 지난 점수만.
 *  - 끝: 정답 · 대본 전체(영문 + 해석) · 받아쓰기 채점과 문장마다의 정답.
 */
import type {
  ListeningPracticeItem,
  ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  buildDictation,
  itemNames,
  type DictationPart,
  type DictationResult,
} from "./dictation";
import { examDeadline, type ExamGrade, type ExamState } from "./exam";
import { itemRecord, type ItemFlowState, type ItemRecord } from "./flow";

export interface PracticeRunView {
  runId: string;
  revision: number;
  setId: string;
  itemId: string;
  homeworkId: string | null;
  homeworkDate: string | null;
  phase: ItemFlowState["phase"];
  audio: ListeningPracticeItem["audio"];
  sentenceTimes: { index: number; startMs: number; endMs: number }[];
  question: {
    number: number;
    type: string;
    stemKo: string;
    stemImage?: ListeningPracticeItem["stemImage"];
    choices: ListeningPracticeItem["choices"];
  } | null;
  answers: number[];
  wrongCount: number;
  practice: {
    round: number;
    heard: number[];
    translationOn: boolean;
    translationAllowed: boolean;
    sentences: { index: number; speaker: string; en: string; ko?: string }[];
  } | null;
  dictation: {
    form: "basic" | "advanced" | null;
    formChoosable: boolean;
    attempts: number;
    lastScore: number | null;
    passMark: number;
    sheet: { index: number; speaker: string; parts: DictationPart[] }[] | null;
  } | null;
  result: {
    correctAnswer: number;
    record: ItemRecord;
    script: { index: number; speaker: string; en: string; ko: string }[];
    dictation:
      | (Omit<DictationResult, "sentences"> & {
          sentences: (DictationResult["sentences"][number] & {
            answers: string[];
          })[];
        })
      | null;
  } | null;
}

export function projectRun(
  run: {
    id: string;
    revision: number;
    set_id: string;
    item_id: string;
    homework_id: string | null;
    homework_date: string | null;
    state: ItemFlowState;
    dictation_result: DictationResult | null;
  },
  item: ListeningPracticeItem,
): PracticeRunView {
  const state = run.state;
  const names = itemNames(item.sentences);
  const form = state.dictation.form;
  return {
    runId: run.id,
    revision: run.revision,
    setId: run.set_id,
    itemId: run.item_id,
    homeworkId: run.homework_id,
    homeworkDate: run.homework_date,
    phase: state.phase,
    audio: item.audio,
    sentenceTimes: item.sentences.map((s) => ({
      index: s.index,
      startMs: s.startMs,
      endMs: s.endMs,
    })),
    question:
      state.phase === "listen"
        ? null
        : {
            number: item.number,
            type: item.type,
            stemKo: item.stemKo,
            ...(item.stemImage ? { stemImage: item.stemImage } : {}),
            choices: item.choices,
          },
    answers: state.answers,
    wrongCount: state.wrongCount,
    practice:
      state.phase === "practice" && state.practice
        ? {
            round: state.practice.round,
            heard: state.practice.heard,
            translationOn: state.practice.translationOn,
            translationAllowed: state.practice.round >= 2,
            sentences: item.sentences.map((s) => ({
              index: s.index,
              speaker: s.speaker,
              en: s.en,
              ...(state.practice!.translationOn ? { ko: s.ko } : {}),
            })),
          }
        : null,
    dictation:
      state.phase === "dictation"
        ? {
            form,
            formChoosable: form === null,
            attempts: state.dictation.attempts.length,
            lastScore: state.dictation.attempts.at(-1)?.score ?? null,
            passMark: state.policy.passMark,
            sheet: form
              ? item.sentences.map((s) => ({
                  index: s.index,
                  speaker: s.speaker,
                  parts: buildDictation(s.en, form, names).parts,
                }))
              : null,
          }
        : null,
    result:
      state.phase === "done"
        ? {
            correctAnswer: item.answer,
            record: itemRecord(state),
            script: item.sentences.map((s) => ({
              index: s.index,
              speaker: s.speaker,
              en: s.en,
              ko: s.ko,
            })),
            dictation: run.dictation_result
              ? {
                  ...run.dictation_result,
                  sentences: run.dictation_result.sentences.map((r) => ({
                    ...r,
                    answers: buildDictation(
                      item.sentences[r.index]!.en,
                      run.dictation_result!.form,
                      names,
                    ).answers,
                  })),
                }
              : null,
          }
        : null,
  };
}

export interface PracticeExamView {
  examId: string;
  revision: number;
  setId: string;
  startedAt: string;
  finished: boolean;
  total: number;
  current: number;
  /** 지금 문항이 저절로 넘어가는 시각 */
  deadline: string | null;
  item: {
    number: number;
    type: string;
    stemKo: string;
    stemImage?: ListeningPracticeItem["stemImage"];
    choices: ListeningPracticeItem["choices"];
    audio: ListeningPracticeItem["audio"];
    choice: number | null;
    audioEnded: boolean;
  } | null;
  /** 끝난 뒤에만 — 문항마다 정답 번호를 붙인다 */
  grade: (ExamGrade & { answers: Record<string, number> }) | null;
}

export function projectExam(
  exam: {
    id: string;
    revision: number;
    set_id: string;
    state: ExamState;
    grade: ExamGrade | null;
  },
  set: ListeningPracticeSet,
): PracticeExamView {
  const state = exam.state;
  const finished = state.finishedAt !== null;
  const shape = finished ? null : state.items[state.current]!;
  const item = shape ? set.items.find((i) => i.itemId === shape.itemId)! : null;
  const entry = finished ? null : state.entries[state.current]!;
  const deadline = examDeadline(state);
  return {
    examId: exam.id,
    revision: exam.revision,
    setId: exam.set_id,
    startedAt: state.startedAt,
    finished,
    total: state.items.length,
    current: state.current,
    deadline: deadline === null ? null : new Date(deadline).toISOString(),
    item:
      item && entry
        ? {
            number: item.number,
            type: item.type,
            stemKo: item.stemKo,
            ...(item.stemImage ? { stemImage: item.stemImage } : {}),
            choices: item.choices,
            audio: item.audio,
            choice: entry.choice,
            audioEnded: entry.audioEndedAt !== null,
          }
        : null,
    grade:
      finished && exam.grade
        ? {
            ...exam.grade,
            answers: Object.fromEntries(
              state.items.map((i) => [i.itemId, i.answer]),
            ),
          }
        : null,
  };
}
