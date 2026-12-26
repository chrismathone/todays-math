"use client";

import Image from "next/image";

import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import Icon, {
  type WorkspaceIconName,
} from "@/components/unified/WorkspaceIcon";

import { AS_OF } from "./fixture";
import { ClassView, LadderView, StripView, TableView, TreeView } from "./Views";
import s from "./Wire.module.css";

export const WIRE_ROUTE = "/dev/daily-sets-wire";

export const VARIANTS = {
  a: {
    label: "차시 나무",
    line: "왼쪽 학년 › 대단원 › 차시 나무, 오른쪽에 고른 차시의 회차 탭과 다섯 문항 표.",
    View: TreeView,
  },
  b: {
    label: "학년 표",
    line: "학년 탭 아래 표 한 장 — 차시 × 1~4회 칸. 칸을 누르면 그 줄 아래에 시험지가 펼쳐진다.",
    View: TableView,
  },
  c: {
    label: "반 중심",
    line: "오늘 수업하는 반 목록이 먼저 — 반을 열면 그 반 진도 차시의 오늘 회차와 인쇄 부수.",
    View: ClassView,
  },
  d: {
    label: "고르기 창 · 지면 띠",
    line: "고른 차시 한 줄과 «차시 바꾸기» 단추 하나, 아래는 1~4회 지면을 A4 그대로 넘겨 본다.",
    View: StripView,
  },
  e: {
    label: "진도 사다리",
    line: "반의 진도를 차시 사다리로(회차마다 치름 · 오늘 · 남음), 아래는 같은 자리를 회차 넷으로 나란히.",
    View: LadderView,
  },
} as const;

export type Variant = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Variant[];

/** 옆 메뉴 — «일일테스트»의 자리는 시안(아래 묶음, 과목 메뉴). */
const NAV: readonly {
  icon: WorkspaceIconName;
  label: string;
  current?: true;
  groupStart?: true;
}[] = [
  { icon: "home", label: "오늘의 작업" },
  { icon: "bank", label: "시험지 만들기" },
  { icon: "calculator", label: "연산대장" },
  { icon: "crop", label: "문제 추출" },
  { icon: "folder", label: "내 시험지" },
  { icon: "exam", label: "일일테스트", current: true, groupStart: true },
  { icon: "paper", label: "교재 제작" },
  { icon: "class", label: "수업 · 학생 관리" },
  { icon: "play", label: "오늘의 개념" },
  { icon: "pen", label: "개념 백지" },
];

export function DailySetsWire({ variant }: { variant: Variant }) {
  const { View, line } = VARIANTS[variant];
  return (
    <div className={s.shell}>
      <aside className={s.rail} aria-label="옆 메뉴 예시">
        <Image
          className={s.wordmark}
          alt="오늘 수학"
          src="/brand/today-math-wordmark-inverse.svg"
          width={237}
          height={64}
        />
        <ul>
          {NAV.map((n) => (
            <li
              key={n.label}
              data-current={n.current || undefined}
              data-group-start={n.groupStart || undefined}
            >
              <Icon name={n.icon} size={19} />
              {n.label}
            </li>
          ))}
        </ul>
      </aside>
      <div className={s.workspace}>
        <div className={s.topbar}>
          <span>일일테스트</span>
          <span className={s.wireLabel}>Wire · 예시 자료 · 기준 {AS_OF}</span>
        </div>
        <main className={s.content}>
          <nav aria-label="시안 선택" className={s.switcher}>
            {KEYS.map((key) => (
              <a
                key={key}
                href={`${WIRE_ROUTE}?wire=${key}`}
                aria-current={key === variant ? "page" : undefined}
              >
                <b>{key.toUpperCase()}</b> {VARIANTS[key].label}
              </a>
            ))}
          </nav>
          <p className={s.variantLine}>
            <b>{variant.toUpperCase()}안</b> {line}
          </p>
          <WorkspacePageHeader title="일일테스트" />
          <View />
          <footer className={s.rules}>
            <p>
              <b>세트</b> · 차시마다 회차 넷. 1회 기본, 2~4회는 같은 유형에서
              숫자만 바꾼 시험지. 한 회차 5문항, 1번 → 5번이 난이도 1 → 5단계.
            </p>
            <p>
              <b>확인테스트</b> · 같은 시험지를 수업 뒤에 치면 확인테스트다.
              화면에서 따로 가르지 않는다.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
