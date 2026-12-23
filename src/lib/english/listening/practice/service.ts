/**
 * 듣기평가 연습 서비스(D-166) — 학생의 한 문항 · 실전 · 오늘 숙제, 교사의 숙제 · 검사표 · 회차 리포트.
 *
 * 차례는 순수 함수(`flow` · `exam` · `homework` · `report`)가 정하고, 이 파일은 읽고 · 맞대고 · 저장한다.
 * 기대는 자리 셋은 주입이다 — 표(`PracticeDatabase` · 초안 SQL) · 권한(`PracticeAccess` · 운영은 Prisma 헬퍼) ·
 * 세트(`PracticeCatalog` · listen-core). 그래서 시험은 PGlite + 가짜 권한 + 메모리 세트로 끝까지 돈다.
 *
 * 🔴 학생은 세션의 studentId 만 쓴다(요청의 학생 id 를 믿지 않는다). 남의 판은 404.
 * 🔴 교사의 숙제는 `withinOwnerScope` · 목록은 `ownedRowsWhere` 와 같은 조건. 학생은 학생 접근으로 거른다.
 * 🔴 숙제의 판은 그날(학원 날짜)의 계획에 있는 문항만 연다 — 오늘 몫, 또는 기한(그날) 뒤 7일 안의 늦은 몫
 *    (원장님 2026-12-11). 8일째부터는 시작도 사건도 409 `LATE_CLOSED`.
 * 🔴 연습 판으로 정답을 미리 얻는 길을 닫는다(검토 1-1) — 판 시작 · 읽기 · 사건 모두에서 본다.
 *    ① 열린 실전이 있으면 그 회차 문항의 판은 409 `EXAM_OPEN`(숙제 판도).
 *    ② 아직 받는 숙제 몫(오늘 · 늦은 7일)에 든 문항은 그 숙제 문항을 끝내기 전까지 혼자 연습 판이 409
 *       `HOMEWORK_FIRST`(임시 기본 — 원장님 2026-12-11 «그대로», 숙제를 끝내면 열린다).
 *    ③ 그런 문항이 든 회차는 실전 **시작**도 409 `HOMEWORK_FIRST`(검토 B2 — 실전 결과가 정답을 보여 주므로). 이미 시작한
 *       실전은 그대로 돌려준다. ②와 ③은 같은 셈(`pendingHomeworkItems`) 하나다. 내일 이후 몫은 잠그지 않는다 — 미리 풀어도
 *       «한 번에 맞힘»은 그 문항을 처음 푼 판으로 세서 닫는다(원장님 2026-12-11 · 검토 F1).
 * 🔴 실전을 읽는 요청(GET · 리포트 · 이어받기)은 저장하지 않는다 — 시각으로 닫은 상태를 메모리에서만 쓴다(검토 F2).
 *    적는 것은 쓰는 요청(시작 · 사건)뿐이라 읽기가 학생의 사건과 부딪혀 409 를 내지 않는다.
 * 🔴 «한 번에 맞힘»은 그 학생 · 그 문항을 처음 푼 판(혼자 연습 · 실전 · 숙제)의 첫 답 하나(`firstTryOf`) — 검사표 ·
 *    학생 리포트 · 회차 리포트 · 학생 회차 기록이 모두 이 셈을 쓴다(원장님 2026-12-11).
 * 🔴 받아쓰기 형은 판을 열 때 정해진다 — 숙제는 교사의 형, 혼자 연습은 학생이 회차를 시작할 때 고른 형(없으면 400).
 * 🔴 학생의 새 판은 수정안이다(원장님 2026-12-22 «수정안으로 바꾸기» · `PracticeStudentFlow`) — 혼자 연습 · 숙제 · 실전의 틀린
 *    문항 연습 모두. 그래서 받아쓰기는 기본형만이고 교사의 형 · 다시 듣기 넘어가기는 새 판에 쓰이지 않는다. 이미 적힌 판은 적힌
 *    정책 그대로다(옮기지 않는다 — 열린 옛 판을 이어 열면 옛 흐름).
 * 🔴 직접 고른 문항으로 낸 과제(원장님 2026-12-22 · `HomeworkRow.picked_items`)는 담은 차례가 곧 `sequence` 다. 판은 담은 때의
 *    세트 판으로 연다. 범위 칸(`settings.start` …)은 첫 문항의 회차로 적어 둔다(`settingsForPicked`) — 문항을 고르는 데 쓰지 않는다.
 *    직접 만든 듣기(`listening_set`)는 담은 때의 판을 **발행한 것**만 낸다 — `picked_items` 에는 자료의 번호가, `sequence` · 판에는
 *    발행본의 번호가 적힌다(i 번째끼리 같은 문항). 읽는 길은 `ownSets.ts` 의 판정 뒤에만 있다(교사 = 만든 이 · 그 지점 관리자,
 *    학생 = 그 과제를 받은 학생). 문장마다 시각이 없는 문항은 통째로 다시 듣고 다시 푼다(`wholeListen.ts`).
 * 🔴 은행 묶음(원장님 2026-12-22 · `bank_set`)은 담은 문항으로만 나간다 — 회차 목록(`catalog.summaries`)에 없고, 회차 · 실전 · 회차
 *    리포트는 `roundSet` 이 없는 세트로 보고, 과제 없는 판은 열지 않는다. 이름은 «중2 은행 1 · 중»(`SetLabel.title`)이다.
 * 🔴 문제풀이 단계가 있는 과제(원장님 2026-12-22 · `HomeworkRow.steps`)의 새 판은 수정안이 아니라 그 차례로 간다. 단계는 낼 때
 *    과제에 얼려 두고 판을 열 때 판에 다시 적는다 — 틀을 고쳐도, 이미 연 판도 바뀌지 않는다.
 * 🔴 «실전처럼» 낸 과제(원장님 2026-12-22 · `HomeworkRow.mode` = `exam`)는 하루 몫을 실전 하나로 본다(`HomeworkExamRow` · 규칙은 혼자
 *    하는 실전과 같은 `exam.ts`). 학생 · 과제 · 날마다 판 하나 — 다시 시작해도 그 판이다. 그날의 완료 · 점수는 그 판만 본다. 끝난 뒤
 *    «틀린 문항 연습하기»(`startRun` 의 `homeworkId` + `fromExamId`)는 과제의 단계대로 돌고 완료 · 점수 · 첫 답에 들지 않는다.
 *    잠금: 같은 문항이 아직 받는 «한 문항씩» 과제에 남아 있으면 시작이 409 `HOMEWORK_FIRST`(결과가 정답을 보여 주므로). 거꾸로 한 문항씩
 *    과제는 그 문항이 든 판이 **열려 있는 동안만** 409 `EXAM_OPEN` 이다. 실전은 한 번에 하나(`EXAM_RUNNING`).
 */
import { kstDateOf, kstMidnight } from "@/lib/kstDate";
import { withinOwnerScope, type ScopeViewer } from "@/lib/ownerScope";
import { listeningValueHash } from "../publication";
import type {
  ListeningPracticeHomeworkSettings,
  PracticeHomeworkDay,
  PracticeHomeworkExamDay,
  PracticeMe,
  PracticeReportHead,
  PracticeReportNote,
  PracticeReportNoteInput,
  PracticeReportNoteSaved,
  PracticeRunEvent,
  PracticeSetOutline,
  PracticeStudentCalendar,
  PracticeStudentAnalysis,
  PracticeStudentRecords,
  PracticeTemplate,
  PracticeTemplateCreate,
  PracticeTemplateUpdate,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  practiceRelistens,
  settingsForSteps,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";
import type { EnglishItemRef } from "@/contracts/englishItem.contract";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  isBankSet,
  listeningBankTitle,
  type SharedPracticeSet,
} from "@/contracts/listeningPracticeBank.contract";
import type { OwnListeningSet } from "@/contracts/listeningPracticeOwn.contract";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import {
  currentSet,
  roundSet,
  setAtVersion,
  summarizeSet,
  type PracticeCatalog,
} from "./catalog";
import {
  analysisMetaFromRow,
  buildAnalysis,
  type AnalysisItem,
} from "./analysis";
import { calendarEntries, upcomingDays } from "./calendar";
import { itemNames, scoreDictation, type DictationResult } from "./dictation";
import { defaultRelistenAdvance } from "./playback";
import {
  advanceExam,
  examSteps,
  gradeExam,
  passedItems,
  settleExam,
  startExam,
  type ExamEvent,
  type ExamState,
} from "./exam";
import {
  advanceItem,
  startItem,
  type ItemFlowEvent,
  type ItemFlowPolicy,
  type ItemFlowRejection,
} from "./flow";
import {
  addDays,
  daysBetween,
  HOMEWORK_LATE_DAYS,
  homeworkSequence,
  monthRange,
  planForDate,
  previousMonth,
  settingsForPicked,
  type CatalogSetSummary,
  type PlannedItem,
} from "./homework";
import { OWN_SET_VERSION, ownItemId, type OwnPracticeSets } from "./ownSets";
import {
  checkSheet,
  examAttempts,
  firstAnswers,
  homeworkDayRecord,
  homeworkExamClassAverage,
  homeworkExamDay,
  homeworkExamRecords,
  homeworkExamSummary,
  homeworkSetIds,
  rejudgeFirstAnswer,
  resumeNumber,
  roundReport,
  studentReport,
  type AnswerAttempt,
  type FirstAnswer,
  type FirstTryOf,
  type HomeworkDayRun,
  type QuestionFace,
} from "./report";
import {
  cancelHomework,
  deleteTemplate,
  examItemSet,
  findHomework,
  findHomeworkByRequest,
  findReportNote,
  findRun,
  findRunByKey,
  findStudentExam,
  homeworkExams,
  homeworkRunRecords,
  homeworkTargets,
  insertExam,
  insertHomework,
  insertHomeworkExam,
  insertRun,
  insertTemplate,
  isHomeworkExam,
  isHomeworkTarget,
  listHomeworks,
  listTemplates,
  lockTemplate,
  openExam,
  openExams,
  practiceConflict,
  practiceIdempotencyConflict,
  PracticeError,
  practiceInvalid,
  practiceNotFound,
  saveReportNote,
  studentFinishedExams,
  studentHomeworkRuns,
  studentHomeworks,
  studentRunRecords,
  studentsAnswerRuns,
  studentsExams,
  studentSetExams,
  studentSetRunRecords,
  studentsHomeworkExams,
  updateExam,
  updateRun,
  updateTemplate,
  type AnswerRunRow,
  type AnyExamRow,
  type HomeworkExamRow,
  type HomeworkRow,
  type PracticeDatabase,
  type PracticeSql,
  type RunRecordRow,
  type RunRow,
  type TemplateRow,
} from "./store";
import {
  projectExam,
  projectRun,
  type ExamQuestion,
  type PracticeExamView,
} from "./view";
import { isWholeListen, itemShape, wholeListenPolicy } from "./wholeListen";

export interface PracticeTeacherAccess {
  viewer: ScopeViewer;
  /**
   * A4 머리의 지점 이름(`Branch.name` — 교사 화면 2차 검토 S1 · 7차 검토 S25) — **학생의 지점**(학생 칸 → 반의 지점),
   * 그것도 없으면 보는 교사의 지점 · 다 없거나 이름을 모르면 null. 학생 범위 검사를 지난 뒤에만 부른다.
   */
  branchName(studentId: string): Promise<string | null>;
  /** 숙제를 걸 수 있는 반이면 그 반의 지금 학생 id, 아니면 null */
  classStudentIds(classId: string): Promise<string[] | null>;
  /** 이 교사가 볼 수 있는(write 면 숙제를 걸 수 있는) 학생만, 이름과 함께 */
  students(
    ids: readonly string[],
    write: boolean,
  ): Promise<{ id: string; name: string }[]>;
}
export interface PracticeStudentAccess {
  studentId: string;
  /** 학생 반의 주인 · 지점(기록 행에 남긴다) */
  ownerId: string;
  branchId: string | null;
  /** 학생 표의 학교급 · 학년을 연습 학년으로(`practiceGradeOf` — 중1 ~ 고3 밖이거나 비었으면 null) */
  grade?: ListeningPracticeGrade | null;
}
/**
 * 학생 표의 학교급(«중» · «고») · 학년 → 연습 학년(학생 화면 갈래 2026-12-11). 연습 범위(중1 ~ 고3) 밖이거나 비었으면 null.
 */
export function practiceGradeOf(
  schoolLevel: string | null | undefined,
  schoolGrade: number | null | undefined,
): ListeningPracticeGrade | null {
  if (!schoolGrade || !Number.isInteger(schoolGrade)) return null;
  if (schoolGrade < 1 || schoolGrade > 3) return null;
  const level = schoolLevel?.trim();
  if (level === "중") return `middle${schoolGrade}` as ListeningPracticeGrade;
  if (level === "고") return `high${schoolGrade}` as ListeningPracticeGrade;
  return null;
}
/**
 * 숙제 만들기 요청의 내용 지문(교사 화면 2차 검토 2S1) — 멱등 열쇠와 같이 둔다. 반 · 학생은 차례 · 겹침 · 대소문자 없이,
 * 설정은 서버가 기본값을 채운 뒤의 값이다(안 준 칸과 기본값을 준 칸은 같은 내용). 설정의 집합 칸 — 요일 · 유형 모드의
 * 학년 — 은 정렬해 넣는다(누른 차례는 내용이 아니다 · 7차 검토 S23). 열쇠 자체는 넣지 않는다.
 */
export function homeworkRequestDigest(input: {
  classIds: readonly string[];
  studentIds: readonly string[];
  settings: ListeningPracticeHomeworkSettings;
  /** 문제풀이 단계 — 있을 때만 지문에 든다(단계가 없는 요청의 지문은 전과 같다) */
  steps?: PracticeFlowSteps | null;
  /** 직접 고른 문항 — 차례도 내용이다(푸는 차례). 있을 때만 지문에 든다 */
  pickedItems?: readonly EnglishItemRef[] | null;
  /** 푸는 방식 — «실전처럼»일 때만 지문에 든다 */
  mode?: PracticeHomeworkMode;
}): string {
  const ids = (xs: readonly string[]) =>
    [...new Set(xs.map((x) => x.toLowerCase()))].sort();
  const { settings } = input;
  const start =
    settings.start.mode === "type"
      ? {
          ...settings.start,
          ...(settings.start.types
            ? {
                type: [...settings.start.types].sort()[0],
                types: [...settings.start.types].sort(),
              }
            : {}),
          grades: [...settings.start.grades].sort(),
        }
      : settings.start;
  return listeningValueHash(
    JSON.parse(
      JSON.stringify({
        classIds: ids(input.classIds),
        studentIds: ids(input.studentIds),
        settings: {
          ...settings,
          start,
          weekdays: [...settings.weekdays].sort((a, b) => a - b),
        },
        ...(input.steps ? { steps: input.steps } : {}),
        ...(input.pickedItems ? { pickedItems: input.pickedItems } : {}),
        ...(input.mode === "exam" ? { mode: input.mode } : {}),
      }),
    ),
  );
}

/**
 * 학생의 새 판을 어느 흐름으로 여나(원장님 2026-12-22 «수정안으로 바꾸기»). 운영은 `revised` — 새로 여는 판(혼자 연습 · 숙제 ·
 * 실전의 틀린 문항 연습)이 모두 수정안(`ItemFlowPolicy.revised` — 듣는 동안 문제 · 맞히면 끝 · 틀리면 곧장 받아쓰기 · 해석을
 * 처음부터 · 기본형만)이다. 화면이 보내는 값으로 정하지 않는다(요청 계약에 칸이 없다). `original` 은 옛 흐름(다시 듣기 · 다시
 * 풀기)으로 판을 연다 — 지우지 않고 남긴 옛 흐름을 시험이 짓는 데 쓴다.
 */
export type PracticeStudentFlow = "revised" | "original";

/**
 * 학생이 숙제 밖에서 판 · 실전을 열 수 있나(원장님 2026-12-22 «배정된 숙제가 없으면 아무것도 할 수 없도록»). 운영은 닫힘 —
 * 숙제 번호 없는 판 열기(`startRun`)와 실전 시작(`startExam`)은 403 `HOMEWORK_ONLY`. 이미 열린 판 · 실전은 이어서 끝낸다(같은
 * 문항을 다시 열면 그 판 · 열린 실전을 다시 시작하면 그 실전). 되돌릴 때는 이 상수 하나(또는 서비스 칸 `selfPractice`).
 * 혼자 연습 · 실전의 코드는 지우지 않았다 — 교사의 «학생 화면»과 시연은 메모리 원천이라 이 길을 타지 않는다.
 */
export const PRACTICE_SELF_PRACTICE_OPEN = false;
const HOMEWORK_ONLY = () =>
  new PracticeError(
    403,
    "HOMEWORK_ONLY",
    "선생님이 배정한 과제만 할 수 있습니다.",
  );

/** 학생 세션 그대로 — 서비스는 그 안의 studentId 만 믿는다 */
export type PracticeStudentSession = StudentSession;
export interface PracticeAccess {
  teacher(userId: string): Promise<PracticeTeacherAccess>;
  student(session: PracticeStudentSession): Promise<PracticeStudentAccess>;
}

/**
 * 혼자 연습 — 받아쓰기는 모든 문항 · 합격선 70 · 미달이어도 다시 없이 끝(기록에 «미달»). 형은 학생이 회차를 시작할 때
 * 고른 것(`startRun` 의 `dictationForm`)으로 갈아 끼운다(원장님 2026-12-11).
 */
export const SELF_PRACTICE_POLICY: Omit<ItemFlowPolicy, "dictationForm"> = {
  dictationScope: "all",
  passMark: 70,
  retryBelowPass: false,
  // 혼자 연습의 다시 듣기 넘어가기는 시험 종류의 기본값(원장님 2026-12-11)
  relistenAdvance: defaultRelistenAdvance(),
};
const LATE_CLOSED = () =>
  new PracticeError(
    409,
    "LATE_CLOSED",
    `기한이 지난 과제입니다. 과제는 그날부터 ${HOMEWORK_LATE_DAYS}일 뒤까지 받습니다.`,
  );
const HOMEWORK_FIRST = (message: string) =>
  new PracticeError(409, "HOMEWORK_FIRST", message);
const NOT_TODAY = () =>
  new PracticeError(409, "NOT_TODAY", "그날 과제에 없는 문항입니다.");
const EXAM_RUNNING = () =>
  new PracticeError(
    409,
    "EXAM_RUNNING",
    "하던 실전이 있습니다. 그 실전이 끝난 뒤에 시작할 수 있습니다.",
  );
/** 판이 끝난 학원 날짜가 숙제 날(기한)보다 뒤 */
const finishedLate = (r: Pick<RunRecordRow, "finished_at" | "homework_date">) =>
  r.finished_at !== null &&
  r.homework_date !== null &&
  kstDateOf(new Date(r.finished_at)) > r.homework_date;

const policyOf = ({
  settings: s,
  steps,
}: Pick<HomeworkRow, "settings" | "steps">): ItemFlowPolicy => ({
  dictationScope: s.dictationScope,
  dictationForm: s.dictationForm,
  passMark: s.passMark,
  retryBelowPass: s.retryBelowPass,
  // 숙제의 값 — 이 칸이 없는 옛 숙제는 종류 기본값
  relistenAdvance: s.relistenAdvance ?? defaultRelistenAdvance(),
  ...(steps ? { steps } : {}),
});
/** 화면에 보내는 틀 */
const templateView = (
  row: TemplateRow,
  viewerId: string,
): PracticeTemplate => ({
  templateId: row.id,
  revision: row.revision,
  name: row.name,
  settings: row.settings,
  steps: row.steps,
  mode: row.mode,
  updatedAt: row.updated_at,
  mine: row.owner_id === viewerId,
});

const FLOW_STATUS: Record<ItemFlowRejection, number> = {
  OUT_OF_ORDER: 409,
  NOT_ALL_HEARD: 409,
  TRANSLATION_LOCKED: 409,
  TOO_EARLY: 409,
  INVALID: 400,
};

/** 숙제를 취소한 학원 날짜 — 이날부터는 숙제 날이 아니다 */
const cancelledDateOf = (hw: Pick<HomeworkRow, "cancelled_at">) =>
  hw.cancelled_at ? kstDateOf(new Date(hw.cancelled_at)) : null;
/** 이어 할 번호의 셈에 드는 판의 꼴(`resumeNumber`) — 숙제 판은 세지 않는다 */
const resumeRun = (r: RunRecordRow) => ({
  itemId: r.item_id,
  done: r.record.done,
  homework: r.homework_id !== null,
});

const toHomeworkRecord = (r: RunRecordRow): HomeworkDayRun => ({
  studentId: r.student_id,
  date: r.homework_date!,
  itemId: r.item_id,
  record: r.record,
  late: finishedLate(r),
  runId: r.id,
  setVersion: r.set_version,
  finishedOn: r.finished_at ? kstDateOf(new Date(r.finished_at)) : null,
  choices: r.choices,
});
const kstDay = (iso: string) => kstDateOf(new Date(iso));

/**
 * 학생들의 판 · 실전에서 문항마다 첫 답(원장님 2026-12-11 «한 번에 맞힘은 처음 푼 때로»). «처음»은 답을 고른 때다
 * (검토 2차 B5 — 연습 판은 처음 고른 때, 실전은 그 걸음이 넘어간 때). 실전은 시각으로 닫아 본다(메모리에서만).
 * 실전에서 이어받은 판은 빼다 — 그 문항의 첫 답은 실전의 것이다. 판이 오르며 정답만 고쳐진 문항은 지금 판의 정답으로
 * 다시 본다(검토 2차 S9 — `rejudgeFirstAnswer`).
 */
function buildFirstTry(
  runs: readonly AnswerRunRow[],
  exams: readonly AnyExamRow[],
  at: string,
  faces: QuestionFaces,
): FirstTryOf {
  const attempts = new Map<string, AnswerAttempt[]>();
  const push = (studentId: string, list: AnswerAttempt[]) =>
    attempts.set(studentId, [...(attempts.get(studentId) ?? []), ...list]);
  const judge = (
    stored: boolean,
    choice: number | null,
    setId: string,
    version: number,
    itemId: string,
  ) =>
    rejudgeFirstAnswer(
      stored,
      choice,
      faces.answeredOn(setId, version, itemId),
      faces.current(setId, itemId),
    );
  for (const r of runs)
    if (!r.from_exam && r.first_try_correct !== null) {
      const answeredAt = r.first_answered_at ?? r.started_at;
      push(r.student_id, [
        {
          itemId: r.item_id,
          kind: r.homework_id ? "homework" : "self",
          sourceId: r.id,
          answeredAt,
          date: kstDateOf(new Date(answeredAt)),
          correct: judge(
            r.first_try_correct,
            r.first_choice,
            r.set_id,
            r.set_version,
            r.item_id,
          ),
        },
      ]);
    }
  for (const e of exams) {
    const state = settleExam(e.state, at);
    push(
      e.student_id,
      examAttempts(
        e.id,
        state,
        kstDay,
        isHomeworkExam(e) ? "homework" : "exam",
      ).map((a, i) => {
        if (a.correct === null) return a;
        const { setId, version } = examItemSet(e, i);
        const { choice } = state.entries[i]!;
        return {
          ...a,
          correct: judge(a.correct, choice, setId, version, a.itemId),
        };
      }),
    );
  }
  const maps = new Map<string, Map<string, FirstAnswer>>(
    [...attempts].map(([studentId, list]) => [studentId, firstAnswers(list)]),
  );
  return (studentId, itemId) => maps.get(studentId)?.get(itemId) ?? null;
}
/** 첫 답을 다시 볼 때 쓰는 문항의 겉 — 답을 고른 판의 것 · 지금 판의 것 */
interface QuestionFaces {
  answeredOn(
    setId: string,
    version: number,
    itemId: string,
  ): QuestionFace | undefined;
  current(setId: string, itemId: string): QuestionFace | undefined;
}
const answerRun = (r: RunRecordRow): AnswerRunRow => ({
  id: r.id,
  student_id: r.student_id,
  set_id: r.set_id,
  set_version: r.set_version,
  item_id: r.item_id,
  homework_id: r.homework_id,
  from_exam: r.from_exam,
  started_at: r.started_at,
  first_answered_at: r.first_answered_at,
  first_choice: r.first_choice,
  first_try_correct: r.record.firstTryCorrect,
});
/** 실전 한 판을 시각으로 닫아 본 것(저장하지 않는다) — 끝났으면 채점 */
function settledExam<T extends AnyExamRow>(e: T, at: string): T {
  const state = settleExam(e.state, at);
  const grade = state.finishedAt ? (e.grade ?? gradeExam(state)) : null;
  return { ...e, state, grade, finished_at: state.finishedAt };
}

type AnySet = SharedPracticeSet | OwnListeningSet;
const itemIn = (set: AnySet | null | undefined, itemId: string) =>
  set?.items.find((i) => i.itemId === itemId);
/** 세트의 이름표 — 직접 만든 듣기와 은행 묶음은 회차가 없고 이름이 있다 */
interface SetLabel {
  grade: ListeningPracticeGrade | null;
  year: number | null;
  round: number | null;
  kind: CatalogSetSummary["kind"] | null;
  title?: string;
}
const NO_LABEL: SetLabel = { grade: null, year: null, round: null, kind: null };

export function createPracticeService(deps: {
  db: PracticeDatabase;
  access: PracticeAccess;
  catalog: PracticeCatalog;
  /** 직접 만든 듣기의 발행본 — 판정은 그 안에 있다. 없으면 전국 세트만 */
  own?: Pick<OwnPracticeSets, "forStudent" | "forTeacher" | "picked">;
  now?: () => Date;
  newId?: () => string;
  /** 학생의 새 판의 흐름 — 없으면 수정안(운영) */
  flow?: PracticeStudentFlow;
  /** 숙제 밖의 판 · 실전을 학생에게 여나 — 없으면 `PRACTICE_SELF_PRACTICE_OPEN`(운영은 닫힘) */
  selfPractice?: boolean;
}) {
  const { db, access, catalog } = deps;
  const now = () => (deps.now ?? (() => new Date()))();
  const newId = deps.newId ?? (() => crypto.randomUUID());
  const revised = (deps.flow ?? "revised") === "revised";
  const selfPractice = deps.selfPractice ?? PRACTICE_SELF_PRACTICE_OPEN;
  /** 새 판의 정책 — 수정안이면 받아쓰기는 기본형만(`startItem` 도 같이 맞춘다) · 단계가 있는 과제는 그 차례 그대로 */
  const studentPolicy = (policy: ItemFlowPolicy): ItemFlowPolicy =>
    revised && !policy.steps
      ? { ...policy, revised: true, dictationForm: "basic" }
      : policy;
  /**
   * 오늘 몫에 싣는 숙제 설정 — 학생이 실제로 하는 것. 수정안은 맞히면 끝이라 받아쓰기 «전부»가 «틀린 문항만»과 같다.
   * 형은 기본형만. 받아쓰기는 맞힐 때까지 되풀이해 늘 다 맞으니 «합격선 미만 다시»는 일어나지 않는다(줄에 싣지 않는다).
   * 교사 화면 · 숙제 표의 설정은 그대로다.
   */
  const shownPolicy = (policy: ItemFlowPolicy): ItemFlowPolicy => {
    const own = studentPolicy(policy);
    if (!revised || policy.steps) return own;
    return {
      ...own,
      retryBelowPass: false,
      ...(own.dictationScope === "all"
        ? { dictationScope: "wrongOnly" as const }
        : {}),
    };
  };

  /** 전국 목록에 없는 세트를 읽는 길 — 이 사람이 볼 수 있는 직접 만든 듣기만 */
  type OwnReader = (setId: string) => Promise<OwnListeningSet | null>;
  const studentOwn =
    (studentId: string, at: Date): OwnReader =>
    async (setId) =>
      // 문항 글은 이 서비스가 가려 보낸다 — 아직 안 끝난 실전의 것도 읽는다(음원 · 그림 길은 읽지 않는다)
      (
        await deps.own?.forStudent(studentId, setId, kstDateOf(at), {
          sealed: true,
        })
      )?.set ?? null;
  const teacherOwn =
    (viewer: ScopeViewer): OwnReader =>
    async (setId) =>
      (await deps.own?.forTeacher(viewer, setId))?.set ?? null;

  /**
   * 세트 · 문항 — `version` 을 주면 그 판(기록이 가리키는 판), 안 주면 지금 판(판 · 실전을 열 때). 돌려주는 `version` 을
   * 판 · 실전에 적는다(store.md §8 ② — 세트를 고쳐 판이 올라가도 연 판의 문장 · 정답으로 읽는다).
   */
  async function readSet(
    own: OwnReader,
    setId: string,
    version?: number,
  ): Promise<{ set: AnySet; version: number } | null> {
    return (
      (version === undefined
        ? await currentSet(catalog, setId)
        : await setAtVersion(catalog, setId, version).then(
            (set) => set && { set, version },
          )) ??
      (await own(setId).then((set) => set && { set, version: OWN_SET_VERSION }))
    );
  }
  async function setItem(
    own: OwnReader,
    setId: string,
    itemId: string,
    version?: number,
  ) {
    const found = await readSet(own, setId, version);
    const item = itemIn(found?.set, itemId);
    if (!found || !item) throw practiceNotFound();
    return { item, version: found.version, bank: isBankSet(found.set) };
  }
  /** 실전 한 판의 문항들(차례 그대로) — 세트마다 한 번만 읽는다. 하나라도 못 찾으면 없는 판이다 */
  async function examQuestions(
    own: OwnReader,
    refs: readonly { setId: string; itemId: string; version?: number }[],
  ): Promise<ExamQuestion[]> {
    const sets = new Map<string, Awaited<ReturnType<typeof readSet>>>();
    const out: ExamQuestion[] = [];
    for (const { setId, itemId, version } of refs) {
      const key = `${setId}@${version ?? ""}`;
      if (!sets.has(key)) sets.set(key, await readSet(own, setId, version));
      const found = sets.get(key);
      const item = itemIn(found?.set, itemId);
      if (!found || !item) throw practiceNotFound();
      out.push({ item, setId, version: found.version });
    }
    return out;
  }
  /** 담은 때의 판 — 그 판이 목록에서 사라졌으면 지금 판(판을 모르는 목록도) */
  async function pickedSet(ref: Pick<EnglishItemRef, "setId" | "version">) {
    return (
      (await catalog.version?.(ref.setId, ref.version)) ??
      (await currentSet(catalog, ref.setId))
    );
  }
  /**
   * 회차 · 은행의 문항을 담은 때의 판 — 푸는 차례의 i 번째가 담은 문항의 i 번째다(만든 자료는 번호가 달라 자리로 찾는다). 직접 만든 듣기는
   * 발행본이 곧 한 판이라 null.
   */
  const pickedRef = (
    hw: Pick<HomeworkRow, "picked_items" | "sequence"> | null | undefined,
    setId: string,
    itemId: string,
  ) => {
    const at =
      hw?.sequence.findIndex((p) => p.setId === setId && p.itemId === itemId) ??
      -1;
    const ref = hw?.picked_items?.[at];
    return ref?.store === "practice_set" || ref?.store === "bank_set"
      ? ref
      : null;
  };
  /**
   * 담은 문항을 확인한다 — 지금 낼 수 있는 저장소의 · 그 판에 실제로 있는 문항만. 하나라도 못 찾으면 몇째인지 알리고 과제를 만들지
   * 않는다(남은 것만 내면 선생님이 담은 과제가 아니다).
   */
  async function resolvePicked(
    viewer: ScopeViewer,
    refs: readonly EnglishItemRef[],
  ) {
    const items = refs.map((r) => ({
      ...r,
      setId: r.setId.toLowerCase(),
      itemId: r.itemId.toLowerCase(),
    }));
    if (items.some((r) => r.store === "question_set"))
      throw practiceInvalid("영어듣기 과제에는 듣기 문항만 담을 수 있습니다.");
    // 문항 id 는 세트가 달라도 겹치지 않지만, 겹치면 기록이 섞이므로 여기서 한 번 더 본다
    if (new Set(items.map((r) => r.itemId)).size !== items.length)
      throw practiceInvalid("같은 문항이 두 번 들어 있습니다.");
    const sets = new Map<string, AnySet | null>();
    const read = async (r: EnglishItemRef) => {
      if (r.store === "listening_set")
        return (await deps.own?.picked(viewer, r))?.set ?? null;
      const found = catalog.version
        ? await catalog.version(r.setId, r.version)
        : await currentSet(catalog, r.setId);
      // 거둔 묶음은 새 과제에 담지 못한다
      return !found ||
        found.retired ||
        isBankSet(found.set) !== (r.store === "bank_set")
        ? null
        : found.set;
    };
    const sequence: PlannedItem[] = [];
    let first: ListeningPracticeSet | null = null;
    for (const [at, r] of items.entries()) {
      const key = `${r.setId}@${r.version}`;
      if (!sets.has(key)) sets.set(key, await read(r));
      const set = sets.get(key) ?? null;
      // 남의 자료 · 없는 자료 · 발행하지 않은 자료를 가르지 않는다 — 가르면 남의 자료가 있다는 것이 샌다
      if (!set && r.store === "listening_set")
        throw practiceInvalid(
          `담은 문항 가운데 ${at + 1}번째는 아직 확인하지 않은 자료입니다. 문제 제작에서 «확인 끝 · 과제에 쓰기»를 누른 뒤 다시 출제해 주세요.`,
        );
      const itemId =
        set && "origin" in set ? ownItemId(set.setId, r.itemId) : r.itemId;
      if (!set || !itemIn(set, itemId))
        throw practiceInvalid(
          `담은 문항 가운데 ${at + 1}번째를 찾을 수 없습니다. 듣기 문항에서 다시 담아 주세요.`,
        );
      if (!("origin" in set)) first ??= roundSet(set);
      sequence.push({ setId: set.setId, itemId });
    }
    return { items, sequence, first };
  }
  async function ownRun(tx: PracticeSql, studentId: string, runId: string) {
    const run = await findRun(tx, runId);
    if (!run || run.student_id !== studentId) throw practiceNotFound();
    return run;
  }
  async function scopedHomework(
    tx: PracticeSql,
    viewer: ScopeViewer,
    id: string,
    lock = false,
  ): Promise<HomeworkRow> {
    const row = await findHomework(tx, id, lock);
    if (!row || !withinOwnerScope(viewer, row.owner_id, row.branch_id))
      throw practiceNotFound();
    return row;
  }
  /** 문항의 번호 · 유형과 세트의 이름표. `used` 를 주면 그 가운데 회차 목록에 없는 세트(은행 · 직접 만든 듣기)를 읽어 더한다 */
  async function catalogIndex(own?: OwnReader, used?: Iterable<string>) {
    const summaries = await catalog.summaries();
    const items = new Map<
      string,
      { number: number; type: string; setId: string; whole?: boolean }
    >();
    const sets = new Map<string, SetLabel>(summaries.map((s) => [s.setId, s]));
    for (const s of summaries)
      for (const i of s.items)
        items.set(i.itemId, { number: i.number, type: i.type, setId: s.setId });
    for (const setId of new Set(used)) {
      if (sets.has(setId)) continue;
      const shared = await catalog.get(setId);
      const set: AnySet | null | undefined = shared ?? (await own?.(setId));
      if (!set || (!isBankSet(set) && !("origin" in set))) continue;
      sets.set(setId, {
        ...NO_LABEL,
        grade: set.grade,
        title: isBankSet(set) ? listeningBankTitle(set) : set.title,
      });
      for (const item of set.items)
        items.set(item.itemId, {
          number: item.number,
          type: item.type,
          setId,
          whole: isWholeListen(item),
        });
    }
    const label = (setId: string) => {
      const { grade, year, round, kind, title } = sets.get(setId) ?? NO_LABEL;
      return { setId, grade, year, round, kind, ...(title ? { title } : {}) };
    };
    return { summaries, items, sets, label };
  }
  const describe = (
    planned: PlannedItem[],
    index: Awaited<ReturnType<typeof catalogIndex>>,
  ) =>
    planned.map((p) => {
      const item = index.items.get(p.itemId);
      return {
        ...index.label(p.setId),
        itemId: p.itemId,
        number: item?.number ?? null,
        type: item?.type ?? null,
      };
    });

  /**
   * 아직 받는 숙제 몫(오늘 · 기한 뒤 7일 안)에 들어 있고 그 숙제에서 아직 끝내지 않은 문항. 혼자 연습 판(②)과
   * 실전 시작(③)의 잠금이 이 셈 하나를 쓴다. 내일 이후 몫은 들지 않는다. «실전처럼» 낸 과제는 그날 판이 끝나야 끝낸 것이다.
   * `mode` 를 주면 그 방식의 과제만 본다.
   */
  async function pendingHomeworkItems(
    tx: PracticeSql,
    studentId: string,
    at: Date,
    mode?: PracticeHomeworkMode,
  ): Promise<Set<string>> {
    const today = kstDateOf(at);
    const from = addDays(today, -HOMEWORK_LATE_DAYS);
    const pending = new Set<string>();
    for (const hw of await studentHomeworks(tx, studentId, from, today)) {
      if (mode && hw.mode !== mode) continue;
      const done = new Set(
        hw.mode === "exam"
          ? (await homeworkExams(tx, hw.id, from, today, studentId))
              .map((e) => settledExam(e, at.toISOString()))
              .filter((e) => e.finished_at)
              .flatMap((e) =>
                e.state.items.map((i) => `${e.homework_date}|${i.itemId}`),
              )
          : (await studentHomeworkRuns(tx, hw.id, studentId, from, today))
              .filter((r) => r.phase === "done")
              .map((r) => `${r.homework_date}|${r.item_id}`),
      );
      for (let date = from; date <= today; date = addDays(date, 1))
        for (const p of planForDate(hw.settings, hw.sequence, date))
          if (!done.has(`${date}|${p.itemId}`)) pending.add(p.itemId);
    }
    return pending;
  }
  /** 지금 열려 있는 실전(혼자 하는 것 · 과제의 판) — 시각으로 이미 끝났어야 할 판은 뺀다 */
  async function runningExams(
    tx: PracticeSql,
    studentId: string,
    at: Date,
  ): Promise<AnyExamRow[]> {
    return (await openExams(tx, studentId))
      .map((e) => settledExam(e, at.toISOString()))
      .filter((e) => !e.finished_at);
  }

  /**
   * 연습 판의 잠금 둘(검토 1-1). 실전은 시각으로 닫아 본다(저장은 실전 쪽 요청이 한다) — 이미 끝났어야 할 실전은
   * 잠그지 않는다. 숙제 판(`homeworkRun`)은 ①만 본다.
   */
  async function assertPracticeOpen(
    tx: PracticeSql,
    studentId: string,
    itemId: string,
    homeworkRun: boolean,
    at: Date,
  ) {
    for (const exam of await runningExams(tx, studentId, at))
      if (exam.state.items.some((i) => i.itemId === itemId))
        throw new PracticeError(
          409,
          "EXAM_OPEN",
          "실전 중인 문항은 실전이 끝난 뒤에 연습할 수 있습니다.",
        );
    if (homeworkRun) return;
    if ((await pendingHomeworkItems(tx, studentId, at)).has(itemId))
      throw HOMEWORK_FIRST(
        "아직 받는 과제에 든 문항입니다. 과제에서 먼저 풀어 주세요.",
      );
  }

  /** 학생들의 문항마다 첫 답 — 판 · 실전을 한 번씩 읽는다(검사표는 반 학생 전부를 한 번에) */
  async function firstTryOf(
    tx: PracticeSql,
    studentIds: readonly string[],
    at: Date,
  ): Promise<FirstTryOf> {
    return firstTryFrom(
      await studentsAnswerRuns(tx, studentIds),
      await allExams(tx, studentIds),
      at,
    );
  }
  const allExams = async (
    tx: PracticeSql,
    studentIds: readonly string[],
  ): Promise<AnyExamRow[]> => [
    ...(await studentsExams(tx, studentIds)),
    ...(await studentsHomeworkExams(tx, studentIds)),
  ];
  /** 판 · 실전이 쓴 판 번호마다 그 판과 지금 판을 읽어 첫 답을 짓는다(정답 고침 다시 보기 — 검토 2차 S9) */
  async function firstTryFrom(
    runs: readonly AnswerRunRow[],
    exams: readonly AnyExamRow[],
    at: Date,
  ): Promise<FirstTryOf> {
    const versions = new Map<string, SharedPracticeSet | null>();
    const currents = new Map<string, SharedPracticeSet | null>();
    for (const { setId, version } of [
      ...runs.map((r) => ({ setId: r.set_id, version: r.set_version })),
      ...exams.flatMap((e) => e.state.items.map((_, i) => examItemSet(e, i))),
    ]) {
      const key = `${setId}@${version}`;
      if (!versions.has(key))
        versions.set(key, await setAtVersion(catalog, setId, version));
      if (!currents.has(setId))
        currents.set(setId, (await currentSet(catalog, setId))?.set ?? null);
    }
    const find = (set: SharedPracticeSet | null | undefined, itemId: string) =>
      set?.items.find((i) => i.itemId === itemId);
    return buildFirstTry(runs, exams, at.toISOString(), {
      answeredOn: (setId, version, itemId) =>
        find(versions.get(`${setId}@${version}`), itemId),
      current: (setId, itemId) => find(currents.get(setId), itemId),
    });
  }

  // ── 실전: 지난 문항을 시각으로 닫고, 끝났으면 채점까지 적는다 ──
  async function persistExam<T extends AnyExamRow>(
    tx: PracticeSql,
    row: T,
    state: ExamState,
  ): Promise<T> {
    if (state === row.state) return row;
    const grade = state.finishedAt ? gradeExam(state) : null;
    const saved = await updateExam(tx, row, state, grade);
    if (!saved) throw practiceConflict();
    return saved;
  }
  /**
   * 판 하나를 학생에게 보일 꼴 — 문항은 판을 연 때의 세트 판에서 읽는다. 시각으로 닫은 상태는 메모리에서만 쓴다(저장하지 않는다).
   */
  async function examView(
    studentId: string,
    row: AnyExamRow,
    clock: Date,
  ): Promise<PracticeExamView> {
    const at = clock.toISOString();
    const exam = settledExam(row, at);
    const questions = await examQuestions(
      studentOwn(studentId, clock),
      exam.state.items.map(({ itemId }, i) => ({
        itemId,
        ...examItemSet(exam, i),
      })),
    );
    if (!isHomeworkExam(exam)) return projectExam(exam, questions, at);
    const hw = await findHomework(db, exam.homework_id);
    if (!hw) throw practiceNotFound();
    const { homework_date: date } = exam;
    const practiced = exam.finished_at
      ? (await studentHomeworkRuns(db, hw.id, studentId, date, date))
          .filter((r) => r.phase === "done")
          .map((r) => r.item_id)
      : [];
    return projectExam(exam, questions, at, {
      homeworkId: hw.id,
      date,
      passMark: hw.settings.passMark,
      practiced: new Set(practiced),
    });
  }

  /** «실전처럼» 낸 과제의 하루 판을 연다 — 이미 있으면(끝났어도) 그 판 */
  async function openHomeworkExam(
    me: PracticeStudentAccess,
    input: { homeworkId: string; homeworkDate?: string },
    clock: Date,
  ): Promise<HomeworkExamRow> {
    const today = kstDateOf(clock);
    const date = input.homeworkDate ?? today;
    const hw = await findHomework(db, input.homeworkId);
    if (
      !hw ||
      hw.cancelled_at ||
      hw.mode !== "exam" ||
      !(await isHomeworkTarget(db, hw.id, me.studentId))
    )
      throw practiceNotFound();
    const mine = async (tx: PracticeSql) =>
      (await homeworkExams(tx, hw.id, date, date, me.studentId))[0] ?? null;
    const started = await mine(db);
    if (started) return started;
    const late = daysBetween(date, today);
    if (late > HOMEWORK_LATE_DAYS) throw LATE_CLOSED();
    const plan = late < 0 ? [] : planForDate(hw.settings, hw.sequence, date);
    if (!plan.length) throw NOT_TODAY();
    const refs = [];
    for (const p of plan) {
      const picked = pickedRef(hw, p.setId, p.itemId);
      refs.push({
        ...p,
        version: picked ? (await pickedSet(picked))?.version : undefined,
      });
    }
    const questions = await examQuestions(
      studentOwn(me.studentId, clock),
      refs,
    );
    return db.transaction(async (tx) => {
      const raced = await mine(tx);
      if (raced) return raced;
      if ((await runningExams(tx, me.studentId, clock)).length)
        throw EXAM_RUNNING();
      const waiting = await pendingHomeworkItems(
        tx,
        me.studentId,
        clock,
        "steps",
      );
      if (plan.some((p) => waiting.has(p.itemId)))
        throw HOMEWORK_FIRST(
          "같은 문항이 든 다른 과제가 남아 있습니다. 그 과제를 먼저 끝내 주세요.",
        );
      const inserted = await insertHomeworkExam(tx, {
        id: newId(),
        homeworkId: hw.id,
        homeworkDate: date,
        studentId: me.studentId,
        ownerId: me.ownerId,
        branchId: me.branchId,
        state: startExam(
          questions.map(({ item, setId, version }) => ({
            itemId: item.itemId,
            type: item.type,
            answer: item.answer,
            choiceCount: item.choices.length,
            setId,
            setVersion: version,
          })),
          examSteps({ items: questions.map((q) => q.item) }),
          clock.toISOString(),
        ),
      });
      // 시작 둘이 함께 오면 둘째는 유일 색인에 걸린다 — 먼저 선 판을 돌려준다
      const row = inserted ?? (await mine(tx));
      if (!row) throw practiceConflict();
      return row;
    });
  }

  /**
   * 과제 한 벌을 검사표 · 리포트 · 그날 기록이 세는 꼴로 — 한 문항씩 낸 과제는 문항마다의 판, «실전처럼» 낸 과제는 끝난 하루 판이다.
   * 🔴 뒤의 것은 문항마다의 판(끝난 뒤의 «틀린 문항 연습하기»)을 세지 않고, 받아쓰기도 없는 과제로 센다.
   */
  async function homeworkFacts(
    hw: HomeworkRow,
    from: string,
    to: string,
    at: Date,
    studentId: string | null = null,
  ): Promise<{
    settings: HomeworkRow["settings"];
    records: HomeworkDayRun[];
    /** 학생 · 날마다의 판 — 진행 중인 것도(표지에만 쓴다) */
    exams: (HomeworkExamRow & { day: PracticeHomeworkExamDay })[];
  }> {
    if (hw.mode !== "exam")
      return {
        settings: hw.settings,
        records: (await homeworkRunRecords(db, hw.id, from, to, studentId)).map(
          toHomeworkRecord,
        ),
        exams: [],
      };
    const exams = (await homeworkExams(db, hw.id, from, to, studentId)).map(
      (e) => settledExam(e, at.toISOString()),
    );
    return {
      settings: { ...hw.settings, dictationScope: "none" },
      records: exams.flatMap((e) => homeworkExamRecords(e, kstDay)),
      exams: exams.map((e) => ({
        ...e,
        day: homeworkExamDay(e, hw.settings.passMark),
      })),
    };
  }

  return {
    // ═══ 학생 ═══
    /** 학생 — 나(학생 화면 갈래 2026-12-11). 연습 학년은 학생 표의 학교급 · 학년에서(없으면 null) */
    async me(session: PracticeStudentSession): Promise<PracticeMe> {
      const me = await access.student(session);
      return { grade: me.grade ?? null };
    },

    /**
     * 학생 — 회차 하나의 문항 차례와 실전 걸음(학생 화면 갈래 2026-12-11). 정답 · 대본 · 발문은 싣지 않는다. 카탈로그에
     * 없는 회차(열리지 않은 세트)는 404 — 지금 판.
     */
    async setOutline(
      session: PracticeStudentSession,
      setId: string,
    ): Promise<PracticeSetOutline> {
      await access.student(session);
      const set = roundSet((await currentSet(catalog, setId))?.set);
      if (!set) throw practiceNotFound();
      const runs = await studentSetRunRecords(db, session.studentId, setId);
      return {
        setId: set.setId,
        grade: set.grade,
        year: set.year,
        round: set.round,
        kind: set.kind,
        items: set.items.map((i) => ({
          itemId: i.itemId,
          number: i.number,
          type: i.type,
        })),
        steps: examSteps(set).map((step) => ({
          itemIds: step.items.map((i) => set.items[i]!.itemId),
        })),
        resumeNumber: resumeNumber(set.items, runs.map(resumeRun)),
      };
    },

    async sets(session: PracticeStudentSession) {
      await access.student(session);
      return (await catalog.summaries()).map((s) => ({
        setId: s.setId,
        grade: s.grade,
        year: s.year,
        round: s.round,
        kind: s.kind,
        items: s.items.length,
      }));
    },

    /**
     * 오늘 몫과 늦은 몫(기한 뒤 7일 안 · 아직 다 안 한 날) — 숙제마다.
     * 늦은 몫은 날마다 그날의 문항 전부와 상태를 준다(다 한 날은 빠진다).
     */
    async today(session: PracticeStudentSession) {
      const me = await access.student(session);
      const clock = now();
      const date = kstDateOf(clock);
      const from = addDays(date, -HOMEWORK_LATE_DAYS);
      const homeworks = await studentHomeworks(db, me.studentId, from, date);
      if (!homeworks.length) return { date, homeworks: [] };
      const days = Array.from({ length: HOMEWORK_LATE_DAYS + 1 }, (_, i) =>
        addDays(from, i),
      );
      const index = await catalogIndex(
        studentOwn(me.studentId, clock),
        homeworks.flatMap((hw) =>
          days.flatMap((day) =>
            planForDate(hw.settings, hw.sequence, day).map((p) => p.setId),
          ),
        ),
      );
      const out = [];
      for (const hw of homeworks) {
        const runs = await studentHomeworkRuns(
          db,
          hw.id,
          me.studentId,
          from,
          date,
        );
        const byKey = new Map(
          runs.map((r) => [`${r.homework_date}|${r.item_id}`, r]),
        );
        const exams = new Map(
          hw.mode === "exam"
            ? (await homeworkExams(db, hw.id, from, date, me.studentId)).map(
                (e) => [e.homework_date, settledExam(e, clock.toISOString())],
              )
            : [],
        );
        /** «실전처럼» 낸 과제의 그날 판 — 아직 열지 않았으면 null */
        const examOn = (day: string) => {
          if (hw.mode !== "exam") return {};
          const exam = exams.get(day);
          return {
            exam: exam
              ? {
                  examId: exam.id,
                  ...homeworkExamDay(exam, hw.settings.passMark),
                }
              : null,
          };
        };
        const itemsOf = (day: string) =>
          describe(planForDate(hw.settings, hw.sequence, day), index).map(
            (item) => {
              if (hw.mode === "exam") {
                // 끝나기 전에는 넘어간 걸음까지만 «끝냄» — 맞았는지는 싣지 않는다
                const exam = exams.get(day);
                const passed = exam && passedItems(exam.state);
                const at = exam?.state.items.findIndex(
                  (i) => i.itemId === item.itemId,
                );
                return {
                  ...item,
                  runId: null,
                  setVersion: null,
                  status: !passed
                    ? ("todo" as const)
                    : passed.has(at!)
                      ? ("done" as const)
                      : ("doing" as const),
                };
              }
              const run = byKey.get(`${day}|${item.itemId}`);
              return {
                ...item,
                runId: run?.id ?? null,
                // 연 판의 세트 판(그림 주소의 판 — 2차 2B1). 아직 안 연 문항은 null(열면 지금 판 · 판 응답의 `setVersion`)
                setVersion: run ? Number(run.set_version) : null,
                status: !run
                  ? ("todo" as const)
                  : run.phase === "done"
                    ? ("done" as const)
                    : ("doing" as const),
              };
            },
          );
        const items = itemsOf(date);
        const late = [];
        for (let day = from; day < date; day = addDays(day, 1)) {
          const dayItems = itemsOf(day);
          if (dayItems.some((i) => i.status !== "done"))
            late.push({ date: day, items: dayItems, ...examOn(day) });
        }
        if (!items.length && !late.length) continue;
        out.push({
          homeworkId: hw.id,
          mode: hw.mode,
          policy: shownPolicy(policyOf(hw)),
          items,
          ...examOn(date),
          late,
        });
      }
      return { date, homeworks: out };
    },

    async startRun(
      session: PracticeStudentSession,
      input: {
        setId: string;
        itemId: string;
        homeworkId?: string;
        homeworkDate?: string;
        dictationForm?: "basic" | "advanced";
        /** «틀린 문항 연습하기» — 실전의 틀림을 이어받는다 */
        fromExamId?: string;
      },
    ) {
      const me = await access.student(session);
      // 숙제 밖의 새 판은 닫힘 — 이미 열린 판(같은 문항 · 숙제 없음)만 그 판으로 이어 준다(아래 열쇠 찾기가 돌려준다)
      if (
        !input.homeworkId &&
        !selfPractice &&
        !(await findRunByKey(db, {
          studentId: me.studentId,
          itemId: input.itemId,
          homeworkId: null,
          homeworkDate: null,
        }))
      )
        throw HOMEWORK_ONLY();
      if (!input.homeworkId && !input.dictationForm)
        throw practiceInvalid("혼자 연습은 받아쓰기 형을 골라 주세요.");
      const homework = input.homeworkId
        ? await findHomework(db, input.homeworkId)
        : null;
      if (homework && homework.mode !== "exam" && input.fromExamId)
        throw practiceInvalid(
          "한 문항씩 푸는 과제에는 이어받을 실전이 없습니다.",
        );
      const clock = now();
      const at = clock.toISOString();
      const today = kstDateOf(clock);
      // «틀린 문항 연습하기» — 시각으로 끝났지만 아직 안 적힌 실전도 잇는다(읽기는 저장하지 않는다 — 검토 F2)
      const exam = input.fromExamId
        ? await findStudentExam(db, me.studentId, input.fromExamId).then(
            (row) => row && settledExam(row, at),
          )
        : null;
      const asked =
        exam?.state.items.findIndex((i) => i.itemId === input.itemId) ?? -1;
      // 직접 고른 문항은 담은 때의 판으로 연다 — 받는 학생인가 · 그날 몫인가는 아래 묶음 안에서 본다
      const picked = pickedRef(homework, input.setId, input.itemId);
      const own = studentOwn(me.studentId, clock);
      const { item, version, bank } = await setItem(
        own,
        input.setId,
        input.itemId,
        exam && isHomeworkExam(exam) && asked >= 0
          ? examItemSet(exam, asked).version
          : picked
            ? (await pickedSet(picked))?.version
            : undefined,
      );
      if (bank && !input.homeworkId) throw practiceNotFound();
      const row = await db.transaction(async (tx): Promise<RunRow> => {
        let policy: ItemFlowPolicy = {
          ...SELF_PRACTICE_POLICY,
          dictationForm: input.dictationForm ?? "basic",
        };
        const homeworkId = input.homeworkId ?? null;
        const homeworkDate = homeworkId ? (input.homeworkDate ?? today) : null;
        await assertPracticeOpen(
          tx,
          me.studentId,
          input.itemId,
          homeworkId !== null,
          clock,
        );
        if (homeworkId) {
          const hw = await findHomework(tx, homeworkId);
          if (
            !hw ||
            hw.cancelled_at ||
            !(await isHomeworkTarget(tx, homeworkId, me.studentId))
          )
            throw practiceNotFound();
          const late = daysBetween(homeworkDate!, today);
          if (late > HOMEWORK_LATE_DAYS) throw LATE_CLOSED();
          const plan =
            late < 0
              ? []
              : planForDate(hw.settings, hw.sequence, homeworkDate!);
          if (
            !plan.some(
              (p) => p.setId === input.setId && p.itemId === input.itemId,
            )
          )
            throw NOT_TODAY();
          // 🔴 «실전처럼» 낸 과제의 문항 판은 끝난 실전에서 틀린 문항뿐이다 — 아니면 실전 전에 정답을 얻는다
          if (hw.mode === "exam" && !input.fromExamId)
            throw new PracticeError(
              409,
              "EXAM_HOMEWORK",
              "실전처럼 푸는 과제입니다. 화면을 새로 고쳐 시작해 주세요.",
            );
          policy = policyOf(hw);
        }
        let carried: { examId: string } | undefined;
        if (input.fromExamId) {
          // 과제의 판은 그 과제 · 그날의 판이어야 하고, 혼자 연습은 혼자 하는 실전에서만 잇는다
          const graded = exam?.grade?.items[asked];
          if (
            !exam ||
            !graded ||
            examItemSet(exam, asked).setId !== input.setId ||
            (isHomeworkExam(exam)
              ? exam.homework_id !== homeworkId ||
                exam.homework_date !== homeworkDate
              : homeworkId !== null)
          )
            throw practiceNotFound();
          if (graded.correct)
            throw new PracticeError(
              409,
              "NOT_WRONG",
              "실전에서 맞힌 문항입니다.",
            );
          carried = { examId: exam.id };
        }
        const key = {
          studentId: me.studentId,
          itemId: input.itemId,
          homeworkId,
          homeworkDate,
        };
        const existing = await findRunByKey(tx, key);
        if (existing) return existing;
        const inserted = await insertRun(tx, {
          id: newId(),
          studentId: me.studentId,
          ownerId: me.ownerId,
          branchId: me.branchId,
          homeworkId,
          homeworkDate,
          setId: input.setId,
          setVersion: version,
          itemId: input.itemId,
          state: startItem(
            itemShape(item),
            isWholeListen(item)
              ? wholeListenPolicy(policy)
              : studentPolicy(policy),
            at,
            carried,
          ),
        });
        const row = inserted ?? (await findRunByKey(tx, key));
        if (!row) throw practiceConflict();
        return row;
      });
      // 이미 있던 판이면 그 판이 연 판으로 보인다
      return projectRun(
        row,
        row.set_version === version
          ? item
          : (await setItem(own, row.set_id, row.item_id, row.set_version)).item,
        at,
      );
    },

    async getRun(session: PracticeStudentSession, runId: string) {
      const me = await access.student(session);
      const run = await ownRun(db, me.studentId, runId);
      const clock = now();
      // 끝난 판의 결과에는 정답이 있다 — 잠긴 동안은 읽기도 닫는다
      await assertPracticeOpen(
        db,
        me.studentId,
        run.item_id,
        run.homework_id !== null,
        clock,
      );
      const { item } = await setItem(
        studentOwn(me.studentId, clock),
        run.set_id,
        run.item_id,
        run.set_version,
      );
      return projectRun(run, item, clock.toISOString());
    },

    async runCommand(
      session: PracticeStudentSession,
      runId: string,
      command: { revision: number; event: PracticeRunEvent },
    ) {
      const me = await access.student(session);
      const first = await ownRun(db, me.studentId, runId);
      const clock = now();
      const { item } = await setItem(
        studentOwn(me.studentId, clock),
        first.set_id,
        first.item_id,
        first.set_version,
      );
      const at = clock.toISOString();
      const row = await db.transaction(async (tx) => {
        const run = await ownRun(tx, me.studentId, runId);
        await assertPracticeOpen(
          tx,
          me.studentId,
          run.item_id,
          run.homework_id !== null,
          clock,
        );
        if (
          run.homework_date &&
          daysBetween(run.homework_date, kstDateOf(clock)) > HOMEWORK_LATE_DAYS
        )
          throw LATE_CLOSED();
        if (run.revision !== command.revision) throw practiceConflict();
        const event = command.event;
        let flowEvent: ItemFlowEvent;
        let dictation: DictationResult | null = run.dictation_result;
        if (event.type === "dictation") {
          if (run.state.phase !== "dictation")
            throw new PracticeError(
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
        const result = advanceItem(run.state, flowEvent, at);
        if (!result.ok)
          throw new PracticeError(
            FLOW_STATUS[result.code],
            result.code,
            result.message,
          );
        const saved = await updateRun(
          tx,
          run.id,
          run.revision,
          result.state,
          dictation,
        );
        if (!saved) throw practiceConflict();
        return saved;
      });
      return projectRun(row, item, at);
    },

    /** «실전처럼» 낸 과제의 하루 몫(안 주면 오늘) — 학생 · 과제 · 날마다 판 하나라, 이미 있으면 그 판이다 */
    async startHomeworkExam(
      session: PracticeStudentSession,
      input: { homeworkId: string; homeworkDate?: string },
    ) {
      const me = await access.student(session);
      const at = now();
      return examView(me.studentId, await openHomeworkExam(me, input, at), at);
    },

    async startExam(session: PracticeStudentSession, setId: string) {
      const me = await access.student(session);
      const at = now();
      const current = await currentSet(catalog, setId);
      const set = roundSet(current?.set);
      if (!current || !set) throw practiceNotFound();
      const { version } = current;
      const row = await db.transaction(async (tx) => {
        const open = await openExam(tx, me.studentId);
        if (open) {
          const settled = await persistExam(
            tx,
            open,
            settleExam(open.state, at.toISOString()),
          );
          // 🔴 시작한 실전은 취소가 없다 — 끝나지 않은 판이 있으면 그 판을 돌려준다
          if (!settled.finished_at) return settled;
        }
        // 숙제 밖의 새 실전은 닫힘(열린 실전은 위에서 이어 준다)
        if (!selfPractice) throw HOMEWORK_ONLY();
        // 과제의 판이 열려 있나만 — 혼자 하는 실전 둘이 함께 온 것은 아래 유일 색인이 먼저 선 판으로 잇는다
        if ((await runningExams(tx, me.studentId, at)).some(isHomeworkExam))
          throw EXAM_RUNNING();
        // ③ 아직 받는 숙제 몫에 든 문항이 있는 회차는 시작하지 않는다(실전 결과가 정답을 보여 준다 — 검토 B2)
        const pending = await pendingHomeworkItems(tx, me.studentId, at);
        if (set.items.some((i) => pending.has(i.itemId)))
          throw HOMEWORK_FIRST(
            "아직 받는 과제에 든 문항이 있는 회차입니다. 과제를 먼저 끝내 주세요.",
          );
        const inserted = await insertExam(tx, {
          id: newId(),
          studentId: me.studentId,
          ownerId: me.ownerId,
          branchId: me.branchId,
          setId,
          setVersion: version,
          // 걸음은 세트에서 읽어 낸다(한 담화 두 물음은 한 걸음 — 담화 구간을 한 번만 센다 · `examSteps`)
          state: startExam(
            set.items.map((i) => ({
              itemId: i.itemId,
              type: i.type,
              answer: i.answer,
              choiceCount: i.choices.length,
            })),
            examSteps(set),
            at.toISOString(),
          ),
        });
        if (inserted) return inserted;
        // 같은 학생의 시작 둘이 함께 오면 둘째는 열린 판 유일 색인에 걸린다 — 먼저 선 판을 돌려준다(검토 §2-6 ②)
        const raced = await openExam(tx, me.studentId);
        if (!raced) throw practiceConflict();
        return persistExam(
          tx,
          raced,
          settleExam(raced.state, at.toISOString()),
        );
      });
      return examView(me.studentId, row, at);
    },

    /**
     * 🔴 읽기는 저장하지 않는다(검토 F2) — 시각으로 닫은 상태 · 채점을 메모리에서만 보여 준다. 판 번호는 그대로라
     * 화면의 다음 사건이 그대로 맞는다(사건이 같은 시각으로 닫아 적는다). 그래서 읽기가 사건과 부딪혀 409 를 내지 않는다.
     */
    async getExam(session: PracticeStudentSession, examId: string) {
      const me = await access.student(session);
      const exam = await findStudentExam(db, me.studentId, examId);
      if (!exam) throw practiceNotFound();
      return examView(me.studentId, exam, now());
    },

    async examCommand(
      session: PracticeStudentSession,
      examId: string,
      command: { revision: number; event: ExamEvent },
    ) {
      const me = await access.student(session);
      const clock = now();
      const at = clock.toISOString();
      const outcome = await db.transaction(async (tx) => {
        const exam = await findStudentExam(tx, me.studentId, examId);
        if (!exam) throw practiceNotFound();
        if (exam.revision !== command.revision) throw practiceConflict();
        const settled = settleExam(exam.state, at);
        const result = advanceExam(settled, command.event, at);
        // 거절이어도 시각으로 닫힌 문항은 적는다(그래서 거절을 트랜잭션 밖에서 던진다)
        const row = await persistExam(
          tx,
          exam,
          result.ok
            ? result.state
            : settled === exam.state
              ? exam.state
              : settled,
        );
        return { row, rejection: result.ok ? null : result };
      });
      const view = await examView(me.studentId, outcome.row, clock);
      if (outcome.rejection) {
        const { code, message, waitMs } = outcome.rejection;
        // 서버가 시각으로 넘겼거나 끝냈으면 화면이 새 상태로 갈아 끼우게 같이 준다. 안 고른 «다음»이 이르면(NOT_YET)
        // 남은 ms 와 지금 상태를 같이 준다(검토 2차 F7) — 화면이 그만큼 기다려 다시 보낸다
        const moved = code === "MOVED_ON" || code === "FINISHED";
        throw new PracticeError(
          code === "INVALID" ? 400 : 409,
          code,
          message,
          moved
            ? { exam: view }
            : code === "NOT_YET"
              ? { exam: view, remainingMs: waitMs ?? 0 }
              : undefined,
        );
      }
      return view;
    },

    /**
     * 학생 달력 — 그 달의 과제 날마다 한 일과 할 일, 그리고 내일부터 가까운 과제 날 셋(원장님 2026-12-23). 날 표지는 검사표와
     * 같은 셈(`homeworkDays`)이다. 거둔 과제는 한 것이 있는 날만 남긴다(«과거에 내가 뭐했다»). 열린 실전은 세지 않는다.
     */
    async studentCalendar(
      session: PracticeStudentSession,
      query: { month: string },
    ): Promise<PracticeStudentCalendar> {
      const me = await access.student(session);
      const clock = now();
      const today = kstDateOf(clock);
      const { from, to } = monthRange(query.month);
      const homeworks = await studentHomeworks(
        db,
        me.studentId,
        from,
        to,
        true,
      );
      // 앞날은 60일 안에서 찾는다
      const ahead = upcomingDays(
        await studentHomeworks(
          db,
          me.studentId,
          addDays(today, 1),
          addDays(today, 60),
        ),
        today,
        60,
      );
      const facts = await Promise.all(
        homeworks.map(async (hw) => ({
          hw,
          ...(await homeworkFacts(hw, from, to, clock, me.studentId)),
        })),
      );
      const runs = await studentsAnswerRuns(db, [me.studentId]);
      const exams = await allExams(db, [me.studentId]);
      const firstTry = await firstTryFrom(
        runs,
        exams.filter((e) => settledExam(e, clock.toISOString()).finished_at),
        clock,
      );
      const days = calendarEntries({
        studentId: me.studentId,
        from,
        to,
        today,
        firstTry,
        homeworks: facts.map(({ hw, settings, records, exams: held }) => ({
          homeworkId: hw.id,
          mode: hw.mode,
          settings,
          sequence: hw.sequence,
          cancelledDate: cancelledDateOf(hw),
          records,
          exams: held.map((e) => e.day),
        })),
      });
      const index = await catalogIndex(
        studentOwn(me.studentId, clock),
        [...days, ...ahead].flatMap((d) =>
          d.homeworks.flatMap((h) => h.setIds),
        ),
      );
      const named = (day: (typeof days)[number]) => ({
        date: day.date,
        homeworks: day.homeworks.map(({ setIds, ...entry }) => {
          const label: Partial<ReturnType<typeof index.label>> = index.label(
            setIds[0]!,
          );
          delete label.setId;
          return {
            ...entry,
            ...(label as Omit<ReturnType<typeof index.label>, "setId">),
            moreSets: setIds.length - 1,
          };
        }),
      });
      return {
        month: query.month,
        today,
        days: days.map(named),
        upcoming: ahead.map(named),
      };
    },

    /**
     * 학생 회차 기록(학생 Hi-fi 대표 숫자 «한 번에 맞힌 수 / 문항 수 · 받아쓰기 평균» · 회차 목록 · 회차 끝 — 검토 F5).
     * 판이나 실전이 하나라도 있는 회차마다 한 줄 · `setId` 를 주면 그 회차만(없는 회차는 404). 셈은 교사 회차 리포트와
     * 같은 `roundReport` + 첫 답(`firstTryOf`) — 한 원천.
     */
    async studentRecords(
      session: PracticeStudentSession,
      query: { setId?: string },
    ): Promise<PracticeStudentRecords> {
      const me = await access.student(session);
      const index = await catalogIndex();
      if (query.setId && !index.sets.has(query.setId)) throw practiceNotFound();
      const clock = now();
      const runs = await studentRunRecords(db, me.studentId);
      const exams = await allExams(db, [me.studentId]);
      // 열려 있는 실전은 세지 않는다 — 넘어간 걸음의 맞고 틀림을 끝나기 전에 알리지 않는다
      const firstTry = await firstTryFrom(
        runs.map(answerRun),
        exams.filter((e) => settledExam(e, clock.toISOString()).finished_at),
        clock,
      );
      const touched = new Set([
        ...runs.map((r) => r.set_id),
        ...exams.flatMap((e) =>
          e.state.items.map((_, i) => examItemSet(e, i).setId),
        ),
      ]);
      return {
        rounds: index.summaries
          .filter((set) => touched.has(set.setId))
          .filter((set) => !query.setId || set.setId === query.setId)
          .map((set) => {
            const report = roundReport(
              set,
              runs
                .filter((r) => r.set_id === set.setId)
                .map((r) => ({
                  itemId: r.item_id,
                  record: r.record,
                  startedAt: r.started_at,
                })),
              (itemId) => firstTry(me.studentId, itemId),
            );
            return {
              setId: set.setId,
              grade: set.grade,
              year: set.year,
              round: set.round,
              kind: set.kind,
              total: set.items.length,
              done: report.done,
              firstTryCorrect: report.firstTryCorrect,
              dictationAverage: report.averageScore,
              sentencePlays: report.items.reduce(
                (n, i) => n + (i.record?.sentencePlays ?? 0),
                0,
              ),
              resumeNumber: resumeNumber(
                set.items,
                runs.filter((r) => r.set_id === set.setId).map(resumeRun),
              ),
              // 문항 칸(학생 화면 F8) — 회차 줄의 수와 같은 원천(`roundReport`)
              items: report.items.map((i) => ({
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
              byType: report.byType,
            };
          }),
      };
    },

    /**
     * 학생 «내 학습» 영역별 분석(원장님 2026-12-23) — 회차 기록의 문항 칸에 영어 문항 표의 메타데이터를 붙여 축마다 센다
     * (`analysis.ts`). 회차 줄은 마지막으로 연 때가 늦은 차례.
     */
    async studentAnalysis(
      session: PracticeStudentSession,
    ): Promise<PracticeStudentAnalysis> {
      const records = await this.studentRecords(session, {});
      const runs = await studentRunRecords(db, session.studentId);
      const lastAt = new Map<string, string>();
      for (const r of runs)
        if ((lastAt.get(r.set_id) ?? "") < r.started_at)
          lastAt.set(r.set_id, r.started_at);
      const pairs = records.rounds.flatMap((round) =>
        round.items.filter((i) => i.done).map((i) => [round.setId, i.itemId]),
      );
      const metaRows = pairs.length
        ? await db.query<{
            set_id: string;
            item_id: string;
            type: string | null;
            ability: string | null;
            theme: string | null;
            difficulty: string | null;
            words_per_minute: number | null;
            metadata: unknown;
          }>(
            `SELECT DISTINCT ON (set_id, item_id) set_id::text AS set_id, item_id, type, ability, theme, difficulty,
                    words_per_minute, metadata
               FROM english_item
              WHERE store = 'practice_set' AND removed_at IS NULL
                AND (set_id::text, item_id) IN (SELECT * FROM unnest($1::text[], $2::text[]))
              ORDER BY set_id, item_id, version DESC`,
            [pairs.map((p) => p[0]), pairs.map((p) => p[1])],
          )
        : [];
      const meta = new Map(
        metaRows.map((r) => [
          `${r.set_id}|${r.item_id}`,
          analysisMetaFromRow(r),
        ]),
      );
      const items: AnalysisItem[] = records.rounds.flatMap((round) =>
        round.items.map((i) => ({
          done: i.done,
          firstTryCorrect: i.firstTryCorrect,
          dictationFirstScore: i.dictationFirstScore,
          elapsedMs: i.elapsedMs,
          meta: meta.get(`${round.setId}|${i.itemId}`) ?? null,
        })),
      );
      const rounds = records.rounds
        .map((r) => {
          const scores = r.items.flatMap((i) =>
            i.done && i.dictationFirstScore !== null
              ? [i.dictationFirstScore]
              : [],
          );
          return {
            setId: r.setId,
            grade: r.grade,
            year: r.year,
            round: r.round,
            kind: r.kind,
            total: r.total,
            done: r.done,
            firstTry: r.firstTryCorrect,
            dictation: scores.length
              ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
              : null,
            lastAt: lastAt.get(r.setId) ?? "",
          };
        })
        .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
      return buildAnalysis(items, rounds);
    },

    // ═══ 교사 ═══
    async createHomework(
      userId: string,
      input: {
        /** 멱등 열쇠 — 같은 교사가 같은 열쇠 · 같은 내용으로 다시 보내면 처음 것 · 다른 내용이면 409 IDEMPOTENCY_CONFLICT */
        requestId: string;
        classIds: string[];
        studentIds: string[];
        settings: ListeningPracticeHomeworkSettings;
        /** 문제풀이 단계 — 낼 때의 값을 과제에 얼린다. 받아쓰기 · 다시 듣기 설정은 여기서 다시 뽑는다 */
        steps?: PracticeFlowSteps;
        /** 직접 고른 문항 — 차례대로 낸다. 주면 설정의 범위 칸은 쓰지 않는다 */
        pickedItems?: EnglishItemRef[];
        /** 푸는 방식 — 안 주면 한 문항씩 */
        mode?: PracticeHomeworkMode;
      },
    ) {
      const teacher = await access.teacher(userId);
      const targets = new Map<string, string | null>();
      for (const classId of new Set(input.classIds)) {
        const ids = await teacher.classStudentIds(classId);
        if (ids === null)
          throw new PracticeError(404, "NOT_FOUND", "반을 찾을 수 없습니다.");
        for (const id of ids) if (!targets.has(id)) targets.set(id, classId);
      }
      const wanted = [...new Set(input.studentIds)];
      if (wanted.length) {
        const allowed = await teacher.students(wanted, true);
        if (allowed.length !== wanted.length)
          throw new PracticeError(404, "NOT_FOUND", "학생을 찾을 수 없습니다.");
        for (const s of allowed)
          if (!targets.has(s.id)) targets.set(s.id, null);
      }
      if (!targets.size) throw practiceInvalid("과제를 받을 학생이 없습니다.");
      // 다시 듣기 넘어가기를 안 골랐으면 종류 기본값을 적어 둔다(만든 때의 뜻이 남게 — 원장님 2026-12-11)
      const filled: ListeningPracticeHomeworkSettings = {
        ...input.settings,
        relistenAdvance:
          input.settings.relistenAdvance ?? defaultRelistenAdvance(),
      };
      const steps = input.steps ?? null;
      const picked = input.pickedItems
        ? await resolvePicked(teacher.viewer, input.pickedItems)
        : null;
      const ranged = picked ? settingsForPicked(filled, picked.first) : filled;
      const settings = steps ? settingsForSteps(ranged, steps) : ranged;
      const sequence: PlannedItem[] = picked
        ? picked.sequence
        : homeworkSequence(settings, await catalog.summaries());
      if (!sequence.length)
        throw practiceInvalid("고른 조건에 맞는 문항이 없습니다.");
      const id = newId();
      const clock = now();
      const at = clock.toISOString();
      const requestDigest = homeworkRequestDigest({
        classIds: input.classIds,
        studentIds: input.studentIds,
        settings,
        steps,
        pickedItems: picked?.items ?? null,
        mode: input.mode,
      });
      // 같은 열쇠의 처음 것 — 내용이 다르면 409(교사 화면 2차 검토 2S1 — 응답을 잃은 뒤 설정을 바꿔 다시 보낸 것)
      const firstOf = (
        first: NonNullable<Awaited<ReturnType<typeof findHomeworkByRequest>>>,
      ) => {
        if (first.request_digest !== requestDigest)
          throw practiceIdempotencyConflict();
        return {
          homeworkId: first.id,
          revision: first.revision,
          students: first.students,
          sequenceLength: first.sequence.length,
        };
      };
      return db.transaction(async (tx) => {
        // 시작일은 오늘(학원 날짜)부터 — 지난날은 만든 날 전부터 X · 늦은 몫으로 열린다(검토 S8). 같은 열쇠의 재시도는 처음 것
        if (input.settings.startDate < kstDateOf(clock)) {
          const first = await findHomeworkByRequest(
            tx,
            teacher.viewer.id,
            input.requestId,
          );
          if (!first)
            throw practiceInvalid("과제 시작일은 오늘부터 고를 수 있습니다.");
          return firstOf(first);
        }
        const created = await insertHomework(tx, {
          id,
          ownerId: teacher.viewer.id,
          branchId: teacher.viewer.branchId ?? null,
          requestId: input.requestId,
          requestDigest,
          settings,
          steps,
          pickedItems: picked?.items ?? null,
          mode: input.mode,
          sequence,
          now: at,
          targets: [...targets].map(([studentId, classId]) => ({
            studentId,
            classId,
          })),
        });
        if (created)
          return {
            homeworkId: id,
            revision: 1,
            students: targets.size,
            sequenceLength: sequence.length,
          };
        const first = await findHomeworkByRequest(
          tx,
          teacher.viewer.id,
          input.requestId,
        );
        if (!first) throw practiceConflict();
        return firstOf(first);
      });
    },

    async listHomeworks(userId: string) {
      const teacher = await access.teacher(userId);
      return (await listHomeworks(db, teacher.viewer)).map((h) => ({
        homeworkId: h.id,
        revision: h.revision,
        settings: h.settings,
        steps: h.steps,
        mode: h.mode,
        /** 직접 고른 문항 수 — null 이면 범위로 고른 과제 */
        picked: h.picked_items?.length ?? null,
        sequenceLength: h.sequence.length,
        setIds: homeworkSetIds(h.settings, h.sequence, cancelledDateOf(h)),
        createdAt: h.created_at,
        cancelledAt: h.cancelled_at,
      }));
    },

    async getHomework(userId: string, id: string) {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, id);
      const targets = await homeworkTargets(db, id);
      const visible = await teacher.students(
        targets.map((t) => t.student_id),
        false,
      );
      const names = new Map(visible.map((s) => [s.id, s.name]));
      return {
        homeworkId: hw.id,
        revision: hw.revision,
        settings: hw.settings,
        steps: hw.steps,
        mode: hw.mode,
        picked: hw.picked_items?.length ?? null,
        sequenceLength: hw.sequence.length,
        setIds: homeworkSetIds(hw.settings, hw.sequence, cancelledDateOf(hw)),
        createdAt: hw.created_at,
        cancelledAt: hw.cancelled_at,
        students: targets
          .filter((t) => names.has(t.student_id))
          .map((t) => ({
            studentId: t.student_id,
            name: names.get(t.student_id)!,
            classId: t.class_id,
          })),
      };
    },

    async cancelHomework(userId: string, id: string, revision: number) {
      const teacher = await access.teacher(userId);
      await db.transaction(async (tx) => {
        await scopedHomework(tx, teacher.viewer, id, true);
        if (!(await cancelHomework(tx, id, revision, now().toISOString())))
          throw practiceConflict();
      });
      return { homeworkId: id, revision: revision + 1 };
    },

    // ── 과제 틀(원장님 2026-12-22) — 소유 범위는 과제와 같다. 코드에 든 기본 틀 셋은 여기 없다(화면이 보탠다)
    async listTemplates(userId: string) {
      const { viewer } = await access.teacher(userId);
      return {
        templates: (await listTemplates(db, viewer)).map((row) =>
          templateView(row, viewer.id),
        ),
      };
    },

    async createTemplate(userId: string, input: PracticeTemplateCreate) {
      const { viewer } = await access.teacher(userId);
      const row = await insertTemplate(db, {
        id: newId(),
        ownerId: viewer.id,
        branchId: viewer.branchId ?? null,
        requestId: input.requestId,
        name: input.name,
        settings: input.settings,
        steps: input.steps,
        mode: input.mode ?? "steps",
        now: now().toISOString(),
      });
      // 같은 열쇠로 만든 틀을 그 사이 지웠다
      if (!row) throw practiceConflict();
      return templateView(row, viewer.id);
    },

    async updateTemplate(
      userId: string,
      id: string,
      input: PracticeTemplateUpdate,
    ) {
      const { viewer } = await access.teacher(userId);
      const row = await db.transaction(async (tx) => {
        const own = await lockTemplate(tx, id);
        if (!own || !withinOwnerScope(viewer, own.owner_id, own.branch_id))
          throw practiceNotFound();
        const saved = await updateTemplate(
          tx,
          id,
          input.revision,
          {
            name: input.name,
            settings: input.settings,
            steps: input.steps,
            mode: input.mode ?? null,
          },
          now().toISOString(),
        );
        if (!saved) throw practiceConflict();
        return saved;
      });
      return templateView(row, viewer.id);
    },

    async deleteTemplate(userId: string, id: string, revision: number) {
      const { viewer } = await access.teacher(userId);
      await db.transaction(async (tx) => {
        const own = await lockTemplate(tx, id);
        if (!own || !withinOwnerScope(viewer, own.owner_id, own.branch_id))
          throw practiceNotFound();
        if (!(await deleteTemplate(tx, id, revision, now().toISOString())))
          throw practiceConflict();
      });
      return { templateId: id };
    },

    async homeworkPlan(userId: string, id: string, date: string) {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, id);
      const planned = planForDate(hw.settings, hw.sequence, date);
      return {
        homeworkId: id,
        date,
        items: describe(
          planned,
          await catalogIndex(
            teacherOwn(teacher.viewer),
            planned.map((p) => p.setId),
          ),
        ),
      };
    },

    /** 검사표 — 기본 기간은 이번 달(학원 날짜 · 원장님 2026-12-11) */
    async homeworkCheck(userId: string, id: string, month?: string) {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, id);
      const targets = await homeworkTargets(db, id);
      const visible = await teacher.students(
        targets.map((t) => t.student_id),
        false,
      );
      const clock = now();
      const today = kstDateOf(clock);
      const shown = month ?? today.slice(0, 7);
      const { from, to } = monthRange(shown);
      const facts = await homeworkFacts(hw, from, to, clock);
      const studentIds = visible.map((s) => s.id);
      const sheet = checkSheet({
        settings: facts.settings,
        sequence: hw.sequence,
        studentIds,
        records: facts.records,
        month: shown,
        today,
        cancelledDate: cancelledDateOf(hw),
        firstTry: await firstTryOf(db, studentIds, clock),
      });
      const names = new Map(visible.map((s) => [s.id, s.name]));
      // 이름 가나다순 · 숫자는 값대로(«학생 2» 가 «학생 10» 앞 — 원장님 2026-12-23 «검사표에서 ㄱㄴㄷ 정렬»)
      const byName = new Intl.Collator("ko", { numeric: true });
      const rows = [...sheet.rows]
        .sort((a, b) =>
          byName.compare(names.get(a.studentId)!, names.get(b.studentId)!),
        )
        .map((r) => ({
          ...r,
          name: names.get(r.studentId)!,
          // «실전처럼» 낸 과제만 — 날마다의 판과 그 점수의 셈(오늘 전 과제 날 · 끝낸 판)
          ...(hw.mode === "exam"
            ? {
                exam: homeworkExamSummary(
                  facts.exams
                    .filter((e) => e.student_id === r.studentId)
                    .map((e) => e.day),
                  (date) => date < today && r.marks[date] != null,
                ),
              }
            : {}),
        }));
      return {
        homeworkId: id,
        mode: hw.mode,
        dictationScope: facts.settings.dictationScope,
        passMark: hw.settings.passMark,
        ...sheet,
        rows,
        ...(hw.mode === "exam"
          ? {
              totals: {
                ...sheet.totals,
                examAverage: homeworkExamClassAverage(rows),
              },
            }
          : {}),
      };
    },

    /**
     * 학생 리포트(A4 — 교사 Wire D 의 한 장) 자료. 화면과 인쇄가 이 응답 하나를 쓴다(인쇄 지면은 Hi-fi 뒤).
     * 숙제 칸은 검사표와 같은 셈(`report.ts` summarizeDays) · 숙제는 이 교사의 범위(`withinOwnerScope`) 안의 것만 ·
     * 실전은 기간 안에 끝난 것(시각으로 끝났지만 아직 안 적힌 판도 «시간 끝»으로 — 검토 F2). 혼자 연습은 넣지 않는다
     * (회차 리포트 `studentRoundReport` 에 있다). 기간을 빼면 **지난달**(학원 날짜 — 검토 B3 · 월 1회 인쇄) ·
     * 한쪽만은 400(검토 S6). 실전 줄에는 학년을 싣지 않는다(지면이 점수 옆에 학년을 찍지 않게 — 검토 S4).
     */
    async studentReport(
      userId: string,
      studentId: string,
      query: { from?: string; to?: string; homeworkId?: string },
    ) {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const clock = now();
      const today = kstDateOf(clock);
      if ((query.from === undefined) !== (query.to === undefined))
        throw practiceInvalid("기간은 시작날과 끝날을 함께 주세요.");
      // 기간 없이 숙제만 주면 그 숙제의 기간(검토 2차 S12 — 지난달로 잡아 이번 달 숙제가 404 이던 것) · 둘 다 없으면 지난달
      const own =
        query.homeworkId && query.from === undefined
          ? await findHomework(db, query.homeworkId)
          : null;
      if (
        query.homeworkId &&
        query.from === undefined &&
        (!own || !withinOwnerScope(teacher.viewer, own.owner_id, own.branch_id))
      )
        throw practiceNotFound();
      const lastMonth = own
        ? { from: own.settings.startDate, to: own.settings.endDate }
        : monthRange(previousMonth(today.slice(0, 7)));
      const from = query.from ?? lastMonth.from;
      const to = query.to ?? lastMonth.to;
      if (from > to || daysBetween(from, to) > 366)
        throw practiceInvalid("기간을 확인해 주세요.");
      let homeworks = (
        await studentHomeworks(db, studentId, from, to, true)
      ).filter((h) =>
        withinOwnerScope(teacher.viewer, h.owner_id, h.branch_id),
      );
      if (query.homeworkId) {
        homeworks = homeworks.filter((h) => h.id === query.homeworkId);
        if (!homeworks.length) throw practiceNotFound();
      }
      const readOwn = teacherOwn(teacher.viewer);
      const index = await catalogIndex(
        readOwn,
        homeworks.flatMap((hw) => hw.sequence.map((p) => p.setId)),
      );
      const facts = new Map(
        await Promise.all(
          homeworks.map(
            async (hw) =>
              [hw.id, await homeworkFacts(hw, from, to, clock)] as const,
          ),
        ),
      );
      const report = studentReport({
        studentId,
        from,
        to,
        today,
        items: index.items,
        homeworks: homeworks.map((hw) => ({
          homeworkId: hw.id,
          settings: facts.get(hw.id)!.settings,
          sequence: hw.sequence,
          cancelledDate: cancelledDateOf(hw),
          records: facts
            .get(hw.id)!
            .records.filter((r) => r.studentId === studentId),
        })),
        firstTry: await firstTryOf(db, [studentId], clock),
      });
      /** «실전처럼» 낸 과제의 판과 셈 — 검사표와 같은 함수 */
      const examsOf = (hw: HomeworkRow) =>
        homeworkExamSummary(
          facts
            .get(hw.id)!
            .exams.filter((e) => e.student_id === studentId)
            .map((e) => e.day),
          (date) =>
            report.days.some(
              (d) => d.homeworkId === hw.id && d.date === date && d.counted,
            ),
        );
      // 다시 들은 문장의 글은 그 판이 연 판의 것(세트를 고쳐 문장이 바뀌어도 학생이 들은 글)
      const sets = new Map<string, AnySet | null>();
      const sentenceOf = async (
        itemId: string,
        sentence: number,
        version: number,
      ) => {
        const setId = index.items.get(itemId)?.setId;
        if (!setId) return null;
        const key = `${setId}:${version}`;
        if (!sets.has(key))
          sets.set(
            key,
            (await setAtVersion(catalog, setId, version)) ??
              (await readOwn(setId)),
          );
        return (
          itemIn(sets.get(key), itemId)?.sentences.find(
            (x) => x.index === sentence,
          ) ?? null
        );
      };
      const start = kstMidnight(from);
      const end = kstMidnight(addDays(to, 1));
      const exams = await studentFinishedExams(db, studentId, start, end);
      // 시각으로 끝났지만 아직 안 적힌 판(학생이 창을 닫고 떠났다) — 메모리에서 닫아 기간 안이면 넣는다
      const open = await openExam(db, studentId);
      const closed = open ? settledExam(open, clock.toISOString()) : null;
      if (
        closed?.finished_at &&
        Date.parse(closed.finished_at) >= Date.parse(start) &&
        Date.parse(closed.finished_at) < Date.parse(end)
      )
        exams.push(closed);
      const note = await findReportNote(db, studentId, from, to);
      return {
        student,
        // A4 머리의 학원 이름 — 학생의 지점(학부모에게 가는 종이 · 교사 화면 2차 검토 S1 · 7차 검토 S25)
        ...({
          branchName: await teacher.branchName(studentId),
        } satisfies PracticeReportHead),
        period: { from, to },
        today,
        // 숙제 설정 계약의 칸 그대로(교사 화면 갈래 §6.3) · 실제로 쓰는 세트(§6.4)
        homeworks: homeworks.map((h) => ({
          homeworkId: h.id,
          startDate: h.settings.startDate,
          endDate: h.settings.endDate,
          weekdays: h.settings.weekdays,
          itemsPerDay: h.settings.itemsPerDay,
          start: h.settings.start,
          kind: h.settings.kind,
          afterRounds: h.settings.afterRounds,
          mode: h.mode,
          ...(h.mode === "exam" ? { exam: examsOf(h) } : {}),
          dictationScope: facts.get(h.id)!.settings.dictationScope,
          passMark: h.settings.passMark,
          /** 다시 듣기 칸이 있는 과제인가 — 없으면 화면이 «다시 들음»을 0 으로 보이지 않는다 · 단계 구성이 없으면 null */
          relisten: practiceRelistens(h.steps),
          setIds: homeworkSetIds(h.settings, h.sequence, cancelledDateOf(h)),
          cancelledAt: h.cancelled_at,
        })),
        /** 이 기간의 선생님 한마디(§6.2) — 없으면 null */
        note: note
          ? ({
              text: note.note,
              revision: note.revision,
              updatedAt: note.updated_at,
            } satisfies PracticeReportNote)
          : null,
        homework: report.homework,
        days: report.days,
        rounds: report.rounds.map(({ setId, ...r }) => ({
          ...index.label(setId),
          ...r,
        })),
        byType: report.byType,
        replayed: await Promise.all(
          report.replayed.map(async ({ setVersion, ...r }) => {
            const item = index.items.get(r.itemId);
            const sentence = await sentenceOf(r.itemId, r.sentence, setVersion);
            return {
              ...r,
              setId: item?.setId ?? null,
              ...(item && index.sets.get(item.setId)?.title
                ? { title: index.sets.get(item.setId)!.title }
                : {}),
              number: item?.number ?? null,
              type: item?.type ?? null,
              speaker: sentence?.speaker ?? null,
              en: sentence?.en ?? null,
            };
          }),
        ),
        exams: exams
          .filter((e) => e.finished_at && e.grade)
          .map((e) => {
            const set = index.sets.get(e.set_id);
            return {
              examId: e.id,
              setId: e.set_id,
              year: set?.year ?? null,
              round: set?.round ?? null,
              kind: set?.kind ?? null,
              finishedAt: e.finished_at,
              score: e.grade!.score,
              correct: e.grade!.correct,
              total: e.grade!.total,
              timeUp: e.state.timeUp === true,
            };
          }),
      };
    },

    /**
     * 학생 한 명 · 숙제 한 날의 기록(교사 화면 갈래 §6.1 · 계약 `PracticeHomeworkDay`). 범위 밖 숙제 · 숙제를 받지 않은 학생
     * (걷힌 대상 포함 — A4 와 같다) · 이 교사가 볼 수 없는 학생 · 숙제 날이 아닌 날은 404. 첫 답은 A4 · 검사표와 같은 셈.
     */
    async homeworkDay(
      userId: string,
      homeworkId: string,
      studentId: string,
      date: string,
    ): Promise<PracticeHomeworkDay> {
      const teacher = await access.teacher(userId);
      const hw = await scopedHomework(db, teacher.viewer, homeworkId);
      if (!(await isHomeworkTarget(db, homeworkId, studentId)))
        throw practiceNotFound();
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const clock = now();
      const facts = await homeworkFacts(hw, date, date, clock);
      const records = facts.records.filter((r) => r.studentId === studentId);
      const setOf = new Map(hw.sequence.map((p) => [p.itemId, p.setId]));
      // 정답은 판이 연 세트 판의 것 · 판이 없으면 지금 판
      const readOwn = teacherOwn(teacher.viewer);
      const sets = new Map<string, AnySet | null>();
      const keyOf = (setId: string, version?: number) =>
        `${setId}@${version ?? "current"}`;
      const wanted = [
        ...planForDate(hw.settings, hw.sequence, date).map((p) => ({
          setId: p.setId,
          // 직접 고른 문항은 담은 때의 판 — 아직 안 연 문항의 정답도 학생이 풀 판의 것
          version: pickedRef(hw, p.setId, p.itemId)?.version,
        })),
        ...records.flatMap((r) => {
          const setId = setOf.get(r.itemId);
          return setId ? [{ setId, version: r.setVersion }] : [];
        }),
      ];
      for (const { setId, version } of wanted)
        if (!sets.has(keyOf(setId, version)))
          sets.set(
            keyOf(setId, version),
            (version === undefined
              ? (await currentSet(catalog, setId))?.set
              : await setAtVersion(catalog, setId, version)) ??
              (await readOwn(setId)),
          );
      const index = await catalogIndex(
        readOwn,
        wanted.map(({ setId }) => setId),
      );
      const day = homeworkDayRecord({
        studentId,
        date,
        today: kstDateOf(clock),
        settings: facts.settings,
        sequence: hw.sequence,
        cancelledDate: cancelledDateOf(hw),
        items: index.items,
        records,
        answerOf: (setId, itemId, version) =>
          itemIn(
            sets.get(
              keyOf(setId, version ?? pickedRef(hw, setId, itemId)?.version),
            ),
            itemId,
          )?.answer ?? null,
        firstTry: await firstTryOf(db, [studentId], clock),
      });
      if (!day) throw practiceNotFound();
      const titles = Object.fromEntries(
        day.items.flatMap(({ setId }) => {
          const title = index.sets.get(setId)?.title;
          return title ? [[setId, title]] : [];
        }),
      );
      return {
        homeworkId,
        studentId,
        ...day,
        ...(Object.keys(titles).length ? { titles } : {}),
        ...(hw.mode === "exam"
          ? {
              exam:
                facts.exams.find((e) => e.student_id === studentId)?.day ??
                null,
            }
          : {}),
      };
    },

    /**
     * 학생 리포트(A4)의 선생님 한마디를 쓴다(교사 화면 갈래 §6.2). 학생 · 기간마다 한 글 — `revision` 0 은 새로, 그 밖은 그 판
     * 번호일 때만 고친다(어긋나면 409). 쓰기는 숙제를 걸 수 있는 학생만(볼 수만 있으면 404). 표가 없으면 503(연습 표와 같다).
     */
    async putReportNote(
      userId: string,
      studentId: string,
      input: PracticeReportNoteInput,
    ): Promise<PracticeReportNoteSaved> {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], true);
      if (!student) throw practiceNotFound();
      const saved = await saveReportNote(db, {
        id: newId(),
        studentId,
        from: input.from,
        to: input.to,
        note: input.note,
        revision: input.revision,
        userId,
        branchId: teacher.viewer.branchId ?? null,
        now: now().toISOString(),
      });
      if (!saved) throw practiceConflict();
      return {
        note: saved.note,
        revision: saved.revision,
        updatedAt: saved.updated_at,
      };
    },

    async studentRoundReport(userId: string, studentId: string, setId: string) {
      const teacher = await access.teacher(userId);
      const [student] = await teacher.students([studentId], false);
      if (!student) throw practiceNotFound();
      const set = roundSet(await catalog.get(setId));
      if (!set) throw practiceNotFound();
      const clock = now();
      const runs = await studentSetRunRecords(db, studentId, setId);
      const exams = (await studentSetExams(db, studentId, setId)).map((e) =>
        settledExam(e, clock.toISOString()),
      );
      const firstTry = await firstTryOf(db, [studentId], clock);
      return {
        student,
        set: {
          setId: set.setId,
          grade: set.grade,
          year: set.year,
          round: set.round,
          kind: set.kind,
        },
        report: roundReport(
          summarizeSet(set),
          runs.map((r) => ({
            itemId: r.item_id,
            record: r.record,
            startedAt: r.started_at,
          })),
          (itemId) => firstTry(studentId, itemId),
        ),
        exams: exams
          .filter((e) => e.finished_at && e.grade)
          .map((e) => ({
            examId: e.id,
            startedAt: e.started_at,
            finishedAt: e.finished_at,
            score: e.grade!.score,
            correct: e.grade!.correct,
            total: e.grade!.total,
            byType: e.grade!.byType,
            byGroup: e.grade!.byGroup,
            timeUp: e.state.timeUp === true,
          })),
      };
    },
  };
}

export type PracticeService = ReturnType<typeof createPracticeService>;
