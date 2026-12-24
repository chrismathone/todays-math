"use client";

/**
 * 과제 내기의 규칙 묶음 — 값은 계약의 응시 규칙(`EnglishReadingRules`) 그대로다. «틀린 문항만 다시» · «해설을 본 뒤 재응시»와
 * «문항 순서 섞기»는 고른 값을 그대로 두고 보내는 값만 끈다(`effectiveRules`) — 공개 시점이나 답만 넣기를 되돌리면 고른 것이
 * 되살아난다.
 */
import type { EnglishReadingRules } from "@/contracts/englishReading.contract";

import {
  Field,
  Seg,
  Stepper,
  Switch,
} from "../listening/practice-teacher/parts";
import s from "@/components/check-sheet/checkSheet.module.css";
import { RELEASE_OPTIONS } from "./model";
import t from "./readingTask.module.css";

/** 계약이 거절하는 조합을 걷어 낸 보낼 규칙. `bank` — 은행 문항이 들었다(종이가 없어 답만 넣을 수 없다) */
export const effectiveRules = (
  rules: EnglishReadingRules,
  bank = false,
): EnglishReadingRules => {
  const answerOnly = rules.answerOnly && !bank;
  return {
    ...rules,
    answerOnly,
    retryWrongOnly: rules.retryWrongOnly && rules.release === "afterSubmit",
    reviewBeforeRetry:
      rules.reviewBeforeRetry && rules.release === "afterSubmit",
    shuffle: rules.shuffle && !answerOnly,
  };
};

const ON_OFF = [
  ["on", "있음"],
  ["off", "없음"],
] as const;

export function RulesFields({
  rules,
  noDue,
  bank,
  onChange,
}: {
  rules: EnglishReadingRules;
  /** 마감이 없다 — «마감 뒤» 공개는 열리지 않는다 */
  noDue: boolean;
  /** 은행 문항이 들었다 — «답만 넣기»는 열리지 않는다 */
  bank: boolean;
  onChange: (rules: EnglishReadingRules) => void;
}) {
  const set = (patch: Partial<EnglishReadingRules>) =>
    onChange({ ...rules, ...patch });
  const afterSubmit = rules.release === "afterSubmit";
  const answerOnly = rules.answerOnly && !bank;
  return (
    <div className={`${s.g2} ${t.fields}`}>
      <Field label="목표 점수">
        <span className={s.row}>
          <Seg
            label="목표 점수"
            value={rules.passMark === null ? "off" : "on"}
            options={ON_OFF}
            onChange={(on) => set({ passMark: on === "on" ? 70 : null })}
          />
          {rules.passMark === null ? null : (
            <Stepper
              label="목표 점수(점)"
              value={rules.passMark}
              unit="점"
              min={5}
              max={100}
              step={5}
              onChange={(passMark) => set({ passMark })}
            />
          )}
        </span>
        <p className={s.pathRule}>
          {rules.passMark === null
            ? "틀린 문항이 남은 동안 다시 풀 수 있습니다."
            : "목표에 못 미치면 다시 풀 수 있습니다."}
        </p>
      </Field>
      <Field label="응시 횟수">
        <span className={s.row}>
          <Stepper
            label="응시 횟수"
            value={rules.maxAttempts}
            unit="번"
            min={1}
            max={10}
            onChange={(maxAttempts) => set({ maxAttempts })}
          />
        </span>
        <p className={s.pathRule}>다 쓴 학생에게는 나중에 더 열 수 있습니다.</p>
      </Field>
      <Field label="정답 공개" span>
        <Seg
          label="정답 공개"
          value={rules.release}
          options={RELEASE_OPTIONS}
          onChange={(release) => set({ release })}
        />
        {rules.release === "afterDue" && noDue ? (
          <p className={s.pathRule} role="note">
            마감이 없으면 정답이 열리지 않습니다. 마감을 정하거나 다른 때를
            고르세요.
          </p>
        ) : null}
      </Field>
      <Field label="다시 풀 때" span>
        <Switch
          checked={rules.retryWrongOnly && afterSubmit}
          disabled={!afterSubmit}
          onChange={(retryWrongOnly) => set({ retryWrongOnly })}
          title="틀린 문항만 다시"
          detail="끄면 모든 문항을 다시 냅니다"
        />
        {afterSubmit ? null : (
          <p className={s.pathRule} role="note">
            정답을 나중에 여는 과제는 모든 문항을 다시 냅니다. 틀린 문항만 내면
            정오가 먼저 드러납니다.
          </p>
        )}
        <Switch
          checked={rules.reviewBeforeRetry && afterSubmit}
          disabled={!afterSubmit}
          onChange={(reviewBeforeRetry) => set({ reviewBeforeRetry })}
          title="해설을 본 뒤 재응시"
        />
        {afterSubmit ? null : (
          <p className={s.pathRule} role="note">
            해설을 본 뒤 재응시는 정답을 «제출 직후»에 열 때만 쓸 수 있습니다.
          </p>
        )}
      </Field>
      <Field label="제한 시간">
        <span className={s.row}>
          <Seg
            label="제한 시간"
            value={rules.timeLimitMinutes === null ? "off" : "on"}
            options={ON_OFF}
            onChange={(on) =>
              set({ timeLimitMinutes: on === "on" ? 20 : null })
            }
          />
          {rules.timeLimitMinutes === null ? null : (
            <Stepper
              label="제한 시간(분)"
              value={rules.timeLimitMinutes}
              unit="분"
              min={5}
              max={180}
              step={5}
              onChange={(timeLimitMinutes) => set({ timeLimitMinutes })}
            />
          )}
        </span>
      </Field>
      <Field label="푸는 방법">
        <Switch
          checked={answerOnly}
          disabled={bank}
          onChange={(answerOnly) => set({ answerOnly })}
          title="종이로 풀고 답만 넣기"
          detail="화면에 지문과 발문을 보이지 않습니다"
        />
        {bank ? (
          <p className={s.pathRule} role="note">
            은행 문항이 든 과제는 화면에서 풉니다. 종이로 풀고 답만 넣을 수
            없습니다.
          </p>
        ) : null}
        <Switch
          checked={rules.shuffle && !answerOnly}
          disabled={answerOnly}
          onChange={(shuffle) => set({ shuffle })}
          title="문항 순서 섞기"
          detail="묶음 안에서만 섞습니다"
        />
        {answerOnly ? (
          <p className={s.pathRule} role="note">
            종이로 풀고 답만 넣는 과제는 종이의 문항 차례를 따르므로 섞을 수
            없습니다.
          </p>
        ) : null}
      </Field>
    </div>
  );
}
