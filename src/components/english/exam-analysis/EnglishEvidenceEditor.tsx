"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import w from "@/components/unified/Workroom.module.css";
import {
  CHOICE_FORM_LABELS,
  OPTION_LANGUAGE_LABELS,
  readEnglishQuestionAnalysis,
  SOURCE_LABELS,
  SUBTYPE_LABELS,
  THINKING_LABELS,
  TRANSFORMATION_LABELS,
  VERIFICATION_LABELS,
  type EnglishQuestionAnalysis,
} from "@/lib/exam-analysis/english/question-evidence";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import e from "./EnglishEvidence.module.css";

/**
 * 문항 근거 확인 · 수정 — mathlab `EnglishEvidenceEditor.tsx`(H1: 칸 차례 · 문구는 mathlab, 틀은 오늘의수학 칸 · 단추).
 * 바뀐 것: 출처(갈래 · 자료명 · 위치)를 고치면 확인 상태를 «교사 확인»으로 바꿔 둔다(서버도 같은 규칙 — `englishQuestionReview`) ·
 * 알림 띠 대신 칸 안 한 줄 · 저장은 부모가 한다(`onSave` — 영어 교정 API).
 */

const asText = (v: string) => v || null;
const cleanList = (values: string[]) =>
  values.map((s) => s.trim()).filter(Boolean);

export function EnglishEvidenceEditor({
  question,
  onCancel,
  onSave,
}: {
  question: AnalyzedQuestion;
  onCancel: () => void;
  onSave: (value: EnglishQuestionAnalysis) => Promise<void>;
}) {
  const [draft, setDraft] = useState(() =>
    readEnglishQuestionAnalysis(question.english_analysis),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const update = <K extends keyof EnglishQuestionAnalysis>(
    key: K,
    value: EnglishQuestionAnalysis[K],
  ) => setDraft((prev) => ({ ...prev, [key]: value }));
  // 출처의 사실(갈래 · 자료명 · 위치)을 고치면 선생님이 확인한 것이다
  const sourceFact = <K extends "kind" | "title" | "location">(
    key: K,
    value: EnglishQuestionAnalysis["source"][K],
  ) =>
    setDraft((prev) => ({
      ...prev,
      source: {
        ...prev.source,
        [key]: value,
        verification:
          prev.source.verification === "printed"
            ? "printed"
            : "teacher_verified",
      },
    }));
  const source = <K extends "evidence" | "verification">(
    key: K,
    value: EnglishQuestionAnalysis["source"][K],
  ) =>
    setDraft((prev) => ({ ...prev, source: { ...prev.source, [key]: value } }));

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSave({
        ...draft,
        skills: cleanList(draft.skills),
        writing_conditions: cleanList(draft.writing_conditions),
        achievement_standards: cleanList(draft.achievement_standards),
        subquestions: draft.subquestions.map((p) => ({
          ...p,
          conditions: cleanList(p.conditions),
        })),
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "문항 기록 저장에 실패했습니다",
      );
    } finally {
      setBusy(false);
    }
  }

  const part = (
    i: number,
    patch: Partial<EnglishQuestionAnalysis["subquestions"][number]>,
  ) =>
    update(
      "subquestions",
      draft.subquestions.map((p, idx) => (idx === i ? { ...p, ...patch } : p)),
    );
  const obs = draft.observation;

  return (
    <form
      onSubmit={save}
      className={e.editor}
      aria-label={`${question.question_number}번 문항 근거 수정`}
    >
      <div>
        <h4 className={e.editorTitle}>
          {question.question_number}번 문항 확인·수정
        </h4>
        <p className={e.muted}>
          시험지·원문·채점표에서 확인한 내용을 기록하세요. 여러 조건은 한 줄에
          하나씩 입력합니다.
        </p>
      </div>
      <fieldset disabled={busy} className={e.fieldset}>
        <div className={e.grid}>
          <Select
            label="주 출처"
            value={draft.source.kind}
            labels={SOURCE_LABELS}
            onChange={(v) => sourceFact("kind", v ?? "unknown")}
          />
          <Text
            label="교재·자료명"
            value={draft.source.title}
            onChange={(v) => sourceFact("title", v)}
            maxLength={200}
          />
          <Text
            label="단원·회차·쪽"
            value={draft.source.location}
            onChange={(v) => sourceFact("location", v)}
            maxLength={200}
          />
          <Select
            label="출처 확인 상태"
            value={draft.source.verification}
            labels={VERIFICATION_LABELS}
            onChange={(v) => source("verification", v ?? "unverified")}
          />
          <Text
            label="출처 확인 근거"
            value={draft.source.evidence}
            onChange={(v) => source("evidence", v)}
          />
          <Text
            label="동일 지문 식별자"
            value={draft.passage_id}
            onChange={(v) => update("passage_id", v)}
            maxLength={80}
            hint="같은 지문을 쓰는 문항에 같은 이름을 입력"
          />
          <Select
            label="원문 관계"
            value={draft.transformation}
            labels={TRANSFORMATION_LABELS}
            onChange={(v) => update("transformation", v ?? "unknown")}
          />
          <Text
            label="원문 대조 근거"
            value={draft.transformation_evidence}
            onChange={(v) => update("transformation_evidence", v)}
          />
          <Select
            label="세부 유형"
            value={draft.subtype}
            labels={SUBTYPE_LABELS}
            onChange={(v) => update("subtype", v)}
            nullable
          />
          <Select
            label="객관식 고르는 꼴"
            value={draft.choice_form}
            labels={CHOICE_FORM_LABELS}
            onChange={(v) => update("choice_form", v)}
            nullable
          />
          <Select
            label="선지 언어"
            value={draft.option_language}
            labels={OPTION_LANGUAGE_LABELS}
            onChange={(v) => update("option_language", v)}
            nullable
          />
          <Select
            label="요구 사고"
            value={draft.thinking}
            labels={THINKING_LABELS}
            onChange={(v) => update("thinking", v)}
            nullable
          />
          <Lines
            label="확인할 지식·기술"
            value={draft.skills}
            onChange={(v) => update("skills", v)}
          />
          <Text
            label="오답 유도 지점"
            value={draft.distractors}
            onChange={(v) => update("distractors", v)}
            multiline
          />
        </div>
        <div className={e.grid}>
          <Lines
            label="서술형 조건"
            value={draft.writing_conditions}
            onChange={(v) => update("writing_conditions", v)}
          />
          <Text
            label="정답 인정 범위"
            value={draft.accepted_answers}
            onChange={(v) => update("accepted_answers", v)}
            multiline
          />
          <Text
            label="부분점수·감점 기준"
            value={draft.scoring_criteria}
            onChange={(v) => update("scoring_criteria", v)}
            multiline
          />
          <Text
            label="채점 기준 출처"
            value={draft.scoring_source}
            onChange={(v) => update("scoring_source", v)}
            hint="채점표 이름·페이지 또는 학교 안내 문구"
          />
          <Lines
            label="성취기준 코드·내용"
            value={draft.achievement_standards}
            onChange={(v) => update("achievement_standards", v)}
          />
          <Text
            label="성취기준 출처"
            value={draft.standards_source}
            onChange={(v) => update("standards_source", v)}
            hint="교육과정 버전·과목·학교 평가계획"
          />
          <Text
            label="다음 학습 과제"
            value={draft.next_practice}
            onChange={(v) => update("next_practice", v)}
            multiline
          />
        </div>
        <div className={e.block}>
          <h5 className={e.blockTitle}>소문항별 배점·조건</h5>
          <p className={e.muted}>
            소문항 배점은 위 문항 배점에 포함됩니다. 모두 입력하면 합계가 문항
            배점과 일치해야 합니다.
          </p>
          {draft.subquestions.map((p, i) => (
            <div key={i} className={e.partRow}>
              <Text
                label="소문항 번호"
                value={p.label}
                maxLength={30}
                onChange={(v) => part(i, { label: v || "" })}
              />
              <Field label="배점">
                <input
                  aria-label={`소문항 ${i + 1} 배점`}
                  className={e.control}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={p.points ?? ""}
                  onChange={(ev) =>
                    part(i, {
                      points:
                        ev.target.value === "" ? null : Number(ev.target.value),
                    })
                  }
                />
              </Field>
              <Lines
                label="조건"
                value={p.conditions}
                onChange={(v) => part(i, { conditions: v })}
              />
              <Text
                label="채점 기준"
                value={p.scoring_criteria}
                onChange={(v) => part(i, { scoring_criteria: v })}
              />
              <button
                type="button"
                className={e.smallButton}
                onClick={() =>
                  update(
                    "subquestions",
                    draft.subquestions.filter((_, idx) => idx !== i),
                  )
                }
              >
                삭제
              </button>
            </div>
          ))}
          <button
            type="button"
            className={e.smallButton}
            disabled={draft.subquestions.length >= 20}
            onClick={() =>
              update("subquestions", [
                ...draft.subquestions,
                {
                  label: `(${draft.subquestions.length + 1})`,
                  points: null,
                  conditions: [],
                  scoring_criteria: null,
                },
              ])
            }
          >
            소문항 추가
          </button>
        </div>
        <div className={e.block}>
          <label className={e.check}>
            <input
              type="checkbox"
              checked={!!obs}
              onChange={(ev) =>
                update(
                  "observation",
                  ev.target.checked
                    ? {
                        respondents: 1,
                        incorrect: 0,
                        group: "",
                        source: "",
                        observed_at: null,
                      }
                    : null,
                )
              }
            />
            실제 응답 통계 기록
          </label>
          <p className={e.muted}>
            응답 집단과 출처를 함께 기록합니다. 외부 응시자의 오답률을 이 학교
            학생의 오답률로 사용하지 마세요.
          </p>
          {obs && (
            <div className={e.grid}>
              <Field label="응답 인원">
                <input
                  aria-label="응답 인원"
                  className={e.control}
                  type="number"
                  min="1"
                  max="100000"
                  required
                  value={obs.respondents}
                  onChange={(ev) =>
                    update("observation", {
                      ...obs,
                      respondents: Number(ev.target.value),
                    })
                  }
                />
              </Field>
              <Field label="오답 인원">
                <input
                  aria-label="오답 인원"
                  className={e.control}
                  type="number"
                  min="0"
                  max={obs.respondents}
                  required
                  value={obs.incorrect}
                  onChange={(ev) =>
                    update("observation", {
                      ...obs,
                      incorrect: Number(ev.target.value),
                    })
                  }
                />
              </Field>
              <Text
                label="응답 집단"
                value={obs.group}
                maxLength={120}
                onChange={(v) =>
                  update("observation", { ...obs, group: v || "" })
                }
              />
              <Text
                label="응답 자료 출처"
                value={obs.source}
                onChange={(v) =>
                  update("observation", { ...obs, source: v || "" })
                }
              />
              <Field label="응답 기준일">
                <input
                  aria-label="응답 기준일"
                  className={e.control}
                  type="date"
                  value={obs.observed_at ?? ""}
                  onChange={(ev) =>
                    update("observation", {
                      ...obs,
                      observed_at: asText(ev.target.value),
                    })
                  }
                />
              </Field>
            </div>
          )}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className={e.error}>
          {error}
        </p>
      )}
      <div className={e.actions}>
        <button type="submit" className={w.primaryButton} disabled={busy}>
          {busy ? "저장하는 중" : "저장"}
        </button>
        <button
          type="button"
          className={w.outlineButton}
          onClick={onCancel}
          disabled={busy}
        >
          취소
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className={e.field}>
      <span className={e.label}>{label}</span>
      {children}
      {hint && <span className={e.hint}>{hint}</span>}
    </label>
  );
}
function Text({
  label,
  value,
  onChange,
  multiline = false,
  maxLength = 500,
  hint,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  multiline?: boolean;
  maxLength?: number;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {multiline ? (
        <textarea
          aria-label={label}
          className={e.control}
          rows={2}
          value={value ?? ""}
          maxLength={maxLength}
          onChange={(ev) => onChange(asText(ev.target.value))}
        />
      ) : (
        <input
          aria-label={label}
          className={e.control}
          value={value ?? ""}
          maxLength={maxLength}
          onChange={(ev) => onChange(asText(ev.target.value))}
        />
      )}
    </Field>
  );
}
function Lines({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  // 입력 중 공백 · 마지막 줄바꿈을 유지하고 저장할 때만 빈 줄을 지운다(mathlab 그대로)
  return (
    <Field label={label}>
      <textarea
        aria-label={label}
        className={e.control}
        rows={2}
        maxLength={2400}
        value={value.join("\n")}
        onChange={(ev) => onChange(ev.target.value.split("\n"))}
      />
    </Field>
  );
}
function Select<T extends string>({
  label,
  value,
  labels,
  onChange,
  nullable = false,
}: {
  label: string;
  value: T | null;
  labels: Record<T, string>;
  onChange: (value: T | null) => void;
  nullable?: boolean;
}) {
  return (
    <Field label={label}>
      <select
        aria-label={label}
        className={e.control}
        value={value ?? ""}
        onChange={(ev) => onChange((ev.target.value || null) as T | null)}
      >
        {nullable && <option value="">미확인</option>}
        {(Object.entries(labels) as [T, string][]).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}
