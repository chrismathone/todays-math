/**
 * 순서 바꾸기 끌기(`useReorder`)를 jsdom 에서 재는 도구 — 포인터 이벤트와 상자.
 *
 * jsdom 에는 배치가 없어 상자를 손으로 준다. 포인터 이벤트(`PointerEvent`)는 jsdom 에 있어 좌표를 그대로 넘긴다.
 * 끄는 동안의 움직임 · 떼기는 브라우저처럼 손잡이(포인터를 붙잡은 곳)에 보낸다.
 */
import { fireEvent } from "@testing-library/react";
import { vi } from "vitest";

export function box(
  el: Element,
  left: number,
  top: number,
  right: number,
  bottom: number,
) {
  return vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    left,
    top,
    right,
    bottom,
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
    toJSON: () => ({}),
  } as DOMRect);
}

type PointerInit = {
  pointerType?: "mouse" | "touch" | "pen";
  pointerId?: number;
  button?: number;
  detail?: number;
};

export function pointer(
  type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel",
  target: Element,
  x: number,
  y: number,
  init: PointerInit = {},
) {
  return fireEvent[type](target, {
    clientX: x,
    clientY: y,
    pointerId: 1,
    button: 0,
    pointerType: "mouse",
    isPrimary: true,
    ...init,
  });
}

/** 누르고 → (지나는 자리들) → 놓을 자리에서 뗀다. 움직임과 떼기는 손잡이로 간다(포인터 붙잡기). */
export function drag(
  handle: Element,
  from: [number, number],
  ...path: [number, number][]
) {
  pointer("pointerDown", handle, ...from);
  for (const point of path) pointer("pointerMove", handle, ...point);
  const end = path.at(-1) ?? from;
  pointer("pointerUp", handle, ...end);
}

/** 놓을 자리 막대(공용 `ReorderOverlay`) — 없으면 null. */
export const dropMark = (container: ParentNode = document) =>
  container.querySelector<HTMLElement>("[data-reorder-drop]");
