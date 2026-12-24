/**
 * 서버 없이 도는 교사 원천 — `/dev/listening-practice-teacher` 시연과 화면 시험이 쓴다(D-166).
 *
 * 숫자는 서버와 **같은 순수 함수**(`report.ts` checkSheet · studentReport, `homework.ts`)로 센다 — 시연의 숫자가 운영의 셈과
 * 같다. 응답 꼴은 `source.ts` 의 4차 꼴(서버 갈래 547c73a84)로 맞춘다(그날 문항 `days[].items` · 실전 `timeUp` 등).
 * 그날 기록 창의 «처음 고른 답 · 다시 들음»은 서버에 아직 없는 칸이라 시연만 채운다(teacher-ui.md §5).
 */
import { practiceHomeworkCreateSchema } from "@/contracts/listeningPracticeHomework.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import {
  practiceTemplateCreateSchema,
  practiceTemplateUpdateSchema,
  type PracticeTemplate,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  PRACTICE_DEFAULT_STEPS,
  practiceRelistens,
  settingsForSteps,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";
import {
  daysBetween,
  homeworkDates,
  homeworkSequence,
  monthRange,
  planForDate,
  settingsForPicked,
  type CatalogSetSummary,
  type PlannedItem,
} from "@/lib/english/listening/practice/homework";
import {
  checkSheet,
  homeworkDayRecord,
  homeworkExamClassAverage,
  homeworkExamSummary,
  homeworkSetIds,
  studentReport,
  type FirstAnswer,
  type FirstTryOf,
  type HomeworkItemRecord,
} from "@/lib/english/listening/practice/report";
import {
  PRACTICE_REPORT_NOTE_MAX,
  PRACTICE_REPORT_NOTE_MAX_BREAKS,
  type PracticeReportNote,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  DEMO_ACADEMY,
  DEMO_BIG_CLASSES,
  DEMO_BIG_HOMEWORKS,
  DEMO_CLASSES,
  DEMO_EXAM_HOMEWORKS,
  DEMO_HOMEWORKS,
  DEMO_TODAY,
  demoCatalog,
  demoRecords,
  homeworkStudents,
  demoUuid,
  fabricatedPracticeSet,
  type DemoHomework,
  type DemoRecord,
  type DemoSet,
} from "./demoData";
import { localStudentMenus } from "../../student-menu/source";
import { createDemoItems, type DemoItems } from "./demoItems";
import { DEFAULT_RELISTEN } from "./model";
import {
  PracticeRequestError,
  kstToday,
  type BodyItem,
  type CheckSheet,
  type DayRecord,
  type HomeworkCreateInput,
  type HomeworkCreated,
  type HomeworkDetail,
  type HomeworkSummary,
  type PreviewSet,
  type PreviewSetSummary,
  type StudentReport,
  type TeacherPracticeSource,
} from "./source";

export type DemoScene = "default" | "big" | "exam";
export interface LocalSourceOptions {
  /** 저장소 밖 자료에서 읽은 세트 요약(없으면 지어낸 세트만) */
  real?: readonly DemoSet[];
  /** 저장소 밖 세트의 계약 꼴(미리 듣기 · 대본) — 개발 경로로 읽는다 */
  fetchReal?: (
    setId: string,
    signal?: AbortSignal,
  ) => Promise<ListeningPracticeSet>;
  audioUrl?: (setId: string, assetId: string) => string;
  /** 지어낸 세트의 소리 — 없으면 «음원 없음»(시연 화면은 신호음을 짓는다) */
  fabricatedAudioUrl?: (set: ListeningPracticeSet) => string;
  imageUrl?: (setId: string, key: string) => string;
  today?: string;
  /** 응답을 늦춘다(ms) — 시연에서 읽는 중 모습을 보려면 */
  delay?: number;
  /** 장면 — `big` 은 30명 매일 숙제 · 숙제 둘(인쇄 잘림을 재는 자리 · 검토 F3 · F4) · `exam` 은 중2 과제가 «실전처럼» */
  scene?: DemoScene;
  /** A4 머리의 지점 이름(서버 `branchName`) — 없으면 지어낸 학원 이름 · null 이면 지점 없는 계정 */
  branchName?: string | null;
  /** 저장해 둔 과제 틀 — 없으면 시연의 둘 · «closed» 는 표가 아직 없는 서버(503) */
  templates?: readonly PracticeTemplate[] | "closed";
}

/** 시연에 저장해 둔 틀 둘 — 같은 단계를 두 번 넣은 것 · 범위를 비운 것 */
const demoTemplates = (today: string): PracticeTemplate[] => [
  {
    templateId: demoUuid("template:mid2"),
    revision: 1,
    name: "중2 평일 — 해석까지 두 번 듣기",
    mode: "steps",
    settings: {
      start: { mode: "round", grade: "middle2", year: 2025, round: 1 },
      kind: "original",
      itemsPerDay: 5,
      weekdays: [1, 2, 3, 4, 5],
      afterRounds: "nextLevel",
      passMark: 80,
    },
    steps: {
      v: 1,
      listen: "together",
      blocks: [
        { id: "a", kind: "notice", who: "wrong" },
        {
          id: "b",
          kind: "relisten",
          who: "wrong",
          text: "en",
          advance: "manual",
        },
        { id: "c", kind: "retry", who: "wrong", until: "once" },
        {
          id: "d",
          kind: "relisten",
          who: "wrong",
          text: "enKo",
          advance: "manual",
        },
        {
          id: "e",
          kind: "dictation",
          who: "wrong",
          form: "basic",
          until: "correct",
          ko: true,
        },
        {
          id: "f",
          kind: "dictation",
          who: "wrong",
          form: "advanced",
          until: "pass",
          ko: false,
        },
        { id: "g", kind: "explain", who: "wrong" },
      ],
    },
    updatedAt: `${today}T01:00:00.000Z`,
    mine: true,
  },
  {
    templateId: demoUuid("template:quick"),
    revision: 3,
    name: "시험 전날 빠르게",
    mode: "steps",
    settings: {
      start: null,
      kind: "original",
      itemsPerDay: 10,
      weekdays: [],
      afterRounds: "stop",
      passMark: 70,
    },
    steps: {
      v: 1,
      listen: "together",
      blocks: [{ id: "a", kind: "explain", who: "wrong" }],
    },
    updatedAt: `${today}T00:00:00.000Z`,
    mine: true,
  },
];

interface StoredHomework extends Omit<DemoHomework, "mode"> {
  mode: PracticeHomeworkMode;
  students: { studentId: string; name: string; classId: string | null }[];
  sequence: PlannedItem[];
  steps: PracticeFlowSteps | null;
  picked: number | null;
}

export function createLocalTeacherSource(
  options: LocalSourceOptions = {},
): TeacherPracticeSource & {
  /** 시험이 본다 — 받은 만들기 요청 */
  created: HomeworkCreateInput[];
} {
  const today = options.today ?? DEMO_TODAY;
  const real = options.real ?? [];
  const catalog = demoCatalog(real);
  const byId = new Map(catalog.map((s) => [s.setId, s]));
  const summaries: CatalogSetSummary[] = catalog.map((s) => ({
    setId: s.setId,
    grade: s.grade,
    year: s.year,
    round: s.round,
    kind: s.kind,
    items: s.items.map(({ itemId, number, type }) => ({
      itemId,
      number,
      type,
    })),
  }));
  const itemIndex = new Map(
    catalog.flatMap((s) =>
      s.items.map(
        (i) =>
          [
            i.itemId,
            { setId: s.setId, number: i.number, type: i.type },
          ] as const,
      ),
    ),
  );
  const big = options.scene === "big";
  const classes = big ? DEMO_BIG_CLASSES : DEMO_CLASSES;
  const demoHomeworks = big
    ? DEMO_BIG_HOMEWORKS
    : options.scene === "exam"
      ? DEMO_EXAM_HOMEWORKS
      : DEMO_HOMEWORKS;
  const { records, exams } = demoRecords(catalog, demoHomeworks);
  const studentName = new Map(
    classes.flatMap((c) => c.students.map((s) => [s.id, s.name] as const)),
  );
  const classOf = new Map(
    classes.flatMap((c) => c.students.map((s) => [s.id, c.id] as const)),
  );
  /** 숙제 판 id — 첫 답이 이 판에서 났는지(`earlier`)를 서버처럼 판 id 로 가른다 */
  const runIdOf = (r: DemoRecord) =>
    `run:${r.homeworkId}:${r.studentId}:${r.date}:${r.itemId}`;
  /** 학원 날짜(KST) — 취소 시각은 UTC 로 오니 서버처럼 KST 날로 바꾼다(검토 S6) */
  const kstDay = (iso: string) => kstToday(new Date(iso));
  /**
   * 학생 · 문항의 첫 답(서버 `firstTryOf` 와 같은 자리) — 그 문항의 가장 이른 기록의 첫 답.
   * 검사표 · A4 의 «한 번에 맞힘»을 서버처럼 이것으로 센다(검토 S6).
   */
  const firstAnswer = new Map<string, FirstAnswer>();
  for (const r of [...records].sort(
    (a, b) =>
      a.firstTry.date.localeCompare(b.firstTry.date) ||
      a.date.localeCompare(b.date),
  )) {
    const key = `${r.studentId}|${r.itemId}`;
    if (!firstAnswer.has(key))
      firstAnswer.set(key, {
        correct: r.firstTry.correct,
        kind: r.firstTry.kind,
        date: r.firstTry.date,
        sourceId: r.firstTry.earlier ? `self:${r.itemId}` : runIdOf(r),
      });
  }
  const firstTryOf: FirstTryOf = (studentId, itemId) =>
    firstAnswer.get(`${studentId}|${itemId}`) ?? null;
  const cancelledDateOf = (h: Pick<StoredHomework, "cancelledAt">) =>
    h.cancelledAt ? kstDay(h.cancelledAt) : null;
  const homeworks: StoredHomework[] = demoHomeworks.map((h) => ({
    ...h,
    mode: h.mode ?? "steps",
    students: homeworkStudents(h),
    sequence: homeworkSequence(h.settings, summaries),
    steps: h.mode === "exam" ? PRACTICE_DEFAULT_STEPS : null,
    picked: null,
  }));
  const templates: PracticeTemplate[] =
    options.templates === "closed"
      ? []
      : [...(options.templates ?? demoTemplates(today))];
  const templateRequests = new Map<string, string>();
  const assertTemplates = () => {
    if (options.templates === "closed")
      throw new PracticeRequestError(
        "듣기평가 연습 저장소가 준비되지 않았습니다. DB 적용 후 다시 이용해 주세요.",
        503,
        "UNAVAILABLE",
      );
  };
  const invalid = (message?: string) =>
    new PracticeRequestError(
      message ?? "요청을 확인해 주세요.",
      400,
      "VALIDATION_ERROR",
    );
  /** 저장한 틀 — 판 번호가 어긋나면 409(서버와 같다) */
  const ownTemplate = (id: string, revision: number) => {
    const at = templates.findIndex((t) => t.templateId === id);
    if (at < 0) throw notFound();
    if (templates[at]!.revision !== revision)
      throw new PracticeRequestError(
        "다른 화면에서 바뀌었습니다. 다시 불러와 주세요.",
        409,
        "CONFLICT",
      );
    return at;
  };
  const requests = new Map<
    string,
    { content: string; result: HomeworkCreated }
  >();
  const created: HomeworkCreateInput[] = [];

  const wait = async <T>(value: T, signal?: AbortSignal): Promise<T> => {
    if (options.delay) await new Promise((r) => setTimeout(r, options.delay));
    if (signal?.aborted) throw new DOMException("aborted", "AbortError");
    return value;
  };
  const notFound = () =>
    new PracticeRequestError("찾을 수 없습니다.", 404, "NOT_FOUND");
  const find = (id: string) => {
    const hw = homeworks.find((h) => h.homeworkId === id);
    if (!hw) throw notFound();
    return hw;
  };
  /**
   * «실전처럼» 낸 과제의 그날 판 — 지어낸 기록의 처음 답으로 점수를 짓는다(서버는 판에 적힌 답). 오늘 아직인 학생 가운데 박지후는
   * 푸는 중이다.
   */
  const examDay = (h: StoredHomework, studentId: string, date: string) => {
    if (h.mode !== "exam") return null;
    const mine = records.filter(
      (r) =>
        r.homeworkId === h.homeworkId &&
        r.studentId === studentId &&
        r.date === date,
    );
    const total = planForDate(h.settings, h.sequence, date).length;
    if (!mine.length)
      return date === today && studentName.get(studentId) === "박지후"
        ? {
            date,
            finished: false,
            score: null,
            correct: null,
            total,
            passed: null,
          }
        : null;
    const correct = mine.filter((r) => r.firstChoice === r.answer).length;
    const score = Math.round((100 * correct) / total);
    return {
      date,
      finished: true,
      score,
      correct,
      total,
      passed: score >= h.settings.passMark,
    };
  };
  const examSummary = (
    h: StoredHomework,
    studentId: string,
    from: string,
    to: string,
  ) =>
    homeworkExamSummary(
      homeworkDates(h.settings, h.sequence, from, to).flatMap(
        (date) => examDay(h, studentId, date) ?? [],
      ),
      (date) => date < today,
    );
  const summary = (h: StoredHomework): HomeworkSummary => ({
    homeworkId: h.homeworkId,
    revision: h.revision,
    settings: h.settings,
    steps: h.steps,
    mode: h.mode,
    picked: h.picked,
    sequenceLength: h.sequence.length,
    setIds: homeworkSetIds(h.settings, h.sequence, cancelledDateOf(h)),
    createdAt: h.createdAt,
    cancelledAt: h.cancelledAt,
  });
  const toItemRecord = (r: DemoRecord): HomeworkItemRecord => ({
    studentId: r.studentId,
    date: r.date,
    itemId: r.itemId,
    record: r.record,
    late: r.late,
    runId: runIdOf(r),
    setVersion: 1,
    finishedOn: r.lateOn ?? r.date,
  });
  /** 선생님 한마디 — 학생 · 기간마다 한 글(서버와 같은 판 번호 규칙) */
  const notes = new Map<string, PracticeReportNote>();
  const preview = (set: DemoSet): PreviewSetSummary => ({
    setId: set.setId,
    grade: set.grade,
    year: set.year,
    round: set.round,
    kind: set.kind,
    items: set.items.map(({ itemId, number, type }) => ({
      itemId,
      number,
      type,
    })),
    version: 1,
    origin: set.kind === "original" ? "original" : "variant",
    durationMs: set.durationMs,
  });
  /** «듣기 문항» 자료 — 목록을 처음 열 때 짓는다(문항 천여 개) */
  let itemStore: DemoItems | null = null;
  const demoItems = () =>
    (itemStore ??= createDemoItems(
      catalog,
      (setId) =>
        homeworks.filter((h) => summary(h).setIds.includes(setId)).length,
    ));
  const material = (setId: string) =>
    demoItems().materials.find((m) => m.setId === setId);
  const setById = (setId: string): DemoSet | undefined =>
    byId.get(setId) ?? material(setId);
  const voiced = (setId: string) => material(setId)?.voiced ?? true;
  const titleOf = (setId: string) => {
    const title = material(setId)?.title;
    return title ? { title } : {};
  };
  const fullSet = async (setId: string, signal?: AbortSignal) => {
    const set = setById(setId);
    if (!set) throw notFound();
    if (set.fabricated) return fabricatedPracticeSet(set);
    if (!options.fetchReal) throw notFound();
    return options.fetchReal(setId, signal);
  };

  function report(
    studentId: string,
    query: { from: string; to: string; homeworkId?: string },
  ): Omit<StudentReport, "replayed"> & {
    replayed: (StudentReport["replayed"][number] & { sentenceIndex: number })[];
  } {
    if (!studentName.has(studentId)) throw notFound();
    let mine = homeworks.filter(
      (h) =>
        h.students.some((s) => s.studentId === studentId) &&
        h.settings.startDate <= query.to &&
        h.settings.endDate >= query.from,
    );
    if (query.homeworkId) {
      mine = mine.filter((h) => h.homeworkId === query.homeworkId);
      if (!mine.length) throw notFound();
    }
    const result = studentReport({
      studentId,
      from: query.from,
      to: query.to,
      today,
      items: itemIndex,
      firstTry: firstTryOf,
      homeworks: mine.map((h) => ({
        homeworkId: h.homeworkId,
        settings: h.settings,
        sequence: h.sequence,
        cancelledDate: cancelledDateOf(h),
        records: records
          .filter(
            (r) => r.homeworkId === h.homeworkId && r.studentId === studentId,
          )
          .map(toItemRecord),
      })),
    });
    const label = (setId: string) => {
      const set = byId.get(setId);
      return {
        grade: set?.grade ?? null,
        year: set?.year ?? null,
        round: set?.round ?? null,
        kind: set?.kind ?? null,
        ...(set ? {} : titleOf(setId)),
      };
    };
    const start = `${query.from}T00:00:00+09:00`;
    const end = `${query.to}T23:59:59+09:00`;
    return {
      student: { id: studentId, name: studentName.get(studentId)! },
      branchName:
        options.branchName === undefined ? DEMO_ACADEMY : options.branchName,
      period: { from: query.from, to: query.to },
      today,
      homeworks: mine.map((h) => ({
        homeworkId: h.homeworkId,
        startDate: h.settings.startDate,
        endDate: h.settings.endDate,
        weekdays: h.settings.weekdays,
        itemsPerDay: h.settings.itemsPerDay,
        start: h.settings.start,
        kind: h.settings.kind,
        afterRounds: h.settings.afterRounds,
        dictationScope: h.settings.dictationScope,
        passMark: h.settings.passMark,
        mode: h.mode,
        ...(h.mode === "exam"
          ? { exam: examSummary(h, studentId, query.from, query.to) }
          : {}),
        relisten: practiceRelistens(h.steps),
        setIds: homeworkSetIds(h.settings, h.sequence, cancelledDateOf(h)),
        cancelledAt: h.cancelledAt,
      })),
      note: notes.get(`${studentId}|${query.from}|${query.to}`) ?? null,
      homework: result.homework,
      // 날마다의 문항 · 첫 답 · 셈에 든 날(counted) · 낸 날(lateOn)은 서버 함수(`studentReport`)가 지은 그대로
      days: result.days,
      rounds: result.rounds.map(({ setId, ...r }) => ({
        setId,
        ...label(setId),
        ...r,
      })),
      byType: result.byType,
      replayed: result.replayed.map((r) => {
        const item = itemIndex.get(r.itemId);
        return {
          itemId: r.itemId,
          date: r.date,
          sentence: r.sentence,
          sentenceIndex: r.sentence,
          plays: r.plays,
          setId: item?.setId ?? null,
          number: item?.number ?? null,
          type: item?.type ?? null,
          speaker: null,
          en: null,
        };
      }),
      exams: exams
        .filter(
          (e) =>
            e.studentId === studentId &&
            Date.parse(e.finishedAt) >= Date.parse(start) &&
            Date.parse(e.finishedAt) <= Date.parse(end),
        )
        .map((e, k) => {
          const set = byId.get(e.setId);
          return {
            examId: demoUuid(`exam:${studentId}:${k}`),
            setId: e.setId,
            year: set?.year ?? null,
            round: set?.round ?? null,
            kind: set?.kind ?? null,
            finishedAt: e.finishedAt,
            score: Math.round((100 * e.correct) / e.total),
            correct: e.correct,
            total: e.total,
            timeUp: e.timeUp,
          };
        }),
    };
  }

  const source: TeacherPracticeSource & { created: HomeworkCreateInput[] } = {
    created,
    // 반마다 둘째 · 셋째 학생은 영어 메뉴가 닫혀 있다 — 과제 내기 폼의 안내를 눌러 보는 자리
    studentMenus: localStudentMenus(
      classes.flatMap((c) => c.students.map((st) => st.id)),
      classes.flatMap((c) => c.students.slice(1, 3).map((st) => st.id)),
    ),
    today: () => today,
    classes: (signal) => wait(classes, signal),
    homeworks: (signal) =>
      wait(
        [...homeworks]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(summary),
        signal,
      ),
    homework: async (id, signal) => {
      const h = find(id);
      const detail: HomeworkDetail = { ...summary(h), students: h.students };
      return wait(detail, signal);
    },
    createHomework: async (input, signal) => {
      created.push(input);
      const parsed = practiceHomeworkCreateSchema.safeParse(input);
      if (!parsed.success)
        throw new PracticeRequestError(
          parsed.error.issues[0]?.message ?? "요청을 확인해 주세요.",
          400,
          "INVALID",
        );
      // 같은 열쇠 · 같은 내용이면 처음 것 · 다른 내용이면 409(서버 6차 — 같은 열쇠 다른 내용)
      const content = JSON.stringify({ ...parsed.data, requestId: undefined });
      const prior = requests.get(parsed.data.requestId);
      if (prior) {
        if (prior.content !== content)
          throw new PracticeRequestError(
            "같은 요청으로 다른 내용의 과제가 이미 만들어졌습니다. 과제 목록을 다시 확인해 주세요.",
            409,
            "IDEMPOTENCY_CONFLICT",
          );
        return wait(prior.result, signal);
      }
      // 안 주면 서버처럼 종류 기본값을 적어 둔다(계약 5차 27)
      const { pickedItems = null } = parsed.data;
      const steps = parsed.data.steps ?? null;
      if (steps || pickedItems) assertTemplates();
      for (const p of pickedItems ?? []) {
        const set =
          p.store === "practice_set" ? byId.get(p.setId) : material(p.setId);
        const item = set?.items.find((i) => i.itemId === p.itemId);
        if (!item || !voiced(p.setId))
          throw invalid("담은 문항을 찾을 수 없습니다.");
        // 만든 자료의 문항은 과제로 낸 뒤에야 기록에 나온다
        itemIndex.set(p.itemId, {
          setId: p.setId,
          number: item.number,
          type: item.type,
        });
      }
      const first =
        pickedItems?.map((p) => byId.get(p.setId)).find(Boolean) ?? null;
      const filled = {
        ...parsed.data.settings,
        relistenAdvance:
          parsed.data.settings.relistenAdvance ?? DEFAULT_RELISTEN,
      };
      const ranged = pickedItems ? settingsForPicked(filled, first) : filled;
      const settings = steps ? settingsForSteps(ranged, steps) : ranged;
      if (settings.startDate < today)
        throw new PracticeRequestError(
          "시작일은 오늘부터 고를 수 있습니다.",
          400,
          "INVALID",
        );
      const ids = new Set(parsed.data.studentIds);
      for (const classId of parsed.data.classIds)
        for (const s of classes.find((c) => c.id === classId)?.students ?? [])
          ids.add(s.id);
      const sequence = pickedItems
        ? pickedItems.map(({ setId, itemId }) => ({ setId, itemId }))
        : homeworkSequence(settings, summaries);
      const homeworkId = demoUuid(`homework:new:${parsed.data.requestId}`);
      homeworks.push({
        homeworkId,
        revision: 1,
        createdAt: `${today}T03:00:00.000Z`,
        cancelledAt: null,
        classKey: "mid2",
        settings,
        students: [...ids].map((id) => ({
          studentId: id,
          name: studentName.get(id) ?? "",
          classId: classOf.get(id) ?? null,
        })),
        sequence,
        steps,
        mode: parsed.data.mode ?? "steps",
        picked: pickedItems?.length ?? null,
      });
      const result: HomeworkCreated = {
        homeworkId,
        revision: 1,
        students: ids.size,
        sequenceLength: sequence.length,
      };
      requests.set(parsed.data.requestId, { content, result });
      return wait(result, signal);
    },
    cancelHomework: async (homeworkId, revision, signal) => {
      // 서버와 같은 셈 — 판 번호가 같고 아직 취소하지 않은 숙제만(`store.ts` cancelHomework)
      const h = find(homeworkId);
      if (h.revision !== revision || h.cancelledAt)
        throw new PracticeRequestError(
          "다른 화면에서 바뀌었습니다. 다시 불러와 주세요.",
          409,
          "CONFLICT",
        );
      h.cancelledAt = `${today}T03:00:00.000Z`;
      h.revision += 1;
      return wait({ homeworkId, revision: h.revision }, signal);
    },
    templates: async (signal) => {
      assertTemplates();
      return wait(
        [...templates].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        signal,
      );
    },
    createTemplate: async (input, signal) => {
      assertTemplates();
      const parsed = practiceTemplateCreateSchema.safeParse(input);
      if (!parsed.success) throw invalid(parsed.error.issues[0]?.message);
      const { requestId, ...body } = parsed.data;
      const prior = templateRequests.get(requestId);
      const saved = prior && templates.find((t) => t.templateId === prior);
      if (saved) return wait(saved, signal);
      const made: PracticeTemplate = {
        templateId: demoUuid(`template:new:${requestId}`),
        revision: 1,
        ...body,
        mode: body.mode ?? "steps",
        updatedAt: new Date().toISOString(),
        mine: true,
      };
      templates.push(made);
      templateRequests.set(requestId, made.templateId);
      return wait(made, signal);
    },
    updateTemplate: async (templateId, input, signal) => {
      assertTemplates();
      const parsed = practiceTemplateUpdateSchema.safeParse(input);
      if (!parsed.success) throw invalid(parsed.error.issues[0]?.message);
      const { revision, ...body } = parsed.data;
      const at = ownTemplate(templateId, revision);
      templates[at] = {
        ...templates[at]!,
        ...body,
        mode: body.mode ?? templates[at]!.mode,
        revision: revision + 1,
        updatedAt: new Date().toISOString(),
      };
      return wait(templates[at]!, signal);
    },
    deleteTemplate: async (templateId, revision, signal) => {
      assertTemplates();
      templates.splice(ownTemplate(templateId, revision), 1);
      return wait({ templateId }, signal);
    },
    check: async (homeworkId, month, signal) => {
      const h = find(homeworkId);
      const shown = month ?? today.slice(0, 7);
      const { from, to } = monthRange(shown);
      const sheet = checkSheet({
        settings: h.settings,
        sequence: h.sequence,
        studentIds: h.students.map((s) => s.studentId),
        records: records
          .filter(
            (r) =>
              r.homeworkId === homeworkId && r.date >= from && r.date <= to,
          )
          .map(toItemRecord),
        month: shown,
        today,
        cancelledDate: cancelledDateOf(h),
        firstTry: firstTryOf,
      });
      // 서버와 같이 이름 가나다순 · 숫자는 값대로(원장님 2026-12-23)
      const byName = new Intl.Collator("ko", { numeric: true });
      const rows = [...sheet.rows]
        .sort((a, b) =>
          byName.compare(
            studentName.get(a.studentId) ?? "",
            studentName.get(b.studentId) ?? "",
          ),
        )
        .map((r) => ({
          ...r,
          name: studentName.get(r.studentId) ?? "",
          ...(h.mode === "exam"
            ? { exam: examSummary(h, r.studentId, from, to) }
            : {}),
        }));
      const result: CheckSheet = {
        homeworkId,
        mode: h.mode,
        dictationScope: h.settings.dictationScope,
        passMark: h.settings.passMark,
        ...sheet,
        rows,
        ...(h.mode === "exam"
          ? {
              totals: {
                ...sheet.totals,
                examAverage: homeworkExamClassAverage(rows),
              },
            }
          : {}),
      };
      return wait(result, signal);
    },
    day: async (homeworkId, studentId, date, signal) => {
      const h = find(homeworkId);
      if (!h.students.some((x) => x.studentId === studentId)) throw notFound();
      // 서버와 같은 함수(`homeworkDayRecord`) — 검사표 · A4 와 같은 날 사실에서 짓는다
      const day = homeworkDayRecord({
        studentId,
        date,
        today,
        settings: h.settings,
        sequence: h.sequence,
        cancelledDate: cancelledDateOf(h),
        items: new Map(
          [...itemIndex].map(([id, i]) => [
            id,
            { number: i.number, type: i.type },
          ]),
        ),
        records: records
          .filter(
            (r) =>
              r.homeworkId === homeworkId &&
              r.studentId === studentId &&
              r.date === date,
          )
          .map((r) => ({
            ...toItemRecord(r),
            // 처음 고른 답 · 틀렸으면 그 뒤에 맞는 답
            choices: r.firstTry.correct
              ? [r.firstChoice]
              : [r.firstChoice, r.answer],
          })),
        answerOf: (setId, itemId) =>
          byId.get(setId)?.items.find((i) => i.itemId === itemId)?.answer ??
          null,
        firstTry: firstTryOf,
      });
      if (!day) throw notFound();
      const titles = Object.fromEntries(
        day.items.flatMap(({ setId }) => {
          const title = material(setId)?.title;
          return title ? [[setId, title]] : [];
        }),
      );
      const result: DayRecord = {
        homeworkId,
        studentId,
        ...day,
        ...(Object.keys(titles).length ? { titles } : {}),
        ...(h.mode === "exam" ? { exam: examDay(h, studentId, date) } : {}),
      };
      return wait(result, signal);
    },
    saveNote: async (studentId, input, signal) => {
      // 서버처럼 앞뒤 공백 · 줄바꿈을 걷은 글로 세고 그 글을 저장한다(9차 검토 F17)
      input = { ...input, note: input.note.trim() };
      if (
        input.note.length > PRACTICE_REPORT_NOTE_MAX ||
        (input.note.match(/\r\n|\r|\n/g)?.length ?? 0) >
          PRACTICE_REPORT_NOTE_MAX_BREAKS ||
        input.from > input.to ||
        input.revision < 0
      )
        throw new PracticeRequestError("요청을 확인해 주세요.", 400, "INVALID");
      const key = `${studentId}|${input.from}|${input.to}`;
      const prior = notes.get(key) ?? null;
      if ((prior?.revision ?? 0) !== input.revision)
        throw new PracticeRequestError(
          "다른 사람이 먼저 고쳤습니다. 다시 읽어 주세요.",
          409,
          "CONFLICT",
        );
      const saved = {
        text: input.note,
        revision: input.revision + 1,
        updatedAt: `${today}T03:00:00.000Z`,
      };
      notes.set(key, saved);
      return wait(
        {
          note: saved.text,
          revision: saved.revision,
          updatedAt: saved.updatedAt,
        },
        signal,
      );
    },
    report: async (studentId, query, signal) => {
      if (daysBetween(query.from, query.to) > 366 || query.from > query.to)
        throw new PracticeRequestError("기간을 확인해 주세요.", 400, "INVALID");
      const result = report(studentId, query);
      // 다시 들은 문장의 글 — 그 세트에서(지어낸 세트는 지어낸 글 · 저장소 밖 세트는 그 자리에서 읽는다)
      const replayed = await Promise.all(
        result.replayed.map(async ({ sentenceIndex, ...r }) => {
          if (!r.setId) return r;
          const set = await fullSet(r.setId, signal).catch(() => null);
          const sentence =
            set?.items
              .find((i) => i.itemId === r.itemId)
              ?.sentences.find((s) => s.index === sentenceIndex) ?? null;
          return {
            ...r,
            speaker: sentence?.speaker ?? null,
            en: sentence?.en ?? null,
          };
        }),
      );
      return wait({ ...result, replayed }, signal);
    },
    previewSets: (signal) => wait(catalog.map(preview), signal),
    previewSet: async (setId, signal) => {
      const set = setById(setId);
      if (!set) throw notFound();
      const full = await fullSet(setId, signal);
      const audio = [
        ...new Map(
          full.items.map((i) => [i.audio.assetId, i.audio.endMs] as const),
        ),
      ].map(([assetId]) => ({ assetId, durationMs: set.durationMs }));
      const result: PreviewSet = {
        version: 1,
        origin: set.kind === "original" ? "original" : "variant",
        audio,
        set: full,
      };
      return wait(result, signal);
    },
    body: async (store, setId, signal) => {
      const made = material(setId);
      if ((store === "practice") === Boolean(made)) throw notFound();
      const { items } = await fullSet(setId, signal);
      return wait(
        {
          items: items.map((item): BodyItem => {
            if (!made || (made.voiced && made.origin !== "pdf")) return item;
            // 음성이 없거나 문장마다 시각이 없는 자료 — 대본은 글로만
            const { audio, sentences, ...rest } = item;
            return {
              ...rest,
              audio: made.voiced ? audio : null,
              sentences: [],
              script: sentences.map(({ speaker, en, ko }) => ({
                speaker,
                en,
                ko,
              })),
            };
          }),
          audioUrl: (assetId) => source.audioUrl(setId, assetId),
          imageUrl: (key) => source.imageUrl(setId, key),
        },
        signal,
      );
    },
    audioUrl: (setId, assetId) => {
      const set = setById(setId);
      if (!set?.fabricated) return options.audioUrl?.(setId, assetId) ?? "";
      return options.fabricatedAudioUrl && voiced(setId)
        ? options.fabricatedAudioUrl(fabricatedPracticeSet(set))
        : "";
    },
    imageUrl: (setId, key) => options.imageUrl?.(setId, key) ?? "",
    items: async (query, signal) => wait(demoItems().search(query), signal),
    item: async (code, signal) => {
      const row = demoItems().item(code);
      if (!row) throw notFound();
      return wait(row, signal);
    },
    patchItem: async (code, patch, signal) => {
      const row = demoItems().patch(code, patch);
      if (!row) throw notFound();
      return wait(row, signal);
    },
  };
  return source;
}
