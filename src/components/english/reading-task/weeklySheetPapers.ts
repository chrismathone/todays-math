/**
 * «주간 오답» A4 — 한 학생의 한 주를 영어 지면(`EnglishPaper`)에 넣을 꼴로 바꾼다. 순수 함수다.
 *
 *  - 걸음 하나가 «문제 묶음» 하나이고 지면 한 벌이다. 차례는 받은 그대로 — 변형이 앞, 원 지문이 든 독해가 뒤(`weeklyWrong.ts`).
 *  - 문항을 한 줄로 이어 붙인 세트 하나를 묶음마다 나눠 싣는다. 그래서 번호가 그 주의 처음부터 1번이고, 배부 순서 · 밑줄 알림의 번호도 같다.
 *  - 🔴 원 지문은 그 묶음의 지면에만 넣는다. 학생 답은 교사용에만 넣는다.
 *  - 은행 지문의 문항은 싣지 않고 몇 개인지만 알린다 — 영어 지면은 글 속 밑줄과 도표를 아직 그리지 못한다.
 */
import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  englishBundleLabel,
  englishBundleNotices,
  englishQuestionRange,
  type EnglishBundle,
} from "@/lib/english/bundle";
import {
  englishUnderlineNotices,
  findEnglishUnderlineProblems,
} from "@/lib/english/underline";

import { md } from "../listening/practice-teacher/model";
import { circled } from "../listening/practice-teacher/parts";
import type {
  EnglishPaperProps,
  EnglishPaperView,
} from "../print/EnglishPaper";
import type { ReadingWeeklyRecord } from "./source";

type Week = ReadingWeeklyRecord["weeks"][number];
type Item = Week["steps"][number]["items"][number];

export type WeeklySheetPaper = Omit<
  EnglishPaperProps,
  "pages" | "cuts" | "only"
>;

export interface WeeklySheet {
  papers: {
    key: string;
    /** 쪽 이름에 쓸 말 — «문제 묶음 1 · 1~3번», 묶음이 하나면 «1~3번» */
    label: string;
    paper: WeeklySheetPaper;
  }[];
  /** 나눠 주는 순서 — 가를 까닭이 없으면(묶음 하나 · 독해 묶음뿐) null */
  handout: string | null;
  /** 밑줄 표기가 어긋난 문항 — 얼린 문항이라 고칠 수 없다. 없으면 null */
  underline: string | null;
  /** 싣지 못한 은행 지문의 문항 수 */
  skipped: number;
}

/** 얼린 문항을 지면이 읽는 꼴로 — 고르기의 정답은 번호, 쓰기는 받는 답 전부 */
const paperQuestion = ({ question }: Item): EnglishQuestion => ({
  // 은행 지문의 문항은 앞에서 뺐다 — 세트의 유형뿐이다
  type: question.type as EnglishQuestion["type"],
  prompt: question.prompt,
  options: question.options,
  answer:
    question.key.kind === "choice"
      ? String(question.key.choice)
      : question.key.accepted.join(" / "),
  explanation: question.explanation,
  evidence: question.evidence,
});

function studentAnswer({ answer, shown }: Item): string {
  const text = answer?.trim();
  if (!text) return "답 없음";
  return shown.kind === "choice" ? circled(Number(text)) : text;
}

export function weeklySheet({
  name,
  week,
  view,
  all,
}: {
  /** 학생 이름 — 모르면 null(이름 줄을 빈칸으로 둔다) */
  name: string | null;
  week: Week;
  view: EnglishPaperView;
  /** 다시 맞힌 문항까지 */
  all: boolean;
}): WeeklySheet {
  const asked = week.steps
    .map((step) => ({
      ...step,
      items: all ? step.items : step.items.filter((item) => !item.solvedLater),
    }))
    .filter((step) => step.items.length);
  const steps = asked.filter((step) => !step.bank);
  const skipped = asked
    .filter((step) => step.bank)
    .reduce((sum, step) => sum + step.items.length, 0);
  const items = steps.flatMap((step) => step.items);
  const questions = items.map(paperQuestion);
  let next = 0;
  const bundles: EnglishBundle[] = steps.map((step, order) => ({
    no: order + 1,
    kind: step.kind,
    questions: step.items.map(() => next++),
    passage: step.passage !== null,
  }));
  const many = bundles.length > 1;
  const notices = englishBundleNotices({
    bundles,
    leaks: [],
    open: [],
    cyclic: false,
    merged: false,
    variantGroups: [],
  });
  // 걷고 나눠 주는 까닭은 뒤 묶음의 원 지문이 변형 문항의 답을 보여 주어서다 — 지문이 서로 다른 독해 묶음뿐이면 한꺼번에 줘도 된다
  const { handout, order } = bundles.some(({ kind }) => kind === "변형")
    ? notices
    : { handout: null, order: null };
  const underline = englishUnderlineNotices(
    findEnglishUnderlineProblems(questions),
  ).teacherNote;
  const teacherNotes = [
    ...(order ? [{ label: "배부 순서", text: order }] : []),
    ...(underline ? [{ label: "밑줄 표기", text: underline }] : []),
  ];
  const questionNotes = items.map((item) => ({
    origin: `${item.taskTitle} · ${item.setTitle} · ${item.shown.number}번`,
    ...(view === "teacher" ? { studentAnswer: studentAnswer(item) } : {}),
  }));
  const exam = {
    name,
    period: `${md(week.from)} ~ ${md(week.to)}`,
    note: `${all ? "오답 전부" : "남은 문항"} ${items.length}개`,
  };
  return {
    papers: bundles.map((bundle, index) => ({
      key: String(bundle.no),
      label: many
        ? englishBundleLabel(bundle)
        : englishQuestionRange(bundle.questions),
      paper: {
        set: {
          title: "주간 오답",
          passage: steps[index]!.passage ?? "",
          questions,
        },
        exam,
        view,
        academyName: "",
        bundle: {
          no: many ? bundle.no : null,
          questions: bundle.questions,
          passage: bundle.passage,
          teacher: true,
        },
        questionNotes,
        ...(index === 0 && teacherNotes.length ? { teacherNotes } : {}),
      },
    })),
    handout,
    underline,
    skipped,
  };
}
