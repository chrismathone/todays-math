"use client";

import {
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import s from "./ExamBuilder.module.css";

const preferenceKey = "today-math-exam-scope-width";
const minShare = 35;
const maxShare = 65;
const defaultShare = () => 52;
const subscribe = () => () => {};

function readShare() {
  try {
    const share = Number(localStorage.getItem(preferenceKey));
    if (Number.isInteger(share) && share >= minShare && share <= maxShare)
      return share;
  } catch {
    // Browser storage is optional.
  }
  return defaultShare();
}

function saveShare(share: number) {
  try {
    localStorage.setItem(preferenceKey, String(share));
  } catch {
    // The separator still works for the current visit.
  }
}

export default function ScopeSplit({
  pickerId,
  picker,
  conditions,
  focusRef,
}: {
  pickerId: string;
  picker: ReactNode;
  conditions: ReactNode;
  focusRef: Ref<HTMLElement>;
}) {
  const savedShare = useSyncExternalStore(subscribe, readShare, defaultShare);
  const [adjustedShare, setShare] = useState<number>();
  const share = adjustedShare ?? savedShare;
  const drag = useRef<{
    x: number;
    share: number;
    width: number;
    latest: number;
  }>(null);

  function resize(value: number) {
    const next = Math.min(maxShare, Math.max(minShare, Math.round(value)));
    setShare(next);
    return next;
  }

  return (
    <section
      ref={focusRef}
      tabIndex={-1}
      aria-label="범위와 조건"
      className={s.scopeSplit}
      data-scope-layout
      style={
        {
          "--scope-share": `${share}fr`,
          "--conditions-share": `${100 - share}fr`,
        } as CSSProperties
      }
    >
      {picker}
      <div
        className={s.scopeDivider}
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="범위 카드 폭"
        aria-controls={pickerId}
        aria-valuemin={minShare}
        aria-valuemax={maxShare}
        aria-valuenow={share}
        aria-valuetext={`범위 카드 ${share}%`}
        title="경계를 끌거나 좌우 방향키로 폭을 조절합니다."
        onKeyDown={(event) => {
          const position: Record<string, number> = {
            ArrowLeft: share - 4,
            ArrowRight: share + 4,
            Home: minShare,
            End: maxShare,
          };
          const next = position[event.key];
          if (next === undefined) return;
          event.preventDefault();
          const changed = resize(next);
          if (drag.current) drag.current.latest = changed;
          if (changed !== share) saveShare(changed);
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          const divider = event.currentTarget;
          const width =
            (divider.parentElement?.clientWidth ?? 0) - divider.offsetWidth;
          if (width <= 0) return;
          drag.current = { x: event.clientX, share, width, latest: share };
          divider.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (start && event.currentTarget.hasPointerCapture(event.pointerId))
            start.latest = resize(
              start.share + ((event.clientX - start.x) / start.width) * 100,
            );
        }}
        onLostPointerCapture={() => {
          const start = drag.current;
          drag.current = null;
          if (start) saveShare(start.latest);
        }}
      />
      {conditions}
    </section>
  );
}
