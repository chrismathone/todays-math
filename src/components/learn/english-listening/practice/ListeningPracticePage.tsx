"use client";

/**
 * 운영 `/learn/english-listening/practice` — 학생 API 원천으로 학생 화면을 띄운다. 수정안이다(원장님 2026-12-22 «수정안으로
 * 바꾸기») — 형 고르기 없이 기본형 · 판의 흐름은 서버가 수정안으로 연다(이미 적힌 옛 판은 옛 흐름 그대로).
 */
import { useState } from "react";
import { createHttpPracticeSource } from "./httpPracticeSource";
import { ListeningPracticeApp } from "./ListeningPracticeApp";

export function ListeningPracticePage({ owner }: { owner?: string }) {
  const [source] = useState(createHttpPracticeSource);
  return <ListeningPracticeApp source={source} owner={owner} revised />;
}
