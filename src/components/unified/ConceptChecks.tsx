"use client";
import { useRef, useState } from "react";
import { ProblemContent } from "@/components/math/ProblemContent";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { ConceptLectureAdmin } from "@/contracts/conceptAdmin.contract";
import { formatInstantDay } from "./conceptFormat";
import Icon from "./WorkspaceIcon";
import s from "./ConceptView.module.css";

type Check = NonNullable<ConceptLectureAdmin["checks"]>[number];
type Edition = NonNullable<ConceptLectureAdmin["books"]>[number];
const pagesOf = (book: Edition) =>
  book.pages.length ? book.pages.join(", ") + "쪽" : "쪽수 미정";
const bookLabel = (book: Edition) => book.title + " · " + pagesOf(book);
function Question({ check }: { check: Check }) {
  return (
    <div className={s.question}>
      <b>{check.number}.</b>
      <ProblemContent
        content={check.content}
        figureSvg={check.figureSvg}
        figureUrls={check.figureUrls}
        figureSourceMm={check.figureSourceMm}
        className={check.figureSvg ? s.withFigure : undefined}
      />
    </div>
  );
}

/** 정식 조판 데이터가 들어오기 전에는 발행본의 실제 쪽·문항 번호만 보여 준다. */
function Editions({
  books,
  checks,
  count,
}: {
  books: Edition[];
  checks: Check[];
  count: number;
}) {
  const [id, setId] = useState(books[0]!.editionId);
  const selected = books.find((b) => b.editionId === id) ?? books[0]!;
  const pages =
    selected.placements?.map(({ page, numbers }) => ({
      key: selected.editionId + "/" + page,
      node: (
        <div className={s.pageExcerpt}>
          <h3>{selected.title}</h3>
          <strong>강의와 함께 풀기</strong>
          {checks
            .filter((c) => numbers.includes(c.number))
            .map((check) => (
              <Question key={check.number} check={check} />
            ))}
        </div>
      ),
      caption: `${page}쪽 · ${numbers.join(", ")}번`,
      enlargeLabel: `${page}쪽 수록 문항 확대`,
    })) ?? [];
  return (
    <section className={s.editions}>
      <h3>
        실린 교재 <small>총 {count}권</small>
      </h3>
      <label>
        발행본
        <select
          value={selected.editionId}
          onChange={(e) => setId(e.target.value)}
        >
          {books.map((b) => (
            <option key={b.editionId} value={b.editionId}>
              {b.title} · {b.label} · {pagesOf(b)}
            </option>
          ))}
        </select>
      </label>
      <p>
        {formatInstantDay(selected.publishedAt, true)} 발행 ·{" "}
        {pagesOf(selected)}
      </p>
      {pages.length > 0 && (
        <PaperStrip
          key={selected.editionId}
          label="쪽별 수록 문항"
          hint="발행본에 실린 확인 문제만 표시합니다."
          pages={pages}
        />
      )}
    </section>
  );
}

export function ConceptChecks({ lecture }: { lecture: ConceptLectureAdmin }) {
  const { checks = [], books = [] } = lecture;
  const [index, setIndex] = useState(0),
    [opened, setOpened] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const current = checks[index] ?? checks[0];
  if (!current) return <p className={s.sideNote}>확인 문제 준비 중</p>;
  const latest = books[0];
  const count = new Set(books.map((b) => b.bookId)).size;
  function open(button: HTMLButtonElement) {
    opener.current = button;
    setOpened(true);
  }
  const heading = (
    <>
      <h3>강의와 함께 풀기</h3>
      <small>확인 문제 {checks.length}문항</small>
    </>
  );
  return (
    <>
      <section className={s.checkBox}>
        <div className={s.exerciseHead}>
          {heading}
          <button
            type="button"
            className={s.link}
            onClick={(e) => open(e.currentTarget)}
          >
            전체 보기
            <Icon name="chevron" size={14} />
          </button>
        </div>
        <Question check={current} />
        {checks.length > 1 && (
          <div className={s.numbers} role="group" aria-label="확인 문제 번호">
            {checks.map((q, i) => (
              <button
                key={q.number}
                type="button"
                aria-pressed={q === current}
                aria-label={`확인 문제 ${q.number}번`}
                onClick={() => setIndex(i)}
              >
                {q.number}번
              </button>
            ))}
            <small>영상 순서</small>
          </div>
        )}
      </section>
      <div className={`${s.bookLine} ${s.pair}`}>
        <strong>실린 교재</strong>
        {latest ? (
          <button
            type="button"
            className={s.link}
            aria-label={`최근 발행본 ${bookLabel(latest)}, 총 ${count}권의 발행본별 문항 보기`}
            onClick={(e) => open(e.currentTarget)}
          >
            <span>{bookLabel(latest)}</span>
            <small>총 {count}권</small>
            <Icon name="chevron" size={14} />
          </button>
        ) : (
          <small>아직 실린 교재가 없습니다.</small>
        )}
      </div>
      {opened && (
        <PickerDialog
          title="확인 문제와 실린 교재"
          doneTone="plain"
          size="fit"
          returnFocus={opener}
          onClose={() => setOpened(false)}
        >
          <div className={s.dialogBody}>
            <div className={latest ? s.compare : undefined}>
              <div>
                <h3 className={s.sideTitle}>{lecture.title}</h3>
                <section className={s.checkBox}>
                  <div className={s.exerciseHead}>{heading}</div>
                  {checks.map((q) => (
                    <Question check={q} key={q.number} />
                  ))}
                </section>
              </div>
              {latest && (
                <Editions books={books} checks={checks} count={count} />
              )}
            </div>
          </div>
        </PickerDialog>
      )}
    </>
  );
}
