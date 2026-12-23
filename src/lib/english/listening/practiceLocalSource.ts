/**
 * 듣기평가 연습 — 서버 없이 도는 원천(D-166). `/dev/listening-practice` 와 화면 시험이 쓴다.
 *
 * 오늘의 기억의 `createLocalFadingSource` 와 같은 결: 화면은 `PracticeSource` 하나만 알고, 이 원천은 **서버가 쓰는
 * 순수 함수 그대로**(`flow` · `exam` · `dictation` · `view` 의 `projectRun` · `projectExam`)로 메모리 표를 돌린다.
 * 그래서 화면이 받는 꼴 · 차례 · 거절은 학생 API 와 같다. 세트는 메모리 목록이나 읽기 전용 목록에서 읽는다.
 *
 * 서버와 다른 것: 표가 메모리다(새로 고침하면 처음부터) · 숙제는 부르는 쪽이 준 «오늘 몫» 하나만 ·
 * 잠금(`EXAM_OPEN` · `HOMEWORK_FIRST`)은 서버만 본다. 시각은 기기의 시계다(서버처럼 «듣기 끝»의 이른 한계를 잰다).
 *
 * 서버와 같게 맞춘 것(검토 S6): 사건은 판 번호를 **마지막 기다림 뒤에** 견주고 바로 적는다 — 같은 번호로 동시에 온 사건
 * 둘 가운데 하나는 `CONFLICT`(서버의 트랜잭션과 같다). 회차 기록의 «한 번에»는 서버의 셈 그대로 — 문항마다 첫 답
 * (혼자 연습 · 실전 · 숙제 가운데 답한 시각이 가장 이른 것 · `firstAnswers` · `examAttempts`)과 `roundReport`.
 * «이어 할 번호»는 서버에 묻는 중인 칸이라(검토 F7) 여기서 짓는다 — 혼자 연습에서 끝낸 문항 다음의 첫 번호.
 */
import type {
  ListeningPracticeGrade,
  ListeningPracticeItem,
} from "@/contracts/listeningPractice.contract";
import type { PracticeHomeworkMode } from "@/contracts/listeningPracticeSteps.contract";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type {
  PracticeCalendarEntry,
  PracticeStudentCalendar,
} from "@/contracts/listeningPracticeHttp.contract";
import { PracticeSourceError } from "@/components/learn/english-listening/practice/source";
import type {
  PracticeDictationForm,
  PracticeExamView,
  PracticeRoundRecord,
  PracticeRunView,
  PracticeSetProgress,
  PracticeTodayHomework,
} from "@/components/learn/english-listening/practice/types";
import {
  memoryPracticeCatalog,
  roundSet,
  type PracticeCatalog,
} from "./practice/catalog";
import {
  itemNames,
  scoreDictation,
  type DictationResult,
} from "./practice/dictation";
import {
  advanceExam,
  examSteps,
  gradeExam,
  passedItems,
  settleExam,
  startExam,
  type ExamGrade,
  type ExamState,
} from "./practice/exam";
import {
  advanceItem,
  itemRecord,
  startItem,
  type ItemFlowEvent,
  type ItemFlowPolicy,
  type ItemFlowState,
} from "./practice/flow";
import {
  examAttempts,
  firstAnswers,
  homeworkExamDay,
  resumeNumber,
  roundReport,
  type AnswerAttempt,
} from "./practice/report";
import { projectExam, projectRun, type ExamQuestion } from "./practice/view";
import { kstDateOf } from "@/lib/kstDate";

/**
 * 메모리 원천의 세트 판 — 세트를 한 판만 쥐므로 늘 1(세트 저장소의 첫 판과 같은 수). 서버 행처럼 판 · 실전 행에 싣고 꼴
 * (`projectRun` · `projectExam`)이 그림 주소의 판으로 내보낸다(세트 저장소 `b9f542cb7` — 교사 화면 2차 검토 «합침 타입 오류 둘»).
 */
const LOCAL_SET_VERSION = 1;

interface RunRow {
  id: string;
  revision: number;
  set_id: string;
  set_version: number;
  item_id: string;
  homework_id: string | null;
  homework_date: string | null;
  state: ItemFlowState;
  dictation_result: DictationResult | null;
}
interface ExamRow {
  id: string;
  revision: number;
  set_id: string;
  set_version: number;
  /** «실전처럼» 낸 과제의 하루 판이면 그 과제 — 혼자 하는 실전은 null */
  homework: LocalPracticeHomework | null;
  state: ExamState;
  grade: ExamGrade | null;
}

/** 부르는 쪽이 주는 «오늘 숙제» 하나 — 세트 · 문항 · 교사의 설정 */
export interface LocalPracticeHomework {
  homeworkId: string;
  /** 푸는 방식 — 없으면 한 문항씩 */
  mode?: PracticeHomeworkMode;
  date: string;
  setId: string;
  itemIds: string[];
  policy: ItemFlowPolicy;
}

const SELF_POLICY = {
  dictationScope: "all",
  passMark: 70,
  retryBelowPass: false,
} as const;

const FLOW_STATUS: Record<string, number> = { INVALID: 400 };

export type LocalPracticeSets =
  | { sets: readonly unknown[]; catalog?: never }
  | { sets?: never; catalog: PracticeCatalog };

export function createLocalPracticeSource(
  input: LocalPracticeSets & {
    grade?: ListeningPracticeGrade | null;
    homework?: LocalPracticeHomework | null;
    /** 회차 음원 · 그림 주소 — 시연은 `/dev/listening-practice/media/…` · 시험은 아무 글 */
    setAudioUrl: (setId: string, assetId: string) => string;
    imageUrl: (setId: string, setVersion: number, key: string) => string;
    now?: () => Date;
    newId?: () => string;
    /**
     * 학생 달력 — 시연 · 시험이 지어 준다. 없으면 오늘 과제 하나의 오늘 칸만(메모리 원천은 과제의 차례를 모른다)
     */
    calendar?: (month: string) => PracticeStudentCalendar;
    /** 음원을 못 틀었을 때의 까닭 — 시연은 음원 길에 첫 바이트를 묻는다 · 없으면 «까닭 모름»(null) */
    mediaProblem?: (url: string) => Promise<PracticeSourceError | null>;
  },
): PracticeSource {
  const catalog = input.catalog ?? memoryPracticeCatalog(input.sets);
  const now = input.now ?? (() => new Date());
  let counter = 0;
  const newId =
    input.newId ??
    (() =>
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`);
  const runs = new Map<string, RunRow>();
  const exams = new Map<string, ExamRow>();

  async function setItem(setId: string, itemId: string) {
    const set = await catalog.get(setId);
    const item = set?.items.find((i) => i.itemId === itemId);
    if (!set || !item)
      throw new PracticeSourceError(
        404,
        "NOT_FOUND",
        "듣기평가 연습을 찾을 수 없습니다.",
      );
    return { set, item };
  }
  function ownRun(runId: string) {
    const run = runs.get(runId);
    if (!run)
      throw new PracticeSourceError(
        404,
        "NOT_FOUND",
        "듣기평가 연습을 찾을 수 없습니다.",
      );
    return run;
  }
  const view = async (run: RunRow): Promise<PracticeRunView> =>
    projectRun(
      run,
      (await setItem(run.set_id, run.item_id)).item,
      now().toISOString(),
    );
  async function examView(row: ExamRow): Promise<PracticeExamView> {
    const questions: ExamQuestion[] = [];
    for (const { itemId } of row.state.items)
      questions.push({
        item: (await setItem(row.set_id, itemId)).item,
        setId: row.set_id,
        version: row.set_version,
      });
    const hw = row.homework;
    return projectExam(
      row,
      questions,
      now().toISOString(),
      hw
        ? {
            homeworkId: hw.homeworkId,
            date: hw.date,
            passMark: hw.policy.passMark,
            practiced: new Set(
              [...runs.values()]
                .filter(
                  (r) =>
                    r.homework_id === hw.homeworkId && r.state.phase === "done",
                )
                .map((r) => r.item_id),
            ),
          }
        : undefined,
    );
  }
  /** 문항들로 실전 한 판을 연다 */
  function openExam(
    setId: string,
    items: readonly ListeningPracticeItem[],
    homework: LocalPracticeHomework | null,
  ): ExamRow {
    const row: ExamRow = {
      id: newId(),
      revision: 1,
      set_id: setId,
      set_version: LOCAL_SET_VERSION,
      homework,
      grade: null,
      state: startExam(
        items.map((i) => ({
          itemId: i.itemId,
          type: i.type,
          answer: i.answer,
          choiceCount: i.choices.length,
        })),
        examSteps({ items }),
        now().toISOString(),
      ),
    };
    exams.set(row.id, row);
    return row;
  }
  const homeworkExam = (hw: LocalPracticeHomework) =>
    [...exams.values()].find((e) => e.homework?.homeworkId === hw.homeworkId);
  function persistExam(row: ExamRow, state: ExamState): ExamRow {
    if (state === row.state) return row;
    const next: ExamRow = {
      ...row,
      revision: row.revision + 1,
      state,
      grade: state.finishedAt ? gradeExam(state) : null,
    };
    exams.set(row.id, next);
    return next;
  }
  const kstDate = (iso: string) => kstDateOf(new Date(iso));
  /** 문항마다 첫 답 — 서버 `firstTryFrom` 과 같은 셈(실전에서 잇는 판은 빼고, 답한 시각이 가장 이른 것) */
  function firstTry() {
    const at = now().toISOString();
    const attempts: AnswerAttempt[] = [];
    for (const run of runs.values())
      if (!run.state.fromExam && run.state.firstTryCorrect !== null) {
        const answeredAt = run.state.firstAnsweredAt ?? run.state.startedAt;
        attempts.push({
          itemId: run.item_id,
          kind: run.homework_id ? "homework" : "self",
          sourceId: run.id,
          answeredAt,
          date: kstDate(answeredAt),
          correct: run.state.firstTryCorrect,
        });
      }
    for (const exam of exams.values())
      attempts.push(
        ...examAttempts(
          exam.id,
          settleExam(exam.state, at),
          kstDate,
          exam.homework ? "homework" : "exam",
        ),
      );
    return firstAnswers(attempts);
  }
  /** 회차 하나의 기록 — 서버 `studentRecords` 의 회차 줄과 같은 셈. 판도 실전도 없으면 null */
  function roundOf(set: {
    setId: string;
    items: readonly { itemId: string; number: number; type: string }[];
  }) {
    const mine = [...runs.values()].filter((r) => r.set_id === set.setId);
    const touched =
      mine.length > 0 ||
      [...exams.values()].some((e) => e.set_id === set.setId);
    if (!touched) return null;
    const first = firstTry();
    const report = roundReport(
      set,
      mine.map((r) => ({
        itemId: r.item_id,
        record: itemRecord(r.state),
        startedAt: r.state.startedAt,
      })),
      (itemId) => first.get(itemId) ?? null,
    );
    return { report, runs: mine };
  }
  /** 이어 할 번호 — 서버와 같은 함수(`resumeNumber` — 혼자 연습 판의 회독 · 숙제 판은 세지 않는다 · 연습 서버 §0 47) */
  function resumeOf(
    set: { items: readonly { itemId: string; number: number }[] },
    mine: readonly RunRow[],
  ): number | null {
    return resumeNumber(
      set.items,
      mine.map((r) => ({
        itemId: r.item_id,
        done: itemRecord(r.state).done,
        homework: r.homework_id !== null,
      })),
    );
  }
  function progressOf(set: {
    setId: string;
    items: readonly { itemId: string; number: number; type: string }[];
  }): PracticeSetProgress | null {
    const round = roundOf(set);
    if (!round) return null;
    return {
      firstTry: round.report.firstTryCorrect,
      done: round.report.done,
      dictationAverage: round.report.averageScore,
      resumeNumber: resumeOf(set, round.runs),
    };
  }

  const source: PracticeSource = {
    setAudioUrl: input.setAudioUrl,
    imageUrl: input.imageUrl,
    // 메모리 원천에는 «걸음만 든 음원»이 없다 — 회차 음원에서 지금 걸음의 구간을 튼다
    examClip: (exam) =>
      exam.step && !exam.finished
        ? {
            url: input.setAudioUrl(exam.setId, exam.step.audio.assetId),
            startMs: exam.step.audio.startMs,
            endMs: exam.step.audio.endMs,
          }
        : null,
    async studentGrade() {
      return input.grade ?? null;
    },
    async sets() {
      return (await catalog.summaries()).map((s) => ({
        setId: s.setId,
        grade: s.grade,
        year: s.year,
        round: s.round,
        kind: s.kind,
        items: s.items.length,
        progress: progressOf(s),
      }));
    },
    async setItems(setId) {
      const set = await catalog.get(setId);
      if (!set) return null;
      return {
        items: set.items.map((i) => ({
          itemId: i.itemId,
          number: i.number,
          type: i.type,
        })),
        resumeNumber: resumeOf(
          set,
          [...runs.values()].filter((r) => r.set_id === setId),
        ),
      };
    },
    async roundRecord(setId) {
      const set = await catalog.get(setId);
      const round = set ? roundOf(set) : null;
      if (!set || !round) return null;
      const record: PracticeRoundRecord = {
        setId,
        total: set.items.length,
        done: round.report.done,
        firstTryCorrect: round.report.firstTryCorrect,
        dictationAverage: round.report.averageScore,
        sentencePlays: round.report.items.reduce(
          (n, i) => n + (i.record?.sentencePlays ?? 0),
          0,
        ),
        byType: round.report.byType,
        // 문항 칸 — 서버 `studentRecords` 와 같은 꼴(연습 서버 §0 52)
        items: round.report.items.map((i) => ({
          itemId: i.itemId,
          number: i.number,
          type: i.type,
          done: i.record?.done === true,
          firstTryCorrect: i.firstTry,
          dictationFirstScore: i.record?.dictationFirstScore ?? null,
          dictationFirstPassed: i.record?.dictationFirstPassed ?? null,
          sentencePlays: i.record?.sentencePlays ?? 0,
          elapsedMs: i.record?.elapsedMs ?? null,
        })),
      };
      return record;
    },
    mediaProblem: input.mediaProblem ?? (async () => null),
    async today() {
      const hw = input.homework;
      const date = hw?.date ?? kstDateOf(now());
      if (!hw) return { date, homeworks: [] };
      const set = (await catalog.summaries()).find(
        (set) => set.setId === hw.setId,
      );
      const row = hw.mode === "exam" ? homeworkExam(hw) : undefined;
      const exam =
        row && persistExam(row, settleExam(row.state, now().toISOString()));
      const passed = exam && passedItems(exam.state);
      const homework: PracticeTodayHomework = {
        homeworkId: hw.homeworkId,
        policy: hw.policy,
        ...(hw.mode === "exam"
          ? {
              mode: hw.mode,
              exam: exam
                ? {
                    examId: exam.id,
                    ...homeworkExamDay(
                      { ...exam, homework_date: hw.date },
                      hw.policy.passMark,
                    ),
                  }
                : null,
            }
          : {}),
        late: [],
        items: hw.itemIds.map((itemId, position) => {
          const item = set?.items.find((i) => i.itemId === itemId);
          const run = [...runs.values()].find(
            (r) =>
              r.homework_id === hw.homeworkId &&
              r.homework_date === hw.date &&
              r.item_id === itemId,
          );
          return {
            setId: hw.setId,
            itemId,
            grade: set?.grade ?? null,
            year: set?.year ?? null,
            round: set?.round ?? null,
            kind: set?.kind ?? null,
            number: item?.number ?? null,
            type: item?.type ?? null,
            ...(hw.mode === "exam"
              ? {
                  runId: null,
                  status: !passed
                    ? "todo"
                    : passed.has(position)
                      ? "done"
                      : "doing",
                }
              : {
                  runId: run?.id ?? null,
                  status: !run
                    ? "todo"
                    : run.state.phase === "done"
                      ? "done"
                      : "doing",
                }),
          };
        }),
      };
      return { date, homeworks: [homework] };
    },

    async calendar(month) {
      if (input.calendar) return input.calendar(month);
      const { date, homeworks } = await source.today();
      const entries = homeworks.map((hw): PracticeCalendarEntry => {
        const first = hw.items[0];
        const done = hw.items.filter((i) => i.status === "done").length;
        return {
          homeworkId: hw.homeworkId,
          mode: hw.mode ?? "steps",
          grade: first?.grade ?? null,
          year: first?.year ?? null,
          round: first?.round ?? null,
          kind: first?.kind ?? null,
          moreSets: 0,
          planned: hw.items.length,
          done,
          firstTryCorrect: null,
          score: hw.exam?.finished ? hw.exam.score : null,
          state:
            done >= hw.items.length
              ? "done"
              : done || hw.items.some((i) => i.status === "doing")
                ? "partial"
                : "open",
          canDo: done < hw.items.length,
        };
      });
      return {
        month,
        today: date,
        days:
          entries.length && date.startsWith(month)
            ? [{ date, homeworks: entries }]
            : [],
        upcoming: [],
      };
    },

    async startRun(start) {
      const { item } = await setItem(start.setId, start.itemId);
      const homework = start.homeworkId ? input.homework : null;
      if (
        start.homeworkId &&
        (!homework || homework.homeworkId !== start.homeworkId)
      )
        throw new PracticeSourceError(
          404,
          "NOT_FOUND",
          "듣기평가 연습을 찾을 수 없습니다.",
        );
      if (homework && !homework.itemIds.includes(start.itemId))
        throw new PracticeSourceError(
          409,
          "NOT_TODAY",
          "그날 과제에 없는 문항입니다.",
        );
      if (!homework && !start.dictationForm)
        throw new PracticeSourceError(
          400,
          "VALIDATION_ERROR",
          "혼자 연습은 받아쓰기 형을 골라 주세요.",
        );
      const homeworkDate = homework
        ? (start.homeworkDate ?? homework.date)
        : null;
      const existing = [...runs.values()].find((r) =>
        homework
          ? r.homework_id === homework.homeworkId &&
            r.homework_date === homeworkDate &&
            r.item_id === start.itemId
          : r.homework_id === null &&
            r.item_id === start.itemId &&
            r.state.phase !== "done",
      );
      if (existing) return view(existing);
      if (homework?.mode === "exam" && !start.fromExamId)
        throw new PracticeSourceError(
          409,
          "EXAM_HOMEWORK",
          "실전처럼 푸는 과제입니다. 화면을 새로 고쳐 시작해 주세요.",
        );
      let carried: { examId: string } | undefined;
      if (start.fromExamId) {
        const exam = exams.get(start.fromExamId);
        const graded = exam?.grade?.items.find(
          (i) => i.itemId === start.itemId,
        );
        if (
          !exam ||
          !graded ||
          exam.set_id !== start.setId ||
          exam.homework?.homeworkId !== homework?.homeworkId
        )
          throw new PracticeSourceError(
            404,
            "NOT_FOUND",
            "듣기평가 연습을 찾을 수 없습니다.",
          );
        if (graded.correct)
          throw new PracticeSourceError(
            409,
            "NOT_WRONG",
            "실전에서 맞힌 문항입니다.",
          );
        carried = { examId: exam.id };
      }
      const policy: ItemFlowPolicy = homework
        ? { ...homework.policy, ...(start.revised ? { revised: true } : {}) }
        : {
            ...SELF_POLICY,
            dictationForm: start.dictationForm as PracticeDictationForm,
            ...(start.revised ? { revised: true } : {}),
          };
      const row: RunRow = {
        id: newId(),
        revision: 1,
        set_id: start.setId,
        set_version: LOCAL_SET_VERSION,
        item_id: start.itemId,
        homework_id: homework?.homeworkId ?? null,
        homework_date: homeworkDate,
        dictation_result: null,
        state: startItem(
          {
            sentenceCount: item.sentences.length,
            choiceCount: item.choices.length,
            answer: item.answer,
            audioMs: item.audio.endMs - item.audio.startMs,
            sentenceMs: item.sentences.map((x) => x.endMs - x.startMs),
          },
          policy,
          now().toISOString(),
          carried,
        ),
      };
      runs.set(row.id, row);
      return view(row);
    },

    async getRun(runId) {
      return view(ownRun(runId));
    },

    async runEvent(runId, revision, event) {
      const { item } = await setItem(
        ownRun(runId).set_id,
        ownRun(runId).item_id,
      );
      // 판 번호는 마지막 기다림 뒤에 견주고, 그 사이 기다림 없이 적는다 — 같은 번호로 동시에 온 둘 가운데 하나는 CONFLICT(검토 S6)
      const run = ownRun(runId);
      if (run.revision !== revision)
        throw new PracticeSourceError(
          409,
          "CONFLICT",
          "다른 요청에서 바뀌었습니다. 새로고침 후 다시 시도해 주세요.",
        );
      let flowEvent: ItemFlowEvent;
      let dictation = run.dictation_result;
      if (event.type === "dictation") {
        if (run.state.phase !== "dictation")
          throw new PracticeSourceError(
            409,
            "OUT_OF_ORDER",
            "지금 단계에서 할 수 없는 요청입니다.",
          );
        dictation = scoreDictation(
          item.sentences.map((s) => s.en),
          event.form,
          itemNames(item.sentences),
          event.sentences,
          run.state.policy.passMark,
        );
        flowEvent = {
          type: "dictated",
          form: event.form,
          score: dictation.score,
        };
      } else flowEvent = event;
      const result = advanceItem(run.state, flowEvent, now().toISOString());
      if (!result.ok)
        throw new PracticeSourceError(
          FLOW_STATUS[result.code] ?? 409,
          result.code,
          result.message,
        );
      const next: RunRow = {
        ...run,
        revision: run.revision + 1,
        state: result.state,
        dictation_result: dictation,
      };
      runs.set(run.id, next);
      return view(next);
    },

    async startExam(setId) {
      const set = roundSet(await catalog.get(setId));
      if (!set)
        throw new PracticeSourceError(
          404,
          "NOT_FOUND",
          "듣기평가 연습을 찾을 수 없습니다.",
        );
      const at = now().toISOString();
      for (const open of exams.values())
        if (!open.homework && !open.state.finishedAt) {
          const settled = persistExam(open, settleExam(open.state, at));
          // 시작한 실전은 취소가 없다 — 끝나지 않은 판이 있으면 그 판을 돌려준다(서버와 같다)
          if (!settled.state.finishedAt) return examView(settled);
        }
      return examView(openExam(setId, set.items, null));
    },

    async startHomeworkExam({ homeworkId }) {
      const hw = input.homework;
      const set = hw && roundSet(await catalog.get(hw.setId));
      if (!set || hw.homeworkId !== homeworkId || hw.mode !== "exam")
        throw new PracticeSourceError(
          404,
          "NOT_FOUND",
          "듣기평가 연습을 찾을 수 없습니다.",
        );
      const mine = homeworkExam(hw);
      if (mine)
        return examView(
          persistExam(mine, settleExam(mine.state, now().toISOString())),
        );
      const items = hw.itemIds.flatMap((id) =>
        set.items.filter((i) => i.itemId === id),
      );
      return examView(openExam(hw.setId, items, hw));
    },

    async getExam(examId) {
      const row = exams.get(examId);
      if (!row)
        throw new PracticeSourceError(
          404,
          "NOT_FOUND",
          "듣기평가 연습을 찾을 수 없습니다.",
        );
      return examView(
        persistExam(row, settleExam(row.state, now().toISOString())),
      );
    },

    async examEvent(examId, revision, event) {
      const row = exams.get(examId);
      if (!row)
        throw new PracticeSourceError(
          404,
          "NOT_FOUND",
          "듣기평가 연습을 찾을 수 없습니다.",
        );
      if (row.revision !== revision)
        throw new PracticeSourceError(
          409,
          "CONFLICT",
          "다른 요청에서 바뀌었습니다. 새로고침 후 다시 시도해 주세요.",
        );
      const at = now().toISOString();
      const settled = settleExam(row.state, at);
      const result = advanceExam(settled, event, at);
      const saved = persistExam(row, result.ok ? result.state : settled);
      const v = await examView(saved);
      if (!result.ok) {
        // 서버와 같다 — 넘어갔거나 끝났으면 새 상태, 안 고른 «다음»이 이르면 새 상태와 남은 ms
        const moved = result.code === "MOVED_ON" || result.code === "FINISHED";
        const early = result.code === "NOT_YET";
        throw new PracticeSourceError(
          result.code === "INVALID" ? 400 : 409,
          result.code,
          result.message,
          moved || early ? v : undefined,
          early ? (result.waitMs ?? 0) : undefined,
        );
      }
      return v;
    },
  };
  return source;
}
