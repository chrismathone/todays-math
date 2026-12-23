"use client";

/**
 * 듣기평가 연습 — 학생 화면(D-166 · Hi-fi H1 차분한 판 + 실전처럼만 남색, 원장님 2026-12-11).
 * 회차 목록 → 고르기 창(판 · 받아쓰기 형) → 한 문항 흐름. 화면은 원천(`PracticeSource`) 하나만 안다.
 * 시안: `docs/design/mockups/listening-practice-hifi-20261211/final-*.png` — 부품 단위로 그대로 따른다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  practiceErrorLine,
  PracticeSourceError,
  type PracticeSource,
} from "./source";
import { realClock, type PracticeClock } from "./clock";
import { ExamEnd, ExamIntro, ExamPicker, ExamRun } from "./PracticeExam";
import {
  RoundEnd,
  homeworkSummaryFrom,
  roundSummaryFrom,
  summarizeRound,
  type RoundEntry,
  type RoundSummary,
} from "./PracticeResult";
import { createAudioSegmentPlayer, type SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeDictationForm,
  PracticeExamView,
  PracticeRoundRecord,
  PracticeSetSummary,
  PracticeToday,
} from "./types";
import {
  FORM_KEY,
  GRADE_KEY,
  GRADES,
  gradeLabel,
  KIND_LONG,
  KIND_SHORT,
  KINDS,
  remember,
  remembered,
  roundTitle,
} from "./labels";
import { practiceRelistens } from "@/contracts/listeningPracticeSteps.contract";
import { PracticeItemFlow, type SessionSpec } from "./PracticeItemFlow";
import {
  examPortionTitle,
  homeworkPortions,
  homeworkTitle,
  isExamPortion,
  monthDay,
  portionLeft,
  portionLine,
  portionsDone,
  type HomeworkPortion,
} from "./homework";
import s from "./practice.module.css";

interface RoundGroup {
  key: string;
  year: number;
  round: number;
  title: string;
  kinds: Partial<Record<ListeningPracticeSetKind, PracticeSetSummary>>;
}

function groupRounds(
  sets: readonly PracticeSetSummary[],
  grade: ListeningPracticeGrade,
): RoundGroup[] {
  const groups = new Map<string, RoundGroup>();
  for (const set of sets) {
    if (set.grade !== grade) continue;
    const key = `${set.year}-${set.round}`;
    const group = groups.get(key) ?? {
      key,
      year: set.year,
      round: set.round,
      title: roundTitle(set.year, set.round),
      kinds: {},
    };
    group.kinds[set.kind] = set;
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.year - a.year || b.round - a.round,
  );
}

/**
 * 이어 할 번호가 «이어 하기»인가 — 서버는 이어 할 것이 없으면(안 한 회차 · 한 회독 끝) null 을 준다(연습 서버 9차 §0 64 ·
 * 학생 화면 2차 검토 §2-3). 그래서 null 이 아니면 늘 «이어 하기»다 — 첫 번호(1)여도(앞 문항만 남은 회독).
 */
const resumable = (n: number | null | undefined): n is number =>
  typeof n === "number";
/** 목록의 이어 하기 글 — 앞 문항을 다 끝냈으면 «N−1번까지», 첫 번호부터 남았으면 «N번부터»(«0번까지»가 아니게) */
const resumeLabel = (n: number) => (n > 1 ? `${n - 1}번까지` : `${n}번부터`);
const resumeKind = (group: RoundGroup) =>
  KINDS.find((k) => resumable(group.kinds[k]?.progress?.resumeNumber)) ?? null;

interface Session {
  spec: SessionSpec;
  index: number;
  /** 이번에 끝낸 문항의 기록 — 회차 끝의 숫자 */
  records: RoundEntry[];
}

/** 실전으로 풀 것 — 회차 하나, 또는 «실전처럼» 낸 과제의 하루 몫 */
type ExamTarget = { set: PracticeSetSummary } | { portion: HomeworkPortion };

/** 실전처럼 — 안내(밝은 판) → 도는 중(남색) → 끝(밝은 판) */
type ExamStage =
  | { at: "intro"; target: ExamTarget; title: string }
  | { at: "run"; view: PracticeExamView; title: string }
  | {
      at: "end";
      view: PracticeExamView;
      title: string;
      elapsedMs: number | null;
    };

/**
 * 시연 화면 전용 — 그 자리에서 바로 연다(«단계 바로 가기» · 원장님 2026-12-11). 원천은 시연이 그 단계까지 학생의 사건
 * 그대로 빨리 감아 둔 것이다 — 화면은 학생이 누르는 길(고르기 창 · 시작 · 이어 하기 · 틀린 문항 연습)을 그대로 탄다.
 */
export type PracticeDevOpen =
  | { at: "roundPicker"; setId: string }
  | {
      at: "item";
      setId: string;
      number: number;
      form: PracticeDictationForm;
      /** 수정안 판으로(시연 «수정안» 줄) */
      revised?: boolean;
    }
  | { at: "roundEnd"; setId: string }
  | { at: "examPicker"; setId: string }
  | { at: "examIntro"; setId: string }
  /** 실전 진행 — 학생의 «이어 하기»(`resumeExam`)로 연다 · 제목은 그 세트의 것 */
  | { at: "exam"; examId: string; setId: string }
  | { at: "examEnd"; examId: string }
  | { at: "examWrong"; examId: string }
  | { at: "homework" };

export function ListeningPracticeApp({
  source,
  player: injected,
  originNote,
  startAt,
  devOpen,
  onPosition,
  owner,
  revised: revisedApp = false,
  revisedLabel = false,
  homeworkOnly = false,
  openHomework,
  onHome,
  clock = realClock,
}: {
  source: PracticeSource;
  player?: SegmentPlayer;
  /** 실전처럼의 10초 · 경과 시간 — 시험은 손으로 미는 시계를 넣는다 */
  clock?: PracticeClock;
  /** 시연 화면이 목록 아래에 적는 한 줄(세트를 어디서 읽었나) */
  originNote?: string;
  /** 시연 화면 전용 — 이 세트의 이 번호부터 바로 연다(원장님이 문항을 차례 없이 보신다) */
  startAt?: { setId: string; number: number };
  /** 시연 화면 전용 — 처음 불러온 뒤 한 번 그 자리를 연다(`PracticeDevOpen`) */
  devOpen?: PracticeDevOpen;
  /**
   * 시연 화면 전용 — 문항을 옮길 때마다 지금 자리(회차를 나가면 null). 시연은 주소 꼬리를 이것으로 갱신해
   * 개발 서버가 화면을 다시 그려도(빠른 새로 고침) 1번으로 돌아가지 않는다.
   */
  onPosition?: (at: { setId: string; number: number } | null) => void;
  /**
   * 이 화면을 쓰는 학생(세션의 학생 번호) — 열린 실전 표지를 학생마다 둔다(2차 S2-4 · 학원 공용 PC 에서 다른 학생이 앞 학생의
   * 표지를 묻고 걷지 않게). 시연은 없음.
   */
  owner?: string;
  /**
   * 수정안(원장님 2026-12-14) — 이 화면에서 여는 혼자 연습 · 숙제 · 실전의 틀린 문항 연습이 모두 수정안 판(듣는 동안 문제 ·
   * 틀리면 곧장 받아쓰기 · 해석 · 기본형만)이다. 운영 학생 화면 · 교사의 «학생 화면»은 늘 켠다(원장님 2026-12-22 «수정안으로
   * 바꾸기» — 판의 흐름은 서버가 정하고 화면은 형 고르기를 숨긴다) · 시연은 «수정안» 줄에서만.
   */
  revised?: boolean;
  /** 시연 화면 전용 — 수정안 판의 머리에 «수정안» 표를 단다(시연은 옛 흐름과 나란히 보인다) */
  revisedLabel?: boolean;
  /**
   * 배정된 숙제만(원장님 2026-12-22 «배정된 숙제가 없으면 아무것도 할 수 없도록») — 운영 학생 화면. 학년 바꾸기 · «혼자 연습»
   * 회차 목록 · «실전처럼»을 그리지 않고 숙제 묶음만(숙제 밖의 판 · 실전 시작은 서버도 403 `HOMEWORK_ONLY`). 이 기기에서 하던
   * 실전은 «이어 하기»만 남긴다. 교사의 «학생 화면» · 시연은 끈다(회차 · 실전까지 열어 본다).
   */
  homeworkOnly?: boolean;
  /** 영어듣기 첫 화면의 숙제 줄에서 왔다 — 처음 불러온 뒤 한 번 그 몫을 연다 */
  openHomework?: { homeworkId: string; date: string };
  /**
   * 영어듣기 첫 화면으로 돌아가기(운영 학생 화면 — 원장님 2026-12-23 «나가기 누르니까 다시 이 화면으로»). 주면 판 나가기 · 회차 끝 ·
   * 실전 끝 · 실전 안내의 뒤로 · 틀린 문항 연습 끝 · 연 몫이 없음이 모두 첫 화면으로 간다 — 이 화면의 과제 목록은 보이지 않는다.
   */
  onHome?: () => void;
}) {
  const examKey = openExamKey(owner);
  const listLabel = onHome
    ? "처음 화면으로"
    : homeworkOnly
      ? "과제 목록으로"
      : "회차 목록으로";
  // 재생기는 한 벌 — memo 값은 React 가 버릴 수 있어 state 로 쥔다(검토 S12)
  const [own] = useState(() => (injected ? null : createAudioSegmentPlayer()));
  const player = injected ?? own!;
  const [sets, setSets] = useState<PracticeSetSummary[] | null>(null);
  const [today, setToday] = useState<PracticeToday | null>(null);
  const [grade, setGrade] = useState<ListeningPracticeGrade | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [picker, setPicker] = useState<RoundGroup | null>(null);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [examPick, setExamPick] = useState(false);
  const [exam, setExam] = useState<ExamStage | null>(null);
  const [examError, setExamError] = useState("");
  const [examBusy, setExamBusy] = useState(false);
  // 끝나지 않은 실전(검토 S9) — 이 기기에서 시작한 판을 기억해 두고, 목록에서 서버에 물어 아직이면 «이어 하기»
  const [openExam, setOpenExam] = useState<{
    examId: string;
    title: string;
  } | null>(null);
  // 회차 끝 — 숫자는 서버 기록(`GET records?setId=` · 검토 F8)을 받은 뒤에 그린다(null 은 받는 중)
  const [roundEnd, setRoundEnd] = useState<{
    title: string;
    noRelisten?: boolean;
    summary: RoundSummary | null;
  } | null>(null);
  const gradeButton = useRef<HTMLButtonElement>(null);
  const roundButton = useRef<HTMLButtonElement | null>(null);
  const examButton = useRef<HTMLButtonElement>(null);

  const groups = useMemo(
    () => (sets && grade ? groupRounds(sets, grade) : []),
    [sets, grade],
  );
  const itemCount = useMemo(
    () =>
      Math.max(
        0,
        ...(sets ?? []).filter((x) => x.grade === grade).map((x) => x.items),
      ),
    [sets, grade],
  );

  const start = useCallback(
    async (
      set: PracticeSetSummary,
      form: PracticeDictationForm,
      from?: number,
      revised?: boolean,
    ) => {
      remember(FORM_KEY, form);
      player.unlock();
      setPicker(null);
      try {
        const plan = await source.setItems(set.setId);
        const items = plan?.items ?? [];
        if (!items.length) {
          setError("이 회차의 문항을 읽지 못했습니다.");
          return;
        }
        const ordered = [...items].sort((a, b) => a.number - b.number);
        // 이어 할 번호 — 회차를 열 때 받은 것이 목록의 것보다 새롭다(검토 F7). 받은 null 은 «모른다»가 아니라
        // «이어 할 것 없음»이라 목록 값으로 넘어가지 않는다(2차 S2-1)
        const resume =
          from ??
          (plan ? plan.resumeNumber : (set.progress?.resumeNumber ?? null));
        const index = Math.max(
          0,
          resume === null ? 0 : ordered.findIndex((i) => i.number === resume),
        );
        const first = ordered[index]!;
        onPosition?.({ setId: set.setId, number: first.number });
        setSession({
          spec: {
            mode: "self",
            title: `${roundTitle(set.year, set.round)} · ${gradeLabel(set.grade)} · ${KIND_LONG[set.kind]}`,
            form: revised || revisedApp ? "basic" : form,
            ...(revised || revisedApp ? { revised: true } : {}),
            // 시연의 «단계 바로 가기»가 연 수정안 판도 시연 표
            ...(revised || (revisedApp && revisedLabel)
              ? { revisedLabel: true }
              : {}),
            items: ordered.map((i) => ({
              setId: set.setId,
              itemId: i.itemId,
              number: i.number,
              type: i.type,
            })),
          },
          index,
          records: [],
        });
      } catch (reason) {
        setError(practiceErrorLine(reason));
      }
    },
    [player, source, onPosition, revisedApp, revisedLabel],
  );

  useEffect(() => {
    if (exam || session) return;
    // 표지가 없으면 그대로(끝낸 실전은 `finishExam` 이 표지와 함께 걷는다)
    const memo = readOpenExam(examKey);
    if (!memo) return;
    let cancelled = false;
    source.getExam(memo.examId).then(
      (view) => {
        if (cancelled) return;
        if (view.finished) {
          forgetOpenExam(examKey);
          setOpenExam(null);
        } else setOpenExam(memo);
      },
      (reason: unknown) => {
        if (cancelled) return;
        // 없는 판(404)이면 잊는다 · 망 오류면 표지만 안 띄운다
        if (reason instanceof PracticeSourceError && reason.status === 404)
          forgetOpenExam(examKey);
        setOpenExam(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [exam, session, source, reload, examKey]);

  /** 받은 판을 연다 — 과제의 판은 이미 끝났으면 곧장 결과(다시 보기 · 나가 있는 동안 시각으로 끝난 판) */
  function showExam(view: PracticeExamView, title: string) {
    setExam(
      view.homework && view.finished
        ? { at: "end", view, title, elapsedMs: null }
        : { at: "run", view, title },
    );
  }

  async function resumeExam(memo: { examId: string; title: string }) {
    if (examBusy) return;
    setExamBusy(true);
    player.unlock();
    try {
      const view = await source.getExam(memo.examId);
      onPosition?.(null);
      showExam(view, memo.title);
    } catch (reason) {
      setError(practiceErrorLine(reason));
    } finally {
      setExamBusy(false);
    }
  }

  const jumped = useRef(false);
  useEffect(() => {
    let cancelled = false;
    const load: Promise<
      [
        PracticeSetSummary[],
        ListeningPracticeGrade | null,
        PracticeToday | null,
      ]
    > = homeworkOnly
      ? // 과제만 — 과제를 못 읽으면 알린다 · 회차 목록은 과제의 이름에만 쓴다(못 읽어도 연다) · 학년은 묻지 않는다
        Promise.all([
          source.sets().catch((): PracticeSetSummary[] => []),
          null,
          source.today(),
        ])
      : Promise.all([
          source.sets(),
          source.studentGrade(),
          // 숙제를 못 읽어도 혼자 연습은 연다
          source.today().catch(() => null),
        ]);
    load.then(
      ([list, own, homework]) => {
        if (cancelled) return;
        setToday(homework);
        const jump =
          startAt && !jumped.current
            ? list.find((x) => x.setId === startAt.setId)
            : undefined;
        if (jump && startAt) {
          jumped.current = true;
          void start(
            jump,
            remembered(FORM_KEY, ["basic", "advanced"] as const) ?? "basic",
            startAt.number,
          );
        }
        setSets(list);
        setGrade(
          (current) =>
            current ??
            own ??
            remembered(GRADE_KEY, GRADES) ??
            list[0]?.grade ??
            "middle1",
        );
      },
      (reason: unknown) => {
        if (!cancelled) setError(practiceErrorLine(reason));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [source, reload, start, startAt, homeworkOnly]);

  // 창에 돌아오면 숙제를 다시 읽는다(선생님이 그사이 숙제를 걸거나 거둘 수 있다) — 목록에 있을 때만
  const onList = !session && !exam && !roundEnd;
  useEffect(() => {
    if (!onList) return;
    const again = () => {
      if (document.visibilityState !== "hidden") setReload((n) => n + 1);
    };
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      window.removeEventListener("focus", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, [onList]);

  const titleOf = (set: PracticeSetSummary) =>
    `${roundTitle(set.year, set.round)} · ${gradeLabel(set.grade)} · ${KIND_LONG[set.kind]}`;

  function startHomework(portion: HomeworkPortion) {
    if (isExamPortion(portion)) {
      const title = examPortionTitle(portion);
      setError("");
      setExamError("");
      if (portion.exam) void resumeExam({ examId: portion.exam.examId, title });
      else setExam({ at: "intro", target: { portion }, title });
      return;
    }
    const items = portion.items
      .filter((i) => i.status !== "done")
      .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
    const first = items[0];
    if (!first) return;
    const set = sets?.find((x) => x.setId === first.setId);
    player.unlock();
    onPosition?.(null);
    setError("");
    setSession({
      spec: {
        mode: "homework",
        title: set ? titleOf(set) : homeworkTitle(first) || "과제",
        homeworkId: portion.homework.homeworkId,
        homeworkDate: portion.date,
        ...(practiceRelistens(portion.homework.policy.steps) === false
          ? { noRelisten: true }
          : {}),
        ...(revisedApp ? { revised: true } : {}),
        ...(revisedApp && revisedLabel ? { revisedLabel: true } : {}),
        items: items.map((i) => ({
          setId: i.setId,
          itemId: i.itemId,
          number: i.number ?? 0,
          type: i.type ?? "unknown",
        })),
      },
      index: 0,
      records: [],
    });
  }

  async function beginExam(target: ExamTarget, title: string) {
    if (examBusy) return;
    setExamBusy(true);
    setExamError("");
    player.unlock();
    try {
      if ("portion" in target) {
        // 이 기기의 «하던 실전» 표지는 쓰지 않는다 — 과제 목록이 서버의 판을 안다
        const { homework, date } = target.portion;
        const view = await source.startHomeworkExam({
          homeworkId: homework.homeworkId,
          homeworkDate: date,
        });
        onPosition?.(null);
        showExam(view, title);
        return;
      }
      const { set } = target;
      const view = await source.startExam(set.setId);
      // 끝나지 않은 실전이 있으면 서버가 그 판을 돌려준다 — 그 회차의 이름으로
      const own = sets?.find((x) => x.setId === view.setId);
      const name = view.setId === set.setId || !own ? title : titleOf(own);
      onPosition?.(null);
      rememberOpenExam(examKey, { examId: view.examId, title: name });
      setExam({ at: "run", view, title: name });
    } catch (reason) {
      setExamError(practiceErrorLine(reason));
    } finally {
      setExamBusy(false);
    }
  }

  const finishExam = useCallback(
    (view: PracticeExamView, at: number) => {
      forgetOpenExam(examKey);
      setOpenExam(null);
      const elapsedMs = Math.max(0, at - Date.parse(view.startedAt));
      setExam((stage) =>
        stage && stage.at === "run"
          ? { at: "end", view, title: stage.title, elapsedMs }
          : stage,
      );
      // 끝난 판에 채점이 아직 안 실렸으면(거절에 실린 판) 한 번 다시 읽는다
      if (!view.grade)
        void source.getExam(view.examId).then(
          (fresh) =>
            setExam((stage) =>
              stage && stage.at === "end" && stage.view.examId === fresh.examId
                ? { ...stage, view: fresh }
                : stage,
            ),
          () => {},
        );
    },
    [source, examKey],
  );

  /** 실전 끝의 «틀린 문항 연습하기» — 틀린 문항만 다시 듣기부터(남색). 과제의 판이면 그 과제의 단계대로, 아직 안 해 본 것만 */
  function practiceWrong(view: PracticeExamView, title: string) {
    const wrong = (view.wrong ?? [])
      .filter((w) => !w.practiced)
      .sort((a, b) => a.number - b.number);
    if (!wrong.length) return;
    player.unlock();
    setExam(null);
    setSession({
      spec: {
        mode: "wrong",
        title,
        ...(view.homework
          ? {
              homeworkId: view.homework.homeworkId,
              homeworkDate: view.homework.date,
            }
          : {
              form:
                remembered(FORM_KEY, ["basic", "advanced"] as const) ?? "basic",
            }),
        fromExamId: view.examId,
        ...(revisedApp ? { revised: true } : {}),
        ...(revisedApp && revisedLabel ? { revisedLabel: true } : {}),
        items: wrong.map((w) => ({
          setId: w.setId,
          itemId: w.itemId,
          number: w.number,
        })),
      },
      index: 0,
      records: [],
    });
  }

  // 시연의 «단계 바로 가기» — 회차 · 숙제를 받은 뒤 한 번. 학생이 누르는 길을 그대로 부른다
  // 한 번 — 부모가 같은 자리를 새 값으로 다시 넘겨도(효과가 다시 돌아도) 다시 열지 않는다(시험이 지킨다 · 검토 S3)
  const devOpened = useRef(false);
  useEffect(() => {
    if (!devOpen || devOpened.current || !sets) return;
    if (devOpen.at === "homework" && !today) return;
    devOpened.current = true;
    // 받은 회차로 한 박자 뒤에 연다(효과 안에서 바로 상태를 바꾸지 않는다 — 처음 불러온 뒤의 바로 열기와 같은 결)
    void Promise.resolve().then(() => openDev(devOpen, sets, today));
    // 한 번만 — 부르는 함수들은 매 그림마다 새로 지어지지만 처음 받은 회차로 연다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devOpen, sets, today]);
  // 영어듣기 첫 화면의 숙제 줄에서 왔다 — 숙제를 받은 뒤 한 번 그 몫을 연다(없거나 다 한 몫이면 목록 그대로)
  const homeworkOpened = useRef(false);
  useEffect(() => {
    if (!openHomework || homeworkOpened.current || !sets || !today) return;
    homeworkOpened.current = true;
    const portion = homeworkPortions(today).find(
      (p) =>
        p.homework.homeworkId === openHomework.homeworkId &&
        p.date === openHomework.date,
    );
    if (portion) void Promise.resolve().then(() => startHomework(portion));
    else onHome?.();
    // 한 번만 — 처음 받은 숙제로 연다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openHomework, sets, today]);
  function openDev(
    devOpen: PracticeDevOpen,
    sets: PracticeSetSummary[],
    today: PracticeToday | null,
  ) {
    const setOf = (setId: string) => sets.find((x) => x.setId === setId);
    const examTitle = (view: PracticeExamView) => {
      const own = setOf(view.setId);
      return own ? titleOf(own) : "실전처럼";
    };
    switch (devOpen.at) {
      case "roundPicker": {
        const set = setOf(devOpen.setId);
        if (!set) return;
        setGrade(set.grade);
        setPicker(
          groupRounds(sets, set.grade).find(
            (g) => g.key === `${set.year}-${set.round}`,
          ) ?? null,
        );
        return;
      }
      case "item": {
        const set = setOf(devOpen.setId);
        if (set) void start(set, devOpen.form, devOpen.number, devOpen.revised);
        return;
      }
      case "roundEnd": {
        const set = setOf(devOpen.setId);
        if (!set) return;
        void source.setItems(set.setId).then((plan) =>
          showRoundEnd(
            {
              mode: "self",
              title: titleOf(set),
              items: (plan?.items ?? []).map((i) => ({
                setId: set.setId,
                itemId: i.itemId,
                number: i.number,
                type: i.type,
              })),
            },
            [],
          ),
        );
        return;
      }
      case "examPicker": {
        const set = setOf(devOpen.setId);
        if (set) setGrade(set.grade);
        setExamPick(true);
        return;
      }
      case "examIntro": {
        const set = setOf(devOpen.setId);
        if (set) setExam({ at: "intro", target: { set }, title: titleOf(set) });
        return;
      }
      case "exam": {
        // 학생의 «이어 하기»와 같은 길(재생기 풀기 · 문항 자리 비우기 — 검토 S1)
        const set = setOf(devOpen.setId);
        void resumeExam({
          examId: devOpen.examId,
          title: set ? titleOf(set) : "실전처럼",
        });
        return;
      }
      case "examEnd":
      case "examWrong": {
        const at = devOpen.at;
        void source.getExam(devOpen.examId).then(
          (view) => {
            const title = examTitle(view);
            if (at === "examEnd")
              setExam({
                at: "end",
                view,
                title,
                elapsedMs:
                  Date.parse(view.serverNow) - Date.parse(view.startedAt),
              });
            else practiceWrong(view, title);
          },
          (reason: unknown) => setError(practiceErrorLine(reason)),
        );
        return;
      }
      case "homework": {
        const portion = homeworkPortions(today)[0];
        if (portion) startHomework(portion);
        return;
      }
    }
  }

  /**
   * 회차 끝의 숫자 — 혼자 연습은 서버 기록(«한 번에»는 첫 실행의 첫 답 · 화면이 다시 세지 않는다 · 검토 F8).
   * 숙제는 세트의 일부라 회차 기록으로 셀 수 없어 이번 판의 기록으로(보고서 — 서버의 문항별 칸을 묻는 중).
   */
  async function showRoundEnd(spec: SessionSpec, records: RoundEntry[]) {
    const local = summarizeRound(records, spec.items.length);
    const setIds = [...new Set(spec.items.map((i) => i.setId))];
    // 실전 뒤 «틀린 문항 연습하기»는 이번 판의 기록으로(서버의 «한 번에»는 실전의 첫 답이라 늘 0 — 보고서)
    const { title, noRelisten } = spec;
    if (spec.mode === "wrong" || !setIds.length) {
      setRoundEnd({ title, noRelisten, summary: local });
      return;
    }
    setRoundEnd({ title, noRelisten, summary: null });
    const found = await Promise.all(
      setIds.map((id) => source.roundRecord(id).catch(() => null)),
    );
    const known = found.filter((r): r is PracticeRoundRecord => !!r);
    const summary =
      spec.mode === "self"
        ? known[0]
          ? roundSummaryFrom(known[0])
          : null
        : homeworkSummaryFrom(known, spec.items);
    setRoundEnd((now) =>
      now && now.title === spec.title && now.summary === null
        ? { title, noRelisten, summary: summary ?? local }
        : now,
    );
  }

  if (roundEnd)
    return (
      <RoundEnd
        title={roundEnd.title}
        noRelisten={roundEnd.noRelisten}
        summary={roundEnd.summary}
        listLabel={listLabel}
        onList={() => (onHome ? onHome() : setRoundEnd(null))}
      />
    );
  if (exam?.at === "run")
    return (
      <ExamRun
        key={exam.view.examId}
        source={source}
        player={player}
        clock={clock}
        initial={exam.view}
        onFinished={finishExam}
      />
    );
  if (exam?.at === "end")
    return (
      <ExamEnd
        exam={exam.view}
        title={exam.title}
        elapsedMs={exam.elapsedMs}
        listLabel={listLabel}
        onList={() => {
          if (onHome) return onHome();
          setExam(null);
          setReload((n) => n + 1);
        }}
        // 숙제만 — 혼자 한 실전의 틀린 문항 연습은 숙제 밖의 판이라 서버가 닫는다(하던 실전을 끝낸 뒤에는 결과만)
        onPractice={
          homeworkOnly && !exam.view.homework
            ? undefined
            : () => practiceWrong(exam.view, exam.title)
        }
      />
    );
  if (exam?.at === "intro")
    return (
      <ExamIntro
        title={exam.title}
        total={
          "portion" in exam.target
            ? exam.target.portion.items.length
            : exam.target.set.items
        }
        error={examError}
        busy={examBusy}
        onStart={() => void beginExam(exam.target, exam.title)}
        onBack={() => {
          if (onHome) return onHome();
          setExam(null);
          setExamError("");
        }}
      />
    );

  if (session)
    return (
      <PracticeItemFlow
        key={`${session.spec.items[session.index]!.itemId}-${session.index}`}
        source={source}
        player={player}
        clock={clock}
        spec={session.spec}
        index={session.index}
        onExit={() => {
          if (onHome) return onHome();
          onPosition?.(null);
          setSession(null);
          setReload((n) => n + 1);
        }}
        onDone={(record) => {
          const current = session.spec.items[session.index]!;
          const records = record
            ? [...session.records, { type: current.type ?? "unknown", record }]
            : session.records;
          const next = session.spec.items[session.index + 1];
          if (next) {
            if (session.spec.mode === "self")
              onPosition?.({ setId: next.setId, number: next.number });
            setSession({ ...session, index: session.index + 1, records });
          } else {
            onPosition?.(null);
            setSession(null);
            setReload((n) => n + 1);
            // 혼자 연습 · 숙제는 회차 끝(final-7) · 틀린 문항 연습은 목록으로
            if (session.spec.mode !== "wrong")
              void showRoundEnd(session.spec, records);
            else onHome?.();
          }
        }}
      />
    );

  const portions = homeworkPortions(today);
  const homeworkCard = (portion: HomeworkPortion) => {
    const first = portion.items[0];
    const left = portionLeft(portion);
    const going = portion.items.some((i) => i.status !== "todo");
    return (
      <div key={portion.key} className={s.hw} role="group" aria-label="과제">
        <span>
          {portion.late ? `과제 · ${monthDay(portion.date)} 몫` : "과제 · 오늘"}
        </span>
        <b>{first ? homeworkTitle(first) : "과제"}</b>
        <p>{portionLine(portion)}</p>
        {left.length || portion.exam?.finished ? (
          <button
            type="button"
            className={`${s.btn} ${left.length ? s.pri : ""}`}
            disabled={examBusy}
            onClick={() => startHomework(portion)}
          >
            {left.length ? (going ? "이어 하기" : "시작") : "결과 보기"}
          </button>
        ) : null}
      </div>
    );
  };
  const homeworkCards = portions.map(homeworkCard);
  /** 이 기기에서 하던 실전 — 숙제만이어도 «이어 하기»로 끝낸다(새 실전은 서버가 닫는다) */
  const examCard = (
    <div className={s.ex}>
      <div>
        <h2>실전처럼</h2>
        <p>
          {openExam
            ? `하던 실전 · ${openExam.title}`
            : `${itemCount}문항을 시험처럼 한 번에 · 대화는 한 번씩`}
        </p>
      </div>
      {openExam ? (
        <button
          ref={examButton}
          type="button"
          className={`${s.btn} ${s.pri}`}
          disabled={examBusy}
          onClick={() => void resumeExam(openExam)}
        >
          이어 하기
        </button>
      ) : (
        <button
          ref={examButton}
          type="button"
          className={s.btn}
          onClick={() => setExamPick(true)}
        >
          열기
        </button>
      )}
    </div>
  );

  return (
    <main className={s.app} aria-labelledby="listening-practice-title">
      <div className={s.pagehead}>
        <h1 id="listening-practice-title">듣기평가 연습</h1>
      </div>
      {error ? (
        <p className={s.alert} role="alert">
          {error}
        </p>
      ) : null}
      {homeworkOnly ? (
        sets === null || today === null ? (
          error ? null : (
            <p className={s.origin} role="status">
              과제를 불러오는 중입니다.
            </p>
          )
        ) : (
          <>
            {portions.length === 0 ? (
              <p className={s.origin}>
                배정된 과제가 없습니다. 선생님이 과제를 내면 여기에 표시됩니다.
              </p>
            ) : portionsDone(portions) ? (
              <>
                <p className={s.origin}>오늘 과제를 마쳤습니다.</p>
                {/* 끝난 «실전처럼» 과제만 남긴다 — 결과와 틀린 문항 연습으로 가는 길 */}
                {portions.filter((p) => p.exam?.finished).map(homeworkCard)}
              </>
            ) : (
              homeworkCards
            )}
            {openExam ? examCard : null}
          </>
        )
      ) : sets === null || grade === null ? (
        error ? null : (
          <p className={s.origin} role="status">
            회차를 불러오는 중입니다.
          </p>
        )
      ) : (
        <>
          <div className={s.pickline}>
            <span>학년</span>
            <b>{gradeLabel(grade)}</b>
            <button
              ref={gradeButton}
              type="button"
              className={s.btn}
              onClick={() => setGradeOpen(true)}
            >
              바꾸기
            </button>
          </div>
          {homeworkCards}
          <p className={s.lh}>
            혼자 연습
            <span>한 번에 맞힌 수 · {itemCount}문항</span>
          </p>
          {groups.length ? (
            <ul className={s.rounds}>
              {groups.map((group) => {
                const going = resumeKind(group);
                return (
                  <li key={group.key} className={s.rc} aria-label={group.title}>
                    <div>
                      <h2>{group.title}</h2>
                      <span className={s.pans}>
                        {KINDS.map((kind) => {
                          const progress = group.kinds[kind]?.progress;
                          if (
                            kind === going &&
                            resumable(progress?.resumeNumber)
                          )
                            return (
                              <span key={kind} className={s.cont}>
                                {KIND_SHORT[kind]}
                                <b>{resumeLabel(progress.resumeNumber)}</b>
                              </span>
                            );
                          return progress && progress.done > 0 ? (
                            <span key={kind}>
                              {KIND_SHORT[kind]}
                              <b>{progress.firstTry}</b>
                            </span>
                          ) : (
                            <span key={kind} className={s.none}>
                              {KIND_SHORT[kind]}
                              <b>–</b>
                            </span>
                          );
                        })}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`${s.btn} ${going ? s.pri : ""}`}
                      onClick={(event) => {
                        roundButton.current = event.currentTarget;
                        setPicker(group);
                      }}
                    >
                      {going ? "이어 하기" : "열기"}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={s.origin}>이 학년의 회차가 아직 없습니다.</p>
          )}
          {groups.length ? examCard : null}
          {originNote ? <p className={s.origin}>{originNote}</p> : null}
        </>
      )}
      {gradeOpen && grade ? (
        <PickerDialog
          title="학년"
          size="fit"
          phone="fit"
          onClose={() => setGradeOpen(false)}
          returnFocus={gradeButton}
        >
          <div className={s.pickBody}>
            {GRADES.map((g) => (
              <label key={g} className={s.opt}>
                <input
                  type="radio"
                  name="listening-practice-grade"
                  checked={grade === g}
                  onChange={() => {
                    setGrade(g);
                    remember(GRADE_KEY, g);
                  }}
                />
                <span>
                  <b>{gradeLabel(g)}</b>
                  <small>
                    {sets?.filter((x) => x.grade === g).length
                      ? `${new Set(sets.filter((x) => x.grade === g).map((x) => `${x.year}-${x.round}`)).size}회차`
                      : "없음"}
                  </small>
                </span>
              </label>
            ))}
          </div>
        </PickerDialog>
      ) : null}
      {examPick && grade ? (
        <ExamPicker
          rounds={groups}
          gradeName={gradeLabel(grade)}
          returnFocus={examButton}
          onClose={() => setExamPick(false)}
          onPick={(set, title) => {
            setExamPick(false);
            setExamError("");
            setExam({ at: "intro", target: { set }, title });
          }}
        />
      ) : null}
      {picker && grade ? (
        <RoundPicker
          group={picker}
          grade={grade}
          returnFocus={roundButton}
          onClose={() => setPicker(null)}
          noForm={revisedApp}
          onStart={(set, form) => void start(set, form)}
        />
      ) : null}
    </main>
  );
}

function RoundPicker({
  group,
  grade,
  returnFocus,
  onClose,
  onStart,
  noForm,
}: {
  group: RoundGroup;
  grade: ListeningPracticeGrade;
  returnFocus: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onStart: (set: PracticeSetSummary, form: PracticeDictationForm) => void;
  /** 수정안 — 받아쓰기는 기본형만이라 형 고르기를 숨긴다 */
  noForm?: boolean;
}) {
  const [kind, setKind] = useState<ListeningPracticeSetKind | null>(
    () => resumeKind(group) ?? KINDS.find((k) => group.kinds[k]) ?? null,
  );
  const [form, setForm] = useState<PracticeDictationForm>(
    () => remembered(FORM_KEY, ["basic", "advanced"] as const) ?? "basic",
  );
  const chosen = kind ? group.kinds[kind] : undefined;
  return (
    <PickerDialog
      title={`${group.title} · ${gradeLabel(grade)}`}
      size="fit"
      phone="fit"
      cancelLabel="닫기"
      doneLabel="시작"
      doneDisabled={!chosen}
      onCancel={onClose}
      onClose={() => chosen && onStart(chosen, form)}
      returnFocus={returnFocus}
    >
      <div className={s.pickBody}>
        <p className={s.sub}>판</p>
        {KINDS.map((k) => {
          const set = group.kinds[k];
          const p = set?.progress;
          return (
            <label key={k} className={s.opt}>
              <input
                type="radio"
                name={`listening-practice-kind-${group.key}`}
                checked={kind === k}
                disabled={!set}
                onChange={() => setKind(k)}
              />
              <span>
                <b>{KIND_LONG[k]}</b>
                <small>
                  {!set
                    ? "준비 중"
                    : p && p.done > 0
                      ? `한 번에 ${p.firstTry} / ${set.items}${p.dictationAverage === null ? "" : ` · 받아쓰기 ${p.dictationAverage}`}`
                      : "안 함"}
                </small>
              </span>
            </label>
          );
        })}
        {noForm ? null : (
          <>
            <p className={s.sub}>받아쓰기</p>
            <div className={s.seg}>
              {(["basic", "advanced"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={form === f}
                  onClick={() => setForm(f)}
                >
                  {f === "basic" ? "기본형" : "심화형"}
                </button>
              ))}
            </div>
            <p className={`${s.muted}`} style={{ fontSize: 12 }}>
              기본형은 핵심어만 빈칸, 심화형은 문장 전체가 빈칸입니다. 이 회차
              동안 그대로 갑니다.
            </p>
          </>
        )}
      </div>
    </PickerDialog>
  );
}

/** 이 기기에서 시작한 끝나지 않은 실전(검토 S9) — 학생마다 열쇠 하나(2차 S2-4) · 판 id 와 제목만 */
const OPEN_EXAM_KEY = "listening-practice.open-exam";
const openExamKey = (owner: string | undefined) =>
  owner ? `${OPEN_EXAM_KEY}:${owner}` : OPEN_EXAM_KEY;
function readOpenExam(key: string): { examId: string; title: string } | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as { examId?: unknown; title?: unknown };
    return typeof value.examId === "string" && typeof value.title === "string"
      ? { examId: value.examId, title: value.title }
      : null;
  } catch {
    return null;
  }
}
function rememberOpenExam(
  key: string,
  memo: { examId: string; title: string },
) {
  remember(key, JSON.stringify(memo));
}
function forgetOpenExam(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // 개인 정보 보호 창
  }
}
