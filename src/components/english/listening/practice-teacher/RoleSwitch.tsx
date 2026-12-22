/**
 * 듣기평가 연습의 교사 · 학생 바꾸기(원장님 2026-12-14 «플로팅 버튼으로 선생님/학생 전환만»). 왼쪽 아래에 떠 있는 두 칸 —
 * 지금 화면은 칠해지고, 다른 쪽은 그 화면으로 가는 링크다. 시연(`/dev/listening-practice`)과 교사의 «학생 화면»
 * (`/english/listening/practice/student` · 원장님 2026-12-22)이 같은 단추를 쓴다 — 주소만 다르다.
 */
import Link from "next/link";
import s from "./roleSwitch.module.css";

export function ListeningRoleSwitch({
  at,
  teacherHref,
  studentHref,
}: {
  at: "teacher" | "student";
  teacherHref: string;
  studentHref: string;
}) {
  return (
    <nav className={s.switch} aria-label="교사 · 학생 화면 바꾸기">
      {at === "teacher" ? (
        <span className={s.on} aria-current="page">
          선생님
        </span>
      ) : (
        <Link className={s.link} href={teacherHref}>
          선생님
        </Link>
      )}
      {at === "student" ? (
        <span className={s.on} aria-current="page">
          학생
        </span>
      ) : (
        <Link className={s.link} href={studentHref}>
          학생
        </Link>
      )}
    </nav>
  );
}
