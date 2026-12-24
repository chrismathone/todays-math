"use client";

/** 학생 «오늘 영어» 홈 — 서버에 붙인 `EnglishHome`. 듣기 · 지문 풀이 화면이 쓰는 학생 API 를 그대로 읽는다. */
import { useMemo } from "react";

import { READING_STUDENT_PAGE } from "@/lib/readingTaskRoutes";

import {
  httpListeningHomeLoaders,
  listeningAssignmentHref,
  listeningPortionHref,
} from "../english-listening/home/ListeningHomeLive";
import { createHttpReadingSource } from "../english-reading/httpReadingSource";
import { EnglishHome } from "./EnglishHome";
import type { EnglishHomeHrefs } from "./homeRows";

const HREFS: EnglishHomeHrefs = {
  portion: listeningPortionHref,
  assignment: listeningAssignmentHref,
  task: (id) => `${READING_STUDENT_PAGE}/${id}`,
  weekly: `${READING_STUDENT_PAGE}/weekly`,
};

export function EnglishHomeLive({ practice }: { practice: boolean }) {
  const listening = useMemo(
    () => httpListeningHomeLoaders(practice),
    [practice],
  );
  const reading = useMemo(() => createHttpReadingSource(), []);
  return (
    <EnglishHome
      listening={listening}
      reading={reading}
      weekly={reading}
      hrefs={HREFS}
    />
  );
}
