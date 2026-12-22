/**
 * 듣기평가 연습 시연의 «단계 바로 가기»(D-166 · 원장님 2026-12-11 «마스터 화면처럼 이 단계 저 단계로 바로»).
 *
 * 🔴 가짜 판을 손으로 짓지 않는다 — 메모리 원천(`createLocalPracticeSource`)에 **학생이 보내는 사건 그대로**를 차례대로
 * 넣어(시작 → 듣기 끝 → 틀린 답 → 문장 다시 듣기 → 다시 풀기 → …) 그 단계까지 빨리 감는다. 시간 문(«듣기 끝»의 이른 한계 ·
 * 문장 «들음» · 실전 «음성 끝»)은 원천에 끼운 시계를 미는 것으로 넘긴다. 그래서 화면이 받는 판은 학생이 실제로 그 단계에
 * 왔을 때와 같다.
 *
 * 🔴 개발 화면 전용 — `/dev/listening-practice` 의 `DevClient` 만 부른다(운영 원천 · 학생 API · 학생 앱은 이 파일을 모른다 ·
 * `listeningPracticeDevStages.test.tsx` 가 지킨다).
 */
import type {
  ListeningPracticeGrade,
  ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import type { PracticeDevOpen } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type {
  PracticeDictationForm,
  PracticeExamView,
  PracticeRunStart,
  PracticeRunView,
} from "@/components/learn/english-listening/practice/types";
import { examSteps } from "./practice/exam";
import { memoryPracticeCatalog, summarizeSet } from "./practice/catalog";
import type { CatalogSetSummary } from "./practice/homework";
import {
  createLocalPracticeSource,
  type LocalPracticeHomework,
  type LocalPracticeSets,
} from "./practiceLocalSource";

export type PracticeDevStageGroup = "self" | "exam" | "revised" | "homework";

/** 단계 — 차례가 곧 띠의 차례 */
export const PRACTICE_DEV_STAGES = [
  { id: "list", group: "self", label: "회차 목록" },
  { id: "picker", group: "self", label: "회차 고르기" },
  { id: "listen", group: "self", label: "듣기" },
  { id: "question", group: "self", label: "문제" },
  { id: "wrong", group: "self", label: "틀림 안내" },
  { id: "relisten", group: "self", label: "다시 듣기 1" },
  { id: "relisten2", group: "self", label: "다시 듣기 2 · 해석" },
  { id: "dictation-basic", group: "self", label: "받아쓰기 기본형" },
  { id: "dictation-advanced", group: "self", label: "받아쓰기 심화형" },
  { id: "item-end", group: "self", label: "문항 결과" },
  { id: "round-end", group: "self", label: "회차 끝" },
  { id: "exam-picker", group: "exam", label: "실전 고르기" },
  { id: "exam-intro", group: "exam", label: "실전 안내" },
  { id: "exam", group: "exam", label: "실전 진행" },
  { id: "exam-pair", group: "exam", label: "한 화면 두 물음" },
  { id: "exam-end", group: "exam", label: "실전 결과" },
  { id: "exam-wrong", group: "exam", label: "틀린 문항 연습" },
  // 수정안(원장님 2026-12-14) — 듣는 동안 문제 · 틀리면 곧장 받아쓰기(해석 처음부터) · 기본형만. 혼자 연습 · 실전처럼은 그대로
  { id: "rev-start", group: "revised", label: "처음부터 · 학생처럼" },
  { id: "rev-listen", group: "revised", label: "듣기 · 문제 함께" },
  { id: "rev-wrong", group: "revised", label: "틀린 뒤 받아쓰기 · 해석" },
  { id: "rev-item-end", group: "revised", label: "문항 끝 · 기록" },
  { id: "homework", group: "homework", label: "과제 시작" },
  { id: "homework-dictation-retry", group: "homework", label: "받아쓰기 다시" },
  { id: "homework-exam", group: "homework", label: "실전처럼 과제" },
  { id: "homework-exam-end", group: "homework", label: "실전처럼 결과" },
] as const satisfies readonly {
  id: string;
  group: PracticeDevStageGroup;
  label: string;
}[];

export type PracticeDevStageId = (typeof PRACTICE_DEV_STAGES)[number]["id"];

export const isPracticeDevStage = (
  value: unknown,
): value is PracticeDevStageId =>
  PRACTICE_DEV_STAGES.some((stage) => stage.id === value);

/** 한 담화를 두 물음이 같이 쓰는 걸음이 있는 세트인가(고2 · 고3 19 · 20번) */
export const hasPairStep = (set: Pick<ListeningPracticeSet, "items">) =>
  examSteps(set).some((step) => step.items.length > 1);

export interface PracticeDevSetSummary extends CatalogSetSummary {
  hasPairStep: boolean;
}

export function summarizeDevSet(
  set: ListeningPracticeSet,
): PracticeDevSetSummary {
  return { ...summarizeSet(set), hasPairStep: hasPairStep(set) };
}

/** 그 세트 · 숙제로 닿을 수 있는 단계인가 */
export function devStageAvailable(
  stage: PracticeDevStageId,
  set: PracticeDevSetSummary | undefined,
  homework: LocalPracticeHomework | null,
): boolean {
  if (stage === "list" || stage === "rev-start") return true;
  if (stage.startsWith("homework")) return !!homework;
  if (!set) return false;
  if (stage === "exam-pair") return set.hasPairStep;
  return true;
}

export interface PreparedDevStage {
  source: PracticeSource;
  /** 화면이 그 자리에서 열 것 — 목록이면 null */
  open: PracticeDevOpen | null;
  /** 수정안을 학생처럼 처음부터 — 화면 전체를 수정안으로 연다 */
  revised?: boolean;
}

/**
 * 그 단계까지 빨리 감은 원천과 화면이 열 자리. 원천은 단계마다 새로 짓는다(메모리 — 앞 단계의 기록이 섞이지 않게).
 * 기준 문항은 `setId` · `number`(없으면 첫 문항).
 */
export async function prepareDevStage(
  input: LocalPracticeSets & {
    stage: PracticeDevStageId;
    grade: ListeningPracticeGrade;
    homework: LocalPracticeHomework | null;
    setId: string | null;
    number: number | null;
    setAudioUrl: (setId: string, assetId: string) => string;
    imageUrl: (setId: string, setVersion: number, key: string) => string;
    /** 시계의 바탕 — 시험은 손으로 미는 시계 · 시연은 기기 시계 */
    baseNow?: () => number;
  },
): Promise<PreparedDevStage> {
  const catalog = input.catalog ?? memoryPracticeCatalog(input.sets);
  const base = input.baseNow ?? (() => Date.now());
  let skew = 0;
  const clock = {
    now: () => new Date(base() + skew),
    /** 시간 문을 넘긴다 — 원천의 시계만 민다 */
    pass: (ms: number) => {
      skew += Math.max(0, ms);
    },
  };
  const examHomework =
    input.stage === "homework-exam" || input.stage === "homework-exam-end";
  const local = createLocalPracticeSource({
    catalog,
    grade: input.grade,
    homework:
      input.homework && examHomework
        ? { ...input.homework, mode: "exam" }
        : input.homework,
    setAudioUrl: input.setAudioUrl,
    imageUrl: input.imageUrl,
    now: clock.now,
  });
  // 끝난 판은 혼자 연습의 «시작»이 다시 돌려주지 않는다(서버와 같다 — 새 판을 연다) — 문항 결과는 그 판을 돌려준다.
  // 개발 서버의 React 는 화면을 두 번 세워 «시작»을 두 번 부른다 — 그래서 한 번에 걷지 않고, 다른 문항을 열 때 걷는다
  let pinned: { itemId: string; runId: string } | null = null;
  const source: PracticeSource = {
    ...local,
    async startRun(start: PracticeRunStart) {
      const pin = pinned;
      if (pin && pin.itemId === start.itemId) return local.getRun(pin.runId);
      pinned = null;
      return local.startRun(start);
    },
  };

  if (input.stage === "list") return { source, open: null };
  if (input.stage === "rev-start") return { source, open: null, revised: true };
  if (input.stage === "homework" || input.stage === "homework-exam")
    return { source, open: { at: "homework" } };

  const summaries = await catalog.summaries();
  const basis =
    summaries.find((s) => s.setId === input.setId) ??
    summaries.find((s) => s.grade === input.grade) ??
    summaries[0];
  const setId =
    input.stage === "homework-dictation-retry" ||
    input.stage === "homework-exam-end"
      ? input.homework?.setId
      : basis?.setId;
  if (!setId) throw new Error("열 수 있는 회차가 없습니다.");
  if (input.stage === "picker")
    return { source, open: { at: "roundPicker", setId } };
  if (input.stage === "exam-picker")
    return { source, open: { at: "examPicker", setId } };
  if (input.stage === "exam-intro")
    return { source, open: { at: "examIntro", setId } };

  const set = await catalog.get(setId);
  if (!set) throw new Error("열 수 있는 회차가 없습니다.");
  const ordered = [...set.items].sort((a, b) => a.number - b.number);
  const item = ordered.find((i) => i.number === input.number) ?? ordered[0];
  const answerOf = (itemId: string) =>
    set.items.find((i) => i.itemId === itemId)?.answer ?? 1;
  /** 일부러 틀리는 답 — 정답이 아닌 첫 보기 */
  const wrongOf = (itemId: string) => (answerOf(itemId) === 1 ? 2 : 1);

  const ev = (
    run: PracticeRunView,
    event: Parameters<PracticeSource["runEvent"]>[2],
  ) => local.runEvent(run.runId, run.revision, event);
  const listened = (run: PracticeRunView) => {
    clock.pass(run.audio.endMs - run.audio.startMs);
    return ev(run, { type: "listened" });
  };
  const hear = (run: PracticeRunView, sentence: number) => {
    const t = run.sentenceTimes[sentence]!;
    clock.pass(t.endMs - t.startMs);
    return ev(run, { type: "heard", sentence });
  };
  async function hearAll(run: PracticeRunView) {
    for (const t of run.sentenceTimes) run = await hear(run, t.index);
    return run;
  }
  /** 받아쓰기를 낸다 — 짝수 문장은 답 그대로 · 홀수는 넘김(점수와 문장별 결과가 섞여 보이게) · `none` 이면 전부 넘김 */
  function dictate(run: PracticeRunView, fill: "half" | "none") {
    const d = run.dictation!;
    return ev(run, {
      type: "dictation",
      form: d.form,
      sentences: d.sheet.map((line, k) =>
        fill === "half" && k % 2 === 0
          ? { index: line.index, answers: [...line.answers] }
          : { index: line.index, skipped: true },
      ),
    });
  }
  const selfStart = (itemId: string, form: PracticeDictationForm) =>
    local.startRun({ setId, itemId, dictationForm: form });
  /** 한 문항을 끝까지 — 처음에 틀리면 다시 듣고 다시 풀어 맞힌 뒤 받아쓰기 */
  async function finishItem(itemId: string, wrongFirst: boolean) {
    let run = await listened(await selfStart(itemId, "basic"));
    if (wrongFirst) {
      run = await ev(run, { type: "answer", choice: wrongOf(itemId) });
      run = await ev(await hearAll(run), { type: "retry" });
    }
    run = await ev(run, { type: "answer", choice: answerOf(itemId) });
    if (run.phase === "dictation") run = await dictate(run, "half");
    return run;
  }

  // 실전 — 걸음마다 재생 → 음성 끝 → 고르기 → 다음. 짝수 번호는 맞히고 홀수 번호는 틀린다(결과 · 틀린 문항이 섞여 보이게)
  const exev = (
    view: PracticeExamView,
    event: Parameters<PracticeSource["examEvent"]>[2],
  ) => local.examEvent(view.examId, view.revision, event);
  async function examStep(view: PracticeExamView) {
    const index = view.current;
    const step = view.step!;
    view = await exev(view, { type: "played", index });
    clock.pass(step.audio.endMs - step.audio.startMs);
    view = await exev(view, { type: "audioEnded", index });
    for (const q of step.items)
      view = await exev(view, {
        type: "answer",
        index,
        itemId: q.itemId,
        choice: q.number % 2 === 0 ? answerOf(q.itemId) : wrongOf(q.itemId),
      });
    return exev(view, { type: "next", index });
  }
  async function finishedExam(first: Promise<PracticeExamView>) {
    let view = await first;
    while (!view.finished && view.step) view = await examStep(view);
    return view;
  }

  const forItem = (form: PracticeDictationForm = "basic"): PracticeDevOpen => ({
    at: "item",
    setId,
    number: item!.number,
    form,
  });

  const revisedStart = (itemId: string) =>
    local.startRun({ setId, itemId, dictationForm: "basic", revised: true });
  const forRevised = (): PracticeDevOpen => ({
    at: "item",
    setId,
    number: item!.number,
    form: "basic",
    revised: true,
  });

  switch (input.stage) {
    case "rev-listen":
      return { source, open: forRevised() };
    case "rev-wrong": {
      const run = await revisedStart(item!.itemId);
      await ev(run, { type: "answer", choice: wrongOf(item!.itemId) });
      return { source, open: forRevised() };
    }
    case "rev-item-end": {
      let run = await revisedStart(item!.itemId);
      run = await ev(run, { type: "answer", choice: wrongOf(item!.itemId) });
      if (run.phase === "dictation") run = await dictate(run, "half");
      pinned = { itemId: run.itemId, runId: run.runId };
      return { source, open: forRevised() };
    }
    case "listen":
      return { source, open: forItem() };
    case "question":
      await listened(await selfStart(item!.itemId, "basic"));
      return { source, open: forItem() };
    case "wrong": {
      const run = await listened(await selfStart(item!.itemId, "basic"));
      await ev(run, { type: "answer", choice: wrongOf(item!.itemId) });
      return { source, open: forItem() };
    }
    case "relisten": {
      let run = await listened(await selfStart(item!.itemId, "basic"));
      run = await ev(run, { type: "answer", choice: wrongOf(item!.itemId) });
      await hear(run, 0);
      return { source, open: forItem() };
    }
    case "relisten2": {
      let run = await listened(await selfStart(item!.itemId, "basic"));
      run = await ev(run, { type: "answer", choice: wrongOf(item!.itemId) });
      run = await ev(await hearAll(run), { type: "retry" });
      run = await ev(run, { type: "answer", choice: wrongOf(item!.itemId) });
      run = await hear(run, 0);
      await ev(run, { type: "translation", on: true });
      return { source, open: forItem() };
    }
    case "dictation-basic":
    case "dictation-advanced": {
      const form = input.stage === "dictation-basic" ? "basic" : "advanced";
      const run = await listened(await selfStart(item!.itemId, form));
      await ev(run, { type: "answer", choice: answerOf(item!.itemId) });
      return { source, open: forItem(form) };
    }
    case "item-end": {
      const run = await finishItem(item!.itemId, false);
      pinned = { itemId: run.itemId, runId: run.runId };
      return { source, open: forItem() };
    }
    case "round-end":
      for (const i of ordered) await finishItem(i.itemId, i.number % 3 === 0);
      return { source, open: { at: "roundEnd", setId } };
    case "exam": {
      const view = await local.startExam(setId);
      return {
        source,
        open: { at: "exam", examId: view.examId, setId },
      };
    }
    case "exam-pair": {
      if (!hasPairStep(set))
        throw new Error(
          "이 세트에는 한 화면 두 물음이 없습니다(고2 · 고3 세트에서 엽니다).",
        );
      let view = await local.startExam(setId);
      while (view.step && view.step.items.length < 2 && !view.finished)
        view = await examStep(view);
      return {
        source,
        open: { at: "exam", examId: view.examId, setId },
      };
    }
    case "exam-end": {
      const view = await finishedExam(local.startExam(setId));
      return { source, open: { at: "examEnd", examId: view.examId } };
    }
    case "exam-wrong": {
      const view = await finishedExam(local.startExam(setId));
      return { source, open: { at: "examWrong", examId: view.examId } };
    }
    // 끝난 과제 판 — 과제 카드의 «결과 보기»와 같은 길로 열린다
    case "homework-exam-end": {
      const hw = input.homework!;
      await finishedExam(
        local.startHomeworkExam({
          homeworkId: hw.homeworkId,
          homeworkDate: hw.date,
        }),
      );
      return { source, open: { at: "homework" } };
    }
    case "homework-dictation-retry": {
      const hw = input.homework!;
      const first = [...set.items]
        .filter((i) => hw.itemIds.includes(i.itemId))
        .sort((a, b) => a.number - b.number)[0];
      if (!first) return { source, open: { at: "homework" } };
      const answer = first.answer;
      let run = await listened(
        await local.startRun({
          setId: hw.setId,
          itemId: first.itemId,
          homeworkId: hw.homeworkId,
          homeworkDate: hw.date,
        }),
      );
      // 숙제의 «틀린 문항만» 받아쓰기에 닿도록 한 번 틀리고, 다시 듣고 맞힌 뒤 받아쓰기를 비워 낸다(합격선 아래 → 다시)
      run = await ev(run, { type: "answer", choice: answer === 1 ? 2 : 1 });
      run = await ev(await hearAll(run), { type: "retry" });
      run = await ev(run, { type: "answer", choice: answer });
      if (run.phase === "dictation") await dictate(run, "none");
      return { source, open: { at: "homework" } };
    }
  }
}
