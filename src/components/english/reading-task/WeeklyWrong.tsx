"use client";

/**
 * 한 학생의 «주간 오답» — 이번 주부터 네 주, 주마다 틀린 문항과 정답 · 해설. 읽기 전용이다(판정은 과제의 기록에서 고친다).
 * 이 교사가 볼 수 있는 과제에서 온 것만이라, 교사가 여럿이면 학생이 보는 수보다 작을 수 있다.
 */
import { useId, useRef, useState } from "react";

import s from "@/components/check-sheet/checkSheet.module.css";

import { md } from "../listening/practice-teacher/model";
import { circled, Icon } from "../listening/practice-teacher/parts";
import { keyText, NO_NAME } from "./model";
import t from "./readingTask.module.css";
import type {
  ReadingTarget,
  ReadingTaskSource,
  ReadingWeeklyRecord,
} from "./source";
import { useReading } from "./useReading";
import w from "./weeklySheet.module.css";
import { WeeklySheetDialog } from "./WeeklySheetDialog";

type Week = ReadingWeeklyRecord["weeks"][number];
type Item = Week["steps"][number]["items"][number];

export function WeeklyWrong({
  source,
  target,
  active = true,
  onBack,
}: {
  source: ReadingTaskSource;
  target: ReadingTarget;
  active?: boolean;
  /** 그 학생의 기록으로 */
  onBack: () => void;
}) {
  const { studentId } = target;
  const weekly = useReading(
    studentId,
    (signal) => source.studentWeekly(studentId, signal),
    { active, live: true },
  );
  return (
    <>
      <div className={t.head}>
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onBack}>
          <Icon name="chevron" size={14} flip />
          {weekly.value?.name ?? target.name ?? NO_NAME}
        </button>
        <h2>주간 오답</h2>
      </div>
      {weekly.error ? (
        <p role="alert" className={s.error}>
          {weekly.error}
        </p>
      ) : null}
      {weekly.value ? (
        <>
          <p className={s.note} style={{ marginBottom: 16 }}>
            정답을 연 과제의 오답만 모읍니다. 여러 번 틀린 문항은 가장 최근에
            틀린 주에 한 번 나옵니다.
          </p>
          {weekly.value.weeks.map((week, order) => (
            <WeekCard
              key={week.from}
              name={weekly.value?.name ?? target.name}
              week={week}
              thisWeek={order === 0}
            />
          ))}
        </>
      ) : weekly.error ? (
        <button type="button" className={s.btn} onClick={weekly.reload}>
          다시 읽기
        </button>
      ) : (
        <p className={s.loading}>오답을 읽는 중입니다.</p>
      )}
    </>
  );
}

function WeekCard({
  name,
  week,
  thisWeek,
}: {
  name: string | null;
  week: Week;
  thisWeek: boolean;
}) {
  const period = `${md(week.from)} ~ ${md(week.to)}`;
  const items = week.steps.flatMap((step) => step.items);
  const emptyId = useId();
  const a4Button = useRef<HTMLButtonElement>(null);
  /** 창을 열 때의 주 — 창에 돌아와 새로 읽어도 보고 있던 지면은 바뀌지 않는다 */
  const [printing, setPrinting] = useState<Week | null>(null);
  return (
    <section className={`${s.card} ${t.setCard} ${t.tableCard}`}>
      <div className={w.weekHead}>
        <h3>
          {period}{" "}
          <span className={t.pills}>
            {thisWeek ? (
              <span className={`${s.pill} ${s.pillAcc}`}>이번 주</span>
            ) : null}
            {items.length ? (
              <>
                <span className={s.pill}>오답 {week.count}</span>
                <span className={s.pill}>다시 맞힘 {week.solvedLater}</span>
              </>
            ) : (
              <span className={s.pill} id={emptyId}>
                오답 없음
              </span>
            )}
          </span>
        </h3>
        <button
          type="button"
          ref={a4Button}
          className={`${s.btn} ${s.sm}`}
          aria-label={`${period} A4`}
          aria-describedby={items.length ? undefined : emptyId}
          disabled={!items.length}
          onClick={() => setPrinting(week)}
        >
          A4
        </button>
      </div>
      {printing ? (
        <WeeklySheetDialog
          name={name}
          week={printing}
          returnFocus={a4Button}
          onClose={() => setPrinting(null)}
        />
      ) : null}
      {items.length ? (
        <table className={`${s.tb} ${t.weekTable}`} aria-label={period}>
          <colgroup>
            <col style={{ width: 180 }} />
            <col style={{ width: 56 }} />
            <col style={{ width: 96 }} />
            <col style={{ width: "30%" }} />
            <col />
            <col />
            <col />
            <col style={{ width: 96 }} />
          </colgroup>
          <thead>
            <tr>
              <th>과제</th>
              <th>번호</th>
              <th>유형</th>
              <th>발문</th>
              <th>학생 답</th>
              <th>정답</th>
              <th>해설</th>
              <th>다시 풀기</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <ItemRow key={item.id} item={item} />
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

function ItemRow({ item }: { item: Item }) {
  const { question, shown } = item;
  return (
    <tr>
      <td className={t.answer}>
        {item.taskTitle}
        <small>{item.setTitle}</small>
      </td>
      <td className={s.num}>{shown.number}</td>
      <td>{shown.label}</td>
      <td className={t.answer}>
        {shown.prompt?.map((part, order) => {
          const text = part.strong ? <b>{part.text}</b> : part.text;
          return part.underline ? (
            <u key={order}>{text}</u>
          ) : (
            <span key={order}>{text}</span>
          );
        })}
      </td>
      <td className={t.answer}>
        {!item.answer?.trim() ? (
          "답 없음"
        ) : shown.kind === "choice" ? (
          <Choice shown={shown} number={Number(item.answer)} />
        ) : (
          item.answer
        )}
      </td>
      <td className={t.answer}>
        {question.key.kind === "choice" ? (
          <Choice shown={shown} number={question.key.choice} />
        ) : (
          keyText(question.key)
        )}
      </td>
      <td className={t.answer}>{question.explanation}</td>
      <td
        className={t.verdict}
        data-verdict={item.solvedLater ? "correct" : undefined}
      >
        {item.solvedLater ? <b>다시 맞힘</b> : "남음"}
      </td>
    </tr>
  );
}

/** 고른 보기 — 번호와 글. 번호뿐인 보기는 번호만 */
function Choice({ shown, number }: { shown: Item["shown"]; number: number }) {
  return (
    <>
      <span className={t.circled}>{circled(number)}</span>
      {shown.options?.[number - 1] ? ` ${shown.options[number - 1]}` : ""}
    </>
  );
}
