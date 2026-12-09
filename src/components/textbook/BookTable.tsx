"use client";

import { MathText } from "@/components/math/MathText";
import type { BookOverview, BookSummary } from "./model";
import styles from "./textbook.module.css";

/**
 * «만든 교재» 목록 — 한 줄에 제목 | 범위 | 구성 | 쪽수 | 만든 사람 | 만든 때 | 열기 · 삭제
 * (원장님 2026-12-04 «같은 제목을 가를 수 있게 · 넓은 화면을 최대한» · 2026-12-09 «만든 사람도 · 분량 · 상태는 됐고
 * 구성이랑 쪽수만 · 삭제도»). 줄은 누르는 표면이 아니다(D-30) — 누르는 것은 «열기» · «삭제» 둘이다.
 * 삭제는 주인의 교재에만 있다.
 * 2026-12-09 교재 제작 탭 H1 — «상태» 열(초안 · 조판 중 · 발행). 조판 중인 교재의 단추는 «이어서 만들기»다(PDF 진행으로 이어 붙는다).
 */
export function BookTable({
  books,
  busy,
  onOpen,
  onResume,
  onDelete,
}: {
  books: BookSummary[];
  busy: boolean;
  onOpen: (book: BookSummary) => void;
  /** 조판 중인 교재 — 열고 PDF 조판을 이어 간다. 없으면 «열기»다. */
  onResume?: (book: BookSummary) => void;
  onDelete?: (book: BookSummary) => void;
}) {
  return (
    <table className={styles.bookTable} aria-labelledby="textbook-made-books">
      <thead>
        <tr>
          <th scope="col">제목</th>
          <th scope="col">상태</th>
          <th scope="col">범위</th>
          <th scope="col">구성</th>
          <th scope="col">쪽수</th>
          <th scope="col">만든 사람</th>
          <th scope="col">만든 때</th>
          <th scope="col">
            <span className={styles.visuallyHidden}>열기 · 삭제</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {books.map((book) => (
          <tr key={book.bookId}>
            <th scope="row">{book.title}</th>
            <td>
              {book.status ? (
                <span className={styles.bookStatus} data-status={book.status}>
                  {STATUS[book.status]}
                </span>
              ) : (
                "—"
              )}
            </td>
            <td>
              <RangeCell overview={book.overview ?? null} />
            </td>
            <td>{modeText(book.overview ?? null)}</td>
            <td>{pageText(book.overview ?? null)}</td>
            <td>{book.ownerName || "—"}</td>
            <td>{book.createdAt ? createdText(book.createdAt) : "—"}</td>
            <td>
              <span className={styles.bookActions}>
                <button
                  type="button"
                  className={styles.button}
                  disabled={!book.activeEditionId || busy}
                  onClick={() =>
                    book.status === "publishing" && onResume
                      ? onResume(book)
                      : onOpen(book)
                  }
                >
                  {book.status === "publishing" && onResume
                    ? "이어서 만들기"
                    : "열기"}
                </button>
                {onDelete && book.isOwner ? (
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy}
                    aria-label={`${book.title} 삭제`}
                    onClick={() => onDelete(book)}
                  >
                    삭제
                  </button>
                ) : null}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const STATUS: Record<NonNullable<BookSummary["status"]>, string> = {
  draft: "초안",
  publishing: "조판 중",
  published: "발행",
};

const MODE: Record<string, string> = {
  integrated: "통합",
  concept: "개념",
  practice: "연습",
};

function modeText(overview: BookOverview | null): string {
  return (overview?.mode && MODE[overview.mode]) || "—";
}

function pageText(overview: BookOverview | null): string {
  return overview?.pageTarget ? `${overview.pageTarget}쪽` : "—";
}

const LEVEL: Record<string, string> = {
  elementary: "초",
  middle: "중",
  high: "고",
};

function RangeCell({ overview }: { overview: BookOverview | null }) {
  if (!overview) return <>—</>;
  const term = [
    overview.schoolLevel && overview.grade
      ? `${LEVEL[overview.schoolLevel] ?? ""}${overview.grade}`
      : null,
    overview.semester ? `${overview.semester}학기` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const { firstSection: first, lastSection: last } = overview;
  return (
    <span className={styles.bookRange}>
      {term ? <span>{term}</span> : null}
      {first ? (
        <span>
          <MathText text={first} />
          {last && last !== first ? (
            <>
              {" ~ "}
              <MathText text={last} />
            </>
          ) : null}
        </span>
      ) : null}
      {overview.sectionUnitCount ? (
        <span className={styles.muted}>
          소단원 {overview.sectionUnitCount}개
        </span>
      ) : null}
    </span>
  );
}

const CREATED = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function createdText(iso: string): string {
  const parts = Object.fromEntries(
    CREATED.formatToParts(new Date(iso)).map((part) => [part.type, part.value]),
  );
  return `${parts.month}월 ${parts.day}일 ${parts.hour}:${parts.minute}`;
}
