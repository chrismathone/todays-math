"use client";

/**
 * 오늘 영어 «문제 추출»의 담은 목록 · ④ 서식(2026-12-08 원장님 «수학과 동일한 프로그래스»).
 *
 * 셸(`UnifiedWorkspace`)이 수학 시험지(`selected` · 초안 · 문제은행 · «시험지 구성» 배지)와 **따로** 둔다 — 영어 문항이 수학
 * 시험지에 들어가지 않고, 수학 문항이 영어 ④ 에 들어가지 않는다. 규칙은 수학 담은 목록과 같은 함수(`studioCart.ts`)다.
 * 계정 저장은 하지 않는다(원장님 결정 대기 — 화면 상태라 새로 고침하면 지워진다). 영어 작업실의 크롭은 그 브라우저에 남는다.
 *
 * 영어 모듈을 부르지 않는다 — 셸이 이 파일을 바로 부르고, 영어 ④ 화면(`EnglishExtractOutput`)은 열 때 불러온다.
 */
import { useCallback, useMemo, useState } from "react";

import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintMeta,
  type PrintOptions,
} from "./print/types";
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

/** ④ 의 제목 · 서식 · 시험지 정보 — 셸이 갖고 있어 작업실을 오가도 남는다. */
export interface EnglishExtractPrint {
  title: string;
  options: PrintOptions;
  meta: PrintMeta;
}

export const ENGLISH_EXTRACT_PRINT_DEFAULT: EnglishExtractPrint = {
  title: "영어 시험지",
  // 추출 문항에는 정답이 없다 — 정답 · 해설 쪽을 만들지 않는다
  options: { ...DEFAULT_PRINT_OPTIONS, showAnswers: false },
  meta: { ...DEFAULT_PRINT_META, subject: "영어" },
};

interface Cart {
  picked: StudioProblem[];
  removed: StudioCartRemoval[];
}
const EMPTY: Cart = { picked: [], removed: [] };

export function useEnglishExtractCart() {
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [print, setPrint] = useState(ENGLISH_EXTRACT_PRINT_DEFAULT);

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
