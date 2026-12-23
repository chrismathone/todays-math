"use client";

/** 저장 전 초안 — 원문과 문항을 나란히. 교사 수정은 문항만 바꾸고 원문은 그대로 둔다. */
import type { EnglishQuestion } from "@/contracts/english.contract";
import { ENGLISH_OPEN_TYPES } from "@/contracts/english.contract";
import { ENGLISH_CHOICE_MARKS } from "@/lib/english/options";
import type { EnglishDraftVerdict } from "@/lib/english/validate";

import AutoGrowTextarea from "../AutoGrowTextarea";
import EnglishQuestionView from "../EnglishQuestionView";
import { IssueList } from "./MakerProblems";
import type { EnglishMakerState, MakerBundle } from "./useEnglishMaker";
import s from "./maker.module.css";

function EditField({
  label,
  value,
  rows = 1,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  rows?: number;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className={s.editField}>
      <span>{label.replace(/^\d+번 /, "")}</span>
      <AutoGrowTextarea
        aria-label={label}
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function choiceAnswer(question: EnglishQuestion) {
  if (ENGLISH_OPEN_TYPES.includes(question.type)) return null;
  return ENGLISH_CHOICE_MARKS[Number(question.answer) - 1] ?? question.answer;
}

export default function MakerResult({
  maker,
  bundle,
  verdict,
  editing,
}: {
  maker: EnglishMakerState;
  bundle: MakerBundle;
  verdict: EnglishDraftVerdict;
  editing: boolean;
}) {
  const { draft, meta } = bundle;
  const disabled = maker.locked;
  const change = (index: number, patch: Partial<EnglishQuestion>) =>
    maker.editDraft({
      ...draft,
      questions: draft.questions.map((question, i) =>
        i === index ? { ...question, ...patch } : question,
      ),
    });
  return (
    <section className={s.result} aria-label="제작 결과">
      <div className={s.resultSource}>
        <div className={s.resultSourceHead}>
          <h2>원문</h2>
          <span className={s.meta}>
            {draft.passage.trim().split(/\s+/).length}단어
          </span>
          <span className={s.badge}>저장 전 초안</span>
          <span className={s.badge} data-tone={verdict.ok ? "done" : "danger"}>
            {verdict.ok
              ? "형식 검사 통과"
              : `형식 확인 ${verdict.issues.length}건`}
          </span>
        </div>
        {editing ? (
          <EditField
            label="초안 제목"
            value={draft.title}
            disabled={disabled}
            onChange={(title) => maker.editDraft({ ...draft, title })}
          />
        ) : null}
        <p className={s.passage}>{draft.passage}</p>
        {meta.sourcePassage ? (
          <details className={s.original}>
            <summary>변형 전 원문</summary>
            <p className={s.passage}>{meta.sourcePassage}</p>
          </details>
        ) : null}
      </div>
      <div className={s.resultQuestions}>
        {!verdict.ok ? (
          <div role="alert" className={s.alert}>
            <IssueList issues={verdict.issues} />
          </div>
        ) : null}
        <div className={s.questionGrid} data-editing={editing || undefined}>
          {draft.questions.map((question, index) => {
            const n = index + 1;
            const answer = choiceAnswer(question);
            const field = (
              label: string,
              value: string,
              onChange: (value: string) => void,
              rows?: number,
            ) => (
              <EditField
                key={label}
                label={`${n}번 ${label}`}
                value={value}
                rows={rows}
                disabled={disabled}
                onChange={onChange}
              />
            );
            return (
              <article key={index} aria-label={`${n}번 문항`}>
                <header>
                  <strong>{n}번</strong>
                  <span>{question.type}</span>
                  {answer && !editing ? (
                    <span className={s.answer}>
                      정답 <b>{answer}</b>
                    </span>
                  ) : null}
                </header>
                {editing ? (
                  <div className={s.editFields}>
                    {field(
                      "발문",
                      question.prompt,
                      (prompt) => change(index, { prompt }),
                      2,
                    )}
                    {question.options.map((option, at) =>
                      field(`보기 ${at + 1}`, option, (value) =>
                        change(index, {
                          options: question.options.map((item, i) =>
                            i === at ? value : item,
                          ),
                        }),
                      ),
                    )}
                    {field("정답", question.answer, (value) =>
                      change(index, { answer: value }),
                    )}
                    {field(
                      "해설",
                      question.explanation,
                      (explanation) => change(index, { explanation }),
                      2,
                    )}
                    {field(
                      "근거",
                      question.evidence,
                      (evidence) => change(index, { evidence }),
                      2,
                    )}
                  </div>
                ) : (
                  <EnglishQuestionView
                    question={question}
                    number={n}
                    hideAnswer={Boolean(answer)}
                  />
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
