"use client";

/**
 * 두 제품의 홈 «오늘 작업»이 같이 쓰는 틀 — 구역 · 할 일 줄 · 이어하기 목록.
 * 제품색은 작업실의 변수(`--learn-*`)가 정한다. 여기에는 과목을 적지 않는다.
 * 🔴 D-30 — 구역과 줄은 누르는 것이 아니다. 줄 전체가 눌리는 것은 `<button>` · `<a>` 뿐이다.
 */
import { useId, type ReactNode, type Ref } from "react";
import { z } from "zod";

import Icon, {
  type WorkspaceIconName,
} from "@/components/unified/WorkspaceIcon";
import {
  storedDocumentKindLabel,
  type PrivateDocumentSummary,
  type StoredLibraryKind,
} from "@/contracts/privateWorkspace.contract";
import { kstNow, monthDay } from "@/lib/home/day";

import { useHomeRead, type HomeLoader, type HomeRead } from "./useHomeRead";
import h from "./Home.module.css";

export function HomePanel({
  title,
  titleId,
  titleRef,
  count,
  action,
  children,
}: {
  title: string;
  titleId?: string;
  /** 할 일을 눌러 이 구역으로 옮겨 올 때의 초점 자리 */
  titleRef?: Ref<HTMLHeadingElement>;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
}) {
  const fallback = useId();
  const id = titleId ?? fallback;
  return (
    <section className={h.panel} aria-labelledby={id}>
      <div className={h.panelHead}>
        <h2 id={id} ref={titleRef} tabIndex={titleRef ? -1 : undefined}>
          {title}
        </h2>
        {count !== undefined && <span className={h.count}>{count}</span>}
        {action && <div className={h.panelAction}>{action}</div>}
      </div>
      {children}
    </section>
  );
}

/** 못 읽은 구역 — 빈 목록과 가른다 */
export function HomeError({
  children,
  onRetry,
}: {
  children: ReactNode;
  onRetry: () => void;
}) {
  return (
    <div className={h.error} role="alert">
      <span>{children}</span>
      <button type="button" className={h.quiet} onClick={onRetry}>
        다시 시도
      </button>
    </div>
  );
}

export type HomeTodoItem = {
  id: string;
  label: string;
  /** 왜 · 어디의 일인가 — 짧게 */
  detail?: string;
  /** «35장» */
  amount: string;
  onOpen: () => void;
};

/** «확인할 것» — 지금 손이 가야 하는 것만. 없으면 없다고 한 줄. */
export function HomeTodo({
  items,
  loading = false,
  failed = false,
}: {
  items: HomeTodoItem[];
  loading?: boolean;
  /** 읽지 못했다 — «없습니다»라고 말하지 않는다 */
  failed?: boolean;
}) {
  return (
    <HomePanel title="확인할 것">
      {items.length ? (
        <ul className={h.todo}>
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={item.onOpen}>
                <span className={h.rowText}>
                  <strong>{item.label}</strong>
                  {item.detail && <small>{item.detail}</small>}
                </span>
                <b>{item.amount}</b>
                <Icon name="chevron" size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={h.none} aria-live="polite">
          {failed
            ? "확인할 것을 불러오지 못했습니다."
            : loading
              ? "확인하는 중입니다…"
              : "확인할 것이 없습니다."}
        </p>
      )}
    </HomePanel>
  );
}

export type HomeDocument = Pick<
  PrivateDocumentSummary<StoredLibraryKind>,
  "id" | "kind" | "title" | "problemCount" | "updatedAt" | "workflow"
>;
const documentsSchema = z.object({
  data: z.array(
    z.looseObject({
      id: z.string(),
      kind: z.string(),
      title: z.string(),
      problemCount: z.number(),
      updatedAt: z.string(),
    }),
  ),
});
const parseDocuments = (body: unknown) =>
  documentsSchema.parse(body).data as unknown as HomeDocument[];
const RECENT = 6;

/** 내 자료의 최근 것 — 목록 전체가 아니라 첫 쪽만 읽는다. */
export function useRecentDocuments(
  enabled: boolean,
  product?: "english",
  load?: HomeLoader,
): HomeRead<HomeDocument[]> {
  return useHomeRead(
    enabled
      ? `/api/library/documents?page=1&pageSize=${RECENT}&mine=true${product ? `&product=${product}` : ""}`
      : null,
    parseDocuments,
    load,
  );
}

const KIND_ICON: Partial<Record<StoredLibraryKind, WorkspaceIconName>> = {
  extraction: "crop",
  englishExtraction: "crop",
  arithmeticSheet: "calculator",
  conceptBlank: "pen",
};

/** 오늘 고친 것은 시각, 그 앞의 것은 날짜 */
export function savedAtLabel(value: string, today: string | undefined) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const { day, time } = kstNow(date);
  return day === today ? `오늘 ${time}` : monthDay(day);
}

/** «이어하기» — 내가 만지던 자료를 하던 단계로 연다. */
export function HomeResume({
  documents,
  canOpen,
  onOpen,
  today,
  lead,
  leadId,
  empty,
  onAll,
  allLabel = "모두 보기",
}: {
  documents?: HomeRead<HomeDocument[]>;
  canOpen: (item: HomeDocument) => boolean;
  onOpen: (item: HomeDocument) => void;
  today?: string;
  /** 지금 화면에 열려 있는 시험지 — 맨 위 */
  lead?: ReactNode;
  leadId?: string;
  empty: string;
  onAll?: () => void;
  allLabel?: string;
}) {
  const items = (documents?.data ?? []).filter(
    (item) => item.id !== leadId && canOpen(item),
  );
  return (
    <HomePanel
      title="이어하기"
      action={
        onAll && (
          <button type="button" className={h.quiet} onClick={onAll}>
            {allLabel}
            <Icon name="chevron" size={14} />
          </button>
        )
      }
    >
      {lead}
      {items.length > 0 && (
        <ul className={h.resume}>
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onOpen(item)}>
                <Icon name={KIND_ICON[item.kind] ?? "paper"} size={20} />
                <span className={h.rowText}>
                  <strong title={item.title}>
                    {item.title || "제목 없는 자료"}
                  </strong>
                  <small>
                    {[
                      storedDocumentKindLabel(item.kind),
                      item.problemCount ? `${item.problemCount}문항` : null,
                      savedAtLabel(item.updatedAt, today),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {documents?.failed ? (
        <HomeError onRetry={documents.retry}>
          최근 자료를 불러오지 못했습니다.
        </HomeError>
      ) : documents && !documents.fresh ? (
        <p className={h.none} role="status">
          최근 자료를 불러오는 중입니다…
        </p>
      ) : (
        !items.length && !lead && <p className={h.none}>{empty}</p>
      )}
    </HomePanel>
  );
}
