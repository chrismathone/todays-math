"use client";

/**
 * 학생 «오늘 영어» 홈 — 받은 영어 과제를 한눈에(원장님 2026-12-24 «홈을 만들어 전체 과제를 살필 수 있게» · «달력도 홈으로 옮기고
 * 홈에서 이번달 뭘 해야할지»). 짜임은 와이어 다섯 안 가운데 A «달력이 본문».
 *
 * 위에 듣기와 지문을 섞어 급한 차례로, 아래에 한 달. 줄 끝의 단추와 달력의 과제 줄이 그 과제로 바로 간다(카드는 누르는 것이 아니다 —
 * D-30). 메뉴로 가는 길은 윗줄에 있다(원장님 «이동은 솔직히 필요없을거같은데»).
 */
import Link from "next/link";
import { useState } from "react";

import { CalendarCard } from "../english-listening/home/CalendarCard";
import { dueWord, type HomeRow } from "./homeRows";
import { KindBadge } from "./KindBadge";
import { MonthCalendar } from "./MonthCalendar";
import {
  useEnglishHome,
  type EnglishHomeSources,
  type HomeTodo,
} from "./useEnglishHome";
import s from "./EnglishHome.module.css";

export function EnglishHome(props: EnglishHomeSources) {
  const { todo, today, again, setMonth, login, ...view } =
    useEnglishHome(props);
  const calendar = { ...view, today, onMonth: setMonth };
  return (
    <main className={s.page} data-product="english">
      <h1 className={s.srOnly}>받은 영어 과제</h1>
      <Todo todo={todo} today={today} again={again} />
      {/* 둘 다 그려 두고 폭으로 하나만 보인다 — 서버는 폭을 모른다 */}
      {!login && (
        <>
          <div className={s.wide}>
            <MonthCalendar {...calendar} />
          </div>
          <div className={s.narrow}>
            <CalendarCard {...calendar} />
          </div>
        </>
      )}
    </main>
  );
}

/** 처음에 세우는 수 — 넓은 화면의 한 줄이다. 나머지는 눌러서 편다 */
const FIRST = 4;

function Todo({
  todo: { rows, errors, empty },
  today,
  again,
}: {
  todo: HomeTodo;
  today: string;
  again: () => void;
}) {
  const [all, setAll] = useState(false);
  return (
    <section className={s.todo} aria-labelledby="home-todo">
      <header className={s.head}>
        <h2 id="home-todo">할 과제</h2>
        {rows?.length ? <span className={s.count}>{rows.length}개</span> : null}
        {rows && rows.length > FIRST ? (
          <button
            type="button"
            className={s.plain}
            onClick={() => setAll((v) => !v)}
          >
            {all ? "접기" : `${rows.length - FIRST}개 더 보기`}
          </button>
        ) : null}
      </header>
      {errors.length ? (
        <div className={s.notice} role="alert">
          <div>
            {errors.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <button type="button" className={s.plain} onClick={again}>
            다시 불러오기
          </button>
        </div>
      ) : null}
      {rows === null ? (
        <p className={s.meta} role="status">
          과제를 불러오는 중입니다…
        </p>
      ) : rows.length ? (
        <>
          <ul className={s.cards}>
            {(all ? rows : rows.slice(0, FIRST)).map((row) => (
              <Card key={row.key} row={row} today={today} />
            ))}
          </ul>
          {errors.length
            ? empty.map((line) => (
                <p key={line} className={s.meta}>
                  {line}
                </p>
              ))
            : null}
        </>
      ) : empty.length ? (
        <div className={s.empty}>
          {empty.map((line, i) => (
            <p key={line} className={i ? s.meta : undefined}>
              {line}
            </p>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Card({ row, today }: { row: HomeRow; today: string }) {
  const due = dueWord(row, today);
  return (
    <li className={s.card} data-tone={due.tone}>
      <p className={s.cardTop}>
        <span className={s.due} data-tone={due.tone}>
          {due.text}
        </span>
        <KindBadge kind={row.kind} />
      </p>
      <p className={s.title}>{row.title}</p>
      <p className={s.meta}>{row.meta}</p>
      <Link href={row.href} prefetch={false} className={s.go}>
        {row.action}
      </Link>
    </li>
  );
}
