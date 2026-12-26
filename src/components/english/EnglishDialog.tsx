"use client";

import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { WorkspaceMasked } from "@/components/unified/WorkspaceMasked";
import { createPortal } from "react-dom";

import Icon from "@/components/unified/WorkspaceIcon";
import w from "@/components/unified/Workroom.module.css";

/**
 * 오늘의 영어의 작은 창(새 시험 등록 · 자료 추가 · 출제 설정 · 인쇄) — 작업실 창(`.dialog`)의 틀·제목·닫기 단추를
 * 그대로 쓴다(D-07 새 모양 없음). `ConfirmDialog` 와 같은 결: 열려 있는 동안만 그리고 `showModal()`,
 * Esc·«창 닫기»·배경 누르기로 닫고, 닫히면 초점을 `returnFocus` 로 돌린다. 창은 작업실 뿌리로 옮겨 그린다.
 *
 * 브라우저가 스스로 닫는 때가 있다 — Esc 를 거듭 누르면 둘째 `cancel` 은 막을 수 없다(닫기 감시자). 그때 바쁘거나
 * (`busy`) 부모가 닫기를 받아들이지 않으면(저장하지 않은 글을 묻는 중) **다시 연다** — 닫힌 창이 상태만 남아
 * 화면이 죽지 않게(검토 2026-10-06 «사진에서 글 읽기»). 다시 열면 브라우저가 초점을 첫 단추로 옮기므로,
 * 마지막으로 있던 자리(글 칸의 커서)로 되돌린다.
 */
export default function EnglishDialog({
  title,
  kicker,
  busy = false,
  className,
  returnFocus,
  onClose,
  children,
}: {
  title: string;
  /** 제목 위 작은 글(«오늘의 영어») */
  kicker?: string;
  busy?: boolean;
  /** 창 틀에 덧붙이는 클래스. 일반 작업 창의 공통 최대 폭을 유지한다. */
  className?: string;
  returnFocus?: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  /** 창 안에서 마지막으로 초점이 있던 자리 — 스스로 닫힌 창을 다시 열 때 그리로 돌아간다 */
  const lastFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [host] = useState(workspaceHost);

  const masked = useContext(WorkspaceMasked);
  useEffect(() => {
    if (masked) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const first = dialog.querySelector<HTMLElement>(
      "input:not([type=hidden]), select, textarea, [role=tab][aria-selected=true], a[href], button:not([aria-label='창 닫기'])",
    );
    first?.focus();
    const opener = returnFocus?.current;
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [masked, host, returnFocus]);
  if (masked) return null;

  if (!host) return null;
  return createPortal(
    <dialog
      ref={dialogRef}
      className={className ? `${w.dialog} ${className}` : w.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClose={(event) => {
        const dialog = event.currentTarget;
        if (dialog.open) return;
        if (!busy) onClose();
        // 부모가 닫았으면 창은 이미 문서에 없다. 남아 있으면 닫을 수 없는 때다 — 다시 연다
        window.setTimeout(() => {
          if (!dialog.isConnected || dialog.open) return;
          // 여는 순간 브라우저가 초점을 옮긴다(그 초점도 «마지막 자리»로 적힌다) — 그 전에 집어 둔다
          const last = lastFocus.current;
          dialog.showModal();
          if (last?.isConnected && dialog.contains(last))
            last.focus({ preventScroll: true });
        }, 0);
      }}
      onFocus={(event) => {
        if (
          event.target instanceof HTMLElement &&
          event.target !== event.currentTarget
        )
          lastFocus.current = event.target;
      }}
      onPointerDown={(event) => {
        pressedOutside.current =
          event.target === event.currentTarget &&
          isOutside(event, event.currentTarget);
      }}
      onClick={(event) => {
        const pressed = pressedOutside.current;
        pressedOutside.current = false;
        if (
          pressed &&
          !busy &&
          event.target === event.currentTarget &&
          isOutside(event, event.currentTarget)
        )
          onClose();
      }}
    >
      <div className={w.dialogHeading}>
        <div>
          {kicker && <span>{kicker}</span>}
          <h2 id={titleId}>{title}</h2>
        </div>
        <button
          type="button"
          aria-label="창 닫기"
          disabled={busy}
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>,
    host,
  );
}

function workspaceHost(): Element | null {
  if (typeof document === "undefined") return null;
  return (
    (w.workspace ? document.querySelector(`.${w.workspace}`) : null) ??
    document.body
  );
}

function isOutside(
  point: { clientX: number; clientY: number },
  dialog: HTMLDialogElement,
) {
  const box = dialog.getBoundingClientRect();
  return (
    point.clientX < box.left ||
    point.clientX > box.right ||
    point.clientY < box.top ||
    point.clientY > box.bottom
  );
}
