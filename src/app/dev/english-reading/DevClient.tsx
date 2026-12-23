"use client";

/** `/dev/english-reading` 의 손 — 지어낸 과제를 서버 없는 원천에 붙여 학생 화면을 띄운다(학생 앱의 틀 · 영어 색 안에서). */
import { useMemo, useState } from "react";

import { ReadingTaskApp } from "@/components/learn/english-reading/ReadingTaskApp";
import { ReadingTasks } from "@/components/learn/english-reading/ReadingTasks";
import learn from "@/components/learn/learn.module.css";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";

import { readingDevTasks } from "./fixture";

/** 화면을 연 때를 그 날 낮 12시(학원 시각)로 놓고, 거기서부터 실제 시간이 흐른다 — 제한 시간이 실제로 준다 */
function devSource(today: string) {
  const offset = Date.parse(`${today}T03:00:00.000Z`) - Date.now();
  return createLocalReadingSource({
    tasks: readingDevTasks(today),
    now: () => new Date(Date.now() + offset),
  });
}

export function ReadingDevClient({
  today,
  taskId,
}: {
  today: string;
  taskId: string | null;
}) {
  const source = useMemo(() => devSource(today), [today]);
  const known = useMemo(
    () => new Set(readingDevTasks(today).map((task) => task.id)),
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
        시연 화면 ({today}) — 지어낸 과제 넷. 새로 고치면 처음으로 돌아갑니다.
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
          {open ? (
            <ReadingTaskApp
              key={open}
              taskId={open}
              source={source}
              listHref={href(null)}
            />
          ) : (
            <ReadingTasks source={source} taskHref={href} backHref={null} />
          )}
        </div>
      </StudentAppShell>
    </div>
  );
}
