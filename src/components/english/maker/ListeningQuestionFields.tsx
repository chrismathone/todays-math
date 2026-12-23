"use client";

import { useId, useState } from "react";

import type { ListeningTranscriptLine } from "@/contracts/englishListening.contract";

import {
  listeningLineEvidence,
  type ListeningEditQuestion,
} from "../listening/listeningDraft";
import { timeMs, timeText } from "./listeningTime";
import l from "./listening.module.css";
import s from "./maker.module.css";

const MARKS = ["①", "②", "③", "④", "⑤"];

/** 분:초 칸 — 읽을 수 없는 값은 칸을 떠날 때 먼저 값으로 돌아간다 */
function TimeInput({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: number | null;
  placeholder?: string;
  onChange: (ms: number | null) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      placeholder={placeholder}
      value={text ?? (value === null ? "" : timeText(value))}
      onChange={(event) => {
        setText(event.target.value);
        const next = timeMs(event.target.value);
        if (next !== null) onChange(next);
        else if (!event.target.value.trim()) onChange(null);
      }}
      onBlur={() => setText(null)}
    />
  );
}

/** 듣기 문항 한 칸 — 발문 · 보기(정답은 앞의 단추) · 해설 · 근거 구간 */
export default function ListeningQuestionFields({
  question,
  number,
  prefix,
  wholeAudio,
  audioMs,
  lines,
  onPatch,
  onRemove,
}: {
  question: ListeningEditQuestion;
  number: number;
  /** 칸 이름의 앞머리 — «묶음 1 문항 2» */
  prefix: string;
  /** 회차 전체 음원을 그대로 쓰는 자료 — 문항 구간을 두지 않는다 */
  wholeAudio: boolean;
  audioMs: number | null;
  /** 문장으로 나뉜 대본 — 근거를 시각이 아니라 문장으로 고른다(시각은 음성이 정한다) */
  lines?: readonly ListeningTranscriptLine[];
  onPatch: (patch: Partial<ListeningEditQuestion>) => void;
  onRemove: () => void;
}) {
  const answerName = useId();
  const range = question.audioRange;
  return (
    <article className={l.question} aria-label={prefix}>
      <header>
        <strong>{number}번</strong>
        <button
          type="button"
          className={s.textButton}
          aria-label={`${prefix} 삭제`}
          onClick={onRemove}
        >
          삭제
        </button>
      </header>
      {question.image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- 올린 문제지에서 자른 그림(data URL) */}
          <img
            src={question.image.dataUrl}
            width={question.image.width}
            height={question.image.height}
            alt={`${prefix} ${question.image.role === "visual" ? "시각 자료" : "원본 문제지"}`}
          />
          <select
            aria-label={`${prefix} 그림 용도`}
            className={s.select}
            value={question.image.role ?? "question"}
            onChange={(event) =>
              onPatch({
                image: {
                  ...question.image!,
                  role: event.target.value as "question" | "visual",
                },
              })
            }
          >
            <option value="question">문항 전체</option>
            <option value="visual">그림·표만</option>
          </select>
        </>
      ) : null}
      <textarea
        aria-label={`${prefix} 문제`}
        rows={1}
        maxLength={2000}
        placeholder="발문"
        value={question.prompt}
        onChange={(event) => onPatch({ prompt: event.target.value })}
      />
      {question.choices.map((choice, index) => (
        <div key={choice.id} className={l.choice}>
          <input
            type="radio"
            name={answerName}
            aria-label={`${prefix} 정답 ${index + 1}`}
            checked={question.answerChoiceId === choice.id}
            onChange={() => onPatch({ answerChoiceId: choice.id })}
          />
          <span aria-hidden="true">{MARKS[index] ?? index + 1}</span>
          <input
            aria-label={`${prefix} 보기 ${index + 1}`}
            maxLength={2000}
            value={choice.text}
            onChange={(event) =>
              onPatch({
                choices: question.choices.map((item) =>
                  item.id === choice.id
                    ? { ...item, text: event.target.value }
                    : item,
                ),
              })
            }
          />
          {question.choices.length > 2 ? (
            <button
              type="button"
              className={s.textButton}
              aria-label={`${prefix} 보기 ${index + 1} 삭제`}
              onClick={() =>
                onPatch({
                  choices: question.choices.filter(
                    (item) => item.id !== choice.id,
                  ),
                  answerChoiceId:
                    question.answerChoiceId === choice.id
                      ? null
                      : question.answerChoiceId,
                })
              }
            >
              빼기
            </button>
          ) : null}
        </div>
      ))}
      {question.choices.length < 5 ? (
        <button
          type="button"
          className={`${s.textButton} ${l.add}`}
          onClick={() =>
            onPatch({
              choices: [
                ...question.choices,
                { id: crypto.randomUUID(), text: "" },
              ],
            })
          }
        >
          보기 추가
        </button>
      ) : null}
      <div className={l.labeled}>
        <span>해설</span>
        <textarea
          aria-label={`${prefix} 해설`}
          rows={1}
          maxLength={10000}
          value={question.explanation}
          onChange={(event) => onPatch({ explanation: event.target.value })}
        />
      </div>
      {lines && question.evidenceLineIds ? (
        <div className={l.labeled}>
          <span>근거 문장</span>
          <div>
            <div
              className={s.chips}
              role="group"
              aria-label={`${prefix} 근거 문장`}
            >
              {lines.map((line, index) => (
                <label key={line.id} title={line.text}>
                  <input
                    type="checkbox"
                    aria-label={`${prefix} 근거 문장 ${index + 1}`}
                    checked={question.evidenceLineIds!.includes(line.id)}
                    onChange={(event) => {
                      const evidenceLineIds = event.target.checked
                        ? [...question.evidenceLineIds!, line.id]
                        : question.evidenceLineIds!.filter(
                            (id) => id !== line.id,
                          );
                      onPatch({
                        evidenceLineIds,
                        evidence: listeningLineEvidence(lines, evidenceLineIds),
                      });
                    }}
                  />
                  <span>{index + 1}</span>
                </label>
              ))}
            </div>
            <p className={s.hint}>
              {question.evidence.length
                ? question.evidence
                    .map(
                      ({ startMs, endMs }) =>
                        `${timeText(startMs)} ~ ${timeText(endMs)}`,
                    )
                    .join(" · ")
                : "음원 구간은 음성을 만들면 채워집니다."}
            </p>
          </div>
        </div>
      ) : (
        <div className={l.labeled}>
          <span>근거 구간</span>
          <div className={l.ranges}>
            {question.evidence.map((item, index) => {
              const change = (patch: Partial<typeof item>) =>
                onPatch({
                  evidence: question.evidence.map((other, at) =>
                    at === index ? { ...other, ...patch } : other,
                  ),
                });
              return (
                <div key={index} className={l.range}>
                  <TimeInput
                    label={`${prefix} 근거 ${index + 1} 시작`}
                    value={item.startMs}
                    onChange={(ms) => ms !== null && change({ startMs: ms })}
                  />
                  <span>~</span>
                  <TimeInput
                    label={`${prefix} 근거 ${index + 1} 끝`}
                    value={item.endMs}
                    onChange={(ms) => ms !== null && change({ endMs: ms })}
                  />
                  <button
                    type="button"
                    className={s.textButton}
                    aria-label={`${prefix} 근거 ${index + 1} 삭제`}
                    onClick={() =>
                      onPatch({
                        evidence: question.evidence.filter(
                          (_, at) => at !== index,
                        ),
                      })
                    }
                  >
                    빼기
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              className={`${s.outline} ${l.small}`}
              aria-label={`${prefix} 근거 구간 추가`}
              disabled={question.evidence.length >= 50}
              onClick={() =>
                onPatch({
                  evidence: [
                    ...question.evidence,
                    { startMs: 0, endMs: audioMs ?? 1000 },
                  ],
                })
              }
            >
              구간 추가
            </button>
          </div>
        </div>
      )}
      {wholeAudio || lines ? null : (
        <div className={l.labeled}>
          <span title="문항만 따로 담아 들려줄 때 쓰는 구간">문항 구간</span>
          <div className={l.range}>
            <TimeInput
              label={`${prefix} 전체 음원 시작`}
              placeholder="시작"
              value={range?.startMs ?? null}
              onChange={(ms) =>
                onPatch({
                  audioRange:
                    ms === null
                      ? undefined
                      : {
                          startMs: ms,
                          endMs: Math.max(ms + 1, range?.endMs ?? ms + 1000),
                        },
                })
              }
            />
            <span>~</span>
            <TimeInput
              label={`${prefix} 전체 음원 끝`}
              placeholder="끝"
              value={range?.endMs ?? null}
              onChange={(ms) =>
                onPatch({
                  audioRange:
                    ms === null
                      ? undefined
                      : { startMs: range?.startMs ?? 0, endMs: ms },
                })
              }
            />
          </div>
        </div>
      )}
    </article>
  );
}
