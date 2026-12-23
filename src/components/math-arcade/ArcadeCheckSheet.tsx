"use client";

import { useMemo, useRef, useState } from "react";
import {
  CheckGrid,
  CheckPopover,
  GLYPH,
  MonthNav,
  useCellPopover,
  useLoaded,
} from "@/components/check-sheet/CheckSheet";
import s from "@/components/check-sheet/checkSheet.module.css";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  arcadeCheckResponseSchema,
  arcadeTeacherResponseSchema,
  type ArcadeCheckData,
  type ArcadeTeacherData,
} from "@/contracts/mathArcade.contract";
import { mdw, monthOf, percentText } from "@/lib/calendarMonth";
import { kstDateOf } from "@/lib/kstDate";
import { CRUSH_DIFFICULTIES, crushDifficulty } from "@/lib/math-arcade/crush";
import { ARCADE_GAMES, type ArcadeGameId } from "@/lib/math-arcade/types";

export type ArcadeCheckSource = {
  sheet: (classId: string | null, month: string) => Promise<ArcadeCheckData>;
  student: (
    studentId: string,
    classId: string,
    month: string,
  ) => Promise<ArcadeTeacherData>;
};

function createArcadeCheckApi(branchId?: string): ArcadeCheckSource {
  const read = async (path: string, query: Record<string, string | null>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ branchId, ...query }))
      if (value) params.set(key, value);
    const response = await fetch(`${path}?${params}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`arcade check ${response.status}`);
    return response.json();
  };
  return {
    sheet: async (classId, month) =>
      arcadeCheckResponseSchema.parse(
        await read("/api/math-srs/arcade", { classId, month }),
      ).data,
    student: async (studentId, classId, month) =>
      arcadeTeacherResponseSchema.parse(
        await read(`/api/students/${studentId}/math-srs/arcade`, {
          classId,
          month,
        }),
      ).data,
  };
}

const rate = (days: readonly { right: number; asked: number }[]) => {
  const right = days.reduce((n, day) => n + day.right, 0);
  const asked = days.reduce((n, day) => n + day.asked, 0);
  return {
    right,
    asked,
    percent: asked ? Math.round((100 * right) / asked) : null,
  };
};
const roundsOf = (days: readonly { rounds: number }[]) =>
  days.reduce((n, day) => n + day.rounds, 0);
/** `중2::8. 피타고라스 정리` → «중2 피타고라스 정리» */
const scopeLabel = (scope: string) => scope.replace(/::(\d+\. )?/, " ");
const unique = (values: readonly string[]) => [...new Set(values)];

/** 오락실 검사표 — 영어 듣기 «검사표»와 같은 표(`check-sheet`). 숙제가 아니므로 «안 함»(X)은 없다. */
export function ArcadeCheckSheet({
  branchId,
  source: given,
}: {
  branchId?: string;
  /** 개발 화면의 표본만 — 운영은 비운다. */
  source?: ArcadeCheckSource;
}) {
  const source = useMemo(
    () => given ?? createArcadeCheckApi(branchId),
    [given, branchId],
  );
  const [current] = useState(() => monthOf(kstDateOf(new Date())));
  const [month, setMonth] = useState(current);
  const [picked, setPicked] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const pickRef = useRef<HTMLButtonElement>(null);
  const [reload, setReload] = useState(0);
  const key = `${picked}|${month}`;
  const { value: sheet, error } = useLoaded(
    key,
    () => source.sheet(picked, month),
    reload,
  );
  // 달 · 반을 넘기는 동안에도 머리의 반 이름과 단추는 그대로 둔다
  const [head, setHead] = useState<ArcadeCheckData | null>(null);
  if (sheet && sheet !== head) setHead(sheet);
  const { areaRef, open, toggle, close } = useCellPopover(key);
  const student = useLoaded(
    open && sheet?.classId ? `${open.rowId}|${key}` : null,
    () => source.student(open!.rowId, sheet!.classId!, month),
  );
  const classId = picked ?? head?.classId;
  const students = sheet?.students ?? [];
  const row = students.find((each) => each.id === open?.rowId);
  const dayOf = (
    days: ArcadeCheckData["students"][number]["days"],
    date: string,
  ) => days.find((day) => day.date === date);
  const allDays = students.flatMap((each) => each.days);
  const total = rate(allDays);

  if (head && !head.classes.length)
    return (
      <div className={s.root}>
        <p className={s.loading}>중1 ~ 중3 반이 없습니다.</p>
      </div>
    );
  return (
    <div className={s.root}>
      <div className={s.tools}>
        <div className={s.classPick}>
          <b>
            {head?.classes.find((each) => each.id === classId)?.name ?? "반"}
          </b>
          {sheet ? <em>{students.length}명</em> : null}
          <button
            ref={pickRef}
            type="button"
            className={`${s.btn} ${s.sm}`}
            disabled={!head}
            onClick={() => setPicking(true)}
          >
            반 바꾸기
          </button>
        </div>
        <MonthNav month={month} current={current} onChange={setMonth} />
        <span className={s.summary}>
          그날 학습을 마친 뒤 스스로 한 연습입니다. 성적이 아닙니다.
        </span>
        <div className={s.toolsEnd}>
          <button
            type="button"
            className={s.btn}
            onClick={() => setReload((n) => n + 1)}
          >
            새로고침
          </button>
        </div>
      </div>
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : !sheet ? (
        <p className={s.loading}>검사표를 읽는 중입니다.</p>
      ) : (
        <div ref={areaRef} style={{ position: "relative" }}>
          <CheckGrid
            month={sheet.month}
            rows={students}
            markedDays={new Set(allDays.map((day) => day.date))}
            cell={({ days }, date) => {
              const day = dayOf(days, date);
              if (!day) return null;
              const { percent } = rate([day]);
              return {
                mark: "done",
                text: `${day.rounds}판${percent === null ? "" : ` ${percent}% 맞힘`}`,
                score: percent,
              };
            }}
            metrics={[
              {
                label: "맞힌 비율",
                value: ({ days }) => {
                  const { right, asked, percent } = rate(days);
                  return (
                    <>
                      <b>{percentText(percent)}</b>
                      <small>
                        {right}/{asked}
                      </small>
                    </>
                  );
                },
                total: <>전체 {percentText(total.percent)}</>,
              },
              {
                label: "한 날",
                value: ({ days }) => `${days.length}일`,
                total: `${allDays.length}일`,
              },
              {
                label: "한 판",
                value: ({ days }) => `${roundsOf(days)}판`,
                total: `${roundsOf(allDays)}판`,
              },
            ]}
            sumLabel="반 · 한 학생"
            dayTotal={(date) =>
              students.filter(({ days }) => dayOf(days, date)).length || ""
            }
            picked={open}
            onCell={({ id }, date, el) => toggle(id, date, el)}
            onName={({ id }, el) => toggle(id, null, el)}
          />
          {open && row ? (
            <CheckPopover
              key={`${open.rowId}|${open.date}`}
              title={`${row.name} · ${open.date ? mdw(open.date) : "다시 볼 유형"}`}
              position={open.position}
              loading={student.loading}
              error={student.error}
              onClose={close}
            >
              {student.value ? (
                open.date ? (
                  <DayRounds
                    rounds={student.value.rounds.filter(
                      (round) =>
                        kstDateOf(new Date(round.playedAt)) === open.date,
                    )}
                  />
                ) : (
                  <WeakKinds weak={student.value.weak} />
                )
              ) : null}
            </CheckPopover>
          ) : null}
          <div className={s.sheetFoot}>
            <div className={s.legend}>
              <span>
                <span className={s.s} data-mark="done" aria-hidden="true">
                  {GLYPH.done}
                </span>
                한 판 이상 함
              </span>
              <span>칸을 누르면 그날 한 판 · 이름을 누르면 다시 볼 유형</span>
            </div>
            <p className={s.formula}>
              칸 아래 숫자와 맞힌 비율 = 맞힌 문항 ÷ 푼 문항(%) · 계산 블록
              깨기는 점수제라 판 수에만 듭니다
            </p>
          </div>
        </div>
      )}
      {picking && head ? (
        <PickerDialog
          title="반 고르기"
          size="fit"
          onClose={() => setPicking(false)}
          returnFocus={pickRef}
        >
          <div className={`${s.root} ${s.pickerList}`} style={{ border: 0 }}>
            {head.classes.map((each) => (
              <button
                key={each.id}
                type="button"
                className={s.cls}
                aria-pressed={each.id === classId}
                onClick={() => {
                  setPicked(each.id);
                  setPicking(false);
                }}
              >
                {each.name}
              </button>
            ))}
          </div>
        </PickerDialog>
      ) : null}
    </div>
  );
}

function DayRounds({ rounds }: { rounds: ArcadeTeacherData["rounds"] }) {
  const wrong = unique(
    rounds.flatMap(({ items }) =>
      items.filter((item) => !item.right).map((item) => item.label),
    ),
  );
  return (
    <>
      <table className={`${s.tb} ${s.dayt}`}>
        <thead>
          <tr>
            <th>게임</th>
            <th>단원</th>
            <th className={s.r}>맞힘</th>
          </tr>
        </thead>
        <tbody>
          {rounds.map((round) => (
            <tr key={round.id}>
              <td>
                {ARCADE_GAMES[round.game as ArcadeGameId]?.name ?? round.game}
                {round.level ? (
                  <small>
                    {CRUSH_DIFFICULTIES[crushDifficulty(round.level)].label}
                  </small>
                ) : null}
              </td>
              <td>{scopeLabel(round.scope)}</td>
              <td className={`${s.r} ${s.num}`}>
                {round.total === null
                  ? `${round.score}점`
                  : `${round.score}/${round.total}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {wrong.length ? (
        <p className={s.popFoot}>
          <b>틀린 것</b> {wrong.join(" · ")}
        </p>
      ) : null}
    </>
  );
}

function WeakKinds({ weak }: { weak: ArcadeTeacherData["weak"] }) {
  if (!weak.length)
    return <p className={s.popLine}>다시 볼 유형이 없습니다.</p>;
  return (
    <table className={`${s.tb} ${s.dayt}`}>
      <thead>
        <tr>
          <th>단원</th>
          <th>유형 — 자주 틀린 것부터</th>
        </tr>
      </thead>
      <tbody>
        {weak.map((each) => (
          <tr key={`${each.scope}|${each.kind}`}>
            <td>{scopeLabel(each.scope)}</td>
            <td>{each.label}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
