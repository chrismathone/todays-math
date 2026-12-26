import type { ReactNode } from "react";
import s from "./WorkspacePageHeader.module.css";

type Props = {
  title: string;
  /** 머리 아래 보조 문장 — 없으면 줄을 그리지 않는다(원장님 2026-12-26 «보조멘트 제거») */
  description?: string;
  titleId?: string;
  hidden?: boolean;
  children?: ReactNode;
};

export default function WorkspacePageHeader({
  title,
  description,
  titleId,
  hidden,
  children,
}: Props) {
  return (
    <header className={s.header} hidden={hidden} data-workspace-page-header>
      <div className={s.copy}>
        <h1 id={titleId}>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className={s.actions}>{children}</div>}
    </header>
  );
}
