"use client";

/** 운영 `/learn/english-listening/practice` — 학생 API 원천으로 학생 화면을 띄운다 */
import { useState } from "react";
import { createHttpPracticeSource } from "./httpPracticeSource";
import { ListeningPracticeApp } from "./ListeningPracticeApp";

export function ListeningPracticePage({ owner }: { owner?: string }) {
  const [source] = useState(createHttpPracticeSource);
  return <ListeningPracticeApp source={source} owner={owner} />;
}
