"use client";

/**
 * 오늘 영어 «시험지 만들기»의 한 장 — 화면 상태와 계정 자동 저장(원장님 2026-12-09 «저장되게 만든다»).
 *
 * 영어 «문제 추출» ④(`useEnglishExtractCart`)와 같은 규칙이다 — 고칠 때마다 잠시 뒤 계정에 저장하고(`englishDraft`),
 * 영어 «내 시험지»에서 골라 다시 연다(`open`). 새 화면은 빈 시험지로 시작하고, 문항을 담기 전에는 자료를 만들지 않는다.
 * 계정 저장소가 없으면(로그인 없는 미리보기 · 시험 틀) 화면 상태뿐이다.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { DocumentVisibility } from "@/contracts/privateWorkspace.contract";
import type { SheetTag } from "@/contracts/sheetTag.contract";
import type { WorkspaceWorkflowStep } from "@/contracts/workspaceWorkflow.contract";
import {
  cloudError,
  privateDocumentId,
} from "@/components/unified/privateCloudClient";
import type { PrintMeta, PrintOptions } from "@/components/unified/print/types";

import {
  ENGLISH_EXAM_SHEET_DEFAULT,
  EnglishExamSheetCloud,
  type EnglishExamSheetContent,
  type EnglishExamSheetSource,
} from "./englishExamSheetCloud";

/** 수학 시험지 · 영어 ④ 자동 저장과 같은 간격 */
const AUTOSAVE_MS = 600;
export type EnglishExamSheetSaveStatus = "idle" | "saving" | "saved" | "error";
/** 학년이나 세트 하나로 시작하는 새 시험지 — 범위에 미리 골라져 있다. 저장하지 않는다(담은 문항이 그 뒤를 말한다). */
export type EnglishExamSheetStart = {
  /** 학년(세트면 그 세트의 학년) */
  group: string;
  set?: { scopeId: string; count: number };
};

const fresh = (
  source: EnglishExamSheetSource = "bank",
): EnglishExamSheetContent => ({
  source,
  questions: [],
  title: ENGLISH_EXAM_SHEET_DEFAULT.title,
  options: { ...ENGLISH_EXAM_SHEET_DEFAULT.options },
  meta: { ...ENGLISH_EXAM_SHEET_DEFAULT.meta },
  step: "scope",
});

export function useEnglishExamSheet(storageScope?: string) {
  const [content, setContent] = useState<EnglishExamSheetContent>(fresh);
  const [documentId, setDocumentId] = useState(privateDocumentId);
  /** 화면을 새로 세우는 차례 — 열거나 비울 때마다 늘어 시험지 만들기가 그 단계에서 다시 선다 */
  const [version, setVersion] = useState(0);
  const [start, setStart] = useState<EnglishExamSheetStart>();
  const [saveStatus, setSaveStatus] =
    useState<EnglishExamSheetSaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<DocumentVisibility>("private");
  const cloud = useMemo(
    () => (storageScope ? new EnglishExamSheetCloud(storageScope) : null),
    [storageScope],
  );
  const latest = useRef({ content, id: documentId });
  useLayoutEffect(() => {
    latest.current = { content, id: documentId };
  }, [content, documentId]);
  const sent = useRef<EnglishExamSheetContent>(content);
  const revisions = useRef(new Map<string, number>());
  const deleted = useRef(new Set<string>());
  const tail = useRef<Promise<boolean>>(Promise.resolve(true));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const saveNow = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (!cloud) return Promise.resolve(true);
    const next = tail.current.then(async () => {
      const { id, content: current } = latest.current;
      const revision = revisions.current.get(id) ?? null;
      if (deleted.current.has(id)) return true;
      if (revision === null && !current.questions.length) {
        sent.current = current;
        if (latest.current.id === id) setSaveStatus("idle");
        return true;
      }
      try {
        const saved = await cloud.save(id, current, revision);
        revisions.current.set(id, saved.revision);
        sent.current = current;
        if (latest.current.id === id) {
          setSaveError(null);
          setVisibility(saved.visibility);
          setSaveStatus(
            latest.current.content === current ? "saved" : "saving",
          );
        }
        return true;
      } catch (cause) {
        if (latest.current.id === id) {
          setSaveError(cloudError(cause));
          setSaveStatus("error");
        }
        return false;
      }
    });
    tail.current = next;
    return next;
  }, [cloud]);

  // 고칠 때마다 잠시 뒤 저장한다. 연 자료 · 보낸 내용 그대로면 보내지 않는다. 빈 새 시험지는 만들지 않는다.
  useEffect(() => {
    if (!cloud || sent.current === content) return;
    if (!revisions.current.has(documentId) && !content.questions.length) return;
    setSaveStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveNow(), AUTOSAVE_MS);
  }, [cloud, content, documentId, saveNow]);

  // 창을 닫거나 화면을 떠나기 전에 남은 저장을 보낸다
  useEffect(() => {
    if (!cloud) return;
    cloud.client.retain();
    const flush = () => {
      if (timer.current) void saveNow();
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
      void tail.current.finally(() => cloud.client.dispose());
    };
  }, [cloud, saveNow]);

  /** 영어 «내 시험지»에서 고른 시험지를 연다 — 지금 시험지의 남은 저장을 먼저 보낸다. 못 열면 까닭을 던진다. */
  const open = useCallback(
    async (id: string, step?: WorkspaceWorkflowStep) => {
      if (!cloud) throw new Error("로그인한 뒤 열어 주세요.");
      if (!(await saveNow()))
        throw new Error(
          "지금 시험지를 계정에 저장하지 못했습니다. 다시 저장한 뒤 열어 주세요.",
        );
      const opened = await cloud.open(id);
      const next = {
        ...opened.content,
        step: step ?? opened.content.step,
      };
      deleted.current.delete(id);
      revisions.current.set(id, opened.revision);
      sent.current = next;
      setContent(next);
      setStart(undefined);
      setDocumentId(id);
      setVisibility(opened.visibility);
      setSaveError(null);
      setSaveStatus("saved");
      setVersion((value) => value + 1);
    },
    [cloud, saveNow],
  );

  /** 내 시험지에서 지웠다 — 지금 연 시험지면 빈 새 시험지로 돌아간다. 남은 저장이 되살리지 않는다. */
  const forget = useCallback((id: string) => {
    deleted.current.add(id);
    revisions.current.delete(id);
    if (latest.current.id !== id) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    const empty = fresh();
    sent.current = empty;
    setContent(empty);
    setStart(undefined);
    setDocumentId(privateDocumentId());
    setVisibility("private");
    setSaveError(null);
    setSaveStatus("idle");
    setVersion((value) => value + 1);
  }, []);

  /**
   * 영어 «내 시험지»의 [새 시험지] — 지금 시험지의 남은 저장을 보낸 뒤 빈 새 시험지로(지금 것은 계정에 남는다).
   * 출처를 바꿀 때도 이 길이다 — 한 시험지는 한 출처에서만 담는다. 세트에서 시작하면 그 세트를 미리 고른다(`from`).
   */
  const reset = useCallback(
    async (source?: EnglishExamSheetSource, from?: EnglishExamSheetStart) => {
      await saveNow();
      const empty = fresh(source);
      sent.current = empty;
      setContent(empty);
      setStart(from);
      setDocumentId(privateDocumentId());
      setVisibility("private");
      setSaveError(null);
      setSaveStatus("idle");
      setVersion((value) => value + 1);
    },
    [saveNow],
  );

  /** 문항을 바꾼다 — 부르는 화면이 지금 출처의 문항을 넘긴다 */
  const setQuestions = useCallback(
    (questions: EnglishExamSheetContent["questions"]) =>
      setContent((current) =>
        current.questions === questions
          ? current
          : ({ ...current, questions } as EnglishExamSheetContent),
      ),
    [],
  );
  const setTitle = useCallback(
    (title: string) =>
      setContent((current) =>
        current.title === title ? current : { ...current, title },
      ),
    [],
  );
  const setOptions = useCallback(
    (patch: Partial<PrintOptions>) =>
      setContent((current) => ({
        ...current,
        options: { ...current.options, ...patch },
      })),
    [],
  );
  const setMeta = useCallback(
    (patch: Partial<PrintMeta>) =>
      setContent((current) => ({
        ...current,
        meta: { ...current.meta, ...patch },
      })),
    [],
  );
  const setTag = useCallback(
    (tag: SheetTag | null) =>
      setContent((current) =>
        (current.tag ?? null) === tag
          ? current
          : { ...current, tag: tag ?? undefined },
      ),
    [],
  );
  const setStep = useCallback(
    (step: WorkspaceWorkflowStep) =>
      setContent((current) =>
        current.step === step ? current : { ...current, step },
      ),
    [],
  );

  return {
    content,
    documentId,
    version,
    start,
    saveStatus,
    saveError,
    visibility,
    persistent: Boolean(cloud),
    saveNow,
    open,
    forget,
    reset,
    setQuestions,
    setTitle,
    setOptions,
    setMeta,
    setTag,
    setStep,
  };
}
