/**
 * 듣기평가 연습 시연의 교사 · 학생 바꾸기(원장님 2026-12-14 «플로팅 버튼으로 선생님/학생 전환만»).
 * 왼쪽 아래에 떠 있는 두 칸 — 지금 화면은 칠해지고, 다른 쪽은 그 시연으로 가는 링크다.
 */
import Link from "next/link";
import s from "./roleSwitch.module.css";

export function ListeningRoleSwitch({ at }: { at: "teacher" | "student" }) {
  return (
    <nav className={s.switch} aria-label="교사 · 학생 화면 바꾸기">
      {at === "teacher" ? (
        <span className={s.on} aria-current="page">
          선생님
        </span>
      ) : (
        <Link className={s.link} href="/dev/listening-practice-teacher">
          선생님
        </Link>
      )}
      {at === "student" ? (
        <span className={s.on} aria-current="page">
          학생
        </span>
      ) : (
        <Link className={s.link} href="/dev/listening-practice">
          학생
        </Link>
      )}
    </nav>
  );
}
