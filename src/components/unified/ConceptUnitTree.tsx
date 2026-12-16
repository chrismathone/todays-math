"use client";

import { useRef, useState, type ReactNode } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { ConceptLectureQrButton } from "./ConceptLectureQrButton";
import type { ConceptUnit } from "@/contracts/conceptAdmin.contract";
import { hasLectures, unitLevel, unitStats } from "@/lib/concept/unitStatus";
import { recordingPlanned } from "./conceptFormat";
import { ConceptTabs, Flag, UnitFlag } from "./ConceptParts";
import Icon from "./WorkspaceIcon";
import ws from "./Workroom.module.css";
import s from "./ConceptView.module.css";

const levels = ["초등", "중등", "고등"] as const;
const filters = [
  "전체 차시",
  "미등록",
  "제작 완료",
  "업로드 대기",
  "영상 불일치",
  "게시",
  "초안",
  "내림",
] as const;

function groups(units: ConceptUnit[], field: "grade" | "chapter") {
  const output = new Map<string, ConceptUnit[]>();
  for (const unit of units) {
    const key = unit[field];
    if (!output.has(key)) output.set(key, []);
    output.get(key)!.push(unit);
  }
  return [...output];
}

function counts(units: ConceptUnit[]) {
  const { total, produced, registered, empty, uploaded, published, mismatch } =
    unitStats(units);
  const known = units.some((u) => u.production);
  return {
    total,
    produced: known ? produced : "—",
    registered,
    empty,
    uploaded: known ? uploaded : "—",
    published,
    mismatch,
  };
}

export function catalogDescription(units: ConceptUnit[]) {
  const middle = units.filter((u) => unitLevel(u.grade) === "중등");
  const planned = units.filter(recordingPlanned).length;
  const made = counts(middle).produced;
  return [
    made === "—" ? null : `중등 ${made}편 제작`,
    planned ? `초등 ${planned}편 녹음 예정` : null,
    "유튜브 업로드와 오늘 수학 등록은 차시별로 따로 셉니다.",
  ]
    .filter(Boolean)
    .join(" · ");
}
function StatsTable({
  units,
  grade,
  active,
  onPick,
}: {
  units: ConceptUnit[];
  grade?: string;
  active: string;
  onPick: (name: string, opener: HTMLButtonElement) => void;
}) {
  const columns = grade ? ["단원", "차시"] : ["학년"];
  return (
    <div className={s.tableCard}>
      <table
        aria-label={grade ? grade + " 단원별 현황" : "학년별 강의 현황"}
        className={`${s.table} ${s.statsTable} ${grade ? s.chapter : s.grade}`}
      >
        <thead>
          <tr>
            {[...columns, "제작", "등록", "미등록", "업로드", "게시"].map(
              (label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {groups(units, grade ? "chapter" : "grade").map(([name, members]) => {
            const st = counts(members);
            return (
              <tr key={name} data-selected={active === name}>
                <td>
                  <button
                    className={grade ? s.link : s.gradeButton}
                    type="button"
                    onClick={(e) => onPick(name, e.currentTarget)}
                    aria-label={grade ? name : `${name} ${st.total}차시`}
                    aria-pressed={grade ? undefined : active === name}
                  >
                    {grade ? (
                      <>
                        {name}
                        <Icon name="chevron" size={14} />
                      </>
                    ) : (
                      <>
                        <b>{name}</b>
                        <small>{st.total}차시</small>
                      </>
                    )}
                  </button>
                </td>
                {grade && <td>{st.total}</td>}
                <td>{st.produced}</td>
                <td>{st.registered}</td>
                <td>{st.empty}</td>
                <td>{st.uploaded}</td>
                <td className={st.published ? s.green : undefined}>
                  {st.published}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function matches(u: ConceptUnit, condition: string) {
  switch (condition) {
    case "미등록":
      return !hasLectures(u);
    case "제작 완료":
      return u.production?.produced;
    case "업로드 대기":
      return u.production?.produced && !u.production.uploaded;
    case "영상 불일치":
      return u.production?.mismatch;
    case "게시":
      return u.lectures.published;
    case "초안":
      return u.lectures.draft;
    case "내림":
      return u.lectures.archived;
    default:
      return true;
  }
}

function UnitList({
  units,
  onSelect,
  search,
}: {
  units: ConceptUnit[];
  onSelect: (id: string) => void;
  search: boolean;
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("전체 차시"),
    [grade, setGrade] = useState("");
  const rows = units.filter(
    (u) =>
      (!grade || grade === u.grade) &&
      matches(u, filter) &&
      [u.grade, u.chapter, u.section, u.code]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const st = counts(units);
  return (
    <>
      {search ? (
        <div className={s.tools}>
          <label>
            학년
            <select value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">전체 학년</option>
              {groups(units, "grade").map(([g]) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            보기
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {filters.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className={s.search}>
            <Icon name="search" size={17} />
            <input
              type="search"
              value={query}
              aria-label="단원 · 차시 · 코드 찾기"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="단원 · 차시 · 코드 찾기"
            />
          </label>
        </div>
      ) : null}
      <p className={s.listNote}>
        {search
          ? `전체 ${st.total}차시 중 ${rows.length}차시`
          : `등록 있음 ${st.registered} · 없음 ${st.empty}　유튜브 업로드 ${st.uploaded}　게시 ${st.published}`}
      </p>
      {!rows.length ? (
        <p role="status" className={s.empty}>
          조건에 맞는 차시가 없습니다.
        </p>
      ) : (
        <div className={s.tableCard}>
          <table
            aria-label="차시별 강의 목록"
            className={`${s.table} ${s.unitTable}`}
          >
            <thead>
              <tr>
                {["차시", "강의 등록", "유튜브", "게시 상태"].map((n) => (
                  <th key={n} scope="col">
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <button
                      type="button"
                      className={s.link}
                      onClick={() => onSelect(u.id)}
                    >
                      {u.section}
                    </button>
                    <small>
                      {[
                        search ? u.grade + " · " + u.chapter : null,
                        u.code,
                        u.production?.produced ? "제작 완료" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </td>
                  <td>{hasLectures(u) ? "있음" : "없음"}</td>
                  <td>
                    {u.production?.mismatch ? (
                      <Flag tone="draft">불일치</Flag>
                    ) : u.production?.uploaded ? (
                      <Flag tone="done">올림</Flag>
                    ) : u.production?.produced ? (
                      "대기"
                    ) : recordingPlanned(u) ? (
                      "녹음 전"
                    ) : !u.production ? (
                      "확인 전"
                    ) : (
                      "기록 없음"
                    )}
                  </td>
                  <td>
                    <div className={s.pair}>
                      <UnitFlag unit={u} />
                      <ConceptLectureQrButton
                        code={u.code}
                        title={u.section}
                        published={u.lectures.published > 0}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function ConceptUnitTree({
  units,
  initial,
  selectedId,
  onSelect,
  panel,
  busy,
}: {
  units: ConceptUnit[];
  initial: ConceptUnit | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  panel: ReactNode;
  busy: boolean;
}) {
  const [preferredLevel, setLevel] = useState<(typeof levels)[number]>(
    initial ? unitLevel(initial.grade) : "중등",
  );
  const [chosen, setChosen] = useState(initial?.grade ?? "중2");
  const [chapter, setChapter] = useState(initial?.chapter ?? "");
  const [dialog, setDialog] = useState<"search" | "chapter" | null>(
    selectedId ? "chapter" : null,
  );
  const opener = useRef<HTMLButtonElement>(null);
  const st = counts(units);
  const byLevel = levels.map((id) => {
    const members = units.filter((u) => unitLevel(u.grade) === id);
    const { total, uploaded } = unitStats(members);
    return {
      id,
      name: id,
      count: String(total),
      disabled: uploaded === 0,
      members,
    };
  });
  const selectedLevel =
    byLevel.find(({ id, disabled }) => id === preferredLevel && !disabled) ??
    byLevel.find(({ disabled }) => !disabled);
  const members = selectedLevel?.members ?? [];
  const grade = members.some((u) => u.grade === chosen)
    ? chosen
    : (members[0]?.grade ?? "");
  const gradeUnits = members.filter((u) => u.grade === grade);
  const chapterUnits = gradeUnits.filter((u) => u.chapter === chapter);
  const search = dialog === "search";
  function close() {
    if (!busy) {
      setDialog(null);
      onSelect(null);
    }
  }
  return (
    <section aria-label="전체 강의 현황" className={s.catalog}>
      <div className={s.totalBar} aria-label="학년 전체 집계">
        <b>전체 {st.total}차시</b>
        <span>
          제작 완료 <strong>{st.produced}</strong>
        </span>
        <span>
          등록 있음 <strong>{st.registered}</strong>
        </span>
        <span>
          등록 없음 <strong>{st.empty}</strong>
        </span>
        <span>
          유튜브 업로드 <strong>{st.uploaded}</strong>
        </span>
        <span>
          게시 <strong className={s.green}>{st.published}</strong>
        </span>
        <button
          type="button"
          className={ws.outlineButton}
          onClick={(e) => {
            opener.current = e.currentTarget;
            setDialog("search");
          }}
        >
          <Icon name="search" size={18} />
          차시 찾기
        </button>
      </div>
      <ConceptTabs
        label="학교급"
        selected={selectedLevel?.id ?? null}
        items={byLevel}
        onChange={(value) => {
          setLevel(value);
          setChapter("");
        }}
      >
        <small>
          {st.produced === "—"
            ? "제작 목록을 받기 전에는 제작·업로드 여부를 확인할 수 없습니다."
            : `등록에는 초안·내림을 포함합니다.${st.mismatch ? ` 업로드에는 영상 불일치 ${st.mismatch}차시를 포함합니다.` : ""}`}
        </small>
      </ConceptTabs>
      {selectedLevel ? (
        <div className={s.stats}>
          <section>
            <h2>학년별</h2>
            <StatsTable
              units={members}
              active={grade}
              onPick={(name) => {
                setChosen(name);
                setChapter("");
              }}
            />
            <div className={s.info}>
              <b>
                {grade} · {gradeUnits.length}차시
              </b>
              <p>
                단원을 누르면 강의가 없는 차시, 업로드 상태와 수록 교재를 볼 수
                있습니다.
              </p>
            </div>
          </section>
          <section>
            <h2>{grade} 단원별</h2>
            <StatsTable
              units={gradeUnits}
              grade={grade}
              active={chapter}
              onPick={(name, button) => {
                opener.current = button;
                setChapter(name);
                setDialog("chapter");
              }}
            />
          </section>
        </div>
      ) : st.produced !== "—" ? (
        <p role="status" className={s.empty}>
          유튜브에 올린 강의가 없습니다.
        </p>
      ) : null}
      {dialog && (
        <PickerDialog
          title={
            selectedId
              ? "차시 판"
              : search
                ? "차시 찾기"
                : grade + " · " + chapter
          }
          titleAside={
            !selectedId && !search ? `${chapterUnits.length}차시` : undefined
          }
          doneTone="plain"
          size={search ? "fill" : "fit"}
          onClose={close}
          doneDisabled={busy}
          returnFocus={opener}
        >
          <div className={s.dialogBody}>
            <div hidden={!!selectedId}>
              <UnitList
                units={search ? units : chapterUnits}
                search={search}
                onSelect={onSelect}
              />
            </div>
            {selectedId && (
              <>
                <button
                  type="button"
                  className={s.quiet}
                  disabled={busy}
                  onClick={() => onSelect(null)}
                >
                  <span className={s.back}>
                    <Icon name="chevron" size={16} />
                  </span>
                  차시 목록
                </button>
                {panel}
              </>
            )}
          </div>
        </PickerDialog>
      )}
    </section>
  );
}
