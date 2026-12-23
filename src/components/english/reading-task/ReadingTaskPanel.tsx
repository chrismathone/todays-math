"use client";

/** 작업실에 서는 «지문 과제» — 운영 원천을 쥔 교사 화면. `EnglishStudio` 가 처음 열 때만 싣는다. */
import { useState } from "react";

import { createHttpReadingTaskSource } from "./httpSource";
import { ReadingTaskTeacher } from "./ReadingTaskTeacher";

export default function ReadingTaskPanel({
  active,
  backLabel,
  onBack,
}: {
  active: boolean;
  backLabel: string;
  onBack: () => void;
}) {
  const [source] = useState(createHttpReadingTaskSource);
  return (
    <ReadingTaskTeacher
      source={source}
      active={active}
      backLabel={backLabel}
      onBack={onBack}
    />
  );
}
