"use client";

/** 듣기 «AI로 만들기»의 만들기 전 — 주제나 상황 | 조건. 짜임은 지문과 같다(Hi-fi H3) */
import { useId, type ReactNode } from "react";

import WorkProgress from "@/components/unified/WorkProgress";
import {
  ENGLISH_GRADES,
  type EnglishGrade,
} from "@/contracts/english.contract";
import {
  LISTENING_DIFFICULTIES,
  LISTENING_DIFFICULTY_LABELS,
  listeningGenerateTypeSchema,
} from "@/contracts/englishListeningGenerate.contract";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";

import { FieldRow, Segmented } from "./MakerFields";
import { IssueList } from "./MakerProblems";
import {
  LISTENING_COUNT_OPTIONS,
  type ListeningGenerateState,
} from "./useListeningGenerate";
import s from "./maker.module.css";

export default function ListeningCompose({
  state,
  methods,
  locked,
  onMake,
  onResult,
}: {
  state: ListeningGenerateState;
  /** 방식 고르기 */
  methods: ReactNode;
  /** 앞 초안을 저장하거나 음성을 만드는 중 */
  locked: boolean;
  onMake: () => void;
  /** 이미 만든 초안이 있으면 그리로 돌아간다 */
  onResult?: () => void;
}) {
  const uid = useId();
  const { conditions, update, failure, busy } = state;
  const disabled = busy || locked;
  return (
    <div className={s.compose}>
      <section className={s.source} aria-label="들려줄 내용">
        <div className={s.sourceHead}>
          <label className={s.sourceTitle} htmlFor={uid}>
            주제나 상황
          </label>
          <span className={s.meta}>비워도 됩니다</span>
        </div>
        <textarea
          id={uid}
          className={s.sourceText}
          maxLength={200}
          disabled={disabled}
          value={conditions.topic}
          placeholder="들려줄 대화의 주제나 상황을 적으세요. 비우면 학년에 맞는 일상 소재로 만듭니다."
          onChange={(event) => update({ topic: event.target.value })}
        />
      </section>
      <section className={s.conditions} aria-label="제작 조건">
        <div className={s.conditionScroll}>
          <FieldRow label="방식">{methods}</FieldRow>
          <FieldRow label="학년">
            <select
              aria-label="학년"
              className={s.select}
              value={conditions.grade}
              disabled={disabled}
              onChange={(event) =>
                update({ grade: event.target.value as EnglishGrade })
              }
            >
              {ENGLISH_GRADES.map((grade) => (
                <option key={grade}>{grade}</option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label="난이도">
            <Segmented
              options={LISTENING_DIFFICULTIES.map((value) => ({
                value,
                label: LISTENING_DIFFICULTY_LABELS[value],
              }))}
              value={conditions.difficulty}
              disabled={disabled}
              onChange={(difficulty) => update({ difficulty })}
            />
          </FieldRow>
          <FieldRow label="문항 수">
            <Segmented
              options={LISTENING_COUNT_OPTIONS.map((value) => ({
                value: value as number,
                label: String(value),
                name: `${value}문항`,
              }))}
              value={conditions.count}
              disabled={disabled}
              onChange={(count) => update({ count })}
            />
          </FieldRow>
          <FieldRow label="유형">
            <div className={s.chips}>
              {listeningGenerateTypeSchema.options.map((type) => (
                <label key={type}>
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={conditions.types.includes(type)}
                    onChange={() => state.toggleType(type)}
                  />
                  <span>{LISTENING_QUESTION_TYPE_LABELS[type]}</span>
                </label>
              ))}
            </div>
          </FieldRow>
        </div>
        <div className={s.conditionFoot}>
          {failure ? (
            <div role="alert" className={s.alert}>
              <p>{failure.message}</p>
              {failure.issues.length ? (
                <IssueList issues={failure.issues} />
              ) : null}
            </div>
          ) : null}
          {busy ? <p className={s.hint}>보통 1분 안에 끝납니다.</p> : null}
          <div className={s.makeRow}>
            <button
              type="button"
              className={s.primary}
              disabled={disabled}
              onClick={onMake}
            >
              {busy ? (
                <WorkProgress
                  variant="inline"
                  label="만드는 중…"
                  startedAt={state.startedAt}
                />
              ) : onResult ? (
                "다시 만들기"
              ) : (
                "만들기"
              )}
            </button>
            {busy ? (
              <button
                type="button"
                className={s.outline}
                onClick={state.cancel}
              >
                만들기 취소
              </button>
            ) : onResult ? (
              <button
                type="button"
                className={s.outline}
                disabled={disabled}
                onClick={onResult}
              >
                결과 보기
              </button>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
