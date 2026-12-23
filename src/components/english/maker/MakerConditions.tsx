"use client";

/** 조건 한 칸 — 방식부터 유형까지. 바닥의 [만들기]는 늘 보인다(칸이 길면 위쪽만 굴러간다). */
import WorkProgress from "@/components/unified/WorkProgress";
import {
  ENGLISH_DIFFICULTIES,
  ENGLISH_GENERATED_TYPES,
  ENGLISH_GRADES,
  type EnglishGrade,
} from "@/contracts/english.contract";
import { CLOZE_COUNTS } from "@/lib/english/cloze";

import { FieldRow, Segmented } from "./MakerFields";
import MakerProblems from "./MakerProblems";
import {
  COUNT_OPTIONS,
  METHOD_LABEL,
  WORD_OPTIONS,
  type EnglishMakerState,
} from "./useEnglishMaker";
import s from "./maker.module.css";

const counts = (values: readonly number[]) =>
  values.map((value) => ({
    value,
    label: String(value),
    name: `${value}문항`,
  }));

export default function MakerConditions({
  maker,
}: {
  maker: EnglishMakerState;
}) {
  const { conditions, exam, update } = maker;
  const disabled = maker.busy !== null;
  const ai = maker.method === "api";
  return (
    <section className={s.conditions} aria-label="제작 조건">
      <div className={s.conditionScroll}>
        <FieldRow label="방식">
          <Segmented
            options={(["api", "cloze"] as const).map((value) => ({
              value,
              label: METHOD_LABEL[value],
            }))}
            value={maker.method}
            disabled={disabled}
            onChange={maker.setMethod}
          />
        </FieldRow>
        {ai ? (
          <>
            {maker.mode !== "new" ? (
              <FieldRow label="원문 사용">
                <Segmented
                  options={[
                    { value: "original", label: "원문 유지" },
                    { value: "variation", label: "원문 변형" },
                  ]}
                  value={conditions.use}
                  disabled={disabled}
                  onChange={(use) => update({ use })}
                />
              </FieldRow>
            ) : null}
            <FieldRow label="학년">
              <select
                aria-label="학년"
                className={s.select}
                value={maker.grade}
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
                options={ENGLISH_DIFFICULTIES.map((value) => ({
                  value,
                  label: value,
                }))}
                value={conditions.difficulty}
                disabled={disabled}
                onChange={(difficulty) => update({ difficulty })}
              />
            </FieldRow>
            {maker.mode !== "original" ? (
              <FieldRow label="지문 길이">
                <select
                  aria-label="지문 길이"
                  className={s.select}
                  value={conditions.words}
                  disabled={disabled}
                  onChange={(event) =>
                    update({ words: Number(event.target.value) })
                  }
                >
                  {WORD_OPTIONS.map((words) => (
                    <option key={words} value={words}>
                      약 {words}단어
                    </option>
                  ))}
                </select>
              </FieldRow>
            ) : null}
            <FieldRow label="문항 수">
              <Segmented
                options={counts(COUNT_OPTIONS)}
                value={conditions.count}
                disabled={disabled}
                onChange={(count) => update({ count })}
              />
            </FieldRow>
            <FieldRow label="유형">
              <div className={s.chips}>
                {ENGLISH_GENERATED_TYPES.map((type) => (
                  <label key={type}>
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={conditions.types.includes(type)}
                      onChange={() => maker.toggleType(type)}
                    />
                    <span>{type}</span>
                  </label>
                ))}
              </div>
              {exam?.types.length ? (
                <button
                  type="button"
                  className={s.textButton}
                  disabled={disabled}
                  onClick={maker.loadExamTypes}
                >
                  {exam.title} 출제 설정 불러오기
                </button>
              ) : null}
            </FieldRow>
          </>
        ) : (
          <>
            <FieldRow label="최대 문항">
              <Segmented
                options={counts(CLOZE_COUNTS)}
                value={conditions.clozeCount}
                disabled={disabled}
                onChange={(clozeCount) =>
                  update({
                    clozeCount: clozeCount as (typeof CLOZE_COUNTS)[number],
                  })
                }
              />
            </FieldRow>
            <p className={s.hint}>
              문장마다 긴 단어 하나를 빈칸으로 바꿉니다. AI를 쓰지 않습니다.
            </p>
          </>
        )}
      </div>
      <div className={s.conditionFoot}>
        <MakerProblems maker={maker} />
        <div className={s.makeRow}>
          <button
            type="button"
            className={s.primary}
            disabled={disabled || !maker.hasInput}
            onClick={() => void maker.make()}
          >
            {maker.busy === "make" ? (
              <WorkProgress
                variant="inline"
                label="만드는 중…"
                startedAt={maker.startedAt}
              />
            ) : maker.bundle ? (
              "다시 만들기"
            ) : (
              "만들기"
            )}
          </button>
          {maker.busy === "make" ? (
            <button
              type="button"
              className={s.outline}
              onClick={maker.cancelMake}
            >
              만들기 취소
            </button>
          ) : maker.bundle ? (
            <button
              type="button"
              className={s.outline}
              disabled={disabled}
              onClick={() => maker.setComposing(false)}
            >
              결과 보기
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
