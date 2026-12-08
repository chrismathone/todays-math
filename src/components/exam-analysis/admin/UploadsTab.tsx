"use client";

import { useMemo, useState } from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import lib from "@/components/unified/PrivateLibrary.module.css";
import w from "@/components/unified/Workroom.module.css";
import { formatDate } from "@/lib/exam-analysis/admin/display";
import {
  UPLOAD_STATUS_LABEL,
  filterAndSortUploads,
  mapCounts,
  mapStateOf,
  uploadGradeOptions,
  type ExamUploadItem,
  type UploadFilters,
  type UploadSortKey,
  type UploadStatus,
} from "@/lib/exam-analysis/admin/examUploads";
import {
  EXAM_NO_BRANCH_KEY,
  EXAM_NO_BRANCH_LABEL,
} from "@/lib/exam-analysis/noBranch";
import { EXAM_UPLOAD_DELETE_MAX } from "@/contracts/examAnalysisAdmin.contract";

import pager from "../ExamAnalysisView.module.css";
import { deleteExamUploads, listExamUploads } from "./adminClient";
import a from "./AnalysisAdmin.module.css";
import {
  Empty,
  Loading,
  RefreshButton,
  failText,
  useLoad,
  type Notify,
} from "./parts";

/**
 * 업로드 정리 — mathlab `admin/exam-uploads`(기출 업로드 관리)의 짜임 · 문구.
 * 전체(1,000건까지)를 받아 화면에서 거르고 줄 세운다(원본 그대로). 과목 거르기는 없다(수학만).
 * 원본의 «Storage 사용량» 칸은 뺐다 — 우리 저장소는 지점마다 폴더가 갈려 한 번에 셀 길이 없다.
 * 분석 중인 시험지는 지우지 않는다(서버가 건너뛰고 그 수를 돌려준다 — 기출분석 화면의 지우기와 같은 규칙).
 */

const PAGE_SIZE = 20;
const STATUS_TONE: Record<UploadStatus, "ok" | "info" | "err" | undefined> = {
  PENDING: undefined,
  ANALYZING: "info",
  COMPLETED: "ok",
  FAILED: "err",
};
const EMPTY_FILTERS: UploadFilters = {
  search: "",
  branchId: "",
  status: "",
  grade: "",
  map: "",
};

export function UploadsTab({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useLoad(listExamUploads, () =>
    notify("목록을 불러오지 못했습니다", "err"),
  );
  const [filters, setFilters] = useState<UploadFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<{ key: UploadSortKey; dir: "asc" | "desc" }>(
    {
      key: "createdAt",
      dir: "desc",
    },
  );
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const items = useMemo(() => data?.items ?? [], [data]);
  const branches = data?.branches ?? [];
  const hasNoBranch = items.some((i) => i.branchId === null);

  const grades = useMemo(() => uploadGradeOptions(items), [items]);
  const counts = useMemo(() => mapCounts(items), [items]);
  const filtered = useMemo(
    () => filterAndSortUploads(items, filters, sort),
    [items, filters, sort],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // 거르기가 바뀌면 첫 쪽으로(원본 그대로)
  const change = (patch: Partial<UploadFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const toggleSort = (key: UploadSortKey) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
  const pagedAllSelected =
    paged.length > 0 && paged.every((i) => selected.has(i.id));
  const toggleAll = () => {
    const next = new Set(selected);
    for (const i of paged)
      if (pagedAllSelected) next.delete(i.id);
      else next.add(i.id);
    setSelected(next);
  };
  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const handleDelete = async () => {
    const ids = [...selected];
    if (ids.length === 0) return;
    setDeleting(true);
    try {
      let deleted = 0;
      let skipped = 0;
      // 한 번에 지우는 수에 끝이 있다(계약) — 넘으면 나눠 보낸다
      for (let i = 0; i < ids.length; i += EXAM_UPLOAD_DELETE_MAX) {
        const r = await deleteExamUploads(
          ids.slice(i, i + EXAM_UPLOAD_DELETE_MAX),
        );
        deleted += r.deleted;
        skipped += r.skipped;
      }
      notify(
        skipped
          ? `${deleted}개 삭제 완료 · 분석 중이거나 없는 시험지 ${skipped}개는 남겼습니다`
          : `${deleted}개 삭제 완료`,
      );
      setSelected(new Set());
      setConfirming(false);
      reload();
    } catch (error) {
      notify(failText(error, "삭제에 실패했습니다"), "err");
    } finally {
      setDeleting(false);
    }
  };

  const sortHead = (k: UploadSortKey, label: string, center?: boolean) => {
    const on = sort.key === k;
    return (
      <th
        scope="col"
        className={center ? a.center : undefined}
        aria-sort={
          on ? (sort.dir === "asc" ? "ascending" : "descending") : undefined
        }
      >
        <button
          type="button"
          className={a.sortButton}
          onClick={() => toggleSort(k)}
        >
          {label}
          <span className={a.sortMark} aria-hidden="true">
            {on ? (sort.dir === "asc" ? "↑" : "↓") : "↕"}
          </span>
        </button>
      </th>
    );
  };

  if (!data)
    return loading ? (
      <Loading label="시험지 목록을 불러오는 중입니다." />
    ) : (
      <Empty alert>목록을 불러오지 못했습니다</Empty>
    );

  const countText =
    filtered.length === items.length
      ? `${items.length}건`
      : `${filtered.length}/${items.length}건`;

  return (
    <div className={a.panel} data-tab="uploads">
      <p className={a.lead}>전체 지점의 시험지 업로드 현황을 관리합니다</p>

      {/* 요약 — 시험지 수 · 학교 매핑(누르면 미매핑만) */}
      <div className={a.stats} data-cols="4">
        <dl className={a.stat} style={{ margin: 0 }}>
          <dt>시험지</dt>
          <dd className={a.statSmall}>{countText}</dd>
        </dl>
        <button
          type="button"
          className={a.statButton}
          aria-pressed={filters.map === "unmapped"}
          title="누르면 미매핑만 거릅니다"
          onClick={() =>
            change({ map: filters.map === "unmapped" ? "" : "unmapped" })
          }
        >
          <span>학교 매핑</span>
          <span>
            <span data-tone="ok">매핑 {counts.mapped}</span>
            <span className={a.arrow}> · </span>
            <span data-tone="warn">미매핑 {counts.unmapped}</span>
          </span>
        </button>
      </div>

      {/* 거르기 */}
      <div className={lib.library} style={{ padding: 0 }}>
        <div className={lib.filterBar} role="group" aria-label="업로드 거르기">
          <div className={lib.filterSelects}>
            <span className={lib.filterField}>
              <span className={lib.filterName} aria-hidden="true">
                지점
              </span>
              <select
                aria-label="지점"
                value={filters.branchId}
                onChange={(e) => change({ branchId: e.target.value })}
              >
                <option value="">전체 지점</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
                {/* 지점 없는 최고관리자가 올린 시험지가 있을 때만(원장님 2026-12-08) */}
                {hasNoBranch && (
                  <option value={EXAM_NO_BRANCH_KEY}>
                    {EXAM_NO_BRANCH_LABEL}
                  </option>
                )}
              </select>
            </span>
            <span className={lib.filterField}>
              <span className={lib.filterName} aria-hidden="true">
                상태
              </span>
              <select
                aria-label="상태"
                value={filters.status}
                onChange={(e) => change({ status: e.target.value })}
              >
                <option value="">전체 상태</option>
                {(Object.keys(UPLOAD_STATUS_LABEL) as UploadStatus[]).map(
                  (k) => (
                    <option key={k} value={k}>
                      {UPLOAD_STATUS_LABEL[k]}
                    </option>
                  ),
                )}
              </select>
            </span>
            <span className={lib.filterField}>
              <span className={lib.filterName} aria-hidden="true">
                학년
              </span>
              <select
                aria-label="학년"
                value={filters.grade}
                onChange={(e) => change({ grade: e.target.value })}
              >
                <option value="">전체 학년</option>
                {grades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </span>
            <span className={lib.filterField}>
              <span className={lib.filterName} aria-hidden="true">
                매핑
              </span>
              <select
                aria-label="매핑"
                value={filters.map}
                onChange={(e) => change({ map: e.target.value })}
              >
                <option value="">전체 매핑</option>
                <option value="mapped">매핑됨</option>
                <option value="unmapped">미매핑</option>
              </select>
            </span>
          </div>
          <div className={lib.filterFind}>
            <input
              type="search"
              className={lib.filterSearch}
              aria-label="시험지 검색"
              placeholder="제목, 학교명, 선생님 검색"
              maxLength={100}
              value={filters.search}
              onChange={(e) => change({ search: e.target.value })}
            />
            <span className={lib.filterEnd}>
              <p className={lib.filterCount} role="status">
                <strong>{filtered.length}</strong>개
              </p>
            </span>
          </div>
        </div>
      </div>

      <div className={a.tools}>
        <span>
          {selected.size > 0 && !confirming && (
            <button
              type="button"
              className={`${w.outlineButton} ${a.dangerText}`}
              onClick={() => setConfirming(true)}
            >
              <Icon name="close" size={16} />
              {selected.size}개 삭제
            </button>
          )}
        </span>
        <span>
          <RefreshButton
            disabled={loading}
            onClick={() => {
              setConfirming(false);
              reload();
            }}
          />
        </span>
      </div>
      {confirming && (
        <div className={a.confirm} role="group" aria-label="시험지 삭제 확인">
          <p>
            {selected.size}개 시험지를 삭제하시겠습니까? 관련 분석 데이터도 함께
            삭제됩니다. 분석 중인 시험지는 지우지 않습니다.
          </p>
          <span>
            <button
              type="button"
              className={`${w.primaryButton} ${a.dangerFill}`}
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {deleting ? "삭제 중…" : "삭제 확정"}
            </button>
            <button
              type="button"
              className={w.outlineButton}
              disabled={deleting}
              onClick={() => setConfirming(false)}
            >
              취소
            </button>
          </span>
        </div>
      )}

      {/* 표 */}
      {paged.length === 0 ? (
        <Empty>조건에 맞는 시험지가 없습니다</Empty>
      ) : (
        <div className={lib.library} style={{ padding: 0 }}>
          <div className={lib.board} aria-busy={loading || undefined}>
            <div className={a.scroll}>
              <table
                className={`${lib.table} ${a.table} ${a.teacherTable}`}
                aria-label="시험지 업로드 목록"
              >
                <colgroup>
                  <col className={a.colCheck} />
                  <col />
                  <col className={a.colKind} />
                  <col className={a.colKind} />
                  <col />
                  <col className={a.colStatus} />
                  <col className={a.colStatus} />
                  <col className={a.colDate} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">
                      <input
                        type="checkbox"
                        aria-label="이 쪽 전체 고르기"
                        checked={pagedAllSelected}
                        onChange={toggleAll}
                      />
                    </th>
                    {sortHead("title", "제목")}
                    {sortHead("branch", "지점")}
                    {sortHead("teacher", "선생님")}
                    {sortHead("school", "학교")}
                    {sortHead("status", "상태", true)}
                    {sortHead("questions", "문항", true)}
                    {sortHead("createdAt", "업로드")}
                  </tr>
                </thead>
                <tbody>
                  {paged.map((item: ExamUploadItem) => {
                    const status = item.status as UploadStatus;
                    const analysis = item.analyses[0];
                    const m = mapStateOf(item);
                    return (
                      <tr key={item.id}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`${item.title} 고르기`}
                            checked={selected.has(item.id)}
                            onChange={() => toggleOne(item.id)}
                          />
                        </td>
                        <td>
                          <span className={a.cellTitle} title={item.title}>
                            {item.title}
                          </span>
                          <span className={a.sub}>{item.grade || "-"}</span>
                        </td>
                        <td>{item.branchName || "-"}</td>
                        <td>
                          {item.teacher?.name || "-"}
                          {item.teacher?.email && (
                            <span className={a.sub}>{item.teacher.email}</span>
                          )}
                        </td>
                        <td>
                          {item.school?.name || item.schoolName || "-"}
                          {m !== "none" && (
                            <span className={a.sub}>
                              {m === "mapped" ? (
                                <span className={a.chip} data-tone="ok">
                                  매핑됨
                                </span>
                              ) : (
                                <span
                                  className={a.chip}
                                  data-tone="warn"
                                  title="학교 DB에 매칭되지 않음 — 주변 학교 비교·GPS 불가"
                                >
                                  미매핑
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                        <td className={a.center}>
                          <span
                            className={a.chip}
                            data-tone={STATUS_TONE[status]}
                          >
                            {UPLOAD_STATUS_LABEL[status] ??
                              UPLOAD_STATUS_LABEL.PENDING}
                          </span>
                        </td>
                        <td className={`${a.center} ${a.numeric}`}>
                          {analysis?.totalQuestions || "-"}
                        </td>
                        <td className={a.faint}>
                          {formatDate(item.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {filtered.length > PAGE_SIZE && (
        <div className={pager.pager}>
          <span>
            {filtered.length}개 중 {(page - 1) * PAGE_SIZE + 1}–
            {(page - 1) * PAGE_SIZE + paged.length} · {page} / {pages}쪽
          </span>
          <span>
            <button
              type="button"
              className={`${w.outlineButton} ${pager.pageButton}`}
              aria-label="앞 쪽"
              disabled={page <= 1}
              onClick={() => setPage((n) => n - 1)}
            >
              <span className={pager.backIcon}>
                <Icon name="chevron" size={18} />
              </span>
            </button>
            <button
              type="button"
              className={`${w.outlineButton} ${pager.pageButton}`}
              aria-label="다음 쪽"
              disabled={page >= pages}
              onClick={() => setPage((n) => n + 1)}
            >
              <Icon name="chevron" size={18} />
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
