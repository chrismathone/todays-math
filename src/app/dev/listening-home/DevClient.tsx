"use client";

/** `/dev/listening-home` 의 손 — 지어낸 자료를 학생 홈에 붙인다(학생 앱의 틀 · 영어 색 안에서). */
import Link from "next/link";
import { useMemo } from "react";
import {
  ListeningHome,
  type ListeningHomeLoaders,
} from "@/components/learn/english-listening/home/ListeningHome";
import {
  ListeningMe,
  type ListeningMeLoaders,
} from "@/components/learn/english-listening/home/ListeningMe";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import learn from "@/components/learn/learn.module.css";
import {
  fixtureAssignments,
  fixtureCalendar,
  fixtureAnalysis,
  fixtureToday,
  type HomeScene,
} from "./fixture";

const SCENES: { id: HomeScene; label: string }[] = [
  { id: "busy", label: "밀린 과제가 있는 날" },
  { id: "quiet", label: "다 해 온 학생" },
  { id: "clear", label: "오늘 과제를 마친 뒤" },
  { id: "me", label: "내 학습" },
];

export function ListeningHomeDevClient({
  today,
  scene,
}: {
  today: string;
  scene: HomeScene;
}) {
  const loaders = useMemo<ListeningHomeLoaders>(
    () => ({
      today: async () => fixtureToday(today, scene),
      calendar: async (month) => fixtureCalendar(month, today, scene),
      assignments: async () => fixtureAssignments(scene),
    }),
    [today, scene],
  );
  const meLoaders = useMemo<ListeningMeLoaders>(
    () => ({
      analysis: async () => fixtureAnalysis(),
      calendar: async (month) => fixtureCalendar(month, today, "busy"),
    }),
    [today],
  );
  return (
    <div className={learn.page}>
      <nav
        aria-label="장면"
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          padding: "8px 16px",
          fontSize: 14,
          background: "#fffbe6",
          borderBottom: "1px solid #eadfa8",
        }}
      >
        <span>시연 장면 ({today}):</span>
        {SCENES.map((s) =>
          s.id === scene ? (
            <strong key={s.id}>{s.label}</strong>
          ) : (
            <Link key={s.id} href={`?scene=${s.id}&date=${today}`}>
              {s.label}
            </Link>
          ),
        )}
      </nav>
      <StudentAppShell
        student={{ name: "시연 학생" }}
        enabled={["english-listening"]}
        math={false}
        reading
        preview
        previewPath={
          scene === "me"
            ? "/learn/english-listening/me"
            : "/learn/english-listening"
        }
      >
        {scene === "me" ? (
          <ListeningMe loaders={meLoaders} month={today.slice(0, 7)} />
        ) : (
          <ListeningHome
            key={`${scene}-${today}`}
            loaders={loaders}
            portionHref={() => "/dev/listening-practice"}
            assignmentHref={() => "#"}
            withCalendar={false}
          />
        )}
      </StudentAppShell>
    </div>
  );
}
