"use client";

/**
 * 오늘 영어 «문제 추출»의 담은 목록 · ④ 서식(2026-12-08 원장님 «수학과 동일한 프로그래스»).
 *
 * 셸(`UnifiedWorkspace`)이 수학 시험지(`selected` · 초안 · 문제은행 · «시험지 구성» 배지)와 **따로** 둔다 — 영어 문항이 수학
 * 시험지에 들어가지 않고, 수학 문항이 영어 ④ 에 들어가지 않는다. 규칙은 수학 담은 목록과 같은 함수(`studioCart.ts`)다.
 *
 * 계정 저장(2026-12-08 원장님 승인 «영어 작업도 계정에»): 수학 시험지처럼 고칠 때마다 영어 자료(`englishDraft`)로 저장하고,
 * 영어 «내 시험지»에서 골라 연다(`open`). 새 화면은 빈 시험지로 시작한다 — 수학 `autoResume: false` 와 같다. 빈 시험지는
 * 저장하지 않는다(담기 전에는 자료를 만들지 않는다). 로그인 없는 미리보기(`storageScope` 없음)는 화면 상태뿐이다.
 *
 * 영어 모듈을 부르지 않는다 — 셸이 이 파일을 바로 부르고, 영어 ④ 화면(`EnglishExtractOutput`)은 열 때 불러온다.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  DocumentSharing,
  DocumentVisibility,
} from "@/contracts/privateWorkspace.contract";

import {
  ENGLISH_EXTRACT_PRINT_DEFAULT,
  EnglishDraftCloud,
  type EnglishExtractPrint,
} from "./englishDraftCloud";
import { cloudError, privateDocumentId } from "./privateCloudClient";
import type { PrintMeta, PrintOptions } from "./print/types";
import {
  addToCart,
  forgetRemovals,
  reconcileStudioPageCart,
  rememberRemoval,
  removeAllFromCart,
  restoreToCart,
  type StudioCartPageIdentity,
  type StudioCartRemoval,
} from "./studioCart";
import type { StudioOrderedPage } from "./studioPageOrder";
import type { StudioProblem } from "./types";

export {
  ENGLISH_EXTRACT_PRINT_DEFAULT,
  type EnglishExtractPrint,
} from "./englishDraftCloud";

interface Cart {
  picked: StudioProblem[];
  removed: StudioCartRemoval[];
}
const EMPTY: Cart = { picked: [], removed: [] };
/** 수학 시험지 자동 저장과 같은 간격(`draftStore.ts` AUTOSAVE_MS) */
const AUTOSAVE_MS = 600;

/** 계정 저장 상태 — `idle` 은 아직 저장할 것이 없는 새 시험지(수학 «작업 준비 완료»). */
export type EnglishDraftSaveStatus = "idle" | "saving" | "saved" | "error";

/** 마지막으로 계정에 보낸(또는 계정에서 연) 내용 — 같은 객체면 다시 보내지 않는다. */
interface Sent {
  cart: Cart;
  print: EnglishExtractPrint;
  source: string | undefined;
}

export function useEnglishExtractCart(storageScope?: string) {
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [print, setPrint] = useState(ENGLISH_EXTRACT_PRINT_DEFAULT);
  /** 이 시험지의 문항을 담은 영어 작업(`englishExtraction`) — 작업실이 알려 준다. */
  const [source, setSource] = useState<string>();
  const [documentId, setDocumentId] = useState(privateDocumentId);
  const [saveStatus, setSaveStatus] = useState<EnglishDraftSaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  /** 지금 시험지의 공개 범위 — 학원 계정의 «… 에 저장» 확인 창이 처음에 고른 값(수학 시험지와 같다). */
  const [visibility, setVisibility] = useState<DocumentVisibility>("private");
  const cloud = useMemo(
    () => (storageScope ? new EnglishDraftCloud(storageScope) : null),
    [storageScope],
  );
  const latest = useRef<Sent & { id: string }>({
    cart: EMPTY,
    print: ENGLISH_EXTRACT_PRINT_DEFAULT,
    source: undefined,
    id: documentId,
  });
  // 저장 · 열기 · 지우기가 읽는 «지금 내용» — 렌더가 끝난 뒤, 저장 타이머 · 단추보다 먼저 맞춘다
  useLayoutEffect(() => {
    latest.current = { cart, print, source, id: documentId };
  }, [cart, print, source, documentId]);
  const sent = useRef<Sent>({
    cart: EMPTY,
    print: ENGLISH_EXTRACT_PRINT_DEFAULT,
    source: undefined,
  });
  /** 자료마다 계정의 판 — 없으면 아직 계정에 없는 새 시험지 */
  const revisions = useRef(new Map<string, number>());
  const deleted = useRef(new Set<string>());
  const tail = useRef<Promise<boolean>>(Promise.resolve(true));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /**
   * 지금 내용을 계정에 쓴다 — 저장은 한 줄로 세워 판이 엇갈리지 않는다. `sharing` 은 «… 에 저장» 확인 창이 고른
   * 공개 범위(학원 계정) — 없으면 계정의 지금 범위를 그대로 둔다.
   */
  const saveNow = useCallback(
    (sharing?: DocumentSharing): Promise<boolean> => {
      clearTimeout(timer.current);
      timer.current = undefined;
      if (!cloud) return Promise.resolve(true);
      const next = tail.current.then(async () => {
        const { id, ...content } = latest.current;
        const revision = revisions.current.get(id) ?? null;
        if (deleted.current.has(id)) return true;
        // 빈 새 시험지는 자료를 만들지 않는다
        if (revision === null && !content.cart.picked.length) {
          sent.current = content;
          if (latest.current.id === id) setSaveStatus("idle");
          return true;
        }
        try {
          const saved = await cloud.save(
            id,
            {
              picked: content.cart.picked,
              removed: content.cart.removed,
              title: content.print.title,
              options: content.print.options,
              meta: content.print.meta,
              sourceDocumentId: content.source,
            },
            revision,
            sharing,
          );
          revisions.current.set(id, saved.revision);
          sent.current = content;
          if (latest.current.id === id) {
            setSaveError(null);
            setVisibility(saved.visibility);
            setSaveStatus(
              latest.current.cart === content.cart &&
                latest.current.print === content.print &&
                latest.current.source === content.source
                ? "saved"
                : "saving",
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
    },
    [cloud],
  );

  // 고칠 때마다 잠시 뒤 저장한다(수학 시험지와 같다). 연 자료 · 보낸 내용 그대로면 보내지 않는다.
  useEffect(() => {
    if (!cloud) return;
    const done = sent.current;
    if (done.cart === cart && done.print === print && done.source === source)
      return;
    if (!revisions.current.has(documentId) && !cart.picked.length) return;
    setSaveStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveNow(), AUTOSAVE_MS);
  }, [cloud, cart, print, source, documentId, saveNow]);

  // 창을 닫거나 다른 화면으로 떠나기 전에 남은 저장을 보낸다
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

  /**
   * 영어 «내 시험지»에서 고른 시험지를 연다 — 지금 시험지의 남은 저장을 먼저 보낸다. 열지 못하면 까닭을 던진다
   * (내 시험지의 그 줄이 알린다 — 수학 시험지 열기와 같다). 지금 시험지는 그대로 둔다.
   */
  const open = useCallback(
    async (id: string): Promise<true> => {
      if (!cloud) throw new Error("로그인한 뒤 열어 주세요.");
      if (!(await saveNow()))
        throw new Error(
          "지금 시험지를 계정에 저장하지 못했습니다. 다시 저장한 뒤 열어 주세요.",
        );
      const opened = await cloud.open(id);
      const next: Sent = {
        cart: {
          picked: opened.content.picked,
          removed: opened.content.removed,
        },
        print: {
          title: opened.content.title,
          options: opened.content.options,
          meta: opened.content.meta,
        },
        source: opened.content.sourceDocumentId,
      };
      deleted.current.delete(id);
      revisions.current.set(id, opened.revision);
      sent.current = next;
      setCart(next.cart);
      setPrint(next.print);
      setSource(next.source);
      setDocumentId(id);
      setVisibility(opened.visibility);
      setSaveError(null);
      setSaveStatus("saved");
      return true;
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
    const fresh: Sent = {
      cart: EMPTY,
      print: ENGLISH_EXTRACT_PRINT_DEFAULT,
      source: undefined,
    };
    sent.current = fresh;
    setCart(fresh.cart);
    setPrint(fresh.print);
    setSource(undefined);
    setDocumentId(privateDocumentId());
    setVisibility("private");
    setSaveError(null);
    setSaveStatus("idle");
  }, []);

  /** 작업실의 담기 · 반영 — 같은 id 는 제자리에서 갈고 새것은 뒤에(`addToCart`). */
  const add = useCallback((problems: StudioProblem[]) => {
    setCart((current) => ({
      picked: addToCart(current.picked, problems),
      removed: forgetRemovals(
        current.removed,
        problems.map((problem) => problem.id),
      ),
    }));
  }, []);
  /** 빼기 — 뺀 자리를 기억한다(«다시 담기»가 그 자리로). */
  const remove = useCallback((problem: StudioProblem) => {
    setCart((current) => {
      const index = current.picked.findIndex((item) => item.id === problem.id);
      if (index < 0) return current;
      return {
        picked: current.picked.filter((item) => item.id !== problem.id),
        removed: rememberRemoval(
          current.removed,
          current.picked[index]!,
          index,
          current.picked,
        ),
      };
    });
  }, []);
  const removeAll = useCallback(() => {
    setCart((current) =>
      current.picked.length
        ? removeAllFromCart(current.picked, current.removed)
        : current,
    );
  }, []);
  const restore = useCallback((problem: StudioProblem) => {
    setCart((current) => {
      const index =
        current.removed.find((item) => item.problem.id === problem.id)?.index ??
        current.picked.length;
      return {
        picked: restoreToCart(current.picked, problem, index, current.removed),
        removed: forgetRemovals(current.removed, [problem.id]),
      };
    });
  }, []);
  /** ④ 의 문제 순서 — 담은 목록의 문항 그대로 차례만 바꾼다. */
  const reorder = useCallback((next: StudioProblem[]) => {
    setCart((current) => ({ ...current, picked: next }));
  }, []);
  /** 쪽 순서에서 쪽을 빼거나 되돌렸다 — 그 쪽 문항을 빼고 되돌린다(수학과 같다). */
  const pageOrderChange = useCallback(
    (
      order: readonly StudioOrderedPage[],
      pageCrops: readonly StudioCartPageIdentity[],
    ) => {
      setCart((current) => {
        const next = reconcileStudioPageCart(
          current.picked,
          current.removed,
          order,
          pageCrops,
        );
        return next.picked === current.picked &&
          next.removed === current.removed
          ? current
          : next;
      });
    },
    [],
  );
  const changeOptions = useCallback(
    (patch: Partial<PrintOptions>) =>
      setPrint((current) => ({
        ...current,
        options: { ...current.options, ...patch },
      })),
    [],
  );
  const changeMeta = useCallback(
    (patch: Partial<PrintMeta>) =>
      setPrint((current) => ({
        ...current,
        meta: { ...current.meta, ...patch },
      })),
    [],
  );
  const changeTitle = useCallback(
    (title: string) => setPrint((current) => ({ ...current, title })),
    [],
  );
  return useMemo(
    () => ({
      picked: cart.picked,
      removed: cart.removed,
      documentId,
      saveStatus,
      saveError,
      visibility,
      saveNow,
      open,
      forget,
      setSource,
      add,
      remove,
      removeAll,
      restore,
      reorder,
      pageOrderChange,
      print,
      changeOptions,
      changeMeta,
      changeTitle,
    }),
    [
      cart,
      documentId,
      saveStatus,
      saveError,
      visibility,
      saveNow,
      open,
      forget,
      add,
      remove,
      removeAll,
      restore,
      reorder,
      pageOrderChange,
      print,
      changeOptions,
      changeMeta,
      changeTitle,
    ],
  );
}
