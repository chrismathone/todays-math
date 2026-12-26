"use client";

/**
 * 지문 과제 — 학생 화면의 문항 부품. 풀이 화면(`ReadingTaskApp`)과 주간 오답(`ReadingWeekly`)이 같이 쓴다.
 * 정답과 해설은 서버가 실어 준 때에만 있다 — 부품은 받은 것만 그린다.
 */
import Link from "next/link";
import { useEffect, useRef } from "react";

import { NoticeBox } from "@/components/notice-box/NoticeBox";
import type {
  EnglishReadingStudentQuestion,
  EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";
import { svgDataUrl } from "@/lib/svgDataUrl";

import { answerRows, CIRCLED, COMPARE_LINE, RESULT_TEXT } from "./labels";
import s from "./reading.module.css";

/** 문항에서 그릴 것 — 번호 · 유형 · 발문 · 보기 */
type Shown = Pick<
  EnglishReadingStudentQuestion,
  "number" | "label" | "kind" | "choices" | "prompt" | "options"
> & { id: string };
type Reviewed = Shown &
  Pick<EnglishReadingStudentQuestion, "answer" | "result" | "review">;

export const RESULT_TONE = {
  correct: "done",
  wrong: "wrong",
  pending: "wait",
} as const;

export const blank = (value: string | null | undefined) =>
  !value || !value.trim();

const CIRCLED_MARK = /([①-⑳])/;

/** 앱 글꼴의 원문자(①~⑳)는 글자보다 작게 그려진다 — 편집 화면과 같은 값으로 키운다 */
function marked(text: string) {
  if (!CIRCLED_MARK.test(text)) return text;
  return text.split(CIRCLED_MARK).map((piece, order) =>
    CIRCLED_MARK.test(piece) ? (
      <span className={s.circled} key={order}>
        {piece}
      </span>
    ) : (
      piece
    ),
  );
}

/** 발문 — 서버가 가른 조각 그대로(밑줄 · 부정어의 굵은 밑줄) */
function Prompt({ parts }: { parts: NonNullable<Shown["prompt"]> }) {
  return (
    <p className={s.prompt}>
      {parts.map((part, order) =>
        part.underline ? (
          <u key={order}>
            {part.strong ? (
              <strong>{marked(part.text)}</strong>
            ) : (
              marked(part.text)
            )}
          </u>
        ) : (
          <span key={order}>{marked(part.text)}</span>
        ),
      )}
    </p>
  );
}

/** 보일 지문 — 은행 지문은 서버가 밑줄을 가른 조각과 도표가, 안내문은 상자에 그릴 줄이 같이 온다 */
export type ShownPassage = Pick<
  EnglishReadingStudentView["sets"][number]["bundles"][number],
  "passage" | "marked" | "figure" | "notice"
>;

type Parts = NonNullable<ShownPassage["marked"]>;
const drawParts = (parts: Parts) =>
  parts.map((part, order) =>
    part.underline ? (
      <u key={order}>{part.text}</u>
    ) : (
      <span key={order}>{marked(part.text)}</span>
    ),
  );
const drawn = (parts: Parts) => (parts.length ? drawParts(parts) : null);

function PassageText({ passage, marked: parts, figure, notice }: ShownPassage) {
  return (
    <>
      {figure ? (
        // eslint-disable-next-line @next/next/no-img-element -- 지문에 딸린 도표(SVG 데이터 주소)다. 최적화 길을 타지 않는다
        <img className={s.figure} src={svgDataUrl(figure)} alt="도표" />
      ) : null}
      {notice ? (
        <div className={s.passageText}>
          <NoticeBox
            lines={notice.lines.map((line) => ({
              ...line,
              name: drawn(line.name),
              text: drawn(line.text),
            }))}
            after={drawn(notice.after)}
          />
        </div>
      ) : (
        <p className={s.passageText}>{parts ? drawParts(parts) : passage}</p>
      )}
    </>
  );
}

/** 지문 카드 — 옆 문항 칸과 높이가 같고, 글은 문항을 내려가는 동안 따라 붙는다 */
export function PassageCard({ shown }: { shown: ShownPassage }) {
  return (
    <section className={s.passage} aria-label="지문">
      <div className={s.passageBody}>
        <h2>지문</h2>
        <PassageText {...shown} />
      </div>
    </section>
  );
}

/** 지문이 없는 묶음의 카드 단 수 — 넓은 화면에서 같은 높이로 나란히 선다. 하나면 카드 안에서 발문과 답을 가른다 */
export const cardColumns = (count: number) =>
  count < 2 ? undefined : count % 3 === 0 ? 3 : 2;

/** 보기 — 시험지 꼴(번호 원 + 글). 글이 없는 문항은 번호만 한 줄로 */
function ChoiceList({
  question,
  value,
  onChange,
  answerKey,
}: {
  question: Shown;
  value: string | null;
  /** 없으면 읽기 전용(결과 · 해설) */
  onChange?: (value: string) => void;
  /** 해설에서 — 정답 번호 */
  answerKey?: string;
}) {
  const texts = Array.from(
    { length: question.choices },
    (_, i) => question.options?.[i] ?? "",
  );
  const pills = texts.every((text) => !text);
  return (
    <div className={pills ? `${s.choices} ${s.pills}` : s.choices}>
      {texts.map((text, i) => {
        const n = String(i + 1);
        const body = (
          <>
            <span className={s.cn} data-number={i + 1} aria-hidden="true" />
            {pills ? null : <span className={s.choiceText}>{text}</span>}
          </>
        );
        return onChange ? (
          <label key={n} className={s.choice}>
            <input
              className="sr-only"
              type="radio"
              name={`reading-${question.id}`}
              checked={value === n}
              onChange={() => onChange(n)}
              aria-label={text ? `${CIRCLED[i]} ${text}` : CIRCLED[i]}
            />
            {body}
          </label>
        ) : (
          <div
            key={n}
            className={s.choice}
            data-mine={value === n ? "true" : undefined}
            data-key={answerKey === n ? "true" : undefined}
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}

const choiceMark = (value: string | null) =>
  value && /^[1-5]$/.test(value) ? CIRCLED[Number(value) - 1]! : null;

/** 낸 답 — 고르는 문항은 번호, 비웠으면 «없음» */
const givenText = (kind: Shown["kind"], answer: string | null) =>
  kind === "choice"
    ? (choiceMark(answer) ?? "없음")
    : blank(answer)
      ? "없음"
      : answer!;

export function QuestionCard({
  question,
  value,
  locked,
  origin,
  onChange,
}: {
  question: Shown;
  value: string;
  /** 답을 더 받지 않는다 — 보이기만 한다 */
  locked: boolean;
  /** 주간 오답 — 원래 자리(과제 · 세트 · 번호) */
  origin?: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset
      className={s.q}
      disabled={locked}
      aria-label={`${question.number}번 ${question.label}`}
    >
      <div className={s.qHead}>
        <span className={s.qNo}>{question.number}</span>
        <span className={s.chip}>{question.label}</span>
      </div>
      {origin ? <p className={s.origin}>{origin}</p> : null}
      {question.prompt ? <Prompt parts={question.prompt} /> : null}
      {question.kind === "choice" ? (
        <ChoiceList
          question={question}
          value={value || null}
          onChange={onChange}
        />
      ) : (
        <textarea
          className={s.answer}
          rows={answerRows(question.label)}
          value={value}
          maxLength={3000}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${question.number}번 답`}
          placeholder="답"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      )}
    </fieldset>
  );
}

/** 결과 · 해설의 문항 — 고칠 수 없다. 정답과 해설은 서버가 실어 준 때에만 */
export function ReviewCard({
  question,
  again,
}: {
  question: Reviewed;
  /**
   * 주간 오답에서 다시 푼 문항 — 원래 자리와 전에 낸 답을 같이 보인다. 기계가 못 가린 답은 선생님을 기다리지 않는다: 모범 답과
   * 스스로 견준다
   */
  again?: { origin: string; previous: string | null };
}) {
  const { review, result } = question;
  const compare = Boolean(again) && result === "pending";
  return (
    <fieldset
      className={s.q}
      aria-label={`${question.number}번 ${question.label}`}
    >
      <div className={s.qHead}>
        <span className={s.qNo}>{question.number}</span>
        <span className={s.chip}>{question.label}</span>
        {result ? (
          <span className={s.chip} data-tone={RESULT_TONE[result]}>
            {compare ? COMPARE_LINE : RESULT_TEXT[result]}
          </span>
        ) : null}
      </div>
      {again ? <p className={s.origin}>{again.origin}</p> : null}
      {question.prompt ? <Prompt parts={question.prompt} /> : null}
      {question.kind === "choice" ? (
        <ChoiceList
          question={question}
          value={question.answer}
          answerKey={review?.answer}
        />
      ) : null}
      <p className={s.answers}>
        <span>내 답 {marked(givenText(question.kind, question.answer))}</span>
        {review ? (
          <span data-tone="key">
            {compare ? "모범 답" : "정답"}{" "}
            {marked(
              question.kind === "choice"
                ? (choiceMark(review.answer) ?? review.answer)
                : review.answer,
            )}
          </span>
        ) : null}
        {again ? (
          <span>
            전에 낸 답 {marked(givenText(question.kind, again.previous))}
          </span>
        ) : null}
      </p>
      {review?.explanation ? (
        <dl className={s.reviewRow}>
          <dt>해설</dt>
          <dd>{review.explanation}</dd>
        </dl>
      ) : null}
    </fieldset>
  );
}

/**
 * 푸는 도중에 나가기 — 나가면 어떻게 되는지 먼저 알린다(원장님 2026-12-24 «막 끄고 나가면 안되니까»). 답이 저장돼야 나가는 길이 열린다.
 */
export function LeaveDialog({
  lines,
  saving,
  listHref,
  onRetry,
  onStay,
  onLeave,
}: {
  lines: readonly string[];
  /** 마지막에 고친 답의 저장 — done 이어야 나갈 수 있다 */
  saving: "done" | "busy" | "failed";
  listHref: string;
  onRetry: () => void;
  onStay: () => void;
  onLeave: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className={s.leave}
      onClose={onStay}
      aria-label="과제에서 나갈까요?"
    >
      <h2>과제에서 나갈까요?</h2>
      <ul className={s.rules}>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {saving === "failed" ? (
        <p className={s.alert} role="alert">
          답을 저장하지 못했습니다. 인터넷 연결을 확인하고 다시 저장해 주세요.
        </p>
      ) : null}
      <div className={s.leaveActions}>
        {saving === "failed" ? (
          <button type="button" className={s.btn} onClick={onRetry}>
            다시 저장
          </button>
        ) : saving === "busy" ? (
          <button type="button" className={s.btn} disabled>
            답 저장 중
          </button>
        ) : (
          <Link
            className={s.btn}
            href={listHref}
            prefetch={false}
            onClick={onLeave}
          >
            나가기
          </Link>
        )}
        <button
          type="button"
          className={`${s.btn} ${s.pri}`}
          autoFocus
          onClick={onStay}
        >
          계속 풀기
        </button>
      </div>
    </dialog>
  );
}

/** 폰 — 문항을 풀다가 지문을 다시 본다(아래에서 올라오는 창) */
export function PassageSheet({
  shown,
  onClose,
}: {
  shown: ShownPassage;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal?.();
  }, []);
  return (
    <dialog ref={ref} className={s.sheet} onClose={onClose} aria-label="지문">
      <div className={s.sheetHead}>
        <h2>지문</h2>
        <button type="button" className={s.btn} onClick={onClose}>
          닫기
        </button>
      </div>
      <PassageText {...shown} />
    </dialog>
  );
}
