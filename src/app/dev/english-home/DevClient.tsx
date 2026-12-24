"use client";

/** `/dev/english-home` 의 손 — 지어낸 듣기 · 지문 과제를 영어 홈에 붙인다(학생 앱의 틀 안에서). */
import Link from "next/link";
import { useMemo } from "react";

import { EnglishHome } from "@/components/learn/english-home/EnglishHome";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import learn from "@/components/learn/learn.module.css";

import { HOME_TODAY, homeDevSources, type HomeDevScene } from "./fixture";

const SCENES = [
  { href: "?scene=normal", label: "보통 날" },
  { href: "?scene=many", label: "하루 여러 개" },
  { href: "?scene=busy", label: "밀린 날" },
  { href: "?scene=clear", label: "다 마친 날" },
  { href: "?scene=normal&both=1", label: "수학도 하는 학생" },
];

export function EnglishHomeDevClient({
  scene,
  both,
}: {
  scene: HomeDevScene;
  both: boolean;
}) {
  const sources = useMemo(() => homeDevSources(scene), [scene]);
  return (
    <div className={learn.page}>
      <nav
        aria-label="장면"
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          padding: "8px 16px",
          fontSize: 14,
          background: "#fffbe6",
          borderBottom: "1px solid #eadfa8",
        }}
      >
        <span>시연 장면 ({HOME_TODAY}):</span>
        {SCENES.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>
      <StudentAppShell
        student={{ name: "시연 학생" }}
        enabled={["english-listening"]}
        math={both}
        reading
        preview
        previewPath="/learn/english"
      >
        <EnglishHome key={scene} {...sources} />
      </StudentAppShell>
    </div>
  );
}
