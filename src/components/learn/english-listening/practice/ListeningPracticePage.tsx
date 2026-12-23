"use client";

/**
 * 운영 `/learn/english-listening/practice` — 학생 API 원천으로 학생 화면을 띄운다. 수정안이다(원장님 2026-12-22 «수정안으로
 * 바꾸기») — 형 고르기 없이 기본형 · 판의 흐름은 서버가 수정안으로 연다(이미 적힌 옛 판은 옛 흐름 그대로).
 * 배정된 숙제만이다(원장님 2026-12-22 «배정된 숙제가 없으면 아무것도 할 수 없도록»).
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createHttpPracticeSource } from "./httpPracticeSource";
import { ListeningPracticeApp } from "./ListeningPracticeApp";

export function ListeningPracticePage({
  owner,
  openHomework,
}: {
  owner?: string;
  /** 영어듣기 첫 화면의 숙제 줄에서 왔다(`?homework=&date=`) — 그 몫을 바로 연다 */
  openHomework?: { homeworkId: string; date: string };
}) {
  const [source] = useState(createHttpPracticeSource);
  const router = useRouter();
  // 배정된 숙제만(원장님 2026-12-22) — 혼자 연습 · 실전처럼 · 학년 바꾸기는 없다(서버도 403 HOMEWORK_ONLY)
  return (
    <ListeningPracticeApp
      source={source}
      owner={owner}
      revised
      homeworkOnly
      openHomework={openHomework}
      // 과제는 영어듣기 첫 화면에서 연다 — 끝나거나 나가면 그리로 돌아간다(이 화면의 과제 목록은 옛 첫 화면이었다)
      onHome={() => router.push("/learn/english-listening")}
    />
  );
}
