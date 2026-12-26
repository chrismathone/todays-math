"use client";

import { Fragment, useRef, useState } from "react";

import { MathText } from "@/components/math/MathText";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import ListPager from "@/components/unified/ListPager";
import ws from "@/components/unified/Workroom.module.css";
import Icon from "@/components/unified/WorkspaceIcon";

import {
  CLASSES,
  DETAIL_GRADES,
  GRADE_COVERAGE,
  ROUND_LABEL,
  SOLO,
  classesOn,
  unitById,
  unitsOf,
  type ClassRow,
  type Unit,
} from "./fixture";
import {
  LevelMark,
  Missing,
  PrintButtons,
  RoundTabs,
  SheetPaper,
  SheetTable,
  unitPath,
} from "./parts";
import s from "./Wire.module.css";

/* ───────────── 같이 쓰는 것 ───────────── */

function GradeSelect({
  grade,
  onGrade,
}: {
  grade: string;
  onGrade: (grade: string) => void;
}) {
  return (
    <label className={s.gradeSelect}>
      <span>학년</span>
      <select value={grade} onChange={(e) => onGrade(e.target.value)}>
        {GRADE_COVERAGE.map((g) => (
          <option key={g.grade} value={g.grade}>
            {g.grade} — {g.ready}/{g.total}차시
          </option>
        ))}
      </select>
    </label>
  );
}

/** 시안에 본문을 담지 않은 학년 */
function NoFixture({ grade }: { grade: string }) {
  const c = GRADE_COVERAGE.find((g) => g.grade === grade);
  return (
    <p className={s.note}>
      {grade} — 세트 있는 차시 {c?.ready ?? 0} / {c?.total ?? 0}. 시안에는{" "}
      {DETAIL_GRADES.join(" · ")} 차시만 담았습니다.
    </p>
  );
}

function chaptersOf(units: Unit[]) {
  const map = new Map<string, Unit[]>();
  for (const u of units) map.set(u.chapter, [...(map.get(u.chapter) ?? []), u]);
  return [...map.entries()];
}

function ClassesLine({ unit }: { unit: Unit }) {
  const classes = classesOn(unit.id);
  const solo = SOLO.filter((x) => x.unitId === unit.id);
  if (!classes.length && !solo.length)
    return <p className={s.meta}>이 차시를 지금 치는 반 없음</p>;
  return (
    <p className={s.classesLine}>
      <span className={s.meta}>지금 치는 반</span>
      {classes.map((c) => {
        const today = c.rounds.findIndex((r) => r.state === "오늘");
        return (
          <span key={c.id} className={s.chip}>
            {c.name}
            {today >= 0 && ` · 오늘 ${today + 1}회`}
          </span>
        );
      })}
      {solo.map((x) => (
        <span key={x.name} className={s.chip}>
          {x.name}(개별) · {x.round}회
        </span>
      ))}
    </p>
  );
}

/* ───────────── A — 차시 나무 + 시험지 ───────────── */

export function TreeView() {
  const [grade, setGrade] = useState("중1");
  const [unitId, setUnitId] = useState("m1-4");
  const [round, setRound] = useState(1);
  const units = unitsOf(grade);
  const unit = units.find((u) => u.id === unitId) ?? units[0];
  return (
    <div className={s.treeLayout}>
      <aside className={s.tree} aria-label="차시">
        <GradeSelect
          grade={grade}
          onGrade={(g) => {
            setGrade(g);
            const first = unitsOf(g).find((u) => u.sheets);
            if (first) setUnitId(first.id);
          }}
        />
        {units.length === 0 && <NoFixture grade={grade} />}
        {chaptersOf(units).map(([chapter, list]) => (
          <section key={chapter}>
            <h3>{chapter}</h3>
            <ul>
              {list.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    aria-current={u.id === unit?.id || undefined}
                    onClick={() => {
                      setUnitId(u.id);
                      setRound(1);
                    }}
                  >
                    <span>{u.section}</span>
                    <small data-missing={!u.sheets || undefined}>
                      {u.sheets ? "4회" : "아직 없음"}
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </aside>
      {unit && (
        <section className={s.panel}>
          <div className={s.panelHead}>
            <div>
              <p className={s.meta}>
                {unit.grade} › {unit.chapter}
              </p>
              <h2>{unit.section}</h2>
            </div>
            {unit.sheets && <PrintButtons round={round} />}
          </div>
          {unit.sheets ? (
            <>
              <RoundTabs round={round} onRound={setRound} />
              <SheetTable sheet={unit.sheets[round - 1]!} />
            </>
          ) : (
            <Missing unit={unit} />
          )}
          <div className={s.panelFoot}>
            <ClassesLine unit={unit} />
          </div>
        </section>
      )}
    </div>
  );
}

/* ───────────── B — 학년 표: 차시 × 회차 ───────────── */

const B_PAGE = 8;

export function TableView() {
  const [grade, setGrade] = useState("중1");
  const [open, setOpen] = useState<{ unitId: string; round: number } | null>({
    unitId: "m1-4",
    round: 1,
  });
  const [page, setPage] = useState(1);
  const units = unitsOf(grade);
  const shown = units.slice((page - 1) * B_PAGE, page * B_PAGE);
  const coverage = GRADE_COVERAGE.find((g) => g.grade === grade);
  return (
    <div className={s.stack}>
      <div className={s.gradeTabs} role="group" aria-label="학년">
        {GRADE_COVERAGE.map((g) => (
          <button
            key={g.grade}
            type="button"
            aria-pressed={g.grade === grade}
            onClick={() => {
              setGrade(g.grade);
              setPage(1);
              setOpen(null);
            }}
          >
            {g.grade}
            <small data-empty={g.ready === 0 || undefined}>
              {g.ready}/{g.total}
            </small>
          </button>
        ))}
      </div>
      <section className={s.panel}>
        <div className={s.panelHead}>
          <h2>
            {grade} · 세트 있는 차시 {coverage?.ready ?? 0} /{" "}
            {coverage?.total ?? 0}
          </h2>
          <span className={s.meta}>
            회차 칸을 누르면 그 시험지가 아래에 펼쳐집니다
          </span>
        </div>
        {units.length === 0 ? (
          <NoFixture grade={grade} />
        ) : (
          <table className={s.grid}>
            <thead>
              <tr>
                <th scope="col">대단원</th>
                <th scope="col">차시</th>
                {ROUND_LABEL.map((r) => (
                  <th key={r} scope="col" className={s.roundCol}>
                    {r}
                  </th>
                ))}
                <th scope="col">지금 치는 반</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u, i) => {
                const firstOfChapter =
                  i === 0 || shown[i - 1]!.chapter !== u.chapter;
                const isOpen = open?.unitId === u.id;
                return (
                  <Fragment key={u.id}>
                    <tr data-open={isOpen || undefined}>
                      <td className={s.meta}>
                        {firstOfChapter ? u.chapter : ""}
                      </td>
                      <th scope="row">{u.section}</th>
                      {u.sheets ? (
                        u.sheets.map((sh) => (
                          <td key={sh.round} className={s.roundCol}>
                            <button
                              type="button"
                              className={s.cellButton}
                              aria-pressed={isOpen && open?.round === sh.round}
                              aria-label={`${u.section} ${sh.round}회 보기`}
                              onClick={() =>
                                setOpen(
                                  isOpen && open?.round === sh.round
                                    ? null
                                    : { unitId: u.id, round: sh.round },
                                )
                              }
                            >
                              보기
                            </button>
                          </td>
                        ))
                      ) : (
                        <td colSpan={4} className={s.missingCell}>
                          아직 없음
                        </td>
                      )}
                      <td>
                        {classesOn(u.id).map((c) => (
                          <span key={c.id} className={s.chip}>
                            {c.name}
                          </span>
                        ))}
                      </td>
                    </tr>
                    {isOpen && u.sheets && (
                      <tr className={s.expand}>
                        <td colSpan={7}>
                          <div className={s.expandHead}>
                            <strong>
                              {u.section} · {open.round}회
                            </strong>
                            <PrintButtons round={open.round} />
                          </div>
                          <SheetTable sheet={u.sheets[open.round - 1]!} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
        {units.length > 0 && (
          <div className={s.pagerWrap}>
            <ListPager
              total={units.length}
              page={page}
              shown={shown.length}
              size={B_PAGE}
              onPage={setPage}
            />
          </div>
        )}
      </section>
    </div>
  );
}

/* ───────────── C — 반 중심 «오늘 칠 시험지» ───────────── */

function roundStates(c: ClassRow) {
  return c.rounds.map((r) => (r.date ? `${r.state} ${r.date}` : r.state));
}

export function ClassView() {
  const [classId, setClassId] = useState("c1");
  const cls = CLASSES.find((c) => c.id === classId)!;
  const unit = unitById(cls.unitId);
  const todayIdx = cls.rounds.findIndex((r) => r.state === "오늘");
  const [round, setRound] = useState(todayIdx + 1 || 1);
  const pick = (id: string) => {
    setClassId(id);
    const c = CLASSES.find((x) => x.id === id)!;
    setRound(c.rounds.findIndex((r) => r.state === "오늘") + 1 || 1);
  };
  return (
    <div className={s.classLayout}>
      <section className={s.panel}>
        <div className={s.panelHead}>
          <h2>오늘 칠 시험지</h2>
          <span className={s.meta}>12-26(금) 수업 반</span>
        </div>
        <table className={s.grid}>
          <thead>
            <tr>
              <th scope="col">반</th>
              <th scope="col">진도 차시</th>
              <th scope="col">오늘</th>
              <th scope="col">
                <span className={s.srOnly}>열기</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {CLASSES.map((c) => {
              const u = unitById(c.unitId);
              const t = c.rounds.findIndex((r) => r.state === "오늘");
              return (
                <tr key={c.id} data-open={c.id === classId || undefined}>
                  <th scope="row">
                    {c.name}
                    <small className={s.meta}> {c.students}명</small>
                  </th>
                  <td>{u.section}</td>
                  <td>
                    {u.sheets ? (
                      t >= 0 ? (
                        <span className={s.chip}>{t + 1}회</span>
                      ) : (
                        <span className={s.meta}>없음</span>
                      )
                    ) : (
                      <span className={s.missingText}>아직 없음</span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={s.textButton}
                      aria-pressed={c.id === classId}
                      onClick={() => pick(c.id)}
                    >
                      열기
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <h3 className={s.subHead}>개별 배정 학생</h3>
        <ul className={s.soloList}>
          {SOLO.map((x) => (
            <li key={x.name}>
              <b>{x.name}</b>
              <span className={s.meta}>{x.className}</span>
              <span>
                {unitById(x.unitId).section} · {x.round}회
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.panel}>
        <div className={s.panelHead}>
          <div>
            <p className={s.meta}>
              {cls.name} · {cls.days} · {cls.students}명
            </p>
            <h2>{unitPath(unit)}</h2>
          </div>
          {unit.sheets && <PrintButtons round={round} copies={cls.students} />}
        </div>
        {unit.sheets ? (
          <>
            <RoundTabs
              round={round}
              onRound={setRound}
              states={roundStates(cls)}
            />
            <SheetTable sheet={unit.sheets[round - 1]!} />
          </>
        ) : (
          <Missing unit={unit} />
        )}
      </section>
    </div>
  );
}

/* ───────────── D — 고르기 창 + 지면 띠 ───────────── */

export function StripView() {
  const [unitId, setUnitId] = useState("m1-4");
  const [answers, setAnswers] = useState(false);
  const [picking, setPicking] = useState(false);
  const [grade, setGrade] = useState("중1");
  const opener = useRef<HTMLButtonElement>(null);
  const unit = unitById(unitId);
  const pages = (unit.sheets ?? []).map((sheet) => ({
    key: `${unit.id}-${sheet.round}-${answers ? "a" : "q"}`,
    node: <SheetPaper unit={unit} sheet={sheet} answers={answers} />,
    caption: `${ROUND_LABEL[sheet.round - 1]} ${answers ? "정답지" : "문제지"}`,
    enlargeLabel: `${sheet.round}회 ${answers ? "정답지" : "문제지"} 확대`,
  }));
  return (
    <div className={s.stack}>
      <div className={s.pickLine}>
        <div>
          <span className={s.meta}>차시</span>
          <strong>{unitPath(unit)}</strong>
        </div>
        <button
          ref={opener}
          type="button"
          className={ws.outlineButton}
          onClick={() => setPicking(true)}
        >
          차시 바꾸기
        </button>
        <div className={s.segment} role="group" aria-label="지면">
          <button
            type="button"
            aria-pressed={!answers}
            onClick={() => setAnswers(false)}
          >
            문제지
          </button>
          <button
            type="button"
            aria-pressed={answers}
            onClick={() => setAnswers(true)}
          >
            정답지
          </button>
        </div>
        {unit.sheets && (
          <div className={s.pushRight}>
            <PrintButtons />
          </div>
        )}
      </div>
      {unit.sheets ? (
        <PaperStrip
          maxScale={0.5}
          heading={`${unit.section} · 1~4회 ${answers ? "정답지" : "문제지"} · A4 4쪽`}
          hint="지면을 누르면 크게"
          pages={pages}
        />
      ) : (
        <Missing unit={unit} />
      )}
      <ClassesLine unit={unit} />
      {picking && (
        <PickerDialog
          title="차시 고르기"
          returnFocus={opener}
          onClose={() => setPicking(false)}
          width="wide"
          size="fit"
          titleAside={<GradeSelect grade={grade} onGrade={setGrade} />}
        >
          {unitsOf(grade).length === 0 && <NoFixture grade={grade} />}
          <div className={s.pickerBody}>
            {chaptersOf(unitsOf(grade)).map(([chapter, list]) => (
              <section key={chapter}>
                <h3>{chapter}</h3>
                <ul>
                  {list.map((u) => (
                    <li key={u.id}>
                      <button
                        type="button"
                        aria-current={u.id === unitId || undefined}
                        onClick={() => {
                          setUnitId(u.id);
                          setPicking(false);
                        }}
                      >
                        <span>{u.section}</span>
                        <small data-missing={!u.sheets || undefined}>
                          {u.sheets ? "4회" : "아직 없음"}
                        </small>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </PickerDialog>
      )}
    </div>
  );
}

/* ───────────── E — 진도 사다리 + 자리 × 회차 견줌 ───────────── */

const STATE_MARK = { 치름: "치름", 오늘: "오늘", 남음: "남음" } as const;

export function LadderView() {
  const [classId, setClassId] = useState("c1");
  const cls = CLASSES.find((c) => c.id === classId)!;
  const current = unitById(cls.unitId);
  const ladder = unitsOf(current.grade);
  const [unitId, setUnitId] = useState(cls.unitId);
  const unit = unitById(unitId);
  const currentIdx = ladder.findIndex((u) => u.id === current.id);
  return (
    <div className={s.stack}>
      <div className={s.pickLine}>
        <label className={s.gradeSelect}>
          <span>반</span>
          <select
            value={classId}
            onChange={(e) => {
              const c = CLASSES.find((x) => x.id === e.target.value)!;
              setClassId(c.id);
              setUnitId(c.unitId);
            }}
          >
            {CLASSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <span className={s.meta}>
          {current.grade} 진도 · 지금 {current.section}
        </span>
      </div>
      <ol className={s.ladder} aria-label="진도 사다리">
        {ladder.map((u, i) => {
          const here = u.id === current.id;
          const past = i < currentIdx;
          return (
            <li
              key={u.id}
              data-past={past || undefined}
              data-here={here || undefined}
            >
              <button
                type="button"
                aria-pressed={u.id === unitId}
                onClick={() => setUnitId(u.id)}
              >
                <small>{u.chapter}</small>
                <span>{u.section}</span>
                {u.sheets ? (
                  <span className={s.roundDots} aria-label="회차 상태">
                    {[0, 1, 2, 3].map((r) => {
                      const st = here
                        ? cls.rounds[r]?.state
                        : past
                          ? "치름"
                          : "남음";
                      return (
                        <i
                          key={r}
                          data-state={st}
                          title={`${r + 1}회 ${st ?? ""}`}
                        >
                          {r + 1}
                        </i>
                      );
                    })}
                  </span>
                ) : (
                  <span className={s.missingText}>아직 없음</span>
                )}
              </button>
              {here && <em className={s.hereMark}>지금 진도</em>}
            </li>
          );
        })}
      </ol>
      <p className={s.legend}>
        <i data-state="치름" /> {STATE_MARK.치름}
        <i data-state="오늘" /> {STATE_MARK.오늘}
        <i data-state="남음" /> {STATE_MARK.남음}
      </p>
      <section className={s.panel}>
        <div className={s.panelHead}>
          <div>
            <p className={s.meta}>
              {unit.grade} › {unit.chapter}
            </p>
            <h2>{unit.section} · 회차 넷 견주기</h2>
          </div>
        </div>
        {unit.sheets ? (
          <table className={s.compare}>
            <thead>
              <tr>
                <th scope="col">단계 · 유형</th>
                {unit.sheets.map((sh) => (
                  <th key={sh.round} scope="col">
                    <span>{ROUND_LABEL[sh.round - 1]}</span>
                    <button type="button" className={s.textButton}>
                      <Icon name="print" size={16} />
                      인쇄
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {unit.sheets[0]!.items.map((item, p) => (
                <tr key={item.level}>
                  <th scope="row">
                    <LevelMark level={item.level} />
                    <span className={s.type}>{item.type}</span>
                  </th>
                  {unit.sheets!.map((sh) => (
                    <td key={sh.round}>
                      <MathText text={sh.items[p]!.content} />
                      <span className={s.answerLine}>
                        정답 <MathText text={sh.items[p]!.answer} />
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Missing unit={unit} />
        )}
      </section>
    </div>
  );
}
