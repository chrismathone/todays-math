"use client";

/** `/dev/english-reading` 의 손 — 지어낸 과제를 서버 없는 원천에 붙여 학생 화면을 띄운다(학생 앱의 틀 · 영어 색 안에서). */
import { useMemo, useState } from "react";

import { ReadingTaskApp } from "@/components/learn/english-reading/ReadingTaskApp";
import { ReadingTasks } from "@/components/learn/english-reading/ReadingTasks";
import { ReadingWeekly } from "@/components/learn/english-reading/ReadingWeekly";
import learn from "@/components/learn/learn.module.css";
import { StudentAppShell } from "@/components/learn/StudentAppShell";

import { readingDevSource, readingDevTasks } from "./fixture";
import { weeklyDevSource } from "./weeklyFixture";

/** 주간 오답의 자리 — 과제 번호와 겹치지 않는다 */
const WEEKLY = "weekly";

export function ReadingDevClient({
  today,
  taskId,
}: {
  today: string;
  /** 바로 열 과제의 번호 — `weekly` 면 주간 오답 */
  taskId: string | null;
}) {
  const source = useMemo(() => readingDevSource(today), [today]);
  const weekly = useMemo(() => weeklyDevSource(today), [today]);
  const known = useMemo(
    () => new Set([WEEKLY, ...readingDevTasks(today).map((task) => task.id)]),
    [today],
  );
  const [open, setOpen] = useState<string | null>(
    taskId && known.has(taskId) ? taskId : null,
  );
  const href = (id: string | null) =>
    `?${new URLSearchParams({ date: today, ...(id ? { task: id } : {}) })}`;
  return (
    <div className={learn.page}>
      <p
        style={{
          margin: 0,
          padding: "8px 16px",
          fontSize: 14,
          background: "#fffbe6",
          borderBottom: "1px solid #eadfa8",
        }}
      >
        시연 화면 ({today}) — 지어낸 과제 다섯과 네 주의 오답. 새로 고치면
        처음으로 돌아갑니다.
      </p>
      <StudentAppShell
        student={{ name: "시연 학생" }}
        enabled={["english-listening"]}
        math={false}
        preview
        previewPath="/learn/english-reading"
      >
        <div
          data-product="english"
          style={{ display: "contents" }}
          // 목록 ↔ 과제는 이 화면 안에서 바꾼다 — 주소가 바뀌면 메모리가 비기 때문이다
          onClickCapture={(event) => {
            const link = (event.target as HTMLElement).closest("a");
            const target = link?.getAttribute("href");
            if (!link || !target?.startsWith("?")) return;
            event.preventDefault();
            setOpen(new URLSearchParams(target).get("task"));
          }}
        >
          {open === WEEKLY ? (
            <ReadingWeekly source={weekly} listHref={href(null)} />
          ) : open ? (
            <ReadingTaskApp
              key={open}
              taskId={open}
              source={source}
              listHref={href(null)}
            />
          ) : (
            <ReadingTasks
              source={source}
              weekly={{ source: weekly, href: href(WEEKLY) }}
              taskHref={href}
              backHref={null}
            />
          )}
        </div>
      </StudentAppShell>
    </div>
  );
}
