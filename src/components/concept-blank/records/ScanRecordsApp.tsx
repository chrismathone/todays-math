"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type {
  ScanRecordRow,
  ScanRecordsQuery,
  ScanRecordSummary,
} from "@/contracts/conceptBlankScanRecords.contract";
import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  scanSource,
  type ScanSource,
} from "@/components/concept-blank/scan/api";
import { ScanResults } from "@/components/concept-blank/scan/ScanResults";
import {
  SCAN_STATE_NAMES,
  scanIsPublished,
} from "@/components/concept-blank/scan/view";
import { SCAN_GRADE_MARKS } from "@/contracts/conceptBlankScan.contract";
import { kstDateOf } from "@/lib/kstDate";
import { scanDestination } from "@/lib/concept-blank/scan/navigation";
import s from "@/components/concept-blank/scan/scan.module.css";
import r from "./records.module.css";
import { scanRecordsSource, type ScanRecordsSource } from "./recordsSource";
import { ScanRecordSummaryView } from "./ScanRecordSummaryView";

type Picked = { id: string; label: string };
type Period = "7" | "30" | "custom";
const DAY = 86_400_000;
/** KST 의 오늘(YYYY-MM-DD) — 기간은 한국 날짜로 묻는다. */
const kstToday = (now: number) => kstDateOf(new Date(now));
const kstDaysBefore = (today: string, days: number) =>
  new Date(Date.parse(`${today}T00:00:00Z`) - days * DAY)
    .toISOString()
    .slice(0, 10);
const kstDay = (iso: string) => {
  const [, month, day] = kstToday(Date.parse(iso)).split("-");
  return `${Number(month)}.${Number(day)}`;
};

/** 공개된 최신 판정의 개수 한 줄 — 총점 없음(23 · 26 §13). */
function verdictLine(row: ScanRecordRow) {
  if (!row.published) return "";
  const { correct, partial, incorrect, review } = row.verdicts;
  return [
    [SCAN_GRADE_MARKS.correct, correct],
    [SCAN_GRADE_MARKS.partial, partial],
    [SCAN_GRADE_MARKS.incorrect, incorrect],
    ["확인 필요", review],
  ]
    .filter(([, n]) => Number(n) > 0)
    .map(([mark, n]) => `${mark} ${n}`)
    .join(" · ");
}
/**
 * 학생 아래 반 줄 — 공개한 답안은 «그때 반»(처음 공개할 때 적은 반), 지금 반이 다르면 둘째 줄에 «지금 반».
 * 원장님 2026-12-07 «채점 기록이 학생에게 남을 수 있게» · 문구는 Codex 협의 §3. 공개 전 답안은 지금 반 하나.
 */
function classLines(row: ScanRecordRow): string[] {
  const now = row.student.className;
  const then = row.student.classAtTime;
  if (!then) return [now];
  const first =
    then.name !== null
      ? `그때 반 ${then.name}`
      : then.basis === "legacy-unknown"
        ? "그때 반 기록 없음"
        : "그때 반 미확인";
  if (then.name === now) return [first];
  // 지금 반이 없으면 className 은 «퇴원» 같은 상태 낱말이다 — «지금 반 퇴원»으로 읽히지 않게
  return [first, row.student.rosterStatus ? now : `지금 반 ${now}`];
}
function photoLine(row: ScanRecordRow) {
  const { total, saved, viewable } = row.pages;
  if (!saved) return "사진 없음";
  if (!viewable) return "사진 보존 기간 지남";
  return viewable < saved
    ? `사진 ${viewable}/${total}쪽 · ${saved - viewable}쪽 지남`
    : `사진 ${saved}/${total}쪽`;
}

/** 주소의 고르기 — 폰의 뒤로 가기가 목록으로 돌아오고, 같은 주소를 다시 열면 같은 자리다. */
type UrlState = {
  student?: string;
  sheet?: string;
  class?: string;
  period: Period;
  from?: string;
  to?: string;
  open?: string;
  /** 요약 상세로 연 답안 — `open`(기존 상세)과 따로 둔다. 권한이 다른 두 화면이 한 주소 칸을 나눠 쓰지 않게. */
  summary?: string;
};
function readUrl(search: string): UrlState {
  const params = new URLSearchParams(search);
  const period = params.get("period");
  return {
    student: params.get("student") ?? undefined,
    sheet: params.get("sheet") ?? undefined,
    class: params.get("class") ?? undefined,
    period: period === "7" || period === "custom" ? period : "30",
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    open: params.get("open") ?? undefined,
    summary: params.get("summary") ?? undefined,
  };
}
function writeUrl(state: UrlState) {
  const params = new URLSearchParams();
  for (const key of [
    "student",
    "sheet",
    "class",
    "from",
    "to",
    "open",
    "summary",
  ] as const)
    if (state[key]) params.set(key, state[key]!);
  if (state.period !== "30") params.set("period", state.period);
  return `?${params}`;
}

/**
 * 채점 기록 — 교사가 볼 수 있는 사진 채점 제출 전체를 최신순 목록으로 보고(반 · 학생 · 지면 · 기간으로 좁힌다),
 * 한 답안을 열어 «사진 | 첨삭» 결과를 본다. 원장님 2026-12-04 «기본적으로 전체가 보이게 리스트뷰»
 * (원장님 2026-12-04 · 리드 · Codex 합의 W1 — `docs/planning/tracks/reports/cb-scan-records-consult-codex-20261204.md`).
 * 목록은 사진을 하나도 받지 않는다 — 사진은 고른 답안의 결과 화면이 보이는 쪽만 받는다.
 */
export default function ScanRecordsApp({
  source = scanRecordsSource,
  scan = scanSource,
  now = Date.now,
}: {
  source?: ScanRecordsSource;
  scan?: ScanSource;
  now?: () => number;
}) {
  const [url, setUrl] = useState<UrlState>(() =>
    typeof window === "undefined"
      ? { period: "30" }
      : readUrl(window.location.search),
  );
  const [labels, setLabels] = useState<Record<string, string>>({});
  /** 불러온 목록 — 그 고르기(`key`)와 같이 둔다. 고르기가 바뀌면 화면은 «불러오는 중»으로 읽는다. */
  const [list, setList] = useState<{
    key: string;
    rows: ScanRecordRow[];
    cursor: string | null;
    error: string;
  }>();
  const [moreLoading, setMoreLoading] = useState(false);
  const [picking, setPicking] = useState<"class" | "student" | "sheet">();
  /** 연 답안 — 그 제출 ID 와 같이 둔다. */
  const [opened, setOpened] = useState<{
    id: string;
    view?: ScanSubmissionView;
    error: string;
  }>();
  /** 요약 상세로 연 답안 — 그 제출 ID 와 같이 둔다. */
  const [glanced, setGlanced] = useState<{
    id: string;
    data?: ScanRecordSummary;
    error: string;
  }>();
  const [busy, setBusy] = useState(false);
  const classOpener = useRef<HTMLButtonElement>(null);
  const studentOpener = useRef<HTMLButtonElement>(null);
  const sheetOpener = useRef<HTMLButtonElement>(null);
  const detailHead = useRef<HTMLHeadingElement>(null);

  const today = kstToday(now());
  const range =
    url.period === "custom" && url.from && url.to
      ? { from: url.from, to: url.to }
      : {
          from: kstDaysBefore(today, (url.period === "7" ? 7 : 30) - 1),
          to: today,
        };
  // 기본은 전체 목록 — 반 · 학생 · 지면은 좁히는 거르기다(원장님 2026-12-04 «기본적으로 전체가 보이게 리스트뷰»).
  const query: ScanRecordsQuery = {
    by: "all",
    ...(url.student ? { studentId: url.student } : {}),
    ...(url.sheet ? { printedSheetId: url.sheet } : {}),
    ...(url.class ? { classId: url.class } : {}),
    ...range,
    limit: 20,
  };
  const queryKey = JSON.stringify(query);

  const go = useCallback((next: UrlState, push = false) => {
    setUrl(next);
    if (typeof window === "undefined") return;
    const href = `${window.location.pathname}${writeUrl(next)}`;
    if (push) window.history.pushState(null, "", href);
    else window.history.replaceState(null, "", href);
  }, []);
  useEffect(() => {
    const back = () => setUrl(readUrl(window.location.search));
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  // 목록 — 고르기가 바뀌면 처음부터.
  const current = list?.key === queryKey ? list : undefined;
  const rows = current?.rows ?? [];
  const cursor = current?.cursor ?? null;
  const error = current?.error ?? "";
  const loading = !current || moreLoading;
  useEffect(() => {
    const controller = new AbortController();
    source
      .list(JSON.parse(queryKey) as ScanRecordsQuery, controller.signal)
      .then(
        (page) => {
          if (!controller.signal.aborted)
            setList({
              key: queryKey,
              rows: page.items,
              cursor: page.nextCursor,
              error: "",
            });
        },
        (cause) => {
          if (!controller.signal.aborted)
            setList({
              key: queryKey,
              rows: [],
              cursor: null,
              error:
                cause instanceof Error
                  ? cause.message
                  : "기록을 불러오지 못했습니다.",
            });
        },
      );
    return () => controller.abort();
  }, [queryKey, source]);

  const more = async () => {
    if (!current?.cursor) return;
    const key = queryKey;
    setMoreLoading(true);
    try {
      const page = await source.list({ ...query, cursor: current.cursor });
      setList((last) =>
        last?.key === key
          ? {
              ...last,
              rows: [...last.rows, ...page.items],
              cursor: page.nextCursor,
            }
          : last,
      );
    } catch (cause) {
      setList((last) =>
        last?.key === key
          ? {
              ...last,
              error:
                cause instanceof Error
                  ? cause.message
                  : "기록을 불러오지 못했습니다.",
            }
          : last,
      );
    } finally {
      setMoreLoading(false);
    }
  };

  // 고른 답안 — 기존 답안 API 로 연다(같은 권한 · 같은 결과 화면).
  const openId = url.open;
  const shown = opened?.id === openId ? opened : undefined;
  const detail = shown?.view;
  const detailError = shown?.error ?? "";
  useEffect(() => {
    if (!openId) return;
    const controller = new AbortController();
    scan.get(openId, controller.signal).then(
      (view) => {
        if (!controller.signal.aborted)
          setOpened({ id: openId, view, error: "" });
      },
      (cause) => {
        if (!controller.signal.aborted)
          setOpened({
            id: openId,
            error:
              cause instanceof Error
                ? cause.message
                : "답안을 열지 못했습니다.",
          });
      },
    );
    return () => controller.abort();
  }, [openId, scan]);
  const detailId = detail?.id;
  useEffect(() => {
    if (detailId) detailHead.current?.focus();
  }, [detailId]);

  // 요약 상세 — 목록과 같은 판정으로 보이는 답안의 문항별 판정만(사진 · 답 · 첨삭 없음).
  const summaryId = url.open ? undefined : url.summary;
  const summaryClass = url.class;
  const glance = glanced?.id === summaryId ? glanced : undefined;
  const summary = glance?.data;
  useEffect(() => {
    if (!summaryId) return;
    const controller = new AbortController();
    source
      .summary(summaryId, { classId: summaryClass }, controller.signal)
      .then(
        (data) => {
          if (!controller.signal.aborted)
            setGlanced({ id: summaryId, data, error: "" });
        },
        (cause) => {
          if (!controller.signal.aborted)
            setGlanced({
              id: summaryId,
              error:
                cause instanceof Error
                  ? cause.message
                  : "판정을 불러오지 못했습니다.",
            });
        },
      );
    return () => {
      controller.abort();
      // 닫으면 지난 응답을 버린다 — 다시 열 때 권한이 사라졌으면 옛 판정이 잠깐도 보이지 않게(Codex 검토 (가)).
      setGlanced(undefined);
    };
  }, [summaryId, summaryClass, source]);
  const summaryLoaded = summary?.record.submissionId;
  useEffect(() => {
    if (summaryLoaded) detailHead.current?.focus();
  }, [summaryLoaded]);
  const listing = !openId && !summaryId;

  const save = async (input: Parameters<typeof scan.override>[1]) => {
    if (!detail) return;
    setBusy(true);
    try {
      await scan.override(detail.id, input);
      setOpened({ id: detail.id, view: await scan.get(detail.id), error: "" });
    } finally {
      setBusy(false);
    }
  };

  const row = rows.find((item) => item.submissionId === openId);
  const studentLabel = url.student
    ? labels[url.student] || rows[0]?.student.name || "고른 학생"
    : "전체 학생";
  const sheetLabel = url.sheet
    ? labels[url.sheet] || rows[0]?.sheetTitle || "고른 지면"
    : "전체 지면";
  const classLabel = url.class ? labels[url.class] || "고른 반" : "전체 반";
  const filter = (
    kind: "class" | "student" | "sheet",
    name: string,
    value: string,
  ) => (
    <div className={r.filter}>
      <span className={r.filterName}>{name}</span>
      <button
        type="button"
        className={r.pick}
        ref={
          kind === "class"
            ? classOpener
            : kind === "student"
              ? studentOpener
              : sheetOpener
        }
        aria-haspopup="dialog"
        aria-label={`${name} 고르기 — ${value}`}
        onClick={() => setPicking(kind)}
      >
        {value}
      </button>
      {url[kind] ? (
        <button
          type="button"
          aria-label={`${name} 거르기 해제`}
          onClick={() => go({ ...url, [kind]: undefined, open: undefined })}
        >
          해제
        </button>
      ) : null}
    </div>
  );

  return (
    <main className={s.app}>
      <section className={`${s.surface} ${s.teacher}`}>
        <header className={`${s.head} ${r.head}`}>
          <div>
            <p>개념 백지</p>
            <h1>채점 기록</h1>
          </div>
          {/* 출제 화면은 채점 기록을 새 탭으로 연다 — 뒤로 가기가 없어 길을 화면에 둔다(원장님 2026-12-04 «이전으로 갈 수가 없네»). */}
          <Link className={s.link} href="/#conceptBlank">
            개념 백지 출제로
          </Link>
        </header>
        <div className={s.body}>
          {listing ? (
            <div className={r.filters}>
              <div className={r.filter}>
                <label className={r.filterName} htmlFor="scan-records-period">
                  기간
                </label>
                <select
                  id="scan-records-period"
                  value={url.period}
                  onChange={(event) => {
                    const period = event.target.value as Period;
                    go({
                      ...url,
                      period,
                      open: undefined,
                      ...(period === "custom"
                        ? { from: range.from, to: range.to }
                        : { from: undefined, to: undefined }),
                    });
                  }}
                >
                  <option value="7">최근 7일</option>
                  <option value="30">최근 30일</option>
                  <option value="custom">기간 선택</option>
                </select>
                {url.period === "custom" ? (
                  <>
                    <input
                      type="date"
                      aria-label="시작 날짜"
                      value={url.from ?? range.from}
                      max={today}
                      onChange={(event) =>
                        event.target.value &&
                        go({
                          ...url,
                          from: event.target.value,
                          open: undefined,
                        })
                      }
                    />
                    <input
                      type="date"
                      aria-label="끝 날짜"
                      value={url.to ?? range.to}
                      max={today}
                      onChange={(event) =>
                        event.target.value &&
                        go({ ...url, to: event.target.value, open: undefined })
                      }
                    />
                  </>
                ) : null}
              </div>
              {filter("class", "반", classLabel)}
              {filter("student", "학생", studentLabel)}
              {filter("sheet", "지면", sheetLabel)}
            </div>
          ) : null}

          {listing ? (
            <section aria-label="제출 목록">
              {error ? <p role="alert">{error}</p> : null}
              {!loading && !error && !rows.length ? (
                <p className={r.empty}>이 기간에 제출이 없습니다.</p>
              ) : null}
              {rows.length ? (
                <table className={r.table}>
                  <thead>
                    <tr>
                      <th scope="col">제출일</th>
                      <th scope="col">학생</th>
                      <th scope="col">지면</th>
                      <th scope="col">상태</th>
                      <th scope="col">사진</th>
                      <th scope="col">판정</th>
                      <th scope="col">
                        <span className={r.hidden}>열기</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item) => {
                      const verdicts = verdictLine(item);
                      const when = kstDay(item.submittedAt);
                      const summaryRow = item.access === "summary";
                      return (
                        <tr key={item.submissionId}>
                          <td className={r.when}>{when}</td>
                          <td className={r.who}>
                            <strong>{item.student.name}</strong>
                            {classLines(item).map((line) => (
                              <span className={r.sub} key={line}>
                                {line}
                              </span>
                            ))}
                          </td>
                          <td className={r.sheet}>{item.sheetTitle}</td>
                          <td className={r.state}>
                            {SCAN_STATE_NAMES[item.state]}
                          </td>
                          <td className={r.photo}>
                            {summaryRow ? (
                              <span className={r.summary}>요약만</span>
                            ) : (
                              photoLine(item)
                            )}
                          </td>
                          <td className={r.verdicts}>{verdicts}</td>
                          <td className={r.open}>
                            {summaryRow ? (
                              <button
                                type="button"
                                aria-label={`${when} ${item.student.name} ${item.sheetTitle} 판정 보기`}
                                onClick={() =>
                                  go(
                                    { ...url, summary: item.submissionId },
                                    true,
                                  )
                                }
                              >
                                판정 보기
                              </button>
                            ) : (
                              <button
                                type="button"
                                aria-label={`${when} ${item.student.name} ${item.sheetTitle} 열기`}
                                onClick={() =>
                                  go({ ...url, open: item.submissionId }, true)
                                }
                              >
                                열기
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : null}
              {loading ? <p role="status">불러오는 중</p> : null}
              {cursor && !loading ? (
                <button
                  type="button"
                  className={r.more}
                  onClick={() => void more()}
                >
                  더 보기
                </button>
              ) : null}
            </section>
          ) : null}

          {summaryId ? (
            <section aria-label="고른 답안 요약">
              <div className={r.detailHead}>
                <button
                  type="button"
                  onClick={() => go({ ...url, summary: undefined })}
                >
                  목록으로
                </button>
                <div>
                  <h2 tabIndex={-1} ref={detailHead}>
                    {summary
                      ? `${summary.record.student.name} · ${summary.record.sheetTitle}`
                      : "답안 요약"}
                  </h2>
                  {summary ? (
                    <p className={s.meta}>
                      {[
                        ...classLines(summary.record),
                        `제출 ${kstDay(summary.record.submittedAt)}`,
                        SCAN_STATE_NAMES[summary.record.state],
                      ].join(" · ")}
                    </p>
                  ) : null}
                </div>
              </div>
              {glance?.error ? <p role="alert">{glance.error}</p> : null}
              {!glance ? <p role="status">판정을 여는 중</p> : null}
              {summary ? <ScanRecordSummaryView summary={summary} /> : null}
            </section>
          ) : null}

          {openId ? (
            <section aria-label="고른 답안">
              <div className={r.detailHead}>
                <button
                  type="button"
                  onClick={() => go({ ...url, open: undefined })}
                >
                  목록으로
                </button>
                <div>
                  <h2 tabIndex={-1} ref={detailHead}>
                    {detail
                      ? `${detail.student.name} · ${row?.sheetTitle ?? "개념 백지"}`
                      : "답안"}
                  </h2>
                  {detail ? (
                    <p className={s.meta}>
                      {detail.student.className}
                      {row ? ` · 제출 ${kstDay(row.submittedAt)}` : ""} ·{" "}
                      {SCAN_STATE_NAMES[detail.state]}
                    </p>
                  ) : null}
                </div>
              </div>
              {detailError ? <p role="alert">{detailError}</p> : null}
              {!detail && !detailError ? (
                <p role="status">답안을 여는 중</p>
              ) : null}
              {detail && scanIsPublished(detail) ? (
                <ScanResults
                  view={detail}
                  busy={busy}
                  source={scan}
                  save={save}
                  onPage={() => {}}
                />
              ) : null}
              {detail && !scanIsPublished(detail) ? (
                <div className={s.notice}>
                  <p>
                    아직 결과를 공개하지 않은 답안입니다 —{" "}
                    {SCAN_STATE_NAMES[detail.state]}.
                  </p>
                  <a
                    className={s.link}
                    href={scanDestination({
                      p: detail.printedSheetId,
                      page: 1,
                      part: "student",
                      submission: detail.id,
                    })}
                  >
                    촬영 화면에서 이어 하기
                  </a>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      </section>
      {picking ? (
        <RecordPicker
          kind={picking}
          classId={url.class}
          source={source}
          opener={
            picking === "class"
              ? classOpener
              : picking === "student"
                ? studentOpener
                : sheetOpener
          }
          close={() => setPicking(undefined)}
          choose={(picked) => {
            setLabels((current) => ({ ...current, [picked.id]: picked.label }));
            setPicking(undefined);
            go({ ...url, [picking]: picked.id, open: undefined });
          }}
        />
      ) : null}
    </main>
  );
}

const PICKER_TITLE = {
  class: "반 고르기",
  student: "학생 고르기",
  sheet: "지면 고르기",
} as const;
const PICKER_EMPTY = {
  class: "고를 수 있는 반이 없습니다.",
  student: "이 범위에 제출한 학생이 없습니다.",
  sheet: "이 범위에 발행한 지면이 없습니다.",
} as const;

function RecordPicker({
  kind,
  classId,
  source,
  opener,
  close,
  choose,
}: {
  kind: "class" | "student" | "sheet";
  classId?: string;
  source: ScanRecordsSource;
  opener: React.RefObject<HTMLButtonElement | null>;
  close: () => void;
  choose: (picked: Picked) => void;
}) {
  const [q, setQ] = useState("");
  const [items, setItems] =
    useState<{ id: string; label: string; detail: string }[]>();
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        void source
          .choices(
            { kind, classId: kind === "class" ? undefined : classId, q },
            controller.signal,
          )
          .then(
            (result) => {
              if (!controller.signal.aborted) setItems(result.items);
            },
            (cause) => {
              if (!controller.signal.aborted)
                setError(
                  cause instanceof Error
                    ? cause.message
                    : "목록을 불러오지 못했습니다.",
                );
            },
          ),
      q ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [source, kind, classId, q]);
  return (
    <PickerDialog
      title={PICKER_TITLE[kind]}
      returnFocus={opener}
      onClose={close}
      size="fit"
    >
      <div className={s.pickerBody}>
        <label>
          {kind === "sheet" ? "제목으로 찾기" : "이름으로 찾기"}
          <input
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setError("");
            }}
          />
        </label>
        {error ? <p role="alert">{error}</p> : null}
        {items?.map((item) => (
          <div className={s.rosterRow} key={item.id}>
            <span>
              {item.label}
              {item.detail ? (
                <span className={s.meta}>{item.detail}</span>
              ) : null}
            </span>
            <button
              type="button"
              aria-label={`${item.label}${item.detail ? ` · ${item.detail}` : ""} 고르기`}
              onClick={() => choose({ id: item.id, label: item.label })}
            >
              고르기
            </button>
          </div>
        ))}
        {items && !items.length ? <p>{PICKER_EMPTY[kind]}</p> : null}
      </div>
    </PickerDialog>
  );
}
