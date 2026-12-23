/**
 * 학생 «수학 학습실» 홈 — 학생의 첫 화면 `/learn`(원장님 2026-12-23 «영어듣기처럼 바로 그냥 수학 학습실로 · 개념학습을 기본으로 하고
 * 이후에 연산 학습실은 추가로 더 얼마든지»).
 *
 * 짜임은 영어듣기 학생 홈(`ListeningHome`)과 같다 — 넓은 화면은 왼쪽에 오늘 과제(게임마다 판 칸인 진행 띠 · 큰 단추) → 밀린 과제,
 * 오른쪽에 자유 연습(잠금 없음 · 횟수 제한 없음). 폰은 같은 차례로 한 줄. 자료는 서버(`loadMathStudyToday`)가 읽어 넘긴다 —
 * 학생 틀이 창에 돌아올 때마다 서버 화면을 다시 읽으므로 따로 다시 읽지 않는다.
 * 탐험 · 도감으로 가는 길은 두지 않는다(같은 지시 «탐험/도감은 개발 화면으로 이동하고 연결시키지마»).
 */
import Link from "next/link";
import {
  MATH_STUDY_LATE_DAYS,
  type MathStudyDay,
} from "@/contracts/mathStudyHomework.contract";
import { ARCADE_GAMES } from "@/lib/math-arcade/types";
import { addDays } from "@/lib/math-study/plan";
import s from "./MathStudyHome.module.css";

/** 그날 몫을 하는 학습실 주소 */
export const mathStudyDayHref = (
  day: Pick<MathStudyDay, "homeworkId" | "date">,
) =>
  `/learn/arcade?${new URLSearchParams({ homework: day.homeworkId, date: day.date })}`;

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];
/** «12월 21일 (월)» */
function dayLabel(date: string): string {
  const [, m, d] = date.split("-").map(Number) as [number, number, number];
  const w = new Date(`${date}T00:00:00Z`).getUTCDay();
  return `${m}월 ${d}일 (${WEEKDAY[w]})`;
}

const played = (day: MathStudyDay) => day.games.some((g) => g.done > 0);
const left = (day: MathStudyDay) =>
  day.games.reduce((n, g) => n + Math.max(0, g.need - g.done), 0);

export function MathStudyHome({
  data,
  freePractice,
}: {
  /** null = 과제를 읽지 못했다(화면은 선다 · 자유 연습은 남는다) */
  data: { today: string; days: MathStudyDay[]; late: MathStudyDay[] } | null;
  /** 학습실 재료가 있는 학년인가 — 아니면 자유 연습은 안내만 */
  freePractice: boolean;
}) {
  const late = data?.late.filter((d) => !d.complete) ?? [];
  return (
    <main className={s.page} data-product="math">
      <h1 className={s.srOnly}>수학 학습실 · 오늘 과제</h1>
      <div className={s.columns}>
        <div className={s.main}>
          <section className={s.section} aria-labelledby="study-today-head">
            <h2 id="study-today-head">오늘 과제</h2>
            {data === null ? (
              <div className={s.empty} role="alert">
                <p>과제를 불러오지 못했습니다.</p>
                <p className={s.meta}>잠시 뒤 다시 열어 주세요.</p>
              </div>
            ) : data.days.length === 0 ? (
              <div className={s.empty}>
                <p>
                  {late.length
                    ? "오늘은 과제가 없습니다."
                    : "배정된 과제가 없습니다."}
                </p>
              </div>
            ) : (
              data.days.map((day) => (
                <TodayCard key={`${day.homeworkId}|${day.date}`} day={day} />
              ))
            )}
          </section>
          {late.length ? (
            <section className={s.section} aria-labelledby="study-late-head">
              <h2 id="study-late-head">밀린 과제</h2>
              <ul className={s.rows}>
                {late.map((day) => (
                  <li
                    key={`${day.homeworkId}|${day.date}`}
                    className={`${s.row} ${s.lateRow}`}
                  >
                    <div>
                      <p className={s.meta}>
                        {dayLabel(day.date)} 몫 ·{" "}
                        {dayLabel(addDays(day.date, MATH_STUDY_LATE_DAYS))}까지
                      </p>
                      <p className={s.rowTitle}>
                        {day.grade} · {day.chapterTitle}
                      </p>
                      <p className={s.meta}>{left(day)}판 남음</p>
                    </div>
                    <Link
                      href={mathStudyDayHref(day)}
                      prefetch={false}
                      className={s.button}
                    >
                      {played(day) ? "이어 하기" : "시작"}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <aside className={s.side}>
          <section className={s.section} aria-labelledby="study-free-head">
            <h2 id="study-free-head">자유 연습</h2>
            <div className={s.free}>
              <div>
                <p className={s.rowTitle}>개념 · 연산 게임</p>
                <p className={s.meta}>
                  {freePractice
                    ? "단원을 골라 언제든 횟수 제한 없이 할 수 있습니다."
                    : "자유 연습은 중학 과정에서 열립니다."}
                </p>
              </div>
              {freePractice ? (
                <Link
                  href="/learn/arcade"
                  prefetch={false}
                  className={s.button}
                >
                  학습실 들어가기
                </Link>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

/** 오늘 몫 하나 — 게임마다 판 칸인 진행 띠와 큰 단추 */
function TodayCard({ day }: { day: MathStudyDay }) {
  const need = day.games.reduce((n, g) => n + g.need, 0);
  const done = day.games.reduce((n, g) => n + Math.min(g.done, g.need), 0);
  return (
    <article className={s.today} data-complete={day.complete || undefined}>
      <div className={s.todayText}>
        <p className={s.todayTitle}>
          {day.grade} · {day.chapterTitle}
        </p>
        <p className={s.meta}>
          {day.day}일차 / {day.days}일
        </p>
        <ul className={s.games}>
          {day.games.map((g) => (
            <li key={g.game}>
              <span className={s.gameName}>{ARCADE_GAMES[g.game].name}</span>
              <ol
                className={s.strip}
                aria-label={`${g.need}판 중 ${Math.min(g.done, g.need)}판 함`}
              >
                {Array.from({ length: g.need }, (_, i) => (
                  <li
                    key={i}
                    className={i < g.done ? s.cellDone : s.cellTodo}
                  />
                ))}
              </ol>
              <span className={s.count}>
                {Math.min(g.done, g.need)} / {g.need}판
              </span>
            </li>
          ))}
        </ul>
        <p className={s.count}>
          <strong>{done}</strong> / {need}판
        </p>
      </div>
      {day.complete ? (
        <p className={s.finished}>완료</p>
      ) : (
        <Link href={mathStudyDayHref(day)} prefetch={false} className={s.start}>
          {played(day) ? "이어 하기" : "시작"}
        </Link>
      )}
    </article>
  );
}
