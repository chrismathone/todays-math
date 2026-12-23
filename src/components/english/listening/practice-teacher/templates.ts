/**
 * 과제 틀 — 코드에 든 기본 틀과 저장한 틀을 한 꼴로(목록 · 고르기 창 · 출제 폼이 같이 쓴다).
 */
import type {
  PracticeTemplate,
  PracticeTemplateSettings,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  PRACTICE_BUILTIN_TEMPLATES,
  PRACTICE_MODE_NAMES,
  practiceStepsLine,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";
import type { RangeValue } from "./RangeFields";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import {
  KIND_LONG,
  gradeLabel,
  roundLabel,
  typeLabel,
  weekdaysLabel,
} from "./model";

/** 고른 틀 하나 — 기본 틀은 조건이 없다(단계만 채운다) */
export interface TemplateChoice {
  id: string;
  name: string;
  about?: string;
  /** 푸는 방식 — «실전처럼»이어도 단계는 그대로 든다(틀린 문항 연습하기 · «한 문항씩»으로 돌아올 때) */
  mode: PracticeHomeworkMode;
  steps: PracticeFlowSteps;
  settings: PracticeTemplateSettings | null;
}

/** 틀 · 과제의 단계 한 줄 — «실전처럼»은 단계 대신 방식과 합격선(모르면 뺀다) */
export const flowLine = (
  mode: PracticeHomeworkMode,
  steps: PracticeFlowSteps,
  passMark: number | null = null,
  short = false,
) =>
  mode === "exam"
    ? `${PRACTICE_MODE_NAMES.exam} · 이어 듣고 끝에 채점${passMark === null ? "" : ` · 합격선 ${passMark}`}`
    : practiceStepsLine(steps, short);

export const BUILTIN_CHOICES: readonly TemplateChoice[] =
  PRACTICE_BUILTIN_TEMPLATES.map((t) => ({
    id: t.id,
    name: t.name,
    about: t.about,
    mode: t.mode ?? "steps",
    steps: t.steps,
    settings: null,
  }));
export const DEFAULT_CHOICE = BUILTIN_CHOICES[0]!;
export const savedChoice = (t: PracticeTemplate): TemplateChoice => ({
  id: t.templateId,
  name: t.name,
  mode: t.mode ?? "steps",
  steps: t.steps,
  settings: t.settings,
});

/** 틀의 조건 한 줄 — «중2 · 2025 1회부터 실제 기출 · 월 ~ 금 하루 5문항» */
export function templateConditions(settings: PracticeTemplateSettings): string {
  const { start } = settings;
  const range = !start
    ? "범위 정하지 않음"
    : start.mode === "round"
      ? `${gradeLabel(start.grade)} · ${roundLabel(start.year, start.round)}부터 ${KIND_LONG[settings.kind]}`
      : `${start.grades.map(gradeLabel).join(" · ")} · ${typeLabel(start.type)}만 ${KIND_LONG[settings.kind]}`;
  const days = weekdaysLabel(settings.weekdays);
  return `${range} · ${days ? `${days} ` : ""}하루 ${settings.itemsPerDay}문항`;
}

/** 미리보기에 쓸 회차 — 고른 범위의 첫 회차, 없으면 목록의 첫 회차 */
export function previewSetFor(
  range: RangeValue,
  sets: readonly CatalogSetSummary[],
): string | null {
  const near = sets.filter(
    (x) => x.grade === range.grade && x.kind === range.kind,
  );
  return (
    (
      near.find((x) => `${x.year}-${x.round}` === range.start) ??
      near[0] ??
      sets[0]
    )?.setId ?? null
  );
}
