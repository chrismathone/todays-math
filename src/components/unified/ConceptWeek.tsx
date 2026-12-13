import { useState } from "react";
import type {
  ConceptBoard,
  ConceptBoardRow,
  ConceptUnit,
} from "@/contracts/conceptAdmin.contract";
import { OwnerTag } from "@/components/ui/OwnerTag";
import { hasOwners } from "@/lib/class/ownerLabel";
import Icon from "./WorkspaceIcon";
import { UnitFlag } from "./ConceptParts";
import { formatDay } from "./conceptFormat";
import s from "./ConceptView.module.css";

export function ConceptWeek({
  data,
  selectedId,
  next,
  expanded,
  onSelect,
  onWatch,
}: {
  data: ConceptBoard;
  selectedId: string | null;
  next: boolean;
  expanded: string | null;
  onSelect: (id: string, next: boolean) => void;
  onWatch: (id: string, lectureId: string) => void;
}) {
  const [showEmpty, setShowEmpty] = useState(false);
  const rows = data.rows.filter((r) => r.progress),
    empty = data.rows.filter((r) => !r.progress);
  const hasOwner = hasOwners(empty);
  const units = new Map(data.units.map((u) => [u.id, u]));
  const titles = new Map(data.lectures.map((l) => [l.id, l.title]));
  function unitCell(
    row: ConceptBoardRow,
    unit: ConceptUnit | undefined,
    isNext: boolean,
  ) {
    return unit ? (
      <button
        type="button"
        className={s.unitButton}
        aria-current={row.classId === selectedId && next === isNext}
        aria-label={`${row.className} ${isNext ? "다음 차시" : "최근 진도"} ${unit.section}`}
        onClick={() => onSelect(row.classId, isNext)}
      >
        <span>{unit.section}</span>
        <span className={s.meta}>
          {!isNext && row.progress && (
            <small>{formatDay(row.progress.recordedAt)}</small>
          )}
          <UnitFlag unit={unit} />
        </span>
      </button>
    ) : (
      <span className={s.muted}>—</span>
    );
  }
  return (
    <div className={s.week}>
      <div className={s.tableCard}>
        <table
          className={`${s.table} ${s.weekTable}`}
          aria-label="반별 이번 주 차시"
        >
          <colgroup>
            <col />
            <col />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr>
              {["반 · 인원", "최근 진도", "다음 차시", "끝까지 본 학생"].map(
                (label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {!rows.length && (
              <tr>
                <td colSpan={4} className={s.empty}>
                  {empty.length
                    ? "공통 진도가 있는 반이 없습니다."
                    : "운영 중인 반이 없습니다."}
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.classId} data-selected={row.classId === selectedId}>
                <td>
                  <button
                    type="button"
                    className={s.classButton}
                    aria-label={row.className}
                    aria-pressed={row.classId === selectedId && !next}
                    onClick={() => onSelect(row.classId, false)}
                  >
                    <strong>{row.className}</strong>
                    <span className={s.meta}>
                      {row.owner && (
                        <OwnerTag owner={row.owner} tone="workroom" />
                      )}
                      <small>{row.enrolled}명</small>
                    </span>
                  </button>
                </td>
                <td>
                  {unitCell(
                    row,
                    row.progress ? units.get(row.progress.unitId) : undefined,
                    false,
                  )}
                </td>
                <td>
                  {unitCell(
                    row,
                    row.nextUnitId ? units.get(row.nextUnitId) : undefined,
                    true,
                  )}
                </td>
                <td>
                  {row.watch.length ? (
                    row.watch.map((w) => (
                      <button
                        type="button"
                        key={w.lectureId}
                        className={s.link}
                        aria-label={`«${titles.get(w.lectureId)}» 끝까지 본 학생 ${w.watched}/${w.total}명`}
                        aria-expanded={
                          row.classId === selectedId && expanded === w.lectureId
                        }
                        onClick={() => onWatch(row.classId, w.lectureId)}
                      >
                        {w.watched}/{w.total}명 <Icon name="down" size={14} />
                      </button>
                    ))
                  ) : (
                    <span className={s.muted}>—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {empty.length > 0 && (
        <section className={s.noLog}>
          <div className={s.pair}>
            <button
              type="button"
              className={s.quiet}
              aria-expanded={showEmpty}
              onClick={() => setShowEmpty(!showEmpty)}
            >
              <Icon name="down" size={16} />반 공통 진도 없음{" "}
              <b>{empty.length}개 반</b>
            </button>
            <small>
              {showEmpty
                ? "에이와 연동 반은 수강생 전원의 최근 차시가 같을 때만 공통 진도를 표시합니다."
                : "운영 중인 반만 표시"}
            </small>
          </div>
          {showEmpty && (
            <table className={s.table} aria-label="공통 진도가 없는 반">
              <thead>
                <tr>
                  <th scope="col">반</th>
                  {hasOwner && <th scope="col">담당</th>}
                  <th scope="col">인원</th>
                </tr>
              </thead>
              <tbody>
                {empty.map((r) => (
                  <tr key={r.classId}>
                    <td>{r.className}</td>
                    {hasOwner && (
                      <td>
                        {r.owner ? (
                          <OwnerTag owner={r.owner} tone="workroom" />
                        ) : (
                          "—"
                        )}
                      </td>
                    )}
                    <td>{r.enrolled}명</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {data.watchRecords === 0 && rows.some((r) => r.watch.length > 0) && (
        <p className={s.sideNote}>
          아직 학생 시청 기록이 없습니다. 학생 로그인이 열리면 끝까지 본 학생이
          여기에 쌓입니다.
        </p>
      )}
    </div>
  );
}
