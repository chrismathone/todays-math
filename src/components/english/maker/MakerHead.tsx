import type { ReactNode } from "react";

import s from "./maker.module.css";

/** 문제 제작의 머리 한 줄 — 제목 · 탭 · 지금 화면의 단추. 만들기와 자료함이 같이 쓴다. */
export default function MakerHead({
  nav,
  children,
}: {
  nav?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={s.head}>
      <h1>문제 제작</h1>
      {nav}
      {children ? <div className={s.headActions}>{children}</div> : null}
    </header>
  );
}
