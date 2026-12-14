"use client";

/**
 * `/dev/listening-practice-teacher` 의 손 — 메모리 원천을 짓고 교사 화면을 작업실 틀(영어 색 · 옆 메뉴 · 영어듣기 머리) 안에 띄운다.
 * 옆 메뉴는 모양만 옮긴 글이다(누르는 것이 아니다 — D-30). 영역 탭 «듣기 자료 · 만들기 · 과제와 결과»는 이 시연에 없어 알림만 낸다.
 */
import { useState } from "react";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import WorkspaceIcon from "@/components/unified/WorkspaceIcon";
import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";
import type { DemoSet } from "@/components/english/listening/practice-teacher/demoData";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import workroom from "@/components/unified/Workroom.module.css";
import studio from "@/components/english/listening/ListeningTeacherWorkspace.module.css";
import tabs from "@/components/english/EnglishTabs.module.css";
import f from "./devFrame.module.css";
import { practiceDirectorPreviewPaths } from "@/lib/english/listening/practice/mediaPaths";
import { ListeningRoleSwitch } from "../listening-practice/RoleSwitch";

const MEDIA = "/dev/listening-practice/media";
const encodeKey = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");

const MENU: readonly (readonly [
  string,
  Parameters<typeof WorkspaceIcon>[0]["name"],
])[] = [
  ["오늘의 작업", "home"],
  ["시험지 만들기", "bank"],
  ["문제 추출", "crop"],
  ["기출분석", "paper"],
  ["내 시험지", "folder"],
];
const MENU_LOW: readonly (readonly [
  string,
  Parameters<typeof WorkspaceIcon>[0]["name"],
])[] = [
  ["AI 문제 제작", "spark"],
  ["영어듣기", "headphones"],
  ["자료은행", "paper"],
];

type Area = "materials" | "create" | "assignments" | "practice";

export function PracticeTeacherDevClient({
  real,
  originNote,
  scene = "default",
  today,
  stored = false,
}: {
  real: DemoSet[];
  originNote: string;
  /** `big` = 30명 매일 숙제 · 숙제 둘(인쇄 잘림 재기) */
  scene?: "default" | "big";
  /** 오늘로 볼 학원 날짜(없으면 시연 기본) */
  today?: string;
  /** 세트 저장소의 운영 세트(원장 전용 preview 길)로 읽는다 — 개발 폴더가 없을 때 · 운영 */
  stored?: boolean;
}) {
  // 원천은 한 번만 짓는다 — 걸어 둔 숙제 · 한마디가 다시 그릴 때 사라지지 않게
  const [source] = useState(() =>
    createLocalTeacherSource({
      real,
      scene,
      today,
      fetchReal: async (setId, signal) => {
        const res = await fetch(
          stored
            ? practiceDirectorPreviewPaths.set(setId)
            : `/dev/listening-practice-teacher/set/${setId}`,
          { signal, cache: "no-store" },
        );
        if (!res.ok) throw new Error(`세트를 읽지 못했습니다(${res.status}).`);
        return ((await res.json()) as { set: ListeningPracticeSet }).set;
      },
      audioUrl: (setId, assetId) =>
        stored
          ? practiceDirectorPreviewPaths.audio(setId, assetId)
          : `${MEDIA}/audio/${encodeURIComponent(assetId)}`,
      imageUrl: (setId, key) =>
        stored
          ? practiceDirectorPreviewPaths.image(setId, key)
          : `${MEDIA}/image/${encodeKey(key)}`,
    }),
  );
  const [area, setArea] = useState<Area>("practice");

  return (
    <div
      className={`${workroom.workspace} ${f.frame}`}
      data-product="english"
      data-dev-practice-teacher=""
    >
      <ListeningRoleSwitch at="teacher" />
      <aside className={f.side} aria-label="옆 메뉴(모양만)">
        <p className={f.brand}>
          <span className={f.mark} aria-hidden="true">
            <WorkspaceIcon name="exam" size={28} />
          </span>
          오늘의 영어
        </p>
        <ul className={f.menu}>
          {MENU.map(([label, icon]) => (
            <li key={label}>
              <WorkspaceIcon name={icon} size={18} />
              {label}
            </li>
          ))}
        </ul>
        <ul className={`${f.menu} ${f.low}`}>
          {MENU_LOW.map(([label, icon]) => (
            <li key={label} data-on={label === "영어듣기" ? "" : undefined}>
              <WorkspaceIcon name={icon} size={18} />
              {label}
            </li>
          ))}
        </ul>
        <p className={f.origin}>{originNote}</p>
        <p className={f.account}>
          <span aria-hidden="true">원장</span>
          <span>
            <b>예시 원장</b>
            <small>지어낸 영어학원</small>
          </span>
        </p>
      </aside>
      <div className={f.main}>
        <main className={workroom.viewContent}>
          <section
            className={`${studio.studio} ${studio.workspace}`}
            aria-label="영어듣기 스튜디오"
          >
            <div className={studio.workspace}>
              <WorkspacePageHeader
                title="영어듣기"
                description="듣기 자료를 준비하고 수업·학습·짧은 연습평가에 사용합니다."
              >
                <button type="button" onClick={() => setArea("create")}>
                  새 자료 만들기
                </button>
              </WorkspacePageHeader>
              <nav
                className={`${tabs.tabs} ${studio.areaTabs}`}
                aria-label="영어듣기 영역"
              >
                {(
                  [
                    ["materials", "듣기 자료"],
                    ["create", "만들기"],
                    ["assignments", "과제와 결과"],
                    ["practice", "듣기평가 연습"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    className={tabs.tab}
                    aria-pressed={area === key}
                    onClick={() => setArea(key)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              {area === "practice" ? (
                <PracticeTeacher source={source} />
              ) : (
                <p className={f.notice}>
                  이 시연에는 «듣기평가 연습»만 있습니다. 다른 영역은
                  작업실(/#english-listening)에서 봅니다.
                </p>
              )}
            </div>
          </section>
        </main>
      </div>
      <p className={f.tag}>예시 자료 · 지어낸 이름</p>
    </div>
  );
}
