"use client";

/** 듣기 «AI로 만들기»의 조건과 요청 — 대본과 문항만 만든다(저장하지 않는다). 음성은 `useListeningDraft.speak` */
import { useEffect, useRef, useState } from "react";

import {
  englishDraftIssueSchema,
  type EnglishDraftIssue,
  type EnglishGrade,
} from "@/contracts/english.contract";
import {
  LISTENING_AI_BASIS,
  LISTENING_AI_RIGHTS,
  LISTENING_DIFFICULTY_LABELS,
  listeningGenerateRequestSchema,
  listeningGenerateResponseSchema,
  type ListeningDifficulty,
  type ListeningGenerateRequest,
  type ListeningGenerateType,
} from "@/contracts/englishListeningGenerate.contract";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";
import { listeningGroupFromItem } from "@/lib/english/listening/generate/toGroup";

import type { ListeningEdit } from "../listening/listeningDraft";
import { LISTENING_API } from "../listening/listeningClient";

export const LISTENING_COUNT_OPTIONS = [1, 3, 5, 10] as const;

export interface ListeningConditions {
  topic: string;
  grade: EnglishGrade;
  difficulty: ListeningDifficulty;
  count: number;
  types: ListeningGenerateType[];
}

export interface ListeningMakeFailure {
  message: string;
  issues: EnglishDraftIssue[];
}

/** 만든 조건 한 줄 */
export const listeningRequestLine = (request: ListeningGenerateRequest) =>
  [
    request.grade,
    `난이도 ${LISTENING_DIFFICULTY_LABELS[request.difficulty]}`,
    `${request.count}문항`,
    ...request.types.map((type) => LISTENING_QUESTION_TYPE_LABELS[type]),
  ].join(" · ");

export function useListeningGenerate({
  defaultGrade,
  onMade,
}: {
  defaultGrade: EnglishGrade;
  onMade: (edit: ListeningEdit, request: ListeningGenerateRequest) => void;
}) {
  const [chosen, setChosen] = useState<
    Omit<ListeningConditions, "grade"> & { grade: EnglishGrade | null }
  >({
    topic: "",
    grade: null,
    difficulty: "mid",
    count: 5,
    types: ["purpose", "gist", "detail", "number", "reply"],
  });
  const [busy, setBusy] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [failure, setFailure] = useState<ListeningMakeFailure | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  useEffect(() => () => requestRef.current?.abort(), []);
  // 학년은 고르기 전까지 고른 시험의 학년을 따라간다
  const conditions: ListeningConditions = {
    ...chosen,
    grade: chosen.grade ?? defaultGrade,
  };

  function update(patch: Partial<ListeningConditions>) {
    setChosen((value) => ({ ...value, ...patch }));
    setFailure(null);
  }
  function toggleType(type: ListeningGenerateType) {
    update({
      types: conditions.types.includes(type)
        ? conditions.types.filter((item) => item !== type)
        : [...conditions.types, type],
    });
  }

  async function make() {
    if (requestRef.current) return;
    const { topic, ...rest } = conditions;
    const parsed = listeningGenerateRequestSchema.safeParse({
      ...rest,
      ...(topic.trim() ? { topic } : {}),
    });
    if (!parsed.success) {
      setFailure({
        message: parsed.error.issues.map(({ message }) => message).join(" "),
        issues: [],
      });
      return;
    }
    const controller = new AbortController();
    requestRef.current = controller;
    setBusy(true);
    setStartedAt(Date.now());
    setFailure(null);
    try {
      const response = await fetch(`${LISTENING_API}/generate`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(parsed.data),
      });
      const body = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok) {
        const issues = englishDraftIssueSchema
          .array()
          .safeParse(body?.error?.details?.issues);
        setFailure({
          message:
            typeof body?.error?.message === "string"
              ? body.error.message
              : "듣기 문제를 만들지 못했습니다. 다시 시도해 주세요.",
          issues:
            body?.error?.code === "ENGLISH_DRAFT_REJECTED" && issues.success
              ? issues.data
              : [],
        });
        return;
      }
      const made = listeningGenerateResponseSchema.safeParse(body);
      if (!made.success) {
        setFailure({
          message: "생성 결과를 읽지 못했습니다. 다시 시도해 주세요.",
          issues: [],
        });
        return;
      }
      const { grade, difficulty } = parsed.data;
      onMade(
        {
          title: made.data.data.title,
          level: grade,
          examId: null,
          basis: LISTENING_AI_BASIS,
          rights: LISTENING_AI_RIGHTS,
          groups: made.data.data.items.map((item) =>
            listeningGroupFromItem(item, {
              level: grade,
              model: made.data.model.name,
              pace: { grade, difficulty },
            }),
          ),
        },
        parsed.data,
      );
    } catch {
      if (!controller.signal.aborted)
        setFailure({
          message: "서버에 연결하지 못했습니다. 다시 시도해 주세요.",
          issues: [],
        });
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
      setBusy(false);
    }
  }

  return {
    conditions,
    update,
    toggleType,
    busy,
    startedAt,
    failure,
    make,
    cancel: () => requestRef.current?.abort(),
  };
}
export type ListeningGenerateState = ReturnType<typeof useListeningGenerate>;
