"use client";

/**
 * 숙제 대상 고르기 — 공용 고르기 창(PickerDialog 880 · final-11). 왼쪽 반 목록, 오른쪽 그 반의 학생.
 * «반 전원»을 켜면 반으로 건다(새로 들어오는 학생도 받는다 — 요청의 `classIds`), 끄면 고른 학생만(`studentIds`).
 * [적용]을 눌러야 폼에 걸리고 [취소] · Esc 는 버린다.
 */
import { useMemo, useRef, useState, type RefObject } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { Icon, Switch } from "./parts";
import type { ClassOption } from "./source";
import s from "@/components/check-sheet/checkSheet.module.css";

export interface Target {
  /** 반 전원 */
  classIds: string[];
  /** 반 전원이 아닌 반에서 고른 학생 */
  studentIds: string[];
}
export const EMPTY_TARGET: Target = { classIds: [], studentIds: [] };

/** «중2 화목반 12명 전원» · «중2 화목반 2명» 묶음 */
export function targetGroups(target: Target, classes: readonly ClassOption[]) {
  const out: { name: string; count: number; whole: boolean }[] = [];
  for (const c of classes) {
    if (target.classIds.includes(c.id))
      out.push({ name: c.name, count: c.students.length, whole: true });
    else {
      const n = c.students.filter((st) =>
        target.studentIds.includes(st.id),
      ).length;
      if (n) out.push({ name: c.name, count: n, whole: false });
    }
  }
  return out;
}
export function targetText(target: Target, classes: readonly ClassOption[]) {
  return targetGroups(target, classes)
    .map((g) => `${g.name} ${g.count}명${g.whole ? " 전원" : ""}`)
    .join(" · ");
}
/** 고른 학생 — 두 반에 다니는 학생은 두 번 나온다 */
export const targetStudents = (
  target: Target,
  classes: readonly ClassOption[],
) =>
  classes.flatMap((c) =>
    target.classIds.includes(c.id)
      ? c.students
      : c.students.filter((st) => target.studentIds.includes(st.id)),
  );
export const targetCount = (target: Target, classes: readonly ClassOption[]) =>
  targetGroups(target, classes).reduce((n, g) => n + g.count, 0);

/** «진행 중» 표시에 쓰는 과제의 대상 — 듣기 과제(`HomeworkDetail`)와 수학 학습실 과제가 같이 넘긴다 */
export type LiveTargets = readonly {
  students: readonly { studentId: string; classId: string | null }[];
}[];

export function TargetPicker({
  classes,
  live,
  liveNoun = "듣기 과제",
  initial,
  returnFocus,
  onApply,
  onCancel,
  wholeDetail = "새로 들어오는 학생도 받음",
}: {
  classes: readonly ClassOption[];
  /** «반 전원» 옆의 풀이 — 지문 과제는 낼 때 반에 있는 학생에게만 걸려서 말이 다르다 */
  wholeDetail?: string;
  /** 지금 출제한 과제(대상까지) — 반 카드 · 학생 줄의 «진행 중» 표시 */
  live: LiveTargets;
  /** «진행 중» 앞의 과제 이름 — 수학 학습실(2026-12-23)이 같은 창을 쓴다 */
  liveNoun?: string;
  initial: Target;
  returnFocus: RefObject<HTMLButtonElement | null>;
  onApply: (target: Target) => void;
  onCancel: () => void;
}) {
  const [target, setTarget] = useState<Target>(initial);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(
    () =>
      classes.find(
        (c) =>
          initial.classIds.includes(c.id) ||
          c.students.some((st) => initial.studentIds.includes(st.id)),
      )?.id ?? null,
  );
  const searchRef = useRef<HTMLInputElement>(null);
  const shown = classes.filter((c) => c.name.includes(query.trim()));
  const current = classes.find((c) => c.id === open) ?? null;

  /** 반으로 건 숙제가 있는 반 · 학생마다 «다른»(이 반으로 받지 않는) 숙제 수 */
  const classLive = useMemo(
    () =>
      new Set(live.flatMap((h) => h.students.map((st) => st.classId ?? ""))),
    [live],
  );
  const otherLive = (studentId: string, classId: string) =>
    live.filter((h) =>
      h.students.some(
        (st) => st.studentId === studentId && st.classId !== classId,
      ),
    ).length;

  function choose(c: ClassOption) {
    setOpen(c.id);
    const any =
      target.classIds.includes(c.id) ||
      c.students.some((st) => target.studentIds.includes(st.id));
    // 처음 고른 반은 반 전원으로 연다(가장 흔한 꼴 — final-11)
    if (!any) setTarget((t) => ({ ...t, classIds: [...t.classIds, c.id] }));
  }
  function setWhole(c: ClassOption, whole: boolean) {
    setTarget((t) =>
      whole
        ? {
            classIds: [...t.classIds.filter((id) => id !== c.id), c.id],
            studentIds: t.studentIds.filter(
              (id) => !c.students.some((st) => st.id === id),
            ),
          }
        : {
            classIds: t.classIds.filter((id) => id !== c.id),
            // 끄면 그 반 학생이 하나씩 고른 꼴로 남는다 — 몇을 빼기 쉽게
            studentIds: [
              ...t.studentIds,
              ...c.students
                .map((st) => st.id)
                .filter((id) => !t.studentIds.includes(id)),
            ],
          },
    );
  }
  function toggleStudent(c: ClassOption, id: string) {
    setTarget((t) => {
      if (t.classIds.includes(c.id))
        return {
          classIds: t.classIds.filter((x) => x !== c.id),
          studentIds: [
            ...t.studentIds,
            ...c.students.map((st) => st.id).filter((x) => x !== id),
          ],
        };
      return t.studentIds.includes(id)
        ? { ...t, studentIds: t.studentIds.filter((x) => x !== id) }
        : { ...t, studentIds: [...t.studentIds, id] };
    });
  }
  /** 요청의 학생 차례는 반의 차례로 */
  const ordered = (t: Target): Target => ({
    classIds: classes.filter((c) => t.classIds.includes(c.id)).map((c) => c.id),
    studentIds: classes.flatMap((c) =>
      c.students
        .filter((st) => t.studentIds.includes(st.id))
        .map((st) => st.id),
    ),
  });
  const summary = targetText(target, classes);

  return (
    <PickerDialog
      title="대상 고르기"
      cancelLabel="취소"
      doneLabel="적용"
      onClose={() => onApply(ordered(target))}
      onCancel={onCancel}
      returnFocus={returnFocus}
      size="fit"
      footer={
        <span className={s.pickerFoot}>
          고른 대상 · {summary || "아직 고르지 않음"}
        </span>
      }
    >
      <div className={`${s.root} ${s.picker}`}>
        <div className={s.pickerList}>
          <label className={s.searchBox}>
            <span className="sr-only">반 이름 찾기</span>
            <input
              ref={searchRef}
              className={s.input}
              type="search"
              placeholder="반 이름 찾기"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Icon name="search" size={16} />
          </label>
          <p className={s.lbl}>반 · {shown.length}</p>
          {shown.map((c) => (
            <button
              key={c.id}
              type="button"
              className={s.cls}
              aria-pressed={c.id === open}
              onClick={() => choose(c)}
            >
              {c.name}
              <span>
                {c.students.length}명
                {classLive.has(c.id) ? ` · ${liveNoun} 진행 중` : ""}
              </span>
            </button>
          ))}
        </div>
        <div className={s.pickerMain}>
          {current ? (
            <>
              <div className={s.pickerMainHead}>
                <b>
                  {current.name} · {current.students.length}명
                </b>
                <Switch
                  checked={target.classIds.includes(current.id)}
                  onChange={(on) => setWhole(current, on)}
                  title="반 전원"
                  detail={wholeDetail}
                />
              </div>
              <ul className={s.students} aria-label={`${current.name} 학생`}>
                {current.students.map((st) => {
                  const others = otherLive(st.id, current.id);
                  return (
                    <li key={st.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={
                            target.classIds.includes(current.id) ||
                            target.studentIds.includes(st.id)
                          }
                          onChange={() => toggleStudent(current, st.id)}
                        />
                        <b>{st.name}</b>
                        {others ? (
                          <span>
                            다른 {liveNoun} {others}개 진행 중
                          </span>
                        ) : null}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className={s.mut}>왼쪽에서 반을 고르세요.</p>
          )}
        </div>
      </div>
    </PickerDialog>
  );
}
