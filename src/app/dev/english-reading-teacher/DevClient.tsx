"use client";

/**
 * `/dev/english-reading-teacher` 의 손 — 지어낸 원천에 교사 화면을 붙여 작업실의 영어 색 안에 띄운다. 옆 메뉴는 그리지 않는다
 * (작업실에서는 «내 시험지» 안에 선다).
 */
import { useState } from "react";

import { ReadingTaskTeacher } from "@/components/english/reading-task/ReadingTaskTeacher";
import workroom from "@/components/unified/Workroom.module.css";

import { createLocalReadingTaskSource } from "./localSource";

export function ReadingTeacherDevClient({ today }: { today: string }) {
  // 원천은 한 번만 짓는다 — 낸 과제와 판정이 다시 그릴 때 사라지지 않게
  const [source] = useState(() => createLocalReadingTaskSource(today));
  return (
    <div className={workroom.workspace} data-product="english">
      <p
        style={{
          margin: 0,
          padding: "8px 16px",
          fontSize: 14,
          background: "#fffbe6",
          borderBottom: "1px solid #eadfa8",
        }}
      >
        시연 화면 ({today}) — 지어낸 반과 과제 셋. 새로 고치면 처음으로
        돌아갑니다.
      </p>
      <main className={workroom.viewContent}>
        <ReadingTaskTeacher source={source} />
      </main>
    </div>
  );
}
