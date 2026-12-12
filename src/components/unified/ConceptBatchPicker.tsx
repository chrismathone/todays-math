"use client";
import { useState, type RefObject } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { ProductionRow } from "@/contracts/conceptProduction.contract";
import { parseYouTubeId } from "@/lib/concept/youtube";
import { Flag } from "./ConceptParts";
import { lectureStateLabel, mmss } from "./conceptFormat";
import Icon from "./WorkspaceIcon";
import ws from "./Workroom.module.css";
import s from "./ConceptView.module.css";

const filters = [
  "전체 목록",
  "게시 가능",
  "초안만 가능",
  "영상 불일치",
  "확인 필요",
  "이미 등록",
] as const;
function matches(row: ProductionRow, value: string) {
  switch (value) {
    case "게시 가능":
      return row.ready;
    case "초안만 가능":
      return row.action === "draft";
    case "영상 불일치":
      return row.action === "mismatch";
    case "확인 필요":
      return row.action === "mismatch" || row.action === "blocked";
    case "이미 등록":
      return row.status !== null;
    default:
      return true;
  }
}
export function VideoAddress({ row }: { row: ProductionRow }) {
  if (!row.privacy)
    return (
      <small>
        주소 없음
        <br />
        업로드 대기
      </small>
    );
  const privacy = {
    unlisted: "일부 공개",
    private: "비공개",
    public: "전체 공개",
    unknown: "공개 범위 미확인",
  }[row.privacy];
  const id = row.videoUrl ? parseYouTubeId(row.videoUrl) : null;
  return (
    <small>
      {id ? `youtu.be/${id}` : "주소 확인 필요"}
      <br />
      {privacy}
      {id ? " · 일치" : ""}
    </small>
  );
}
const rank = {
  create: 0,
  attach: 0,
  mismatch: 1,
  blocked: 1,
  skip: 2,
  draft: 2,
};
export function BatchPicker({
  rows,
  ids,
  returnFocus,
  attention,
  onClose,
  onPick,
}: {
  rows: ProductionRow[];
  ids: string[];
  returnFocus: RefObject<HTMLButtonElement | null>;
  attention: boolean;
  onClose: () => void;
  onPick: (ids: string[]) => void;
}) {
  const [chosen, setChosen] = useState(() => new Set(ids));
  const [query, setQuery] = useState(""),
    [grade, setGrade] = useState(""),
    [filter, setFilter] = useState(attention ? "확인 필요" : "전체 목록");
  const grades = [...new Set(rows.map((r) => r.grade).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "ko"),
  );
  const visible = rows
    .filter(
      (r) =>
        (!grade || r.grade === grade) &&
        matches(r, filter) &&
        [r.grade, r.chapter, r.section, r.title, r.unitCode]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => rank[a.action] - rank[b.action]);
  const ready = visible.filter((r) => r.ready);
  const more = ready.filter((r) => !chosen.has(r.lectureId));
  const selected = rows.filter((r) => chosen.has(r.lectureId));
  const publishable = selected.filter((r) => r.ready).length;

  const footer = (
    <>
      <span aria-live="polite" className={s.grow}>
        <strong>{chosen.size}편 선택</strong> · 게시 가능 {publishable}편 ·
        초안만 {chosen.size - publishable}편
      </span>
      <button
        type="button"
        className={ws.outlineButton}
        disabled={!chosen.size}
        onClick={() => setChosen(new Set())}
      >
        선택 해제
      </button>
      <button
        type="button"
        className={ws.primaryButton}
        disabled={!chosen.size}
        onClick={() => onPick(selected.map((r) => r.lectureId))}
      >
        {chosen.size ? chosen.size + "편 선택 완료" : "선택 완료"}
      </button>
    </>
  );
  return (
    <PickerDialog
      title="강의 고르기"
      titleAside="기본 선택 · 제작본과 일치하고 게시 가능한 강의"
      doneTone="plain"
      onClose={onClose}
      returnFocus={returnFocus}
      footer={footer}
    >
      <div className={s.dialogBody}>
        <div className={s.tools}>
          <label>
            학년
            <select value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">전체 학년</option>
              {grades.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            보기
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {filters.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <label className={s.search}>
            <Icon name="search" size={17} />
            <input
              type="search"
              value={query}
              aria-label="단원 · 차시 · 강의 찾기"
              placeholder="단원 · 차시 · 강의 찾기"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className={`${s.pair} ${s.pickCount}`}>
          <small role="status">
            목록 {visible.length}편 · 게시 가능 {ready.length}편
          </small>
          <button
            type="button"
            className={ws.outlineButton}
            disabled={!more.length}
            onClick={() =>
              setChosen(new Set([...chosen, ...more.map((r) => r.lectureId)]))
            }
          >
            {more.length
              ? `게시 가능 ${more.length}편 더 선택`
              : ready.length
                ? "게시 가능 항목 선택됨"
                : "게시 가능한 강의 없음"}
          </button>
        </div>
        {!visible.length ? (
          <p role="status" className={s.empty}>
            조건에 맞는 강의가 없습니다.
          </p>
        ) : (
          <div className={s.tableCard}>
            <table
              className={`${s.table} ${s.pickTable}`}
              aria-label="제작 강의 고르기"
            >
              <thead>
                <tr>
                  {["선택", "강의 · 차시", "유튜브", "강의 상태", "처리"].map(
                    (name) => (
                      <th key={name} scope="col">
                        {name}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const state = r.status ? lectureStateLabel(r.status) : null;
                  const checked = chosen.has(r.lectureId);
                  return (
                    <tr key={r.lectureId} data-selected={checked}>
                      <td>
                        {r.ready || r.action === "draft" ? (
                          <label className={s.tick}>
                            <input
                              type="checkbox"
                              aria-label={r.title}
                              checked={checked}
                              onChange={() => {
                                const next = new Set(chosen);
                                if (checked) next.delete(r.lectureId);
                                else next.add(r.lectureId);
                                setChosen(next);
                              }}
                            />
                          </label>
                        ) : (
                          <span className={s.muted}>—</span>
                        )}
                      </td>
                      <td>
                        <b>{r.title}</b>
                        <small>
                          {[r.grade, r.chapter, mmss(r.seconds)]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </td>
                      <td>
                        <VideoAddress row={r} />
                      </td>
                      <td>
                        <Flag tone={state?.key}>
                          {state?.label ?? "미등록"}
                        </Flag>
                      </td>
                      <td
                        className={
                          matches(r, "확인 필요") ? s.warning : undefined
                        }
                      >
                        {r.reason}
                        {r.action === "mismatch" && (
                          <small>제작본 확인 필요</small>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PickerDialog>
  );
}
