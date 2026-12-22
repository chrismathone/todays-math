"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import {
  dropAt,
  dropBar,
  dropGap,
  gapIndex,
  reorderKeyStep,
  type ReorderAxis,
  type ReorderBox,
  type ReorderEdge,
  type ReorderRect,
} from "./reorderMath";
import s from "./reorder.module.css";

/*
 * 순서 바꾸기 끌기 — 공용 한 벌(원장님 2026-12-08 «끌어 옮기기 방식이 두 가지 남았다 — 하나로 합쳐»).
 *
 * 쓰는 곳: ① 작업실 «쪽 순서»(StudioPageOrderStep) · ④ «문제 순서» 목록(WorksheetEditor) · ④ 미리보기 지면
 * (PreviewReorder) · 시험지 만들기 검토 목록과 순서표(ExamBuilder) · 총평 블록 순서(TemplateEditor) · 시험지 만들기
 * Hi-fi 시안 순서표(/dev — SimpleHifi).
 *
 * - 끄는 장치는 포인터 이벤트 하나(`setPointerCapture`) — 마우스 · 손가락 · 펜이 한 길이다. 브라우저 끌어 놓기(HTML5 DnD)는
 *   손가락에서 믿을 수 없고 끄는 그림 · 저절로 넘기기를 우리가 못 정한다. 시험지 만들기의 포인터 끌기
 *   (옛 `useQuestionReorder` — 이것으로 대신하고 지웠다)를 넓혔다.
 * - 줄째 끌기(원장님 2026-12-08 «손잡이 없어도 드래그드랍가능하게» · «점 여섯개도 넣지마») — 목록의 줄(행 · 카드)
 *   전체가 끄는 판(`surface`)이다. 손잡이(⠿)는 두지 않는다. 줄 안의 단추 · 링크 · 입력 칸 · 고르기 칸
 *   (`[data-reorder-ignore]` 로 표지한 곳도)을 누르면 끌지 않고 그 컨트롤이 제 일을 한다.
 * - 판(줄 · 쪽 카드 · 미리보기 지면)은 마우스는 4px 움직이면, 손가락은 길게 눌러야 끌린다 — 쓸어 넘기기를 막지
 *   않으려고. 작은 손잡이(순서표의 번호 단추)는 손가락도 4px 움직이면 끌린다(`touch-action: none`).
 * - 끌지 않고 떼면 누르기는 원래 일을 한다. 끈 뒤 따라오는 누르기는 버린다(키보드 누르기 detail 0 은 그대로).
 * - 놓을 자리는 항목의 반으로 앞 · 뒤(`reorderMath`), 제자리 틈은 표시도 옮기기도 없다. 칸 밖에서 떼면 그대로.
 * - 모양은 ① «쪽 순서»의 것 — 4px 강조색 막대 · 옅은 테두리, 끄는 항목 0.35. 인쇄에서는 숨는다.
 * - 키보드는 한 꼴 — Alt+방향키 한 칸(목록 ↑ ↓, 가로 띠 ← →). 줄째 끌기는 줄에 걸려 있어 줄 안 어느 단추에
 *   초점이 있어도 그 줄이 옮겨진다(글 칸 · 고르기 칸의 Alt+방향키는 그 칸의 것). 옮긴 뒤 초점은 옮긴 줄의 같은
 *   컨트롤로 — 그것이 흐려졌으면 줄로(초점을 받는 줄일 때만). 옮기면 화면 읽기 프로그램에 알린다.
 * - Esc · pointercancel 은 그만두기. 칸 가장자리(56px)에 닿으면 그 칸(없으면 문서)을 저절로 넘긴다.
 *
 * 끄는 동안 부르는 쪽은 다시 그려지지 않는다 — 막대는 `overlay` 안에서만 그려지고, 끄는 항목의 흐림은 DOM 표지
 * (`data-reorder-dragging`)로 단다.
 */

export type ReorderMove = {
  from: number;
  /** 옮긴 뒤의 자리 */
  to: number;
  /** `to - from` — `moveItem(list, from, offset)` 에 그대로 넘긴다 */
  offset: number;
  /** 놓은 틈(0 = 맨 앞, 길이 = 맨 뒤) */
  gap: number;
};
export type ReorderItemBox = ReorderBox & { element?: Element };

export type UseReorderOptions = {
  /** 세로 목록 `y`(위 · 아래 반) · 가로 띠와 격자 `x`(왼쪽 · 오른쪽 반) */
  axis: ReorderAxis;
  /** 항목 수 — 키보드 옮기기의 끝. 없으면(지면 미리보기처럼 키보드를 받지 않는 칸) 키보드로는 옮기지 않는다. */
  count?: number;
  /** 끄는 칸 — 놓을 수 있는 경계이자 자동 넘기기의 기준. 항목은 기본으로 이 안의 `[data-reorder-index]`. */
  root: RefObject<HTMLElement | null> | (() => HTMLElement | null);
  /** 항목 상자를 따로 셈할 때(미리보기의 쪼개진 문항 등). */
  boxes?: () => ReorderItemBox[];
  canDrag?: (index: number) => boolean;
  /** `target` 은 포인터 아래 항목(키보드는 지나치는 이웃). */
  canDrop?: (move: ReorderMove & { target: number }) => boolean;
  onMove: (move: ReorderMove) => void;
  /** 끌기가 시작될 때(포인터가 움직여 — 손가락 판은 길게 눌러) — 끄는 항목을 고르는 칸 등. */
  onStart?: (index: number) => void;
  /** 화면 읽기 알림의 이름 — 기본 «N번». */
  label?: (index: number) => string;
  /** 알림 글. `false` 면 알리지 않는다(부르는 쪽이 따로 알릴 때). */
  announce?: false | ((move: ReorderMove) => string);
  disabled?: boolean;
  /**
   * 끄는 동안 그 항목의 반투명한 사본이 포인터를 따라온다(원장님 2026-12-13 «유령처럼 투명도되서 그대로 보이게»).
   * 제자리의 항목은 그대로 흐리게 남는다. 사본은 같은 부모 안에 붙어 목록의 꼴을 그대로 입는다.
   */
  ghost?: boolean;
};

export type ReorderHandleOptions = {
  /**
   * 넓은 판 — 줄째 끌기의 줄(행 · 카드)이나 누르면 다른 일을 하는 쪽 카드. 손가락은 길게 눌러 끈다.
   * 판 안의 단추 · 입력 칸 등(`CONTROLS`)에서 누르면 끌지 않는다.
   */
  surface?: boolean;
  /** 키보드(Alt+방향키)를 이 손잡이에 걸지 않는다 — 부르는 쪽이 칸 전체에서 받을 때. */
  keys?: boolean;
  className?: string;
};

/**
 * 끄는 판(줄) 안에서 누르면 제 일을 하는 것 — 여기서 누르면 끌지 않는다. 끌 것이 아닌 자리는
 * `data-reorder-ignore` 로 표지한다.
 */
const CONTROLS =
  'button, a[href], input, select, textarea, label, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [data-reorder-ignore]';
/** Alt+방향키가 제 뜻을 갖는 칸(글 칸 · 고르기 칸) — 여기서는 줄을 옮기지 않는다. */
const KEY_OWNERS =
  'select, textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]), [contenteditable]:not([contenteditable="false"])';

/** 누른 자리가 끄는 판 안의 컨트롤인가(판 자신은 아니다). */
function pressesControl(target: EventTarget | null | undefined, grip: Element) {
  if (!(target instanceof Element) || target === grip) return false;
  const control = target.closest(CONTROLS);
  return Boolean(control && control !== grip && grip.contains(control));
}
/** 끄는 판에서 초점 자리까지의 자식 차례 — 옮긴 뒤 같은 자리를 다시 찾는다. */
function pathFrom(grip: Element, node: Element) {
  const path: number[] = [];
  for (
    let at: Element | null = node;
    at && at !== grip;
    at = at.parentElement
  ) {
    const parent: Element | null = at.parentElement;
    if (!parent) return null;
    path.unshift(Array.prototype.indexOf.call(parent.children, at));
  }
  return path;
}
function follow(grip: Element, path: readonly number[]) {
  let at: Element | undefined = grip;
  for (const step of path) at = at?.children[step];
  return at;
}
/** 지금 초점을 받을 수 있는가 — 흐려진 컨트롤은 아니다. */
const usable = (node: Element | null | undefined): node is HTMLElement =>
  node instanceof HTMLElement && !node.matches(":disabled");

const SLOP = 4;
const TOUCH_SLOP = 8;
const LONG_PRESS = 350;
const EDGE = 56;
const STEP = 18;

type Bar = { rect: ReorderRect; edge: ReorderEdge; index: number };
type Snapshot = { bar: Bar | null; message: string };

function createStore() {
  let snapshot: Snapshot = { bar: null, message: "" };
  const listeners = new Set<() => void>();
  return {
    get: () => snapshot,
    set(patch: Partial<Snapshot>) {
      snapshot = { ...snapshot, ...patch };
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
type Store = ReturnType<typeof createStore>;

const EMPTY: Snapshot = { bar: null, message: "" };

/** 놓을 자리 막대와 알림 칸 — 화면 좌표의 막대를 0 크기 기준점에 대어 그린다(담는 칸이 무엇이든 맞다). */
function ReorderOverlay({ store }: { store: Store }) {
  const { bar, message } = useSyncExternalStore(
    store.subscribe,
    store.get,
    () => EMPTY,
  );
  const anchorRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const mark = barRef.current;
    if (!anchor || !mark || !bar) return;
    const origin = anchor.getBoundingClientRect();
    mark.style.left = `${bar.rect.left - origin.left}px`;
    mark.style.top = `${bar.rect.top - origin.top}px`;
    mark.style.width = `${bar.rect.right - bar.rect.left}px`;
    mark.style.height = `${bar.rect.bottom - bar.rect.top}px`;
  }, [bar]);
  return (
    <span ref={anchorRef} className={s.anchor} data-reorder-overlay="">
      {bar && (
        <span
          ref={barRef}
          aria-hidden="true"
          className={s.bar}
          data-reorder-drop={bar.edge}
          data-reorder-target={bar.index}
        />
      )}
      <span className={s.live} aria-live="polite" data-reorder-live="">
        {message}
      </span>
    </span>
  );
}

type Rect = ReorderRect;
const viewport = (): Rect => ({
  left: 0,
  top: 0,
  right: window.innerWidth,
  bottom: window.innerHeight,
});
function intersect(a: Rect, b: Rect): Rect | null {
  const next = {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
  return next.right < next.left || next.bottom < next.top ? null : next;
}
const inside = (rect: Rect, x: number, y: number) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

/** 칸을 가리는(overflow 가 visible 이 아닌) 조상들. */
function clipAncestors(root: HTMLElement) {
  const list: Element[] = [];
  for (
    let node = root.parentElement;
    node && node !== document.documentElement && node !== document.body;
    node = node.parentElement
  ) {
    const style = getComputedStyle(node);
    if (style.overflowX !== "visible" || style.overflowY !== "visible")
      list.push(node);
  }
  return list;
}
/** 칸 가운데 지금 화면에 보이는 부분. */
function visibleRect(root: HTMLElement, clips: readonly Element[]) {
  let rect: Rect | null = intersect(root.getBoundingClientRect(), viewport());
  for (const clip of clips) {
    if (!rect) break;
    rect = intersect(rect, clip.getBoundingClientRect());
  }
  return rect;
}
/** 그 방향으로 넘길 수 있는 가장 가까운 칸(자신 포함). 세로는 없으면 문서. */
function scrollerOf(root: HTMLElement, axis: ReorderAxis): Element | null {
  for (
    let node: HTMLElement | null = root;
    node && node !== document.body && node !== document.documentElement;
    node = node.parentElement
  ) {
    const style = getComputedStyle(node);
    const overflow = axis === "y" ? style.overflowY : style.overflowX;
    const room =
      axis === "y"
        ? node.scrollHeight > node.clientHeight + 1
        : node.scrollWidth > node.clientWidth + 1;
    if (/(auto|scroll|overlay)/.test(overflow) && room) return node;
  }
  return axis === "y" ? document.scrollingElement : null;
}

/**
 * 끄는 항목의 반투명한 사본 — 같은 부모 끝에 붙여 목록의 꼴을 입히고, 화면 좌표에 고정한다.
 * 항목 표지(`data-reorder-*`) · id · 탭 자리를 걷어 놓을 자리 셈 · 초점 · 화면 읽기에 끼지 않게 한다.
 */
function makeGhost(element: Element): HTMLElement | null {
  if (!(element instanceof HTMLElement) || !element.parentElement) return null;
  const rect = element.getBoundingClientRect();
  const ghost = element.cloneNode(true) as HTMLElement;
  const style = getComputedStyle(element);
  for (const node of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")]) {
    node.removeAttribute("id");
    node.removeAttribute("data-reorder-index");
    node.removeAttribute("data-reorder-dragging");
    node.removeAttribute("data-reorder-handle");
    node.removeAttribute("tabindex");
  }
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  ghost.setAttribute("data-reorder-ghost", "");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: "0",
    boxSizing: "border-box",
  });
  // 바탕이 없는 줄(표의 행 등)은 아래 줄의 글과 겹쳐 읽힌다 — 흰 바탕을 깐다
  if (["", "transparent", "rgba(0, 0, 0, 0)"].includes(style.backgroundColor))
    ghost.style.backgroundColor = "#fff";
  // 표의 행은 떼어 내면 열 너비를 잃는다 — 지금 칸 크기를 그대로 박는다
  if (style.display === "table-row")
    [...element.children].forEach((cell, at) => {
      const size = cell.getBoundingClientRect();
      const copy = ghost.children[at];
      if (copy instanceof HTMLElement)
        Object.assign(copy.style, {
          boxSizing: "border-box",
          width: `${size.width}px`,
          height: `${size.height}px`,
        });
    });
  element.parentElement.appendChild(ghost);
  return ghost;
}

type Session = {
  from: number;
  pointerId: number;
  touch: boolean;
  surface: boolean;
  handle: HTMLElement;
  startX: number;
  startY: number;
  x: number;
  y: number;
  started: boolean;
  dirty: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  frame: number | null;
  move: ReorderMove | null;
  marked: Element[];
  ghost: HTMLElement | null;
  root: HTMLElement | null;
  clips: Element[];
  scrollers: [Element | null, Element | null];
  detach: () => void;
};

type PointerLike = {
  /** 누른 자리 — 끄는 판 안의 컨트롤이면 끌지 않는다. */
  target?: EventTarget | null;
  clientX: number;
  clientY: number;
  pointerId: number;
  pointerType: string;
  button: number;
  preventDefault: () => void;
};

export function useReorder(options: UseReorderOptions) {
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  const store = useMemo(() => createStore(), []);
  const session = useRef<Session | null>(null);
  /** 끈 뒤 따라오는 누르기를 버린다 — 다음 누르기(pointerdown)에서 푼다. */
  const dragged = useRef(false);
  /** 키보드로 옮긴 뒤 초점을 되돌릴 자리 — 옮긴 자리와 끄는 판에서의 길. */
  const pendingFocus = useRef<{ to: number; path: number[] | null } | null>(
    null,
  );
  const flip = useRef(false);

  const resolveRoot = () => {
    const { root } = latest.current;
    return typeof root === "function" ? root() : root.current;
  };
  const boxes = (): ReorderItemBox[] => {
    const custom = latest.current.boxes;
    if (custom) return custom();
    const root = resolveRoot();
    if (!root) return [];
    return [...root.querySelectorAll<HTMLElement>("[data-reorder-index]")]
      .map((element) => ({
        index: Number(element.dataset.reorderIndex),
        rect: element.getBoundingClientRect(),
        element,
      }))
      .filter((box) => Number.isInteger(box.index));
  };
  const announce = (text: string) => {
    if (!text) return;
    // 같은 글을 거푸 알려도 읽히게 끝을 번갈아 바꾼다
    flip.current = !flip.current;
    store.set({ message: flip.current ? text : `${text}​` });
  };
  const announceMove = (move: ReorderMove) => {
    const { announce: describe, label } = latest.current;
    if (describe === false) return;
    announce(
      describe
        ? describe(move)
        : `${label ? label(move.from) : `${move.from + 1}번`}, ${move.to + 1}번째로 옮겼습니다.`,
    );
  };

  function target(current: Session) {
    const { axis, canDrop } = latest.current;
    const root = current.root;
    if (!root) return null;
    const visible = visibleRect(root, current.clips);
    if (!visible || !inside(visible, current.x, current.y)) return null;
    const all = boxes();
    const hit = dropAt(all, current.x, current.y, axis);
    if (!hit) return null;
    const gap = dropGap(current.from, hit.index, hit.edge === "after");
    if (gap === null) return null;
    const to = gapIndex(current.from, gap);
    const move = { from: current.from, to, offset: to - current.from, gap };
    if (canDrop && !canDrop({ ...move, target: hit.index })) return null;
    const rect = dropBar(all, hit.index, hit.edge, axis);
    const shown = rect && intersect(rect, visible);
    return {
      move,
      bar: shown ? { rect: shown, edge: hit.edge, index: hit.index } : null,
    };
  }
  /** 사본을 끄는 축으로 포인터만큼 옮긴다(세로 목록은 위아래로만). */
  function placeGhost(current: Session) {
    const ghost = current.ghost;
    if (!ghost) return;
    const dx = latest.current.axis === "x" ? current.x - current.startX : 0;
    const dy = latest.current.axis === "y" ? current.y - current.startY : 0;
    ghost.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  function update(current: Session) {
    const next = target(current);
    current.move = next?.move ?? null;
    const bar = next?.bar ?? null;
    const old = store.get().bar;
    if (
      old?.index !== bar?.index ||
      old?.edge !== bar?.edge ||
      (bar &&
        old &&
        (old.rect.left !== bar.rect.left ||
          old.rect.top !== bar.rect.top ||
          old.rect.right !== bar.rect.right ||
          old.rect.bottom !== bar.rect.bottom))
    )
      store.set({ bar });
  }
  /** 칸 가장자리면 넘긴다 — 넘겼으면 참. */
  function autoScroll(current: Session) {
    let moved = false;
    (["y", "x"] as const).forEach((axis, which) => {
      const scroller = current.scrollers[which];
      if (!scroller) return;
      const own =
        scroller === document.scrollingElement
          ? viewport()
          : scroller.getBoundingClientRect();
      const rect = intersect(own, viewport());
      if (!rect) return;
      const [at, across] =
        axis === "y" ? [current.y, current.x] : [current.x, current.y];
      const [start, end] =
        axis === "y" ? [rect.top, rect.bottom] : [rect.left, rect.right];
      const [crossStart, crossEnd] =
        axis === "y" ? [rect.left, rect.right] : [rect.top, rect.bottom];
      if (across < crossStart - EDGE || across > crossEnd + EDGE) return;
      const reach = Math.min(EDGE, (end - start) / 3);
      let delta = 0;
      if (at < start + reach)
        delta = -Math.ceil(STEP * Math.min(1, (start + reach - at) / reach));
      else if (at > end - reach)
        delta = Math.ceil(STEP * Math.min(1, (at - (end - reach)) / reach));
      if (!delta) return;
      const before = axis === "y" ? scroller.scrollTop : scroller.scrollLeft;
      if (axis === "y") scroller.scrollTop = before + delta;
      else scroller.scrollLeft = before + delta;
      const after = axis === "y" ? scroller.scrollTop : scroller.scrollLeft;
      if (after !== before) moved = true;
    });
    return moved;
  }
  function loop(current: Session) {
    if (typeof requestAnimationFrame !== "function") return;
    current.frame = requestAnimationFrame(() => {
      current.frame = null;
      if (session.current !== current) return;
      const moved = autoScroll(current);
      if (moved || current.dirty) {
        current.dirty = false;
        update(current);
      }
      loop(current);
    });
  }
  function start(current: Session) {
    if (current.started) return;
    current.started = true;
    dragged.current = true;
    if (current.timer) clearTimeout(current.timer);
    current.timer = null;
    const root = resolveRoot();
    current.root = root;
    current.clips = root ? clipAncestors(root) : [];
    current.scrollers = root
      ? [scrollerOf(root, "y"), scrollerOf(root, "x")]
      : [null, null];
    current.marked = boxes()
      .filter((box) => box.index === current.from && box.element)
      .map((box) => box.element!);
    current.marked.forEach((element) =>
      element.setAttribute("data-reorder-dragging", ""),
    );
    if (latest.current.ghost && current.marked[0])
      current.ghost = makeGhost(current.marked[0]);
    placeGhost(current);
    if (s.active) document.documentElement.classList.add(s.active);
    latest.current.onStart?.(current.from);
    update(current);
    loop(current);
  }
  function end(current: Session, cancel: boolean) {
    if (session.current !== current) return;
    session.current = null;
    current.detach();
    if (current.timer) clearTimeout(current.timer);
    if (current.frame !== null && typeof cancelAnimationFrame === "function")
      cancelAnimationFrame(current.frame);
    try {
      if (current.handle.hasPointerCapture?.(current.pointerId))
        current.handle.releasePointerCapture(current.pointerId);
    } catch {
      // 이미 풀렸다
    }
    current.marked.forEach((element) =>
      element.removeAttribute("data-reorder-dragging"),
    );
    current.ghost?.remove();
    current.ghost = null;
    if (s.active) document.documentElement.classList.remove(s.active);
    if (store.get().bar) store.set({ bar: null });
    // 끈 뒤 따라오는 누르기는 다음 누르기(어디서든)까지 버린다
    if (current.started)
      window.addEventListener(
        "pointerdown",
        () => {
          dragged.current = false;
        },
        { capture: true, once: true },
      );
    const move = current.started && !cancel ? current.move : null;
    if (!move) return;
    latest.current.onMove(move);
    announceMove(move);
  }

  /**
   * 누르기 — 손잡이에서(또는 부르는 쪽이 고른 판 · 줄에서). 움직여야(손가락 판은 길게 눌러야) 끌기가 시작된다.
   * 판 안의 컨트롤을 누른 것이면 아무것도 하지 않는다 — 그 컨트롤의 기본 동작(초점 · 누르기)이 그대로 간다.
   */
  function begin(
    event: PointerLike,
    index: number,
    handle: HTMLElement,
    surface = false,
  ) {
    dragged.current = false;
    const { disabled, count, canDrag } = latest.current;
    if (session.current || disabled) return;
    if (event.button !== 0) return;
    if (pressesControl(event.target, handle)) return;
    if (
      index < 0 ||
      (count !== undefined && index >= count) ||
      (canDrag && !canDrag(index))
    )
      return;
    const touch = event.pointerType === "touch";
    if (!touch) {
      // 글자 고르기 · 그림 끌기를 막는다 — 초점은 손으로 옮긴다
      event.preventDefault();
      handle.focus({ preventScroll: true });
    }
    try {
      handle.setPointerCapture?.(event.pointerId);
    } catch {
      // 붙잡지 못해도 창의 움직임으로 따라간다
    }
    const current: Session = {
      from: index,
      pointerId: event.pointerId,
      touch,
      surface,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      started: false,
      dirty: false,
      timer: null,
      frame: null,
      move: null,
      marked: [],
      ghost: null,
      root: null,
      clips: [],
      scrollers: [null, null],
      detach: () => {},
    };
    const mine = (e: PointerEvent) => e.pointerId === current.pointerId;
    const onMove = (e: PointerEvent) => {
      if (!mine(e)) return;
      current.x = e.clientX;
      current.y = e.clientY;
      if (!current.started) {
        const moved = Math.hypot(
          current.x - current.startX,
          current.y - current.startY,
        );
        if (current.touch && current.surface) {
          // 길게 누르기 전에 움직였다 — 끌기가 아니라 넘기기
          if (moved > TOUCH_SLOP) end(current, true);
          return;
        }
        if (moved < SLOP) return;
        start(current);
      }
      if (e.cancelable) e.preventDefault();
      placeGhost(current);
      autoScroll(current);
      update(current);
    };
    const onUp = (e: PointerEvent) => {
      if (mine(e)) end(current, false);
    };
    const onCancel = (e: PointerEvent) => {
      if (mine(e)) end(current, true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      end(current, true);
    };
    const onScroll = () => {
      current.dirty = true;
    };
    const onMenu = (e: Event) => {
      if (current.touch) e.preventDefault();
    };
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onCancel, true);
    handle.addEventListener("lostpointercapture", onCancel);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("contextmenu", onMenu, true);
    current.detach = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      handle.removeEventListener("lostpointercapture", onCancel);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("contextmenu", onMenu, true);
    };
    session.current = current;
    if (touch && surface)
      current.timer = setTimeout(() => start(current), LONG_PRESS);
  }

  /** 끈 뒤 브라우저가 보내는 누르기를 버린다 — 버렸으면 참. 키보드 누르기(detail 0)는 그대로. */
  function suppressClick(event: {
    detail: number;
    preventDefault: () => void;
    stopPropagation: () => void;
  }) {
    if (!dragged.current || event.detail === 0) return false;
    event.preventDefault();
    event.stopPropagation();
    return true;
  }

  /**
   * 키보드 — Alt+방향키 한 칸. 이 꼴의 키였으면 참(끝이라 못 가도). 줄에 걸면 줄 안 어느 컨트롤에서 눌러도
   * 그 줄이 옮겨진다 — 글 칸 · 고르기 칸의 Alt+방향키는 그 칸의 것이라 손대지 않는다.
   */
  function keyDown(
    event: ReactKeyboardEvent<HTMLElement> | KeyboardEvent,
    index: number,
  ) {
    const { axis, count, canDrag, canDrop, disabled, onMove } = latest.current;
    const step = reorderKeyStep(event, axis);
    if (step === null) return false;
    const grip =
      event.currentTarget instanceof Element ? event.currentTarget : null;
    const origin = event.target instanceof Element ? event.target : null;
    if (origin && origin !== grip && origin.closest(KEY_OWNERS)) return false;
    event.preventDefault();
    const to = index + step;
    if (
      disabled ||
      count === undefined ||
      to < 0 ||
      to >= count ||
      (canDrag && !canDrag(index))
    )
      return true;
    const move = { from: index, to, offset: step, gap: step > 0 ? to + 1 : to };
    if (canDrop && !canDrop({ ...move, target: to })) return true;
    const pending = {
      to,
      path:
        grip && origin && grip.contains(origin) ? pathFrom(grip, origin) : null,
    };
    pendingFocus.current = pending;
    onMove(move);
    announceMove(move);
    // 옮기기를 받지 않아 다시 그려지지 않았으면 다음 그리기에서 초점을 빼앗지 않는다
    if (typeof requestAnimationFrame === "function")
      requestAnimationFrame(() => {
        if (pendingFocus.current === pending) pendingFocus.current = null;
      });
    return true;
  }

  /*
   * 키보드로 옮긴 뒤 — 줄 · 손잡이가 다시 그려지며 초점을 잃었으면(옮긴 DOM 은 초점이 풀린다 · 열쇠에 자리가 든
   * 목록은 새로 그린다) 옮긴 자리에서 같은 컨트롤로 되돌린다. 그것이 흐려졌으면(맨 위의 ↑) 끄는 판으로 —
   * 판이 초점을 받지 못하면(tabIndex 없는 줄) 억지로 옮기지 않는다.
   */
  useLayoutEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    const item = resolveRoot()?.querySelector<HTMLElement>(
      `[data-reorder-index="${pending.to}"]`,
    );
    if (!item) return;
    const grip = item.matches("[data-reorder-handle]")
      ? item
      : (item.querySelector<HTMLElement>("[data-reorder-handle]") ?? item);
    const active = document.activeElement;
    if (active && grip.contains(active) && usable(active)) {
      active.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      return;
    }
    const same = pending.path ? follow(grip, pending.path) : grip;
    for (const next of [same, grip]) {
      if (!usable(next)) continue;
      next.focus({ preventScroll: true });
      if (document.activeElement !== next) continue;
      next.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      return;
    }
  });

  // 손가락 판 — 길게 눌러 끌기가 시작된 뒤에는 화면이 밀리지 않게(칸에 미리 걸어 둔다 — 누를 때 걸면 늦다).
  const touchBound = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const root = resolveRoot();
    if (root === touchBound.current) return;
    const hold = (event: TouchEvent) => {
      if (session.current?.started && event.cancelable) event.preventDefault();
    };
    touchBound.current = root;
    root?.addEventListener("touchmove", hold, { passive: false });
    return () => {
      root?.removeEventListener("touchmove", hold);
      touchBound.current = null;
    };
  });

  // 칸이 사라지면 끄던 것을 버린다
  useEffect(
    () => () => {
      if (session.current) end(session.current, true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const overlay = useMemo(() => <ReorderOverlay store={store} />, [store]);

  function handleProps(
    index: number,
    handleOptions: ReorderHandleOptions = {},
  ) {
    const { disabled, canDrag } = options;
    const draggable = !disabled && (!canDrag || canDrag(index));
    const kind = handleOptions.surface ? s.surface : s.handle;
    const className =
      [handleOptions.className, draggable ? kind : undefined]
        .filter(Boolean)
        .join(" ") || undefined;
    return {
      className,
      ...(draggable ? { "data-reorder-handle": "" } : {}),
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) =>
        begin(event, index, event.currentTarget, handleOptions.surface),
      onClickCapture: (event: ReactMouseEvent<HTMLElement>) => {
        suppressClick(event);
      },
      ...(handleOptions.keys === false
        ? {}
        : {
            onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => {
              keyDown(event, index);
            },
          }),
    };
  }
  const itemProps = (index: number) => ({ "data-reorder-index": index });

  return {
    handleProps,
    itemProps,
    begin,
    suppressClick,
    keyDown,
    announce,
    /** 막대와 알림 칸 — 끄는 칸 가까이(같은 모달 · 같은 층 안) 한 번 그린다. */
    overlay,
    /** 지금 끄는 중인가(포인터가 움직여 끌기가 시작됐다). */
    isDragging: () => Boolean(session.current?.started),
  };
}
