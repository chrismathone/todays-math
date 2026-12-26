"use client";

import {
  useContext,
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { WorkspaceMasked } from "@/components/unified/WorkspaceMasked";
import s from "./picker-dialog.module.css";

/**
 * 고르기 창의 틀 — 화면에는 «지금 고른 것» 한 줄과 단추 하나만 두고, 긴 목록은 이 창에서 고른다.
 *
 * 개념 백지의 «단원 고르기»에서 떼어 냈다(원장님 2026-10-07 «비슷한 류는 하나의 방식으로 묶기»). 단추 수십 개를 화면에 펼치지 않는다.
 * 지금 쓰는 곳: 개념 백지의 단원 고르기 · 교재 제작 완성 보기의 내용 고르기 · 문제은행의 출처 고르기(D-161 H1) ·
 * 시험지 만들기의 «구성 조건»(W4 — 머리 단추 둘 · 내용만큼의 높이)과 «문항 교체»(W3 — 밝은 닫기 · 바닥 줄) ·
 * 교재 세부 편집의 «구획 고르기» · «이 구획 빼기» · «책 전체 보기» · «더 보기»의 판들(2026-12-10) ·
 * 학생 듣기평가 연습의 «학년 바꾸기» · «회차 고르기»(판 · 받아쓰기 형 — 폰에서도 뜬 창 `phone="fit"`, 2026-12-11).
 * 열면 닫기 단추에 초점이 가고(되돌릴 수 없는 확인 창은 [취소]에), 닫으면 연 단추로 돌아간다.
 */
export function PickerDialog({
  title,
  doneLabel = "닫기",
  doneDisabled = false,
  doneTone = "primary",
  cancelLabel,
  headerAction,
  onClose,
  onCancel,
  returnFocus,
  footer,
  size = "fill",
  phone = "fill",
  width = "default",
  titleAside,
  notice,
  noticeTone = "done",
  doneForm,
  children,
}: {
  title: string;
  /** 머리의 닫기 단추 글(아이콘을 앞에 둘 수 있다 — 아이콘은 aria-hidden). */
  doneLabel?: ReactNode;
  /** 머리 단추를 끈다 — 적용을 막는 까닭이 창 안에 있을 때(W4 «구성 조건»). */
  doneDisabled?: boolean;
  /**
   * 머리 단추의 꼴 — 기본은 강조(적용 · 닫기). 고르기를 바닥에서 하는 창은 밝은 단추(W3 교체).
   * `danger` 는 되돌릴 수 없는 일을 거는 확인 창(교재 세부 편집 «이 구획 빼기» — 2026-12-10).
   */
  doneTone?: "primary" | "plain" | "danger";
  /**
   * 주면 머리에 단추가 하나 더 선다(밝은 꼴 · 머리 단추 앞) — 누르면 `onCancel`(없으면 `onClose`).
   * [취소] [적용]처럼 «버리기»와 «걸기»를 둘 다 머리에 두는 창(W4)이 쓴다.
   */
  cancelLabel?: string;
  /** 적용 앞의 보조 동작. 창을 닫거나 초안을 버리는 Esc 동작과 별개다. */
  headerAction?: { label: string; onClick: () => void };
  /** 머리의 단추(`doneLabel`)를 눌렀을 때. `onCancel` 이 없으면 Esc 도 이것을 부른다. */
  onClose: () => void;
  /**
   * Esc 로 닫았을 때 — 고른 것을 **버리는** 창이 따로 받는다(문제은행 «출처 고르기» ⑷: [적용]을 눌러야 걸리고
   * Esc 는 버린다). 주지 않으면 지금처럼 `onClose` 와 같다(바로 걸리는 창 — 개념 백지 단원 고르기 등).
   */
  onCancel?: () => void;
  /** 창을 연 단추 — 닫으면 초점이 돌아간다. */
  returnFocus: RefObject<HTMLButtonElement | null>;
  /** 창 바닥 줄 — 규칙 한 줄과 [취소] 같은 것(W3 교체). */
  footer?: ReactNode;
  /** `fill` 은 지금처럼 높이를 채운다(긴 목록). `fit` 은 내용만큼 — 넘치면 몸통만 스크롤(W4). */
  size?: "fill" | "fit";
  /**
   * 폰 폭(≤520px)에서의 꼴 — 기본은 화면을 채운다. `fit` 은 폰에서도 내용만큼 뜬 창(`size="fit"` 과 같이 쓴다 ·
   * 듣기평가 연습의 고르기 창 — 시안 H1 2026-12-11: 판 넷 · 받아쓰기 형만 있는 짧은 창).
   */
  phone?: "fill" | "fit";
  /**
   * 세 칸 고르기(H2): 기본 창의 폭은 유지하고 요청한 창만 1200px까지 넓힌다. `full` 은 화면 폭을 다 쓴다(1640px 까지) —
   * 긴 글 둘을 나란히 견주는 창(문항 교체 — 원장님 2026-12-26 «공간 많잖아»).
   */
  width?: "default" | "wide" | "full";
  /** 제목 옆 고른 수 등 — 제목 바로 옆에 붙는다. 대화상자의 접근 가능한 제목에는 포함하지 않는다. */
  titleAside?: ReactNode;
  /**
   * 창 안에서 한 일의 결과 한 줄 — 머리 바로 아래(몸통이 스크롤돼도 보인다). 창이 열려 있으면 창 밖은 흐린 바탕 뒤라,
   * 화면의 알림 줄 대신 여기에 찍는다(교재 세부 편집 검토 2026-12-10 F1).
   */
  notice?: ReactNode;
  /** `warn` 은 막힘 · 실패(주의 노랑), `done` 은 끝난 일(초록). */
  noticeTone?: "done" | "warn";
  /**
   * 머리 단추를 이 id 의 폼 제출 단추로 — [취소] [저장]처럼 머리 단추가 폼을 보내는 창(교재 설정). 누르면 `onClose` 대신
   * 폼의 `submit` 이 돈다. 폼 안에서 Enter 를 쳐도 같다.
   */
  doneForm?: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const masked = useContext(WorkspaceMasked);
  useEffect(() => {
    if (masked) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    // 되돌릴 수 없는 일을 거는 창은 [취소]에 — 버릇처럼 Enter 를 쳐도 걸리지 않는다(검토 2026-12-10 F3)
    (cancelRef.current ?? doneRef.current)?.focus();
    const opener = returnFocus.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [masked, returnFocus]);
  if (masked) return null;
  const done = doneForm ? (
    <button
      ref={doneRef}
      type="submit"
      form={doneForm}
      data-tone={doneTone}
      disabled={doneDisabled}
    >
      {doneLabel}
    </button>
  ) : (
    <button
      ref={doneRef}
      type="button"
      data-tone={doneTone}
      disabled={doneDisabled}
      onClick={onClose}
    >
      {doneLabel}
    </button>
  );
  return (
    <dialog
      ref={dialogRef}
      className={s.dialog}
      data-size={size}
      data-phone={phone === "fit" ? "fit" : undefined}
      data-width={width}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        (onCancel ?? onClose)();
      }}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        {titleAside ? <span className={s.titleAside}>{titleAside}</span> : null}
        {headerAction || cancelLabel ? (
          <div className={s.headActions}>
            {headerAction && (
              <button
                type="button"
                data-tone="plain"
                onClick={headerAction.onClick}
              >
                {headerAction.label}
              </button>
            )}
            {cancelLabel && (
              <button
                ref={doneTone === "danger" ? cancelRef : undefined}
                type="button"
                data-tone="plain"
                onClick={onCancel ?? onClose}
              >
                {cancelLabel}
              </button>
            )}
            {done}
          </div>
        ) : (
          done
        )}
      </header>
      {notice ? (
        <p role="status" className={s.notice} data-tone={noticeTone}>
          {notice}
        </p>
      ) : null}
      <div className={s.body}>{children}</div>
      {footer && <footer className={s.footer}>{footer}</footer>}
    </dialog>
  );
}
