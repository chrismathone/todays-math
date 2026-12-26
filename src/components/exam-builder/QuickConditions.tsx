"use client";

import { useState, type ReactNode } from "react";
import {
  formatText,
  matchingStep,
  stepLabels,
  stepLadder,
  QUESTION_FORMATS,
  type AppliedConditions,
} from "./conditionsPlan";
import { MATH_EXAM_TERMS, withParticle } from "./terms";
import s from "./ExamBuilder.module.css";

/** H2의 빠른 입력. 배분과 난이도 사다리는 기존 조건 계산기를 사용한다. */
export default function QuickConditions({
  value,
  total,
  step: chosenStep,
  capacity,
  reasoningHref,
  ladder,
  recentDays,
  disabled,
  sourceControls,
  lesson = MATH_EXAM_TERMS.lesson,
  onChange,
}: {
  value: AppliedConditions;
  /** 지금 구성할 수 — 범위별 수의 합. */
  total: number;
  /** 고른 난이도 단계(없으면 null). 안 주면 칸을 보고 짐작한다. */
  step?: number | null;
  capacity?: { limit: number; distinct: boolean };
  reasoningHref?: string;
  ladder: readonly string[];
  recentDays: number;
  disabled: boolean;
  sourceControls?: ReactNode;
  /** 범위의 마지막 단계를 부르는 이름 */
  lesson?: string;
  /** `step` 은 총 문항이나 난이도를 바꿀 때 온다 — 지금 고른 단계의 번호, 칸을 손으로 고쳤으면 null(«직접»). */
  onChange: (value: AppliedConditions, step?: number | null) => void;
}) {
  const [manual, setManual] = useState(false);
  // 난이도는 실제로 구성할 수에 맞춘다 — 범위에 문항이 모자라면 총 문항보다 적다.
  const count = total || value.total || 0;
  const step =
    chosenStep ?? (count ? matchingStep(value.ladder, count, ladder) : null);
  const labels = stepLabels(ladder);
  /** 칸이 여섯인 수학만 난이도별 칸을 접어 둔다 — 셋뿐인 영어(하 · 중 · 상)는 단추 아래에 바로 보인다. */
  const folds = ladder.length > 3;
  const formatSummary = formatText(value);
  const number = (
    label: string,
    current: number | null,
    change: (next: number | null) => void,
  ) => (
    <label className={s.quickField}>
      {label}
      <input
        type="number"
        min={0}
        max={100}
        step={1}
        inputMode="numeric"
        placeholder="–"
        disabled={disabled}
        value={current ?? ""}
        onChange={(event) =>
          change(
            event.target.value === ""
              ? null
              : Math.max(
                  0,
                  Math.min(100, Math.floor(Number(event.target.value) || 0)),
                ),
          )
        }
      />
    </label>
  );
  return (
    <div className={s.quickConditions}>
      {number("총 문항 수", value.total, (total) =>
        onChange({ ...value, total }, step),
      )}
      <small>비우면 범위별 수의 합으로 구성합니다.</small>
      {capacity && value.total !== null && value.total > total && (
        <div className={s.quickShortage} role="status">
          <strong>
            {value.total}문항 요청 · {total}문항 배정 · {value.total - total}
            문항 부족
          </strong>
          {capacity.limit < value.total ? (
            <p>
              {value.recent ? "최근 출제를 제외한 " : ""}선택 범위의
              {capacity.distinct
                ? ` 문항류는 총 ${capacity.limit}갈래입니다. 한 갈래에서 한 문항씩 고릅니다.`
                : ` 출제 가능 수는 총 ${capacity.limit}문항입니다.`}{" "}
              범위를 추가하거나 총 문항 수를 줄여 주세요.
            </p>
          ) : (
            <p>
              {`${lesson}별 배정 수와 고정한 수를 확인해 주세요. 남는 수는 다른 ${withParticle(lesson, ["으로", "로"])} 자동 배분되지 않습니다.`}
            </p>
          )}
          <p>
            문제은행에 있는 문항만 사용하며 부족한 문항은 자동 생성하지
            않습니다.
          </p>
          {reasoningHref && !disabled && (
            <p>
              <a href={reasoningHref} target="_blank" rel="noopener noreferrer">
                같은 차시의 서술형 추론 문제 보기 (새 창)
              </a>
              <br />새 문제는 검수 후 승인해야 시험지에 쓸 수 있습니다.
            </p>
          )}
        </div>
      )}
      <div className={s.quickPresets} aria-label="총 문항 수 빠른 선택">
        {[25, 50, 75, 100].map((total) => (
          <button
            type="button"
            key={total}
            disabled={disabled}
            aria-pressed={value.total === total}
            onClick={() => onChange({ ...value, total }, step)}
          >
            {total}
          </button>
        ))}
      </div>
      {sourceControls}
      <fieldset className={s.quickLadder} disabled={disabled}>
        <legend>
          난이도{" "}
          <small>
            {step !== null
              ? labels[step]
              : folds || ladder.some((tier) => value.ladder[tier] != null)
                ? "직접"
                : "지정 없음"}
          </small>
        </legend>
        {labels.length > 0 && (
          <div
            className={`${s.quickSteps} ${folds ? "" : s.quickStepsThree}`}
            aria-label="난이도 단계"
          >
            {labels.map((label, index) => (
              <button
                type="button"
                key={label}
                disabled={!count || count > 100}
                aria-pressed={step === index}
                onClick={() =>
                  onChange(
                    { ...value, ladder: stepLadder(index, count, ladder) },
                    index,
                  )
                }
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {folds && (
          <button
            type="button"
            className={s.textButton}
            aria-expanded={manual}
            onClick={() => setManual(!manual)}
          >
            직접 · 난이도별 수 {manual ? "접기" : "펼치기"}
          </button>
        )}
        {(manual || !folds) && (
          <div className={s.quickNumbers}>
            {ladder.map((tier) => (
              <div key={tier}>
                {number(tier, value.ladder[tier], (next) =>
                  onChange(
                    { ...value, ladder: { ...value.ladder, [tier]: next } },
                    null,
                  ),
                )}
              </div>
            ))}
          </div>
        )}
        {!folds && <small>‘–’는 지정 없음 · 0은 내지 않음</small>}
      </fieldset>
      <details className={s.quickDisclosure}>
        <summary>
          형식 · 차례
          <small>{formatSummary}</small>
        </summary>
        <div className={s.quickNumbers}>
          {QUESTION_FORMATS.map((format) => (
            <div key={format}>
              {number(format, value.formats[format], (next) =>
                onChange({
                  ...value,
                  formats: { ...value.formats, [format]: next },
                }),
              )}
            </div>
          ))}
        </div>
        <small>‘–’는 지정 없음 · 0은 내지 않음</small>
        <label className={s.quickCheck}>
          <input
            type="checkbox"
            disabled={disabled}
            checked={value.mcFirst}
            onChange={(event) =>
              onChange({ ...value, mcFirst: event.target.checked })
            }
          />
          객관식을 앞에
        </label>
      </details>
      <label className={s.quickCheck}>
        <input
          type="checkbox"
          disabled={disabled}
          checked={value.recent}
          onChange={(event) =>
            onChange({ ...value, recent: event.target.checked })
          }
        />
        최근 {recentDays}일 출제 빼기
      </label>
    </div>
  );
}
