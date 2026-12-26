/**
 * «학교별 내신 대비» — 수학과 영어가 같이 쓰는 화면 틀(원장님 2026-12-26 «학교별 내신대비도 수학/영어 같이 깔맞춤시켜»).
 * 고르기 띠(학교 · 시험) → 범위(수학 «연습할 범위» · 영어 «시험 자료») → 만든 문제, 오른쪽에 «이번 시험 준비» 세 걸음과 «출제 설정».
 * 과목마다 다른 것은 안에 넣는 내용뿐이다 — 구역의 차례 · 이름 자리 · 모양은 여기 한 벌만 둔다.
 * 문서의 차례는 고르기 → 범위 → 준비 · 설정 → 문제다. 폰에서는 이 차례로 서고, 넓은 화면에서만 준비 · 설정이 오른쪽으로 간다.
 * 🔴 D-30 — 구역 · 줄에는 손가락 커서가 없다. 누르는 것은 단추 · 링크 · 고르기 칸뿐이다.
 */
import type { MouseEvent, ReactNode, Ref } from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import w from "@/components/unified/Workroom.module.css";

import s from "./ExamPrep.module.css";

/** 옆 메뉴 · 화면 제목 · 감사 기록이 같은 이름을 쓴다 */
export const EXAM_PREP_LABEL = "학교별 내신 대비";

export default function ExamPrep({
  title = EXAM_PREP_LABEL,
  description,
  action,
  picker,
  scope,
  side,
  children,
}: {
  title?: string;
  description: string;
  /** 머리 오른쪽 단추 */
  action?: ReactNode;
  picker: ReactNode;
  /** 무엇으로 대비하나 — 수학은 연습할 범위, 영어는 시험 자료 */
  scope: ReactNode;
  /** «이번 시험 준비» 와 «출제 설정» */
  side: ReactNode;
  /** 만든 문제 */
  children: ReactNode;
}) {
  return (
    <>
      <WorkspacePageHeader title={title} description={description}>
        {action}
      </WorkspacePageHeader>
      <div className={s.layout}>
        <div className={s.pickerSlot}>{picker}</div>
        <div className={s.scopeSlot}>{scope}</div>
        <div className={s.sideSlot}>{side}</div>
        <div className={s.workSlot}>{children}</div>
      </div>
    </>
  );
}

/** 맨 위 띠 — 어느 학교의 어느 시험인가 */
export function PrepPicker({
  inert,
  children,
}: {
  inert?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={s.picker}
      aria-label="학교와 시험 선택"
      inert={inert || undefined}
    >
      {children}
    </section>
  );
}

/** 띠 · 설정 안의 칸 하나. `fit` 은 안의 단추만큼, 아니면 고르기 칸의 폭으로 선다. */
export function PrepField({
  label,
  fit,
  children,
}: {
  label: ReactNode;
  fit?: boolean;
  children: ReactNode;
}) {
  const Tag = fit ? "div" : "label";
  return (
    <Tag className={s.field} data-fit={fit || undefined}>
      <span className={s.label}>{label}</span>
      {children}
    </Tag>
  );
}

/** 몇 개 안 되는 것 가운데 하나 고르기 */
export function PrepChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className={s.chips} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={s.chip}
          aria-pressed={option.id === value}
          onClick={() => {
            if (option.id !== value) onChange(option.id);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** 학교가 셋을 넘으면 단추 대신 목록으로 고른다 */
const SCHOOL_CHIPS_MAX = 3;

/** 학교를 고르면 그 학교의 첫 시험으로, 시험은 그 학교 안에서만 */
export function SchoolExamFields({
  exams,
  examId,
  onSelect,
}: {
  exams: readonly { id: string; school: string; label: string }[];
  examId: string;
  onSelect: (id: string) => void;
}) {
  const school = exams.find((item) => item.id === examId)?.school ?? "";
  const schools = [...new Set(exams.map((item) => item.school))];
  const pick = (name: string) => {
    const first = exams.find((item) => item.school === name);
    if (first) onSelect(first.id);
  };
  return (
    <>
      {schools.length > SCHOOL_CHIPS_MAX ? (
        <PrepField label="학교">
          <select
            aria-label="학교 고르기"
            value={school}
            onChange={(event) => pick(event.target.value)}
          >
            {schools.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </PrepField>
      ) : (
        <PrepField label="학교" fit>
          <PrepChips
            label="학교"
            options={schools.map((name) => ({ id: name, label: name }))}
            value={school}
            onChange={pick}
          />
        </PrepField>
      )}
      <PrepField label="시험">
        <select
          aria-label="시험 고르기"
          value={examId}
          onChange={(event) => onSelect(event.target.value)}
        >
          {exams
            .filter((item) => item.school === school)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
        </select>
      </PrepField>
    </>
  );
}

/** 구역 하나 — 제목 · 수 · 오른쪽 단추 · 한 줄 설명 */
export function PrepPanel({
  title,
  label = title,
  count,
  action,
  description,
  busy,
  inert,
  ref,
  children,
}: {
  title: string;
  /** 구역 이름이 제목과 다를 때 */
  label?: string;
  count?: number;
  action?: ReactNode;
  description?: ReactNode;
  busy?: boolean;
  inert?: boolean;
  /** 준비 단계에서 이 구역으로 옮겨 갈 때 */
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
}) {
  return (
    <section
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      className={s.panel}
      aria-label={label}
      aria-busy={busy}
      inert={inert || undefined}
    >
      <div className={s.sectionHead}>
        <h2 className={s.sectionTitle}>
          {title}
          {count !== undefined && (
            <>
              {" "}
              <span className={s.num}>{count}</span>
            </>
          )}
        </h2>
        {action}
      </div>
      {description && <p className={s.desc}>{description}</p>}
      {children}
    </section>
  );
}

export type PrepStep = {
  label: string;
  meta: string;
  enabled?: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
};

/** «이번 시험 준비» — 두 과목 모두 세 걸음: 범위(자료) → 문제 → 검토 및 인쇄 */
export function PrepSteps({
  description,
  steps,
}: {
  description: string;
  steps: readonly PrepStep[];
}) {
  return (
    <PrepPanel
      title="이번 시험 준비"
      label="이번 시험 준비 현황"
      description={description}
    >
      <ul className={s.summary} aria-label="이번 시험 준비">
        {steps.map((step) => (
          <li key={step.label}>
            <button
              type="button"
              className={s.summaryLink}
              onClick={step.onClick}
              disabled={step.enabled === false}
            >
              <span>{step.label}</span>
              <small>{step.meta}</small>
              <Icon name="chevron" size={14} />
            </button>
          </li>
        ))}
      </ul>
    </PrepPanel>
  );
}

/** «출제 설정» 의 바닥 줄 — 대상 학년과 단추 하나 */
export function PrepSettingsFoot({
  grade,
  children,
}: {
  grade: string;
  children: ReactNode;
}) {
  return (
    <div className={s.settingsFoot}>
      <span>
        대상 학년 <b>{grade}</b>
      </span>
      {children}
    </div>
  );
}

export function PrepEmpty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={s.empty}>
      <p>{title}</p>
      {children && <span>{children}</span>}
    </div>
  );
}

export function PrepLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className={s.loadError}>
      <span>{message}</span>
      <button type="button" className={w.outlineButton} onClick={onRetry}>
        다시 시도
      </button>
    </div>
  );
}
