"use client";

import Image from "next/image";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import Icon from "@/components/unified/WorkspaceIcon";
import { AS_OF, CLASS_NAME } from "./fixture";
import {
  CalendarView,
  ExistingView,
  LessonView,
  MatrixView,
  StudentView,
} from "./WireViews";
import s from "./Wire.module.css";

export const WIRE_ROUTE = "/dev/lecture-watch-teacher-wire";
export const VARIANTS = {
  a: {
    label: "반 × 차시",
    title: "반 × 차시 격자",
    place: "오늘 개념 › 시청 증빙",
    question: "여섯 차시 중 어떤 학생이 어느 강의를 놓쳤나?",
    View: MatrixView,
  },
  b: {
    label: "학생 이력",
    title: "학생별 시청 이력",
    place: "반 관리 › 학생 › 강의 시청",
    question: "한 학생의 시청 이력 중 학부모 리포트에 넣을 값은 무엇인가?",
    View: StudentView,
  },
  c: {
    label: "차시 명단",
    title: "차시별 시청 명단",
    place: "오늘 개념 › 시청 증빙",
    question: "어제 진도 강의의 기한 내 완료, 미시청, 미확인 학생은 누구인가?",
    View: LessonView,
  },
  d: {
    label: "진도 달력",
    title: "진도 계획 달력",
    place: "반 관리 › 진도 계획",
    question:
      "진도를 기록한 날과 시청 기한을 함께 보면 어느 차시부터 확인해야 하나?",
    View: CalendarView,
  },
  e: {
    label: "기존 진도 행",
    title: "이번 주 진도에 시청 증빙 붙이기",
    place: "오늘 개념 › 이번 주 진도",
    question: "오늘 개념에서 보던 반의 강의 시청 증빙을 바로 펼칠 수 있나?",
    View: ExistingView,
  },
} as const;

export type Variant = keyof typeof VARIANTS;
const variantKeys = Object.keys(VARIANTS) as Variant[];

export function LectureWatchTeacherWire({ variant }: { variant: Variant }) {
  const { title, place, question, View } = VARIANTS[variant];
  const classView = variant === "b" || variant === "d";
  return (
    <div className={s.shell}>
      <aside className={s.rail} aria-label="작업실 위치 예시">
        <Image
          className={s.wordmark}
          alt="오늘 수학"
          src="/brand/today-math-wordmark-inverse.svg"
          width={237}
          height={64}
        />
        <ul>
          <li>
            <Icon name="home" size={19} />
            오늘의 작업
          </li>
          <li data-current={classView}>
            <Icon name="class" size={19} />반 관리
          </li>
          <li data-current={!classView}>
            <Icon name="play" size={19} />
            오늘 개념
          </li>
          <li>
            <Icon name="bank" size={19} />
            문제은행
          </li>
          <li>
            <Icon name="paper" size={19} />
            시험지 만들기
          </li>
        </ul>
      </aside>
      <div className={s.workspace}>
        <div className={s.topbar}>
          <span className={s.mobileBrand}>오늘 수학</span>
          <span>{place}</span>
          <span className={s.wireLabel}>교사 화면 Wire · 예시 자료</span>
        </div>
        <main className={s.content}>
          <nav aria-label="시안 선택" className={s.switcher}>
            {variantKeys.map((key) => (
              <a
                key={key}
                href={WIRE_ROUTE + "?wire=" + key}
                aria-current={key === variant ? "page" : undefined}
              >
                <b>{key.toUpperCase()}</b> {VARIANTS[key].label}
              </a>
            ))}
          </nav>
          <WorkspacePageHeader title={title} description={question} />
          <div className={s.scope}>
            <div>
              <Icon name="class" size={18} />
              <strong>{CLASS_NAME}</strong>
              <span>학생 12명 · 6차시</span>
            </div>
            <span>조회 기준 {AS_OF} KST</span>
          </div>
          <View />
          <footer className={s.rules}>
            <p>
              <b>시청 증빙 기준</b> · 현재 판본의 확인 진도 95% 이상 + 서버 재생
              시간 영상 길이의 절반 이상
            </p>
            <p>
              <b>기한</b> · 다음 수업일 00:00(KST) 전. 수업 계획을 먼저 쓰고
              다음 실제 진도일로 보완합니다.
            </p>
            <p>
              <b>미확인량</b> · 건너뛴 뒤 확인되지 않은 구간. 교사에게 표시하며
              학생 재생은 계속됩니다. ‘미확인 많음’은 이 시안에서 2분
              이상입니다.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
