/**
 * 듣기평가 연습 — 학생에게 보내는 꼴(D-166). 🔴 차례 전에 정답 · 대본 · 해석 · 받아쓰기 답이 새지 않게 여기서만 고른다.
 *
 *  - 듣기: 음원 구간만(글자 없음 — 서일의 LISTEN 화면처럼).
 *  - 문제부터: 발문 · 보기. 정답 번호는 끝난 뒤에만.
 *  - 다시 듣기: 문장 영문 · 문장 구간. 해석은 켰을 때만(두 번째로 틀린 뒤부터 켤 수 있다).
 *  - 받아쓰기: 빈칸 지면과 **빈칸마다의 답**(원장님 2026-12-11 — 서일처럼 글자마다 판정: 화면이 `acceptedPrefix` 로
 *    맞는 글자만 받고 틀린 글자에는 칸이 잠깐 빨갛게). 🔴 이 문항의 답을 낸 뒤(받아쓰기 단계)에만, 이 문항의 것만 —
 *    듣기 · 문제 · 다시 듣기 · 실전 화면에는 없다(`listeningPracticeWire.test.ts` 가 잰다). 끝낸 받아쓰기의 점수는
 *    서버가 대본 전체 글로 다시 견줘 정한다(화면이 보낸 글을 믿지 않는다).
 *  - 끝: 정답 · 대본 전체(영문 + 해석) · 받아쓰기 채점과 문장마다의 정답.
 */
import type { PracticeRelistenAdvance } from "@/contracts/listeningPracticeHttp.contract";
import type { ListeningPracticeItem } from "@/contracts/listeningPractice.contract";
import {
  buildDictation,
  itemNames,
  type DictationPart,
  type DictationResult,
} from "./dictation";
import { examDeadline, type ExamGrade, type ExamState } from "./exam";
import {
  currentBlock,
  itemRecord,
  nextBlockKind,
  type ItemFlowState,
  type ItemRecord,
} from "./flow";
import type { PracticeBlock } from "@/contracts/listeningPracticeSteps.contract";
import type { OwnListeningItem } from "@/contracts/listeningPracticeOwn.contract";
import { isWholeListen } from "./wholeListen";

export interface PracticeRunView {
  runId: string;
  /**
   * 서버의 지금 시각(ISO · 학생 화면 갈래 2026-12-11) — 이 응답을 지은 때. 화면은 기기 시계와의 차를 재어 마감 · 남은 시간을
   * 서버 시각으로 센다(기기 시계가 앞서 재생 중에 저절로 넘기기를 보내지 않게).
   */
  serverNow: string;
  revision: number;
  setId: string;
  /**
   * 이 판이 연 세트 판(문항 · 보기 · 정답 · 문장을 이 판에서 읽는다) — 그림 주소의 판(`practiceMediaPaths.image(setId, setVersion, 열쇠)`).
   * 세트가 고쳐져 판이 올라도 연 판 그대로다(세트 저장소 2차 검토 2B1)
   */
  setVersion: number;
  itemId: string;
  homeworkId: string | null;
  homeworkDate: string | null;
  phase: ItemFlowState["phase"];
  /** 이 판의 받아쓰기 형 — 판을 열 때 정해진다. 열린 판을 다른 형으로 다시 열어도 이 값이 온다(검토 S2) */
  dictationForm: "basic" | "advanced";
  /** 수정안 판이면 true(`ItemFlowPolicy.revised`) — 화면이 듣기에서 문제를 같이 그린다 · 아니면 칸 없음 */
  revised?: true;
  /**
   * 문제풀이 단계가 있는 과제의 판만(원장님 2026-12-22 · `policy.steps`) — 지금 칸과 그 칸에서 보일 것.
   * 정답 · 대본 · 해석은 그 칸에 왔을 때만 나간다.
   */
  steps?: {
    listen: "together" | "after";
    /** 칸에 들어온 횟수 — 같은 종류의 칸이 이어져도 화면이 «새 칸»임을 안다 */
    turn: number;
    /** 지금 칸 — 듣기 · 문제와 문항 끝이면 null */
    block: PracticeBlock | null;
    /** 이 칸을 마치면 갈 칸의 종류(없으면 «end») — 답에 따라 갈리는 칸이면 null */
    next: PracticeBlock["kind"] | "end" | null;
    /** 정답 · 해설 칸에서만 */
    explain: {
      correctAnswer: number;
      script: { index: number; speaker: string; en: string; ko: string }[];
    } | null;
  };
  /**
   * 다시 듣기 넘어가기(원장님 2026-12-11) — 판을 열 때 정해져 판 동안 바뀌지 않는다(숙제 판은 숙제의 값 · 혼자 연습은 종류
   * 기본값). `manual` = 한 문장 끝나면 멈춤 · `auto` = 0.8초 쉬고 다음 문장. 이 값이 없던 옛 판은 `manual`.
   */
  relistenAdvance: PracticeRelistenAdvance;
  audio: ListeningPracticeItem["audio"];
  /**
   * 문장마다 시각이 없는 문항(직접 녹음) — 다시 듣기는 음원을 통째로 한 번이다. `sentenceTimes` 는 음원 구간 하나, 다시 듣기의
   * `sentences` 는 읽기만 하는 대본(시각이 없다 · «대본 없이»면 비어 있다). 그 밖의 문항에는 칸이 없다
   */
  whole?: true;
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
    form: "basic" | "advanced";
    attempts: number;
    lastScore: number | null;
    passMark: number;
    /** 문장마다 빈칸 지면과 빈칸 차례의 답 — 받아쓰기 단계에서만 */
    sheet: {
      index: number;
      speaker: string;
      parts: DictationPart[];
      answers: string[];
      /** 그 문장의 해석 — 수정안과, 해석을 켠 받아쓰기 칸만 */
      ko?: string;
    }[];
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
    set_version: number;
    item_id: string;
    homework_id: string | null;
    homework_date: string | null;
    state: ItemFlowState;
    dictation_result: DictationResult | null;
  },
  item: ListeningPracticeItem | OwnListeningItem,
  serverNow: string,
): PracticeRunView {
  const state = run.state;
  const whole = isWholeListen(item);
  /** 읽을 대본 */
  const lines = whole
    ? ("script" in item && item.script ? item.script : []).map((line) => ({
        ...line,
        // 누가 말하는지 적지 않은 줄
        speaker: line.speaker ?? "",
      }))
    : item.sentences;
  const names = itemNames(item.sentences);
  const form = state.dictation.form;
  const steps = state.policy.steps;
  const block = currentBlock(state);
  const relisten = block?.kind === "relisten" ? block : null;
  const script = () =>
    lines.map((s, index) => ({
      index,
      speaker: s.speaker,
      en: s.en,
      ko: s.ko,
    }));
  /** 듣는 동안 문제 · 보기를 같이 보이나 */
  const together = steps ? steps.listen === "together" : state.policy.revised;
  // 단계 구성이 있으면 이 칸에서 한 것만 — 앞 받아쓰기 칸의 횟수 · 점수가 따라오지 않게
  const tries = steps
    ? state.dictation.attempts.slice(state.cursor?.tried ?? 0)
    : state.dictation.attempts;
  const dictationKo =
    block?.kind === "dictation" ? block.ko : state.policy.revised === true;
  return {
    runId: run.id,
    serverNow,
    revision: run.revision,
    setId: run.set_id,
    setVersion: run.set_version,
    itemId: run.item_id,
    homeworkId: run.homework_id,
    homeworkDate: run.homework_date,
    phase: state.phase,
    dictationForm: form,
    relistenAdvance:
      relisten?.advance ?? state.policy.relistenAdvance ?? "manual",
    audio: item.audio,
    ...(whole ? { whole: true as const } : {}),
    sentenceTimes: (whole ? [item.audio] : item.sentences).map((s, index) => ({
      index,
      startMs: s.startMs,
      endMs: s.endMs,
    })),
    // 수정안은 듣는 동안에도 문제와 보기를 보인다(원장님 2026-12-14 «실전처럼»)
    ...(state.policy.revised ? { revised: true as const } : {}),
    ...(steps
      ? {
          steps: {
            listen: steps.listen,
            turn: state.cursor?.turn ?? 0,
            block: state.phase === "done" ? null : block,
            next: nextBlockKind(state),
            explain:
              state.phase === "practice" && block?.kind === "explain"
                ? { correctAnswer: item.answer, script: script() }
                : null,
          },
        }
      : {}),
    question:
      state.phase === "listen" && !together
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
      state.phase === "practice" && state.practice && (!steps || relisten)
        ? {
            round: state.practice.round,
            heard: state.practice.heard,
            translationOn: state.practice.translationOn,
            translationAllowed: relisten
              ? relisten.text === "enKo"
              : state.practice.round >= 2,
            sentences: (whole && relisten?.text === "none" ? [] : lines).map(
              (s, index) => ({
                index,
                speaker: s.speaker,
                // «대본 없이» 듣는 칸은 영문도 싣지 않는다
                en: relisten?.text === "none" ? "" : s.en,
                ...(state.practice!.translationOn ? { ko: s.ko } : {}),
              }),
            ),
          }
        : null,
    dictation:
      state.phase === "dictation"
        ? {
            form,
            attempts: tries.length,
            lastScore: tries.at(-1)?.score ?? null,
            passMark: state.policy.passMark,
            sheet: item.sentences.map((s) => {
              const sheet = buildDictation(s.en, form, names);
              return {
                index: s.index,
                speaker: s.speaker,
                parts: sheet.parts,
                answers: sheet.answers,
                // 수정안은 받아쓰기에서 해석을 처음부터 보인다 · 단계 구성은 그 칸이 고른 대로
                ...(dictationKo ? { ko: s.ko } : {}),
              };
            }),
          }
        : null,
    result:
      state.phase === "done"
        ? {
            correctAnswer: item.answer,
            record: itemRecord(state),
            script: script(),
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
  /**
   * 서버의 지금 시각(ISO · 학생 화면 갈래 2026-12-11) — 이 응답을 지은 때. 화면은 기기 시계와의 차를 재어 마감 · 남은 시간을
   * 서버 시각으로 센다(기기 시계가 앞서 재생 중에 저절로 넘기기를 보내지 않게).
   */
  serverNow: string;
  revision: number;
  /** 회차 하나를 푸는 실전의 세트. 과제의 판은 문항마다 달라 첫 문항의 것이다 — 화면은 문항의 것(`step.items` · `wrong`)을 쓴다 */
  setId: string;
  /** 실전을 시작한 세트 판 — 그림 주소의 판(`practiceMediaPaths.image(setId, setVersion, 열쇠)` · 2차 2B1) */
  setVersion: number;
  /** «실전처럼» 낸 과제의 하루 판이면 그 과제 — 혼자 하는 실전에는 칸이 없다 */
  homework?: { homeworkId: string; date: string; passMark: number };
  startedAt: string;
  finished: boolean;
  /** 서버의 시각으로 끝났다(마지막 «다음»을 누르지 않았다) — 결과 화면 · 리포트의 «시간 끝» */
  timeUp: boolean;
  /** 문항 수(채점 · 점수의 분모) */
  total: number;
  /** 걸음 수 — 걸음은 문항 하나 또는 한 담화를 같이 쓰는 묶음(고2 · 고3 19 · 20번 · 원장님 2026-12-11) */
  steps: number;
  /** 지금 걸음(사건의 `index`) */
  current: number;
  /** 지금 걸음이 저절로 넘어가는 시각 */
  deadline: string | null;
  /** 지금 걸음 — 음원은 한 구간 · 한 번, 물음은 하나 또는 묶음 둘(한 화면에 차례대로) */
  step: {
    audio: ListeningPracticeItem["audio"];
    /** 이 걸음을 이미 틀었나 — 실전은 한 번 듣기 */
    played: boolean;
    audioEnded: boolean;
    items: {
      itemId: string;
      /** 문항이 든 세트와 그 판 — 그림 주소에 싣는다 */
      setId: string;
      setVersion: number;
      /** 회차의 번호 · 과제의 판은 판 안의 차례(회차가 섞여 번호가 겹친다) */
      number: number;
      type: string;
      stemKo: string;
      stemImage?: ListeningPracticeItem["stemImage"];
      choices: ListeningPracticeItem["choices"];
      choice: number | null;
    }[];
  } | null;
  /** 끝난 뒤에만 — 문항마다 정답 번호를 붙인다. 점수에 등급 · 학년 이름은 없다. 다시 보기는 횟수 제한 없음 */
  grade: (ExamGrade & { answers: Record<string, number> }) | null;
  /** 끝난 뒤에만 — 틀린 문항(안 고른 것 포함). «틀린 문항 연습하기»가 이 문항들로 연습 판을 연다 */
  wrong:
    | {
        itemId: string;
        setId: string;
        number: number;
        type: string;
        /** 이 과제에서 다시 해 봤다 — 과제의 판만 */
        practiced?: true;
      }[]
    | null;
}

/** 판의 문항 하나(`state.items` 와 같은 자리) */
export interface ExamQuestion {
  item: ListeningPracticeItem | OwnListeningItem;
  setId: string;
  version: number;
}

export function projectExam(
  exam: {
    id: string;
    revision: number;
    state: ExamState;
    grade: ExamGrade | null;
  },
  items: readonly ExamQuestion[],
  serverNow: string,
  /** 과제의 판 — 과제와, 끝난 뒤 다시 해 본 문항 */
  homework?: NonNullable<PracticeExamView["homework"]> & {
    practiced: ReadonlySet<string>;
  },
): PracticeExamView {
  const state = exam.state;
  const finished = state.finishedAt !== null;
  // 채점은 한 곳 — 적힌 판은 `persistExam` 이, 시각으로 막 끝난(아직 안 적힌) 판은 서비스의 `settledExam` 이 채운다
  const grade = finished ? exam.grade : null;
  const step = finished ? null : state.steps[state.current]!;
  const numberOf = (position: number) =>
    homework ? position + 1 : items[position]!.item.number;
  const questions = step
    ? step.items.map((position) => ({
        ...items[position]!,
        number: numberOf(position),
        choice: state.entries[position]!.choice,
      }))
    : [];
  const deadline = examDeadline(state);
  return {
    examId: exam.id,
    serverNow,
    revision: exam.revision,
    setId: items[0]!.setId,
    setVersion: items[0]!.version,
    ...(homework
      ? {
          homework: {
            homeworkId: homework.homeworkId,
            date: homework.date,
            passMark: homework.passMark,
          },
        }
      : {}),
    startedAt: state.startedAt,
    finished,
    timeUp: finished && state.timeUp === true,
    total: state.items.length,
    steps: state.steps.length,
    current: state.current,
    deadline: deadline === null ? null : new Date(deadline).toISOString(),
    step: step
      ? {
          // 묶음의 물음은 같은 구간이다(`examSteps` 가 그렇게 묶었다) — 첫 물음의 것을 쓴다
          audio: questions[0]!.item.audio,
          played: step.playedAt !== null,
          audioEnded: step.audioEndedAt !== null,
          items: questions.map(({ item, setId, version, number, choice }) => ({
            itemId: item.itemId,
            setId,
            setVersion: version,
            number,
            type: item.type,
            stemKo: item.stemKo,
            ...(item.stemImage ? { stemImage: item.stemImage } : {}),
            choices: item.choices,
            choice,
          })),
        }
      : null,
    grade: grade
      ? {
          ...grade,
          answers: Object.fromEntries(
            state.items.map((i) => [i.itemId, i.answer]),
          ),
        }
      : null,
    wrong: grade
      ? grade.items.flatMap((i, position) =>
          i.correct
            ? []
            : [
                {
                  itemId: i.itemId,
                  setId: items[position]!.setId,
                  number: numberOf(position),
                  type: i.type,
                  ...(homework?.practiced.has(i.itemId)
                    ? { practiced: true as const }
                    : {}),
                },
              ],
        )
      : null,
  };
}
