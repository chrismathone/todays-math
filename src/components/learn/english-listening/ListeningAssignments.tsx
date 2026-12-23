"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";
import {
  listeningStudentListItemSchema,
  type ListeningStudentListItem,
} from "@/contracts/englishListeningStudentHttp.contract";
import { useStudentChrome } from "../StudentChromeContext";
import { requestListeningData } from "./runtime";
import {
  homeworkPortions,
  homeworkTitle,
  isExamPortion,
  monthDay,
  portionLeft,
  portionLine,
  portionsDone,
  type HomeworkPortion,
} from "./practice/homework";
import { createHttpPracticeSource } from "./practice/httpPracticeSource";
import { practiceErrorLine, PracticeSourceError } from "./practice/source";
import s from "./ListeningPages.module.css";

const labels = {
  ready: "시작 전",
  in_progress: "학습 중",
  submitted: "제출 완료",
  interrupted: "중단 · 선생님 확인 필요",
  expired: "기간 종료",
  cancelled: "취소",
};
const date = (value: string) =>
  new Intl.DateTimeFormat("ko-KR", {
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

/** 숙제 줄의 단추 — 그 몫을 바로 연다(연습 화면이 `?homework=&date=` 를 읽는다) */
const portionHref = (portion: HomeworkPortion) =>
  `/learn/english-listening/practice?${new URLSearchParams({
    homework: portion.homework.homeworkId,
    date: portion.date,
  })}`;

/**
 * 학생의 «영어듣기» 첫 화면 — 선생님이 배정한 것의 한 목록(원장님 2026-12-22 «선생님의 배정화면과 학생의 듣기 화면을 완전하게
 * 연동»). `practice`(서버 스위치 `ENGLISH_LISTENING_PRACTICE` · 기본은 꺼짐)면 듣기평가 연습의 숙제 몫(오늘 · 받는 기한 안의
 * 늦은 몫)을 기존 듣기 과제와 같은 카드 · 단추로 앞에 싣는다 — 따로 거치는 입구 카드는 없다. 창에 돌아오면 다시 읽는다.
 */
export function ListeningAssignments({
  practice = false,
}: { practice?: boolean } = {}) {
  const { math } = useStudentChrome();
  const [items, setItems] = useState<ListeningStudentListItem[] | null>(null);
  const [portions, setPortions] = useState<HomeworkPortion[]>([]);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [practiceSource] = useState(() =>
    practice ? createHttpPracticeSource() : null,
  );
  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      requestListeningData(
        "/api/english/learn/listening",
        z.array(listeningStudentListItemSchema),
        { signal: controller.signal },
      ),
      practiceSource ? practiceSource.today() : null,
    ])
      .then(([data, today]) => {
        if (controller.signal.aborted) return;
        setItems(data);
        setPortions(homeworkPortions(today));
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(
            reason instanceof PracticeSourceError
              ? practiceErrorLine(reason)
              : reason instanceof Error
                ? reason.message
                : "목록을 불러오지 못했습니다.",
          );
      });
    return () => controller.abort();
  }, [reload, practiceSource]);
  // 창에 돌아오면 다시 읽는다(선생님이 그사이 숙제를 걸거나 거둘 수 있다)
  useEffect(() => {
    const again = () => {
      if (document.visibilityState !== "hidden") setReload((n) => n + 1);
    };
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      window.removeEventListener("focus", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, []);
  // 끝난 «실전처럼» 과제는 결과를 다시 볼 수 있게 그날 동안 남긴다
  const open = portions.filter(
    (p) => portionLeft(p).length > 0 || p.exam?.finished,
  );
  const homeworkDone = portionsDone(portions);
  return (
    <main className={s.page}>
      <header className={s.heading}>
        <div>
          <p>오늘 영어 · 나의 학습</p>
          <h1>영어듣기</h1>
          <p>선생님이 배정한 듣기를 확인하세요.</p>
        </div>
        {/* 영어만 하는 학생에게는 이 화면이 학습 홈이다 */}
        {math === false ? null : (
          <Link href="/learn" prefetch={false}>
            학습 홈
          </Link>
        )}
      </header>
      {error ? (
        <div className={s.notice} role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setError("");
              setItems(null);
              setReload((n) => n + 1);
            }}
          >
            다시 불러오기
          </button>
        </div>
      ) : items === null ? (
        <p role="status">듣기 목록을 불러오는 중입니다…</p>
      ) : items.length === 0 && open.length === 0 ? (
        <p className={s.notice}>
          {homeworkDone
            ? "오늘 과제를 마쳤습니다."
            : practice
              ? "배정된 과제가 없습니다. 선생님이 과제를 내면 여기에 표시됩니다."
              : "배정된 듣기가 없습니다. 선생님이 자료를 배정하면 여기에 표시됩니다."}
        </p>
      ) : (
        <ul className={s.list} aria-label="배정된 듣기">
          {open.map((portion) => {
            const first = portion.items[0];
            const going = portion.items.some((i) => i.status !== "todo");
            return (
              <li key={portion.key}>
                <div>
                  <p className={s.meta}>
                    듣기평가 과제 ·{" "}
                    {portion.late ? `${monthDay(portion.date)} 몫` : "오늘"}
                  </p>
                  <h2>{(first && homeworkTitle(first)) || "듣기평가 과제"}</h2>
                  <p>
                    {isExamPortion(portion)
                      ? portionLine(portion)
                      : `${portionLeft(portion).length}문항 남음`}
                  </p>
                </div>
                <Link href={portionHref(portion)} prefetch={false}>
                  {portion.exam?.finished
                    ? "결과 보기"
                    : going
                      ? "이어 하기"
                      : "시작"}
                </Link>
              </li>
            );
          })}
          {items.map((item) => (
            <li key={item.id}>
              <div>
                <p className={s.meta}>
                  {item.mode === "practice" ? "듣기 연습" : "짧은 평가"} ·{" "}
                  {labels[item.status]}
                </p>
                <h2>{item.title}</h2>
                <p>
                  {date(item.opensAt)} ~ {date(item.closesAt)}
                </p>
                <p className={s.meta}>
                  {item.audioSource === "teacher_device"
                    ? "교실 스피커로 듣습니다."
                    : "이어폰 또는 기기 소리를 준비하세요."}
                </p>
              </div>
              <Link
                href={`/learn/english-listening/${item.id}`}
                prefetch={false}
              >
                {item.status === "submitted"
                  ? "제출·복습 확인"
                  : item.status === "in_progress"
                    ? "이어 하기"
                    : "열기"}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
