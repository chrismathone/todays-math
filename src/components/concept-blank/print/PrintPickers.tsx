"use client";
import { useEffect, useState, type RefObject } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { PrintRoster } from "@/contracts/conceptBlankPrint.contract";
import { printNumber } from "../paper/PaperParts";
import { printSource, printError } from "./printSource";
import s from "./assignedPrint.module.css";

export type PrintPerson = {
  id: string;
  name: string;
  ordinal: number;
  rosterOrdinal?: number;
  spare: boolean;
  version: number;
};
export function printPersonName(person: {
  name: string;
  rosterOrdinal?: number;
}) {
  return person.rosterOrdinal
    ? `${person.name} · 명단 ${printNumber(person.rosterOrdinal)}`
    : person.name;
}
export type PickerProps = {
  returnFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
};
function Search({
  value,
  set,
  placeholder,
}: {
  value: string;
  set: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      className={s.search}
      type="search"
      aria-label={placeholder}
      placeholder={placeholder}
      maxLength={100}
      value={value}
      onChange={(e) => set(e.target.value)}
    />
  );
}

export function PrintClassPicker({
  selected,
  choose,
  ...props
}: PickerProps & { selected?: string; choose: (value: string) => void }) {
  const [groups, setGroups] = useState<PrintRoster["group"][]>(),
    [error, setError] = useState(""),
    [query, setQuery] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void printSource.setup(controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return;
        if (result.enabled) setGroups(result.classes);
        else
          setError("학생별 인쇄가 닫혔습니다. 출제 화면을 새로고침해 주세요.");
      },
      (cause) => {
        if (!controller.signal.aborted) setError(printError(cause));
      },
    );
    return () => controller.abort();
  }, []);
  const filtered = groups?.filter((item) =>
    (item.name + " " + item.grade)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <PickerDialog title="반 고르기" {...props} doneTone="plain">
      <div className={s.picker}>
        <Search
          value={query}
          set={setQuery}
          placeholder="반 이름·학년으로 찾기"
        />
        {error ? (
          <p role="alert">{error}</p>
        ) : !groups ? (
          <p role="status">운영 반을 불러오는 중입니다.</p>
        ) : !groups.length ? (
          <p>배정할 수 있는 운영 반이 없습니다.</p>
        ) : !filtered?.length ? (
          <p>조건에 맞는 반이 없습니다.</p>
        ) : null}
        <div className={s.choices}>
          {filtered?.map((g) => (
            <button
              type="button"
              key={g.id}
              className={s.choice}
              aria-pressed={selected === g.id}
              onClick={() => choose(g.id)}
            >
              <strong>{g.name}</strong>
              <span>{g.grade}</span>
              <span>{selected === g.id ? "선택됨" : "선택"}</span>
            </button>
          ))}
        </div>
      </div>
    </PickerDialog>
  );
}

export function PrintStudentPicker({
  roster,
  selected,
  apply,
  ...props
}: PickerProps & {
  roster: PrintRoster;
  selected: string[];
  apply: (ids: string[]) => void;
}) {
  const [ids, setIds] = useState(() => new Set(selected)),
    [query, setQuery] = useState("");
  const { students } = roster;
  const shown = students.filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <PickerDialog
      title="학생 고르기"
      returnFocus={props.returnFocus}
      onCancel={props.onClose}
      cancelLabel="취소"
      doneLabel="선택 완료"
      doneDisabled={!ids.size || ids.size > 500}
      onClose={() =>
        apply(students.filter((p) => ids.has(p.id)).map((p) => p.id))
      }
    >
      <div className={s.picker}>
        <div className={s.spread}>
          <strong>
            {roster.group.name} · {ids.size} / {students.length}명
          </strong>
          <div className={s.row}>
            <button
              type="button"
              className={s.button}
              onClick={() => setIds(new Set(students.map((p) => p.id)))}
            >
              전원 선택
            </button>
            <button
              type="button"
              className={s.button}
              onClick={() => setIds(new Set())}
            >
              모두 풀기
            </button>
          </div>
        </div>
        <Search value={query} set={setQuery} placeholder="학생 이름으로 찾기" />
        {ids.size > 500 ? (
          <p role="alert">한 번에 500명까지 인쇄합니다.</p>
        ) : !ids.size ? (
          <p>학생을 한 명 이상 고르세요.</p>
        ) : null}
        {!shown.length ? <p>조건에 맞는 학생이 없습니다.</p> : null}
        <div className={s.choices}>
          {shown.map((p) => (
            <label
              key={p.id}
              className={s.checkRow}
              data-checked={ids.has(p.id) || undefined}
            >
              <input
                type="checkbox"
                checked={ids.has(p.id)}
                onChange={(e) => {
                  const next = new Set(ids);
                  if (e.target.checked) next.add(p.id);
                  else next.delete(p.id);
                  setIds(next);
                }}
              />
              <strong>{p.name}</strong>
              <span>명단 {printNumber(students.indexOf(p) + 1)}</span>
            </label>
          ))}
        </div>
      </div>
    </PickerDialog>
  );
}

export function PrintPreviewPicker({
  people,
  selected,
  choose,
  variants,
  ...props
}: PickerProps & {
  people: PrintPerson[];
  selected: string;
  choose: (value: string) => void;
  variants: boolean;
}) {
  const [query, setQuery] = useState("");
  const shown = people.filter((p) =>
    (printNumber(p.ordinal) + " " + printPersonName(p)).includes(query.trim()),
  );
  return (
    <PickerDialog title="미리 볼 학생" {...props} doneTone="plain" size="fit">
      <div className={s.picker}>
        <Search
          value={query}
          set={setQuery}
          placeholder="배정 순서·이름·여분으로 찾기"
        />
        {!shown.length ? <p>조건에 맞는 지면이 없습니다.</p> : null}
        <div className={s.choices}>
          {shown.map((p) => (
            <button
              key={p.id}
              type="button"
              className={s.choice}
              aria-pressed={selected === p.id}
              onClick={() => choose(p.id)}
            >
              {!p.spare ? (
                <span className={s.number}>{printNumber(p.ordinal)}</span>
              ) : null}
              <strong>{printPersonName(p)}</strong>
              {variants ? <span>문제 {printNumber(p.version)}</span> : null}
              <span>{selected === p.id ? "선택됨" : "보기"}</span>
            </button>
          ))}
        </div>
      </div>
    </PickerDialog>
  );
}
