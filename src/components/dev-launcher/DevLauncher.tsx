"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { DevPage } from "@/lib/devLauncher/registry";
import s from "./dev-launcher.module.css";

/*
 * 개발 화면 바로가기 — 떠 있는 단추 하나와 `/dev` 화면 목록(원장님 2026-12-11).
 *
 *   «플로팅버튼으로 아직 메뉴에 없는 이런 /dev/ 에 있는 기능들을 들어갈 수 있게 해줘 리스트형태로.
 *    버튼 위치는 마음대로 옮기게 해주고. 왜냐면 주소를 다 외우지 못해»
 *
 * - 누구에게 서나는 서버가 정한다(`DevLauncherGate`) — 여기는 받은 목록을 그릴 뿐이고 목록 파일을 가져오지 않는다.
 * - 목록은 공용 고르기 창(`PickerDialog`, D-159). 줄은 그 주소로 가는 링크다 — 누르면 화면을 새로 받는다
 *   (`/dev` 화면은 저마다 서버에서 출입을 다시 가린다).
 * - 단추째 잡아 끈다 — 손잡이 표지(⠿ · ≡)는 두지 않는다(원장님 2026-12-08). 6px 넘게 움직여야 끌기이고 그 전에
 *   떼면 누르기다. 끈 뒤 따라오는 누르기는 버린다. 키보드는 Alt+방향키(공용 끌기 `useReorder` 와 같은 꼴).
 * - 놓은 자리는 «가까운 모서리에서의 거리»로 이 브라우저에 남긴다 — 창 크기를 바꿔도 그 모서리에 붙어 있다.
 *   창이 그 거리보다 좁아지면 CSS 가 화면 안으로 당긴다(`dev-launcher.module.css` 의 clamp) — 잃어버리지 않는다.
 * - 다른 화면 안에 실린 틀(iframe)과 인쇄에서는 서지 않는다.
 */

export const DEV_LAUNCHER_SPOT_KEY = "dev-launcher-spot-v1";

type Spot = {
  h: "left" | "right";
  dx: number;
  v: "top" | "bottom";
  dy: number;
};
type Box = { left: number; top: number };
type Size = { width: number; height: number };

/**
 * 처음 자리 — 오른쪽 아래, 문제은행의 떠 있는 «담기 바구니»(오른쪽 24px · 아래 20 ~ 72px) 바로 위.
 * 아래 오른쪽 구석에는 바구니 · 내보내기 알림이 서므로 그 위에 쌓는다(`dev-launcher.module.css` 의 기본값과 같다).
 */
const DEFAULT_SPOT: Spot = { h: "right", dx: 24, v: "bottom", dy: 88 };
/** 화면 가장자리와의 최소 틈 */
const EDGE = 8;
/** 이만큼 움직여야 끌기다 — 그 아래는 누르다 흔들린 것 */
const DRAG_START = 6;
const KEY_STEP = 24;
const KEY_MOVES: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/* ── 자리 저장 — 저장소를 바깥 스토어로 읽는다(print-check 목록 · 로그인 폼과 같은 수법) ── */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 다른 창에서 옮긴 자리도 따라간다
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
function readSpot(): string {
  try {
    return window.localStorage.getItem(DEV_LAUNCHER_SPOT_KEY) ?? "";
  } catch {
    return "";
  }
}
/** 남겼으면 true — 저장이 막힌 브라우저에서는 false(부르는 쪽이 창이 떠 있는 동안만 기억한다). */
function saveSpot(spot: Spot): boolean {
  try {
    window.localStorage.setItem(DEV_LAUNCHER_SPOT_KEY, JSON.stringify(spot));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}
function parseSpot(raw: string): Spot {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return DEFAULT_SPOT;
    const { h, dx, v, dy } = value as Record<string, unknown>;
    const distance = (n: unknown): n is number =>
      typeof n === "number" && Number.isFinite(n) && n >= 0;
    if (
      (h === "left" || h === "right") &&
      (v === "top" || v === "bottom") &&
      distance(dx) &&
      distance(dy)
    )
      return { h, dx, v, dy };
  } catch {
    /* 깨진 값은 처음 자리로 */
  }
  return DEFAULT_SPOT;
}

const subscribeNever = () => () => {};
/** 수화가 끝났고 맨 위 창인가 — 서버 그림과 다른 화면 안의 틀에서는 서지 않는다. */
const inTopWindow = () => window.self === window.top;

/* ── 자리 셈 — 고정 배치의 기준은 스크롤 막대를 뺀 화면이다 ── */
function viewport(): Size {
  const root = document.documentElement;
  return {
    width: root.clientWidth || window.innerWidth,
    height: root.clientHeight || window.innerHeight,
  };
}
function clampBox(box: Box, size: Size): Box {
  const view = viewport();
  const maxLeft = Math.max(EDGE, view.width - size.width - EDGE);
  const maxTop = Math.max(EDGE, view.height - size.height - EDGE);
  return {
    left: Math.min(Math.max(box.left, EDGE), maxLeft),
    top: Math.min(Math.max(box.top, EDGE), maxTop),
  };
}
/** 왼쪽 · 위 좌표 → 가까운 모서리에서의 거리 */
function spotOf(box: Box, size: Size): Spot {
  const view = viewport();
  const right = view.width - box.left - size.width;
  const bottom = view.height - box.top - size.height;
  return {
    h: box.left <= right ? "left" : "right",
    dx: Math.max(0, Math.round(Math.min(box.left, right))),
    v: box.top <= bottom ? "top" : "bottom",
    dy: Math.max(0, Math.round(Math.min(box.top, bottom))),
  };
}

/** 찾기 — 띄어쓰기 · 대소문자를 가리지 않는다 */
const fold = (text: string) => text.toLowerCase().replace(/\s+/g, "");

type Gesture = Box &
  Size & { id: number; x: number; y: number; moved: boolean };

export default function DevLauncher({
  pages,
  groups,
  hiddenCount,
}: {
  /** 이 빌드에서 열리는 화면 — 서버가 골라 준다 */
  pages: readonly DevPage[];
  groups: readonly { id: string; label: string }[];
  /** 이 빌드에 없어 목록에서 뺀 수(운영에서 «개발 서버에서만») */
  hiddenCount: number;
}) {
  const shown = useSyncExternalStore(subscribeNever, inTopWindow, () => false);
  const saved = parseSpot(useSyncExternalStore(subscribe, readSpot, () => ""));
  /** 저장이 막힌 브라우저에서 옮긴 자리 — 이 창이 떠 있는 동안만 */
  const [unsaved, setUnsaved] = useState<Spot | null>(null);
  const spot = unsaved ?? saved;
  const [open, setOpen] = useState(false);
  const [dragBox, setDragBox] = useState<Box | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null);
  /** 끈 뒤 따라오는 누르기 하나를 버린다 */
  const dropClick = useRef(false);

  if (!shown || pages.length === 0) return null;

  function moveTo(next: Spot) {
    setUnsaved(saveSpot(next) ? null : next);
  }
  function pointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const rect = event.currentTarget.getBoundingClientRect();
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
    };
    dropClick.current = false;
    // 손가락이 단추 밖으로 나가도 움직임 · 떼기를 이 단추가 받는다
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function boxAt(g: Gesture, event: ReactPointerEvent<HTMLButtonElement>) {
    return clampBox(
      { left: g.left + event.clientX - g.x, top: g.top + event.clientY - g.y },
      g,
    );
  }
  function pointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.id) return;
    if (!g.moved) {
      if (Math.hypot(event.clientX - g.x, event.clientY - g.y) < DRAG_START)
        return;
      g.moved = true;
    }
    setDragBox(boxAt(g, event));
  }
  function pointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.id) return;
    gesture.current = null;
    if (!g.moved) return;
    dropClick.current = true;
    moveTo(spotOf(boxAt(g, event), g));
    setDragBox(null);
  }
  function pointerCancel() {
    gesture.current = null;
    setDragBox(null);
  }
  function click(event: ReactMouseEvent<HTMLButtonElement>) {
    // 키보드 누르기(detail 0)는 끌기와 상관없다
    const afterDrag = dropClick.current && event.detail !== 0;
    dropClick.current = false;
    if (!afterDrag) setOpen(true);
  }
  function keyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const move = KEY_MOVES[event.key];
    if (!move || !event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const size = { width: rect.width, height: rect.height };
    const box = clampBox(
      {
        left: rect.left + move[0] * KEY_STEP,
        top: rect.top + move[1] * KEY_STEP,
      },
      size,
    );
    moveTo(spotOf(box, size));
  }

  const style = (
    dragBox
      ? { left: `${dragBox.left}px`, top: `${dragBox.top}px` }
      : {
          "--dev-launcher-dx": `${spot.dx}px`,
          "--dev-launcher-dy": `${spot.dy}px`,
        }
  ) as CSSProperties;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={s.button}
        style={style}
        data-h={dragBox ? undefined : spot.h}
        data-v={dragBox ? undefined : spot.v}
        data-dragging={dragBox ? "" : undefined}
        title="누르면 목록 · 끌면 자리 옮기기(Alt+방향키)"
        aria-haspopup="dialog"
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerCancel}
        onClick={click}
        onKeyDown={keyDown}
      >
        개발 화면
      </button>
      {open ? (
        <DevPageList
          pages={pages}
          groups={groups}
          hiddenCount={hiddenCount}
          returnFocus={buttonRef}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

/** 목록 창 — 열 때마다 새로 서므로 찾던 말은 남지 않는다. */
function DevPageList({
  pages,
  groups,
  hiddenCount,
  returnFocus,
  onClose,
}: {
  pages: readonly DevPage[];
  groups: readonly { id: string; label: string }[];
  hiddenCount: number;
  returnFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const findRef = useRef<HTMLInputElement>(null);
  const headId = useId();
  const here = useSyncExternalStore(
    subscribeNever,
    () => window.location.pathname,
    () => "",
  );

  // 마우스 · 키보드로 쓰는 화면에서는 곧장 찾을 수 있게 — 손가락 화면은 자판이 목록을 가리므로 그대로 둔다.
  // 고르기 창이 닫기 단추에 초점을 준 뒤에 돈다(자식의 효과가 먼저다).
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches)
      findRef.current?.focus();
  }, []);

  const sections = useMemo(() => {
    const needle = fold(query);
    return groups
      .map((group) => ({
        ...group,
        pages: pages.filter(
          (page) =>
            page.group === group.id &&
            (!needle ||
              fold(page.title).includes(needle) ||
              page.path.toLowerCase().includes(needle) ||
              fold(group.label).includes(needle)),
        ),
      }))
      .filter((section) => section.pages.length > 0);
  }, [groups, pages, query]);
  const found = sections.reduce(
    (sum, section) => sum + section.pages.length,
    0,
  );

  return (
    <PickerDialog
      title="개발 화면 바로가기"
      titleAside={<span className={s.count}>{found}개</span>}
      onClose={onClose}
      returnFocus={returnFocus}
      footer={
        <>
          <span>단추는 끌어서 옮깁니다. 키보드는 Alt+방향키.</span>
          {hiddenCount > 0 ? (
            <span>나머지 {hiddenCount}개는 개발 서버에서만 열립니다.</span>
          ) : null}
        </>
      }
    >
      <div className={s.find}>
        <input
          ref={findRef}
          type="search"
          className={s.findInput}
          aria-label="개발 화면 찾기"
          placeholder="이름 · 주소로 찾기"
          maxLength={60}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {found === 0 ? (
        <p role="status" className={s.none}>
          찾는 화면이 없습니다.
        </p>
      ) : (
        <nav aria-label="개발 화면" className={s.list}>
          {sections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={`${headId}-${section.id}`}
            >
              <h3 id={`${headId}-${section.id}`} className={s.groupHead}>
                {section.label}
                <span className={s.groupCount}>{section.pages.length}</span>
              </h3>
              <ul className={s.rows}>
                {section.pages.map((page) => (
                  <li key={page.path}>
                    {/* 새로 받는 이동 — `/dev` 화면은 저마다 서버에서 출입을 다시 가린다 */}
                    <a
                      href={page.path}
                      className={s.row}
                      aria-current={here === page.path ? "page" : undefined}
                      onClick={(event) => {
                        // 새 탭 · 새 창으로 여는 누르기는 목록을 그대로 둔다
                        if (
                          event.button === 0 &&
                          !event.metaKey &&
                          !event.ctrlKey &&
                          !event.shiftKey &&
                          !event.altKey
                        )
                          onClose();
                      }}
                    >
                      <span className={s.rowTitle}>{page.title}</span>
                      <span className={s.rowPath}>{page.path}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      )}
    </PickerDialog>
  );
}
