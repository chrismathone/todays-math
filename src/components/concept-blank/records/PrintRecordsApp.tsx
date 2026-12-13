"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type {
  PrintHistory,
  PrintRecords,
} from "@/contracts/conceptBlankPrint.contract";
import {
  printBatchHref,
  printRecordsHref,
} from "@/lib/concept-blank/printNavigation";
import { kstDateOf } from "@/lib/kstDate";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import Icon from "@/components/unified/WorkspaceIcon";
import { printSource, printError } from "../print/printSource";
import { printNumber } from "../paper/PaperParts";
import { classLines, verdictLine, photoLine } from "./recordPresentation";
import b from "../print/assignedPrint.module.css";
import s from "./printRecords.module.css";

type StudentRow = PrintRecords["rows"][number];
const date = (iso: string) =>
  kstDateOf(new Date(iso)).replaceAll("-", ". ") + ".";
const status = (row: StudentRow) =>
  !row.record
    ? "미제출"
    : row.record.published
      ? row.record.verdicts.review
        ? "확인 필요"
        : "채점 완료"
      : "촬영 중";
const filters = [
  "전체",
  "채점 완료",
  "확인 필요",
  "촬영 중",
  "미제출",
] as const;
const target = (row: StudentRow, batch: string) =>
  row.record
    ? `/concept-blank/records?${row.record.access === "summary" ? "summary" : "open"}=${row.record.submissionId}`
    : printBatchHref(batch, "student", false, row.copy);

function PrintRecordList({ data }: { data: PrintRecords }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("전체");
  const [selected, setSelected] = useState<number>();
  const [picker, setPicker] = useState(false),
    [query, setQuery] = useState("");
  const opener = useRef<HTMLButtonElement>(null);
  const selectedRow = data.rows.find((row) => row.copy === selected);
  const rows = data.rows.filter(
    (row) =>
      (filter === "전체" || status(row) === filter) &&
      (!selectedRow || selectedRow === row),
  );
  return (
    <>
      <div className={s.head}>
        <div>
          <small>인쇄한 지면</small>
          <h2>
            {data.title} · {data.className}
          </h2>
          <p>
            {date(data.createdAt)} ·{" "}
            {data.variants ? "학생마다 다른 문제" : "같은 문제"} ·{" "}
            {data.teacher} 선생님
          </p>
        </div>
        <dl>
          {[
            ["배정", data.studentCount],
            ["여분 제출", data.rows.filter((r) => r.spare).length],
            ["채점 공개", data.rows.filter((r) => r.record?.published).length],
            ["미제출", data.rows.filter((r) => !r.record).length],
          ].map(([title, n]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{n}명</dd>
            </div>
          ))}
        </dl>
      </div>
      <section className={b.card} aria-label="학생 기록">
        <div className={b.spread}>
          <h2>
            학생 기록 <small>{rows.length}명</small>
          </h2>
          <div className={s.filters}>
            <div role="group" aria-label="제출 상태" className={b.segment}>
              {filters.map((label) => (
                <button
                  type="button"
                  key={label}
                  aria-pressed={filter === label}
                  onClick={() => setFilter(label)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={b.button}
              ref={opener}
              aria-haspopup="dialog"
              onClick={() => {
                setQuery("");
                setPicker(true);
              }}
            >
              {selectedRow?.name ?? "학생 고르기"}
              <Icon name="down" size={16} />
            </button>
            {selectedRow ? (
              <button
                type="button"
                className={b.button}
                onClick={() => setSelected(undefined)}
              >
                학생 선택 해제
              </button>
            ) : null}
          </div>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                {[
                  "학생 · 반",
                  "연결",
                  "제출일",
                  "상태",
                  "공개 판정",
                  "사진",
                  "기록",
                ].map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const record = row.record;
                const action = record?.published
                  ? "판정 보기"
                  : record
                    ? "답안 열기"
                    : "지면 보기";
                return (
                  <tr key={row.copy}>
                    <th scope="row">
                      <div className={s.person}>
                        <span
                          className={s.order}
                          data-spare={!row.ordinal || undefined}
                        >
                          {row.ordinal ? printNumber(row.ordinal) : "여분"}
                        </span>
                        <div>
                          <strong>{row.name}</strong>
                          {(record ? classLines(record) : [data.className]).map(
                            (line) => (
                              <small key={line}>{line}</small>
                            ),
                          )}
                        </div>
                      </div>
                    </th>
                    <td>
                      {row.spare ? (
                        <span className={s.spare}>여분 제출</span>
                      ) : (
                        "배정 QR"
                      )}
                      {data.variants ? (
                        <small>문제 {printNumber(row.version)}</small>
                      ) : null}
                    </td>
                    <td>{record ? date(record.submittedAt) : "—"}</td>
                    <td>
                      <span className={s.badge} data-status={status(row)}>
                        {status(row)}
                      </span>
                    </td>
                    <td>{record?.published ? verdictLine(record) : "—"}</td>
                    <td>
                      {!record
                        ? "—"
                        : record.access === "summary"
                          ? "요약만"
                          : photoLine(record)}
                    </td>
                    <td>
                      <a
                        className={b.button}
                        href={target(row, data.id)}
                        aria-label={row.name + " " + action}
                      >
                        {action}
                        <Icon name="chevron" size={14} />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!rows.length ? (
          <p className={s.note}>조건에 맞는 학생이 없습니다.</p>
        ) : null}
        <p className={s.note}>
          번호는 배정 순서입니다. 그때 반은 처음 채점을 공개한 날의 반입니다.
          여분은 학생을 확인한 뒤에 표시합니다.
        </p>
        {data.rows.filter((r) => r.ordinal).length !== data.studentCount ? (
          <p className={s.note}>
            지금 볼 수 있는 학생만 집계했습니다. 반 이동과 수강 종료는 전체 제출
            기록에서 확인하세요.
          </p>
        ) : null}
        <div className={s.links}>
          <a
            className={b.button}
            href={printBatchHref(data.id, "both")}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="print" size={16} />
            같은 QR로 다시 인쇄
          </a>
          <a
            className={b.button}
            href={printBatchHref(data.id, "key")}
            target="_blank"
            rel="noopener noreferrer"
          >
            채점표 인쇄
          </a>
        </div>
      </section>
      {picker ? (
        <PickerDialog
          title="학생 고르기"
          size="fit"
          returnFocus={opener}
          onClose={() => setPicker(false)}
        >
          <div className={b.picker}>
            <input
              type="search"
              aria-label="학생 이름으로 찾기"
              placeholder="학생 이름으로 찾기"
              className={b.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className={b.choices}>
              {data.rows
                .filter((r) => r.name.includes(query.trim()))
                .map((r) => (
                  <button
                    key={r.copy}
                    type="button"
                    className={b.choice}
                    aria-pressed={r.copy === selected}
                    onClick={() => {
                      setSelected(r.copy);
                      setFilter("전체");
                      setPicker(false);
                    }}
                  >
                    <strong>
                      {r.ordinal ? printNumber(r.ordinal) : "여분"} · {r.name}
                    </strong>
                    <span>{status(r)}</span>
                  </button>
                ))}
            </div>
          </div>
        </PickerDialog>
      ) : null}
    </>
  );
}

function PrintHistoryList() {
  const [query, setQuery] = useState(""),
    [offset, setOffset] = useState(0),
    [error, setError] = useState("");
  const [data, setData] = useState<PrintHistory>();
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        void printSource.history(query, offset, controller.signal).then(
          (value) => {
            if (!controller.signal.aborted) setData(value);
          },
          (cause) => {
            if (!controller.signal.aborted) setError(printError(cause));
          },
        ),
      200,
    );
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, offset]);
  return (
    <div className={b.picker}>
      <input
        className={b.search}
        aria-label="반·제목으로 찾기"
        type="search"
        value={query}
        placeholder="반·제목으로 찾기"
        maxLength={100}
        onChange={(e) => {
          setOffset(0);
          setData(undefined);
          setError("");
          setQuery(e.target.value);
        }}
      />
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">인쇄 이력을 불러오는 중입니다.</p>
      ) : !data.items.length ? (
        <p>조건에 맞는 지면이 없습니다.</p>
      ) : null}
      {data?.items.map((row) => (
        <a key={row.id} href={printRecordsHref(row.id)} className={b.choice}>
          <strong>
            {row.title} · {row.className}
          </strong>
          <span>
            {date(row.createdAt)} · {row.studentCount}명
          </span>
        </a>
      ))}
      <div className={b.row}>
        <button
          type="button"
          className={b.button}
          disabled={!offset}
          onClick={() => {
            setData(undefined);
            setError("");
            setOffset(offset - 50);
          }}
        >
          이전
        </button>
        <button
          type="button"
          className={b.button}
          disabled={!data?.hasMore}
          onClick={() => {
            setData(undefined);
            setError("");
            setOffset(offset + 50);
          }}
        >
          다음
        </button>
      </div>
    </div>
  );
}

export default function PrintRecordsApp({ batch }: { batch: string }) {
  const [data, setData] = useState<PrintRecords | null>(),
    [error, setError] = useState(""),
    [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    void (async () => {
      const id =
        batch === "recent"
          ? (await printSource.history("", 0, signal)).items[0]?.id
          : batch;
      const entry = id ? await printSource.records(id, signal) : null;
      if (!signal.aborted) setData(entry);
    })().catch((cause) => {
      if (!signal.aborted) setError(printError(cause));
    });
    return () => controller.abort();
  }, [batch]);
  return (
    <main className={s.page}>
      <div className={s.content}>
        <WorkspacePageHeader
          title="채점 기록"
          description="한 번에 인쇄한 지면을 학생별로 확인합니다."
        >
          <Link className={b.button} href="/#conceptBlank">
            출제로
          </Link>
          <a className={b.button} href="/concept-blank/records">
            전체 제출 기록
          </a>
          <button
            type="button"
            className={b.button}
            aria-haspopup="dialog"
            ref={opener}
            onClick={() => setOpen(true)}
          >
            인쇄한 지면 고르기
            <Icon name="down" size={15} />
          </button>
        </WorkspacePageHeader>
        {error ? (
          <p role="alert">{error}</p>
        ) : data === undefined ? (
          <p role="status">학생별 기록을 불러오는 중입니다.</p>
        ) : data ? (
          <PrintRecordList data={data} />
        ) : (
          <div className={b.empty}>인쇄한 학생별 지면이 없습니다.</div>
        )}
        {open ? (
          <PickerDialog
            title="인쇄한 지면 고르기"
            returnFocus={opener}
            onClose={() => setOpen(false)}
          >
            <PrintHistoryList />
          </PickerDialog>
        ) : null}
      </div>
    </main>
  );
}
