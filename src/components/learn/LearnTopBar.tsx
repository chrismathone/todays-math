"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import type { LearnStudent } from "@/contracts/studentAccount.contract";

import { postLogout } from "./learnApi";
import { useStudentChrome } from "./StudentChromeContext";
import s from "./learn.module.css";

/** 윗줄의 학생 — 목록 · 재생은 이름 · 반, 첫 로그인은 이름만(반은 목록 API 가 준다 — D-128 ⑵) */
type TopBarStudent = Pick<LearnStudent, "name"> &
  Partial<Pick<LearnStudent, "className">>;

/**
 * 학생 화면 윗줄 — 과목 이름 · 이름 · 반 · 나가기 (시안 `sTop`).
 * 과목 이름과 색은 지금 화면을 따른다 — 수학 «오늘 수학»(파랑) · 영어 «오늘 영어»(빨강 · 교사 작업실의 오늘 영어 색)
 * (원장님 2026-12-22 «상단 색상을 수학이냐 영어냐에 따라서 색 구분 · 이름하고»).
 * 나가기는 학생 로그아웃 API(`POST /api/learn/logout`) — 원장님 로그아웃(서버 액션 → `/login`)과 따로다(D-125 ⑷).
 */
export function LearnTopBar({
  student,
  menu,
}: {
  student: TopBarStudent | null;
  /** 과목 이름 옆의 학생 메뉴(원장님 2026-12-22 «상단에 학생 메뉴») — 폰 · 태블릿에서는 화면 아래 메뉴가 대신한다 */
  menu?: ReactNode;
}) {
  const chrome = useStudentChrome();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    if (pending || chrome.preview) return;
    setPending(true);
    setFailed(false);
    const result = await postLogout();
    // 성공이면 서버가 준 학생 로그인 주소로 · 세션이 이미 없으면(401) 어차피 로그인으로
    if (result.ok || result.status === 401) {
      router.replace(result.ok ? result.data.redirectTo : "/learn/login");
      router.refresh();
      return;
    }
    setPending(false);
    setFailed(true);
  }

  if (chrome.managed) return null;
  const product = chrome.product ?? "math";
  return (
    <header className={s.top} data-student-header="true" data-product={product}>
      <b>{product === "english" ? "오늘 영어" : "오늘 수학"}</b>
      {menu}
      <span className={s.who}>
        {student ? (
          <>
            <span>
              {student.name}
              {student.className ? ` · ${student.className}` : null}
            </span>
            <span aria-hidden="true">·</span>
          </>
        ) : null}
        <button
          type="button"
          className={s.textButton}
          onClick={() => void leave()}
          disabled={pending || chrome.preview}
        >
          {pending ? "로그아웃 중…" : "로그아웃"}
        </button>
        {failed ? (
          <span role="alert" className={s.error}>
            나가지 못했습니다.
          </span>
        ) : null}
      </span>
    </header>
  );
}
