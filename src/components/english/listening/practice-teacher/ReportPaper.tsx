/**
 * 학생 A4 리포트 — Hi-fi H4 «먹 한 색»(final-5 · 6 · 7). 한 장(210 × 297mm)에 숫자 넷 · 숙제한 날 · 회차별 · 유형별 ·
 * 받아쓰기 점(세로 50 ~ 100 · 빈 점 = 미달) · 실전 모드 띠(합격선 없음) · 가장 많이 다시 들은 문장 · 선생님 한마디.
 * 옆 창 · 반 전체 A4 · 인쇄가 이 한 벌을 쓴다(숫자는 서버의 A4 응답 그대로 · «낮음»만 적힌 숫자끼리 다시 견준다).
 * 한마디는 저장하지 않는다 — 비우면 줄 친 빈 칸 넷.
 */
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import {
  GRADES,
  KIND_LONG,
  gradeLabel,
  homeworkLine,
  kindsFlow,
  md,
  monthNumber,
  periodLong,
  roundRowLabel,
  typeLabel,
  typeLines,
} from "./model";
import { GLYPH, glyphOf } from "./parts";
import type { HomeworkSummary, StudentReport } from "./source";
import p from "./reportPaper.module.css";

/**
 * 회차 줄 — 학년 → 숙제의 차례(실제 → 하 → 중 → 상, 해 · 회차)대로 · 진행 중은 마지막 덜 푼 회차.
 * 두 학년 이상을 풀었으면(반 숙제 + 따로 받은 숙제) 회차 앞에 학년을 붙인다 — «2025 1회»가 둘이 되지 않게.
 */
export function reportRounds(
  report: Pick<StudentReport, "rounds">,
  sets: readonly CatalogSetSummary[],
) {
  const order = ["original", "low", "mid", "high"];
  const grade = (g: string | null) => (g ? GRADES.indexOf(g as never) : -1);
  const rows = [...report.rounds].sort(
    (a, b) =>
      grade(a.grade) - grade(b.grade) ||
      order.indexOf(a.kind ?? "") - order.indexOf(b.kind ?? "") ||
      (a.year ?? 0) - (b.year ?? 0) ||
      (a.round ?? 0) - (b.round ?? 0),
  );
  const many = new Set(rows.map((r) => r.grade)).size > 1;
  const size = (setId: string) =>
    sets.find((x) => x.setId === setId)?.items.length ?? 20;
  const last = rows.at(-1);
  return rows.map((r) => {
    const label = roundRowLabel(r);
    return {
      ...r,
      ...label,
      title:
        many && r.grade ? `${gradeLabel(r.grade)} ${label.title}` : label.title,
      open: r === last && r.done < size(r.setId),
    };
  });
}

/** 지면의 회차 줄은 여섯까지 — 넘으면 앞 회차를 «그 앞 N회차» 한 줄로 묶는다(합계 줄은 그대로 전부) */
export function paperRounds<
  T extends {
    setId: string;
    title: string;
    kindLabel: string;
    open: boolean;
    done: number;
    firstTryCorrect: number;
    sentencePlays: number;
    averageScore: number | null;
  },
>(rows: readonly T[], max = 6): T[] {
  if (rows.length <= max) return [...rows];
  const head = rows.slice(0, rows.length - (max - 1));
  const folded = {
    ...head[0]!,
    setId: "earlier",
    title: `그 앞 ${head.length}회차`,
    kindLabel: "",
    open: false,
    done: head.reduce((n, r) => n + r.done, 0),
    firstTryCorrect: head.reduce((n, r) => n + r.firstTryCorrect, 0),
    sentencePlays: head.reduce((n, r) => n + r.sentencePlays, 0),
    averageScore: null,
  };
  return [folded, ...rows.slice(-(max - 1))];
}

/** 지면의 유형 줄은 열둘까지 — 넘으면 «낮음»과 많이 푼 유형을 남기고 나머지는 한 줄로 센다 */
export function paperTypes<T extends { weak: boolean; done: number }>(
  lines: readonly T[],
  max = 12,
): { shown: T[]; rest: number } {
  if (lines.length <= max) return { shown: [...lines], rest: 0 };
  const keep = new Set(
    [...lines]
      .sort((a, b) => Number(b.weak) - Number(a.weak) || b.done - a.done)
      .slice(0, max - 1),
  );
  return {
    shown: lines.filter((l) => keep.has(l)),
    rest: lines.length - (max - 1),
  };
}

export function reportNumbers(report: StudentReport) {
  const h = report.homework;
  const withDictation = report.homeworks.some(
    (x) => x.dictationScope !== "none",
  );
  const passMark =
    report.homeworks.find((x) => x.dictationScope !== "none")?.passMark ?? 70;
  return [
    {
      label: "한 번에 맞힘",
      value: h.firstTryRate === null ? "—" : `${h.firstTryRate}%`,
      sub: `푼 ${h.itemsDone}문항 중 ${h.firstTryCorrect}문항`,
    },
    {
      label: "수행률",
      value: h.performanceRate === null ? "—" : `${h.performanceRate}%`,
      sub: `숙제 ${h.dueDays}번 중 ${h.doneDays}번${h.lateDays ? `(늦게 ${h.lateDays})` : ""}${
        h.partialDays ? ` · △ ${h.partialDays}` : ""
      }`,
    },
    {
      label: "받아쓰기 합격률",
      value: !withDictation || h.passRate === null ? "—" : `${h.passRate}%`,
      // 🔴 «받아쓰기 N번 중 첫 번에 M번»은 서버 셈이 원장님 규칙(받아쓰기 한 날만 분모)으로 고쳐질 때까지 숨긴다 —
      // 지금 분모는 모든 숙제 날이라 같은 장의 점 수 · 풀이 글과 어긋난다(검토 B3 · 리드 2026-12-11)
      sub: withDictation ? "첫 번에 합격선을 넘은 날" : "받아쓰기 없는 숙제",
    },
    {
      label: "받아쓰기 평균",
      value:
        !withDictation || h.averageScore === null ? "—" : `${h.averageScore}점`,
      sub: withDictation
        ? `첫 번 점수 · 합격선 ${passMark}`
        : "받아쓰기 없는 숙제",
    },
  ];
}

const examTitle = (e: StudentReport["exams"][number]) =>
  `${e.year && e.round ? `${e.year} ${e.round}회` : "회차"} ${e.kind ? KIND_LONG[e.kind] : ""}`.trim();

export function ReportPaper({
  report,
  sets,
  homeworks,
  className,
  academy,
  note,
  printedOn,
}: {
  report: StudentReport;
  sets: readonly CatalogSetSummary[];
  /** 숙제 설정(요일 · 하루 문항 수) — 머리의 «숙제» 줄 */
  homeworks: readonly HomeworkSummary[];
  className: string;
  academy: string | null;
  note: string;
  printedOn: string;
}) {
  const h = report.homework;
  const nums = reportNumbers(report);
  const rounds = reportRounds(report, sets);
  const roundRows = paperRounds(rounds);
  const { cut, lines } = typeLines(report);
  const types = paperTypes(lines);
  const lineOf = report.homeworks
    .map((x) => homeworks.find((y) => y.homeworkId === x.homeworkId))
    .filter((x): x is HomeworkSummary => !!x)
    .map((x) => homeworkLine(x.settings));
  const passMark =
    report.homeworks.find((x) => x.dictationScope !== "none")?.passMark ?? 70;
  const days = report.days;
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const plays = rounds.reduce((n, r) => n + r.sentencePlays, 0);
  const exams = [...report.exams].sort((a, b) =>
    a.finishedAt.localeCompare(b.finishedAt),
  );
  const kstDate = (iso: string) =>
    new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10);
  const dotH = 62;
  const y = (score: number) =>
    (Math.max(0, Math.min(100, score) - 50) * dotH) / 50;
  const trimmed = note.trim();

  return (
    <article className={p.a4} aria-label={`${report.student.name} A4 리포트`}>
      <header className={p.ah}>
        <p className={p.k}>{academy ?? "오늘의 영어"}</p>
        <h2>영어 듣기 숙제 리포트</h2>
        <div className={p.meta}>
          <span>
            <b>학생</b>
            {report.student.name}
          </span>
          <span>
            <b>반</b>
            {className}
          </span>
          <span>
            <b>기간</b>
            {periodLong(report.period)}
          </span>
          <span>
            <b>숙제</b>
            {h.dueDays}번{lineOf.length ? ` · ${lineOf.join(" / ")}` : ""}
          </span>
        </div>
      </header>

      <div className={p.anums}>
        {nums.map((n) => (
          <div key={n.label}>
            <p>{n.label}</p>
            <strong>{n.value}</strong>
            <span>{n.sub}</span>
          </div>
        ))}
      </div>

      <section>
        <h3>
          숙제한 날{" "}
          <small>○ 다 함 · △ 일부 · 늦 기한 뒤 7일 안에 함 · X 안 함</small>
        </h3>
        {days.length ? (
          <table className={p.cal}>
            <tbody>
              <tr>
                {months.map((m) => (
                  <MonthCells
                    key={m}
                    month={m}
                    days={days.filter((d) => d.date.startsWith(m))}
                  />
                ))}
              </tr>
            </tbody>
          </table>
        ) : (
          <p className={p.none}>이 기간에 숙제 날이 없습니다.</p>
        )}
      </section>

      <div className={p.two}>
        <section>
          <h3>
            회차별{" "}
            <small>
              {kindsFlow(rounds.flatMap((r) => (r.kind ? [r.kind] : [])))}
            </small>
          </h3>
          <table className={p.art}>
            <thead>
              <tr>
                <th>회차</th>
                <th>푼 문항</th>
                <th>한 번에</th>
                <th>다시 들음</th>
                <th>받아쓰기</th>
              </tr>
            </thead>
            <tbody>
              {roundRows.map((r) => (
                <tr key={r.setId}>
                  <td>
                    {r.title} <span>{r.kindLabel}</span>
                    {r.open ? <em>진행 중</em> : null}
                  </td>
                  <td>{r.done}</td>
                  <td>
                    <b>{r.firstTryCorrect}</b>
                  </td>
                  <td>{r.sentencePlays}</td>
                  <td>{r.averageScore ?? "—"}</td>
                </tr>
              ))}
              <tr className={p.tot}>
                <td>합계</td>
                <td>{h.itemsDone}</td>
                <td>
                  <b>{h.firstTryCorrect}</b>
                </td>
                <td>{plays}</td>
                <td>{h.averageScore ?? "—"}</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section>
          <h3>
            유형별 한 번에 맞힘{" "}
            <small>{cut === null ? "" : `빈 막대 = 낮음 · ${cut}% 이하`}</small>
          </h3>
          <div className={p.aty}>
            {types.shown.map((l) => (
              <div key={l.type} data-weak={l.weak ? "" : undefined}>
                <span>{l.label}</span>
                <span className={p.b}>
                  <i style={{ width: `${l.rate}%` }} />
                </span>
                <b>
                  {l.correct}/{l.done}
                </b>
                <em>{l.rate}%</em>
                <u>{l.weak ? "낮음" : ""}</u>
              </div>
            ))}
            {types.rest ? (
              <p className={p.rest}>
                그 밖 {types.rest}유형 — 옆 창에서 봅니다
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <div className={p.two}>
        <section>
          <h3>
            받아쓰기 점수{" "}
            <small>
              숙제 날마다 · 점선 = 합격선 {passMark} · 세로 50 ~ 100
            </small>
          </h3>
          <div className={p.adict} style={{ height: dotH }}>
            <span className={p.cut} style={{ bottom: y(passMark) }} />
            {days.map((d) => (
              <i key={`${d.homeworkId}-${d.date}`} data-dict-day={d.date}>
                {d.dictationScore === null ? null : (
                  // 찬 점 = 서버가 «첫 번 합격»으로 센 날만(화면이 점수로 다시 판정하지 않는다 — 검토 F2)
                  <b
                    data-no={d.pass === "first" ? undefined : ""}
                    style={{ bottom: y(d.dictationScore) }}
                  />
                )}
              </i>
            ))}
          </div>
          <div className={p.adx}>
            <span>{days[0] ? md(days[0].date) : ""}</span>
            <span>빈 자리 = 받아쓰기 없음(처음에 다 맞힌 날 · 안 한 날)</span>
            <span>{days.at(-1) ? md(days.at(-1)!.date) : ""}</span>
          </div>
        </section>
        <section>
          <h3>
            실전 모드 <small>20문항을 한 번에 · 100점</small>
          </h3>
          {exams.length ? (
            <>
              <div className={p.aband}>
                {exams.map((e, i) => (
                  <span
                    key={e.examId}
                    data-last={i === exams.length - 1 ? "" : undefined}
                    style={{ left: `${e.score}%` }}
                  />
                ))}
              </div>
              <div className={p.abl}>
                <span>0</span>
                <span>50</span>
                <span>100</span>
              </div>
              <p className={p.abt}>
                {exams.map((e, i) => (
                  <span key={e.examId}>
                    {i === exams.length - 1 ? "●" : "○"}{" "}
                    {md(kstDate(e.finishedAt))} <b>{e.score}점</b> ·{" "}
                    {examTitle(e)}
                    {e.timeUp ? " · 시간 끝" : ""}
                  </span>
                ))}
              </p>
            </>
          ) : (
            <p className={p.none}>이 기간에 실전 모드 기록이 없습니다.</p>
          )}
        </section>
      </div>

      <section>
        <h3>가장 많이 다시 들은 문장</h3>
        {report.replayed.length ? (
          <div className={p.asent}>
            {report.replayed.slice(0, 4).map((r) => {
              const set = sets.find((x) => x.setId === r.setId);
              return (
                <div key={`${r.itemId}-${r.sentence}-${r.date}`}>
                  <span className={p.en}>{r.en ?? "—"}</span>
                  <span className={p.ty}>
                    {typeLabel(r.type)}
                    {set
                      ? ` · ${set.year} ${set.round}회 ${set.kind === "original" ? "실제" : KIND_LONG[set.kind]} ${r.number ?? ""}번`
                      : ""}
                  </span>
                  <b>{r.plays}회</b>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={p.none}>이 기간에 다시 들은 문장이 없습니다.</p>
        )}
      </section>

      <section className={`${p.anote} ${trimmed ? "" : p.blank}`}>
        <h3>선생님 한마디</h3>
        {trimmed ? (
          <p>{trimmed}</p>
        ) : (
          <div className={p.rules}>
            {[0, 1, 2, 3].map((k) => (
              <i key={k} data-rule="" />
            ))}
          </div>
        )}
      </section>

      <footer className={p.afoot}>
        <span>
          한 번에 맞힘 = 처음 고른 답이 맞은 문항 ÷ 푼 문항 · 수행률은 늦게 한
          날을 넣어 셈 · 받아쓰기 합격률 = 첫 번에 {passMark}점 이상인 날 ÷
          받아쓰기 한 날 · 유형 «낮음» = 전체 한 번에 맞힘보다 10 이상 낮음
        </span>
        <span>{printedOn} · 1 / 1</span>
      </footer>
    </article>
  );
}

function MonthCells({
  month,
  days,
}: {
  month: string;
  days: StudentReport["days"];
}) {
  return (
    <>
      <th>{monthNumber(month)}월</th>
      {days.map((d) => {
        const glyph = d.mark ? glyphOf(d.mark, d.late) : null;
        return (
          <td key={`${d.homeworkId}-${d.date}`}>
            <span className={p.s} data-mark={glyph ?? undefined}>
              {glyph ? GLYPH[glyph] : ""}
            </span>
            <i>{Number(d.date.slice(8))}</i>
          </td>
        );
      })}
    </>
  );
}
