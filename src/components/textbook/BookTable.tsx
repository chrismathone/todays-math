"use client";

import { MathText } from "@/components/math/MathText";
import type { BookOverview, BookSummary } from "./model";
import styles from "./textbook.module.css";

/**
 * «만든 교재» 목록 — 한 줄에 제목 | 범위 | 분량 | 만든 때 | 상태 | 열기 (원장님 2026-12-04 «같은 제목을 가를 수 있게 ·
 * 넓은 화면을 최대한»). 줄은 누르는 표면이 아니다(D-30) — 누르는 것은 «열기» 하나다.
 */
export function BookTable({
  books,
  busy,
  onOpen,
}: {
  books: BookSummary[];
  busy: boolean;
  onOpen: (book: BookSummary) => void;
}) {
  return (
    <table className={styles.bookTable} aria-labelledby="textbook-made-books">
      <thead>
        <tr>
          <th scope="col">제목</th>
          <th scope="col">범위</th>
          <th scope="col">분량</th>
          <th scope="col">만든 때</th>
          <th scope="col">상태</th>
          <th scope="col">
            <span className={styles.visuallyHidden}>열기</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {books.map((book) => (
          <tr key={book.bookId}>
            <th scope="row">{book.title}</th>
            <td>
              <RangeCell overview={book.overview ?? null} />
            </td>
            <td>{sizeText(book.overview ?? null)}</td>
            <td>{book.createdAt ? createdText(book.createdAt) : "—"}</td>
            <td>{statusText(book)}</td>
            <td>
              <button
                type="button"
                className={styles.button}
                disabled={!book.activeEditionId || busy}
                onClick={() => onOpen(book)}
              >
                열기
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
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

function sizeText(overview: BookOverview | null): string {
  if (!overview) return "—";
  return `${overview.problemCount}문제 · ${overview.sectionCount}구획`;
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

function statusText(book: BookSummary): string {
  return [
    book.activeEditionId ? "초안" : "열 초안 없음",
    book.shared ? "지점 공유" : null,
    book.archived ? "보관" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
