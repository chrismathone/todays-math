import type { ReactNode } from "react";

import MakerHead from "../maker/MakerHead";
import { useBoardTop } from "../maker/useBoardTop";
import m from "../maker/maker.module.css";
import l from "./library.module.css";

export type LibraryKind = "passage" | "listening";

/** 자료함의 틀(Hi-fi H3) — 머리 / 왼쪽 목록(찾기 · 목록 · 등록) | 상세. 지문과 듣기가 같이 쓴다. */
export default function LibraryFrame({
  name,
  nav,
  actions,
  notice,
  kinds,
  filters,
  list,
  loading,
  foot,
  children,
}: {
  name: "지문" | "듣기";
  nav?: ReactNode;
  actions?: ReactNode;
  notice?: ReactNode;
  kinds?: ReactNode;
  filters: ReactNode;
  list: ReactNode;
  loading: boolean;
  foot?: ReactNode;
  children: ReactNode;
}) {
  const board = useBoardTop();
  return (
    <>
      <MakerHead nav={nav}>{actions}</MakerHead>
      {notice}
      <div ref={board} className={`${m.board} ${l.layout}`}>
        <section
          aria-label={`${name} 목록`}
          aria-busy={loading}
          className={l.side}
        >
          <div className={l.tools}>
            {kinds}
            {filters}
          </div>
          <div className={l.scroll}>{list}</div>
          {foot ? <div className={l.foot}>{foot}</div> : null}
        </section>
        <section aria-label={`${name} 상세`} className={l.detail}>
          {children}
        </section>
      </div>
    </>
  );
}

/** 지문 | 듣기 — 듣기 권한이 없으면 고를 것이 없어 그리지 않는다. */
export function LibraryKinds({
  kind,
  onChange,
}: {
  kind: LibraryKind;
  onChange: (kind: LibraryKind) => void;
}) {
  return (
    <div role="group" aria-label="자료 종류" className={`${m.seg} ${l.kinds}`}>
      {(["passage", "listening"] as const).map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={kind === item}
          onClick={() => {
            if (kind !== item) onChange(item);
          }}
        >
          {item === "passage" ? "지문" : "듣기"}
        </button>
      ))}
    </div>
  );
}

export function LibraryRow({
  title,
  side,
  selected,
  disabled,
  onSelect,
}: {
  title: string;
  side: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={l.row}
        aria-pressed={selected}
        disabled={disabled}
        title={title}
        onClick={onSelect}
      >
        <strong>{title}</strong>
        <span>{side}</span>
      </button>
    </li>
  );
}

export function LibraryEmpty({ children }: { children: ReactNode }) {
  return (
    <div className={l.empty}>
      <h2>자료가 없습니다</h2>
      <div className={l.emptyActions}>{children}</div>
    </div>
  );
}
