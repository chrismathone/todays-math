import type { CSSProperties, ReactNode } from "react";
import type { StudentExamReport } from "@/contracts/examReport.contract";
import type { ExamReportAnalysis } from "@/contracts/examReportAnalysis.contract";
import { A4Page } from "@/components/print/A4Page";
import { ProblemContent } from "@/components/math/ProblemContent";
import { MathText } from "@/components/math/MathText";
import { scoreTo100 } from "@/lib/examReport/score100";

/**
 * 성적표 v2 지면 — Wire A «요약 한 장 + 뒷장» · Hi-fi H1-a(2026-12-09 원장님 확정).
 * 1 요약 · 2 추세(지난 월말평가 2회 이상일 때만) · 3 문항별 결과 · 4 틀린 문항 다시 보기(선택 · 기본 끔).
 * 계산은 하지 않는다 — `report.analysis`(src/lib/examReport/v2/analysis.ts)를 그리기만 한다.
 */
export interface ExamReportV2Options {
  /** 반 평균 칸(기존 «반 평균» 설정 · 기본 꺼짐). 띠 · 반 정답률은 채점 5명 기준으로 따로 숨는다. */
  average?: boolean;
  /** 원장님 한마디 칸. */
  note?: boolean;
  /** 4쪽 «틀린 문항 다시 보기». 기본 끔. */
  replay?: boolean;
}

type Analysis = ExamReportAnalysis;
const LEVELS = [
  { n: 1, k: "기본 다지기", rule: "기본 80% 미만" },
  { n: 2, k: "기본 도달", rule: "기본 80% 이상" },
  { n: 3, k: "응용 도달", rule: "+ 응용 70% 이상" },
  { n: 4, k: "심화 도전", rule: "+ 심화 50% 이상" },
  { n: 5, k: "심화 도달", rule: "+ 심화 80% 이상" },
] as const;
/** 문항표 한 쪽에 싣는 행 수(소단원 이름이 두 줄이 돼도 남는 값). */
export const V2_ITEM_ROWS_PER_PAGE = 30;
const dot = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}. ${m}. ${d}.`;
};
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function Head({
  report,
  small = false,
}: {
  report: StudentExamReport;
  small?: boolean;
}) {
  const chapters = [
    ...new Set(report.analysis?.items.map((q) => q.chapter) ?? []),
  ];
  return (
    <header className={`v2-ph${small ? " v2-small" : ""}`}>
      <p className="v2-brand">
        오늘의수학<span>월말평가 성적표</span>
      </p>
      <div className="v2-row">
        <div>
          <p className="v2-name">{report.student.name}</p>
          <p className="v2-sub">{report.className}</p>
        </div>
        <div className="v2-exam">
          <b>{report.publication.title}</b>
          <p className="v2-sub">
            {chapters.length === 1 ? `${chapters[0]} · ` : ""}
            {dot(report.publication.testDate)}
          </p>
        </div>
      </div>
    </header>
  );
}

function Page({
  children,
  index,
  total,
  label,
}: {
  children: ReactNode;
  index: number;
  total: number;
  label: string;
}) {
  return (
    <div
      data-exam-report-page="V2"
      data-unified-paper="true"
      data-v2-page={label}
      data-er-summary={index === 0 || undefined}
      style={{} as CSSProperties}
    >
      <A4Page
        kind="questions"
        pageNumber={index + 1}
        className="v2-sheet"
        ariaLabel={`학생 성적표 ${index + 1}쪽 · ${label}`}
      >
        {children}
        <footer className="v2-foot">
          <span>오늘의수학</span>
          <span>
            {index + 1} / {total}쪽
          </span>
        </footer>
      </A4Page>
    </div>
  );
}

function Bars({
  title,
  rows,
}: {
  title: string;
  rows: {
    name: string;
    right: number;
    total: number;
    classRate: number | null;
  }[];
}) {
  return (
    <div className="v2-bars" data-v2-block={title}>
      <h4 className="v2-sh">{title}</h4>
      {rows.map((r) => (
        <div className="v2-r" key={r.name}>
          <span>{r.name}</span>
          <div className="v2-t">
            <div
              className="v2-f"
              style={{ width: `${(r.right / r.total) * 100}%` }}
            />
            {r.classRate !== null && (
              <i className="v2-avg" style={{ left: `${r.classRate}%` }} />
            )}
          </div>
          <span className="v2-n">
            {r.right}
            <small> / {r.total}</small>
          </span>
        </div>
      ))}
      {rows.some((r) => r.classRate !== null) && (
        <p className="v2-lg">
          <i className="v2-avg" /> 반 평균 정답률
        </p>
      )}
    </div>
  );
}

function Level({ level }: { level: NonNullable<Analysis["level"]> }) {
  const next = level.next;
  return (
    <div data-v2-block="level">
      <h4 className="v2-sh">
        성취 수준
        <small>난이도별 정답률로 정합니다 — 다른 학생과 견주지 않습니다</small>
      </h4>
      <div className="v2-lv">
        {LEVELS.map((l) => (
          <div
            key={l.n}
            className={
              l.n === level.level ? "v2-on" : l.n < level.level ? "v2-past" : ""
            }
            data-v2-level={l.n}
            data-v2-current={l.n === level.level || undefined}
          >
            <b>{l.n}</b>
            <span>{l.k}</span>
            <small>{l.rule}</small>
          </div>
        ))}
      </div>
      <p className="v2-lvnext">
        지금 <b>{level.level}수준</b>
        {next
          ? ` · ${next.band} 정답률이 ${next.rate}% → `
          : level.level === 5
            ? " · 다섯 수준의 기준을 모두 넘었습니다."
            : ` · 다음 수준의 기준이 되는 난이도 문항이 이번 시험에 없습니다.`}
        {next && (
          <>
            <b>
              {next.threshold}% 이상이면 {level.level + 1}수준
            </b>
            입니다 ({next.band} {next.total}문항 중 {next.target}문항).
          </>
        )}
      </p>
    </div>
  );
}

function Band({
  band,
  graded,
}: {
  band: NonNullable<Analysis["band"]>;
  graded: number;
}) {
  const L = Math.min(40, Math.floor(Math.min(band.low, band.score) / 20) * 20);
  const x = (v: number) => ((v - L) / (100 - L)) * 100;
  const ticks = [L, ...[40, 60, 80, 100].filter((v) => v > L)];
  return (
    <div data-v2-block="band">
      <h4 className="v2-sh">
        반 안에서<small>우리 반 채점 {graded}명 · 순위는 적지 않습니다</small>
      </h4>
      <div className="v2-band" aria-hidden="true">
        <div className="v2-axis" />
        <div
          className="v2-mid"
          style={{
            left: `${x(band.low)}%`,
            width: `${x(band.high) - x(band.low)}%`,
          }}
        />
        <div className="v2-me" style={{ left: `${x(band.score)}%` }}>
          <i />
          <span>나 {band.score}</span>
        </div>
        {ticks.map((v) => (
          <em key={v} style={{ left: `${x(v)}%` }}>
            {v}
          </em>
        ))}
      </div>
      <p className="v2-bandnote">
        진한 띠는 <b>반 학생 가운데 절반</b>이 받은 점수 구간({band.low} ~{" "}
        {band.high}
        점)입니다.{" "}
        {band.position === "inside"
          ? "이번에는 이 띠 안에 있습니다."
          : band.position === "above"
            ? "이번에는 띠보다 위에 있습니다."
            : "이번에는 띠보다 아래에 있습니다."}
      </p>
    </div>
  );
}

function NextSteps({ a }: { a: Analysis }) {
  return (
    <div data-v2-block="next">
      <h4 className="v2-sh">다음 할 일</h4>
      <ul className="v2-next">
        {a.retestDate && (
          <li>
            <b>{dot(a.retestDate)} 재시험</b> — 틀린 {a.priority.length}문항과
            같은 유형의 새 문항
          </li>
        )}
        {a.priority.length ? (
          <>
            <li>
              먼저 복습:{" "}
              {a.priority
                .slice(0, 3)
                .map((n) => `${n}번`)
                .join(" · ")}{" "}
              <span className="v2-muted">
                (
                {a.priorityByClassRate
                  ? "반 정답률이 높은 순"
                  : "문항 차례대로"}
                )
              </span>
            </li>
            <li>
              다시 볼 유형:{" "}
              {a.reviewSections
                .slice(0, 2)
                .map((s) => `${s.name} ${s.count}문항`)
                .join(" · ")}
            </li>
          </>
        ) : (
          <li>틀린 문항이 없습니다.</li>
        )}
      </ul>
    </div>
  );
}

function segments(values: readonly (number | null)[]) {
  const out: [number, number][][] = [];
  let run: [number, number][] = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (run.length) out.push(run);
      run = [];
    } else run.push([i, v]);
  });
  if (run.length) out.push(run);
  return out;
}

function ScoreTrend({ trend }: { trend: NonNullable<Analysis["trend"]> }) {
  const W = 600;
  const H = 150;
  const pts = trend.points;
  const lowest = Math.min(
    ...pts
      .flatMap((p) => [p.score100, p.classAverage100])
      .filter((v): v is number => v !== null),
  );
  const L = Math.min(40, Math.floor(lowest / 20) * 20);
  const x = (i: number) => 44 + (i * (W - 88)) / Math.max(1, pts.length - 1);
  const y = (v: number) => H - 26 - ((v - L) / (100 - L)) * (H - 52);
  const line = (values: (number | null)[]) =>
    segments(values).map((seg) =>
      seg.map(([i, v]) => `${x(i)},${y(v)}`).join(" "),
    );
  const last = pts.at(-1)!;
  return (
    <div data-v2-block="scoreTrend">
      <h4 className="v2-sh">
        점수 추이 — 나와 반 평균
        <small>
          최근 {pts.length}회 월말평가 · {L} ~ 100점 구간
        </small>
      </h4>
      <svg
        className="v2-ch"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="점수 추이"
      >
        {[L, ...[40, 60, 80, 100].filter((v) => v > L)].map((v) => (
          <g key={v}>
            <line x1="34" x2={W - 20} y1={y(v)} y2={y(v)} stroke="#E8E8EB" />
            <text
              x="28"
              y={y(v) + 4}
              fontSize="11"
              textAnchor="end"
              fill="#6B6B72"
            >
              {v}
            </text>
          </g>
        ))}
        {line(pts.map((p) => p.classAverage100)).map((points, i) => (
          <polyline
            key={`c${i}`}
            fill="none"
            stroke="#A0A0A8"
            strokeWidth="1.6"
            strokeDasharray="5 4"
            points={points}
          />
        ))}
        {line(pts.map((p) => p.score100)).map((points, i) => (
          <polyline
            key={`m${i}`}
            fill="none"
            stroke="#0E0E10"
            strokeWidth="2.4"
            points={points}
          />
        ))}
        {pts.map((p, i) => (
          <g key={p.date}>
            {p.score100 !== null && (
              <>
                <circle cx={x(i)} cy={y(p.score100)} r="4.2" fill="#0E0E10" />
                <text
                  x={x(i)}
                  y={y(p.score100) - 10}
                  fontSize="14"
                  fontWeight="700"
                  textAnchor="middle"
                  fill="#0E0E10"
                >
                  {p.score100}
                </text>
              </>
            )}
            {p.score100 === null && (
              <text
                x={x(i)}
                y={y(L) - 6}
                fontSize="11.5"
                textAnchor="middle"
                fill="#6B6B72"
              >
                결시
              </text>
            )}
            <text
              x={x(i)}
              y={H - 6}
              fontSize="12.5"
              textAnchor="middle"
              fill="#6B6B72"
            >
              {p.label}
            </text>
          </g>
        ))}
        {last.classAverage100 !== null && (
          <text
            x={x(pts.length - 1) - 4}
            y={y(last.classAverage100) + 18}
            fontSize="11.5"
            textAnchor="end"
            fill="#6B6B72"
          >
            반 평균 {fmt(last.classAverage100)}
          </text>
        )}
      </svg>
      <p className="v2-lg">
        <i className="v2-sw" /> 나 &nbsp; <i className="v2-sw v2-dash" /> 반
        평균(그달 채점한 학생 · 5명 이상일 때)
      </p>
    </div>
  );
}

const DELTA_LABEL = {
  total: "총점",
  기본: "기본",
  응용: "응용",
  심화: "심화",
  vsClass: "반 평균보다",
} as const;
function Delta({
  delta,
}: {
  delta: NonNullable<NonNullable<Analysis["trend"]>["delta"]>;
}) {
  const signed = (n: number) => (n > 0 ? `+${fmt(n)}` : fmt(n));
  return (
    <div data-v2-block="delta">
      <h4 className="v2-sh">
        지난달과 견주면
        <small>
          {delta.beforeLabel} 월말평가 대비 · 난이도는 100점으로 환산
        </small>
      </h4>
      <div className="v2-delta">
        {delta.rows.map((r) => {
          const vs = r.key === "vsClass";
          const d =
            r.now !== null && r.before !== null
              ? Math.round((r.now - r.before) * 10) / 10
              : null;
          return (
            <div key={r.key}>
              <p className="v2-k">{DELTA_LABEL[r.key]}</p>
              <p className="v2-v">
                {r.now === null ? "—" : vs ? signed(r.now) : fmt(r.now)}
                <small>점</small>
              </p>
              <p
                className={`v2-d${d !== null && d > 0 ? " v2-up" : d !== null && d < 0 ? " v2-dn" : ""}`}
              >
                {d === null ? "–" : d > 0 ? "▲" : d < 0 ? "▼" : "–"}{" "}
                {d === null ? "" : fmt(Math.abs(d))}
                <span>
                  {delta.beforeLabel}{" "}
                  {r.before === null
                    ? "—"
                    : vs
                      ? signed(r.before)
                      : fmt(r.before)}
                </span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DifficultyTrend({ trend }: { trend: NonNullable<Analysis["trend"]> }) {
  const W = 190;
  const H = 92;
  const n = trend.points.length;
  const x = (i: number) => 14 + (i * (W - 28)) / Math.max(1, n - 1);
  const y = (v: number) => H - 18 - (v / 100) * (H - 34);
  const first = trend.points[0];
  const last = trend.points.at(-1)!;
  return (
    <div data-v2-block="difficultyTrend">
      <h4 className="v2-sh">
        난이도별 점수 추이
        <small>
          100점 환산 · {first.label} → {last.label}
        </small>
      </h4>
      <div className="v2-mini">
        {trend.difficulty.map((d) => (
          <div key={d.key}>
            <p className="v2-mk">
              {d.key} <b>{d.values.at(-1) ?? "—"}</b>
              <span>
                {first.label} {d.values[0] ?? "—"}
              </span>
            </p>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`${d.key} 점수 추이`}
            >
              <line x1="6" x2={W - 6} y1={y(0)} y2={y(0)} stroke="#D4D4D8" />
              {d.classNow !== null && (
                <line
                  x1="6"
                  x2={W - 6}
                  y1={y(d.classNow)}
                  y2={y(d.classNow)}
                  stroke="#A0A0A8"
                  strokeDasharray="3 3"
                />
              )}
              {segments(d.values).map((seg, i) => (
                <polyline
                  key={i}
                  fill="none"
                  stroke="#0E0E10"
                  strokeWidth="2"
                  points={seg.map(([j, v]) => `${x(j)},${y(v)}`).join(" ")}
                />
              ))}
              {d.values.map((v, i) =>
                v === null ? null : (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={y(v)}
                    r={i === n - 1 ? 3.6 : 2.2}
                    fill="#0E0E10"
                  />
                ),
              )}
              <text
                x={x(0)}
                y={H - 3}
                fontSize="10"
                fill="#6B6B72"
                textAnchor="middle"
              >
                {first.label}
              </text>
              <text
                x={x(n - 1)}
                y={H - 3}
                fontSize="10"
                fill="#6B6B72"
                textAnchor="middle"
              >
                {last.label}
              </text>
            </svg>
          </div>
        ))}
      </div>
      {trend.difficulty.some((d) => d.classNow !== null) && (
        <p className="v2-lg">
          <i className="v2-sw v2-dash" /> {last.label} 반 평균
        </p>
      )}
    </div>
  );
}

function Semester({
  semester,
}: {
  semester: NonNullable<NonNullable<Analysis["trend"]>["semester"]>;
}) {
  return (
    <div data-v2-block="semester">
      <h4 className="v2-sh">
        이번 학기 단원 기록
        <small>
          {semester.label} · 처음 본 점수
          {semester.retestAvailable ? " → 재시험 뒤" : ""}
        </small>
      </h4>
      <table className="v2-table v2-sem">
        <colgroup>
          <col />
          <col style={{ width: "13mm" }} />
          <col style={{ width: "27mm" }} />
          {semester.retestAvailable && <col style={{ width: "20mm" }} />}
        </colgroup>
        <thead>
          <tr>
            <th>단원</th>
            <th className="v2-c">본 달</th>
            <th>처음</th>
            {semester.retestAvailable && <th className="v2-rt">재시험 뒤</th>}
          </tr>
        </thead>
        <tbody>
          {semester.rows.map((r) => (
            <tr key={r.chapter}>
              <td>{r.chapter}</td>
              <td className="v2-c">{r.month ?? "—"}</td>
              <td>
                {r.first === null ? (
                  <span className="v2-na">
                    {r.month ? "기록 없음" : "아직 안 봄"}
                  </span>
                ) : (
                  <>
                    <span className="v2-sb">
                      <i style={{ width: `${r.first}%` }} />
                    </span>
                    {r.first}
                  </>
                )}
              </td>
              {semester.retestAvailable && (
                <td className="v2-rt">
                  {r.afterRetest === null ? "" : <b>{r.afterRetest}</b>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Repeats({
  repeats,
}: {
  repeats: NonNullable<Analysis["trend"]>["repeats"];
}) {
  return (
    <div data-v2-block="repeats">
      <h4 className="v2-sh">
        되풀이된 실수<small>지난 시험에서도 틀린 유형</small>
      </h4>
      {repeats.length ? (
        <ul className="v2-next">
          {repeats.map((r) => (
            <li key={r.section}>
              <b>{r.section}</b> — 이번 {r.now}문항 ·{" "}
              {r.past.map((p) => `${p.label} ${p.count}문항`).join(" · ")}
            </li>
          ))}
        </ul>
      ) : (
        <p className="v2-lvnext">
          이번에 틀린 유형 가운데 지난 시험에서도 틀린 것은 없습니다.
        </p>
      )}
    </div>
  );
}

function ItemTable({
  a,
  from,
  to,
  continued,
}: {
  a: Analysis;
  from: number;
  to: number;
  continued: boolean;
}) {
  const showRate = a.items.some((q) => q.classRate !== null);
  return (
    <div data-v2-block="itemTable">
      <h4 className="v2-sh">
        문항별 결과{continued ? " (이어서)" : ""}
        <small>
          {showRate
            ? `반 정답률은 우리 반 채점 ${a.classGraded}명 기준 · 5명 미만이면 칸을 비웁니다`
            : "반 정답률은 채점 5명 이상일 때 싣습니다"}
        </small>
      </h4>
      <table className="v2-table">
        <colgroup>
          <col style={{ width: "11mm" }} />
          <col style={{ width: "38mm" }} />
          <col />
          <col style={{ width: "15mm" }} />
          <col style={{ width: "11mm" }} />
          <col style={{ width: "19mm" }} />
        </colgroup>
        <thead>
          <tr>
            <th className="v2-c">번호</th>
            <th>단원</th>
            <th>유형</th>
            <th className="v2-c">난이도</th>
            <th className="v2-c">정오</th>
            <th className="v2-rt">반 정답률</th>
          </tr>
        </thead>
        <tbody>
          {a.items.slice(from, to).map((q) => (
            <tr
              key={q.problemId}
              className={q.correct === false ? "v2-w" : undefined}
              data-v2-item={q.no}
            >
              <td className="v2-c">{q.no}</td>
              <td>{q.chapter}</td>
              <td>{q.section}</td>
              <td className="v2-c">{q.difficulty ?? "—"}</td>
              <td
                className={`v2-c ${q.correct === false ? "v2-x" : "v2-ok"}`}
                aria-label={
                  q.correct === null ? "기록 없음" : q.correct ? "정답" : "오답"
                }
              >
                {q.correct === null ? "—" : q.correct ? "○" : "✕"}
              </td>
              <td className="v2-rt">
                {q.classRate === null ? "" : `${q.classRate}%`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Question = StudentExamReport["questions"][number];
function Replay({
  q,
  item,
}: {
  q: Question;
  item: Analysis["items"][number] | undefined;
}) {
  return (
    <div className="v2-q" data-v2-replay={q.no}>
      <div className="v2-qh">
        <span>
          <b>{q.no}번</b> · {item?.section ?? q.unitName} ·{" "}
          {item?.difficulty ?? "—"}
        </span>
        <span>
          {item?.classRate == null ? "" : `반 정답률 ${item.classRate}%`}
        </span>
      </div>
      <div className="v2-qb">
        <ProblemContent
          content={q.content}
          figureUrls={q.figureUrls}
          choiceFigureIndex={q.choiceFigureIndex}
          figureSvg={q.figureSvg}
          figureDims={q.figureDims}
          figureSourceMm={q.figureSourceMm}
          deferFigures={false}
          staticLayout
        />
      </div>
      <div className="v2-ans">
        <b>정답</b> <MathText text={q.answer} staticLayout />
        {q.solution ? (
          <>
            {" "}
            · <b>풀이</b> <MathText text={q.solution} staticLayout />
          </>
        ) : null}
      </div>
    </div>
  );
}

/** 다시 보기 한 문항의 어림 높이(mm). 그림 · 긴 풀이는 한 쪽을 혼자 쓰게 한다. */
function replayWeight(q: Question) {
  const chars = q.content.length + (q.solution?.length ?? 0) + q.answer.length;
  const figures = q.figureUrls.length + (q.figureSvg ? 1 : 0);
  return 22 + Math.ceil(chars / 52) * 6 + figures * 45;
}
export function planReplayPages(
  questions: readonly Question[],
  capacityMm = 230,
) {
  const pages: Question[][] = [];
  let page: Question[] = [];
  let used = 0;
  for (const q of questions) {
    const w = replayWeight(q);
    if (page.length && used + w > capacityMm) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(q);
    used += w;
  }
  if (page.length) pages.push(page);
  return pages;
}

/*
 * 원장님 한마디의 자리 — 칸을 줄이지 않고 넓힌다(검토 2026-12-09 막는 것 2).
 * 1쪽에 안 들어갈 만큼 길면 한마디를 «문항별 결과» 앞의 쪽으로 옮기고 1쪽에는 몇 쪽에 실었는지 한 줄만 둔다.
 * 높이는 Chromium 에서 시안 CSS 로 잰 값(mm)으로 어림한다 — 어림이 빗나가 넘치면 화면은 경고하고
 * 서버는 PDF 를 거절한다(`usePaperOverflow` · `pdfServer` 의 `.v2-sheet` 검사).
 */
const MM = {
  /** 바닥글 윗선까지 — 잰 값 283.9mm 에서 4mm 를 남긴다. */
  limit: 279.9,
  top: 14,
  gap: 4.2,
  head: 27.5,
  headSmall: 24.6,
  /** 시험 이름이 90mm 칸에서 한 줄 늘 때(12pt). */
  titleLine: 6.2,
  numbers: 23.5,
  level: 32.6,
  band: 26.7,
  /** 소제목(.v2-sh) 한 줄과 아래 여백. */
  heading: 7.7,
  factLine: 6.5,
  nextLine: 5.9,
  barLine: 4.2,
  barRowPad: 1.4,
  legend: 5,
  noteLine: 6.2,
  notePad: 6.4,
  noteMin: 22,
  /** 옮겼다고 알리는 한 줄(소제목 + 10pt 한 줄). */
  pointer: 14,
} as const;
/** 한 줄에 드는 글자 수 — 칸 폭 ÷ 한글 한 자 폭(Chromium 에서 잰 값). 낱말 단위로 채우므로 띄어쓰기 몫이 남는다. */
const PER_LINE = {
  fact: 50,
  next: 54,
  note: 48,
  title: 20,
  barName: 7,
} as const;
/** 낱말 단위로 줄을 채워 센다(지면은 `word-break: keep-all`). 한 줄보다 긴 낱말은 글자로 끊긴다. */
function wrappedLines(paragraph: string, perLine: number) {
  let lines = 1;
  let used = 0;
  for (const word of paragraph.split(/\s+/).filter(Boolean)) {
    const need = used ? used + 1 + word.length : word.length;
    if (need <= perLine) {
      used = need;
      continue;
    }
    if (used) lines++;
    lines += Math.floor(Math.max(0, word.length - 1) / perLine);
    used = word.length % perLine || perLine;
  }
  return lines;
}
const linesOf = (text: string, perLine: number) =>
  text.split("\n").reduce((n, p) => n + wrappedLines(p, perLine), 0);

function barsMm(rows: readonly { name: string; classRate: number | null }[]) {
  return (
    MM.heading +
    rows.reduce(
      (sum, r) =>
        sum +
        Math.max(3.2, linesOf(r.name, PER_LINE.barName) * MM.barLine) +
        MM.barRowPad,
      0,
    ) +
    (rows.some((r) => r.classRate !== null) ? MM.legend : 0)
  );
}
const noteBoxMm = (lines: number) =>
  MM.heading + Math.max(MM.noteMin, lines * MM.noteLine + MM.notePad);

/** 1쪽(한마디 칸을 뺀)의 어림 높이 — 종이 위끝부터 mm. */
export function v2SummaryHeightMm(report: StudentExamReport) {
  const a = report.analysis!;
  const next = [
    a.priority.length
      ? `먼저 복습: ${a.priority.slice(0, 3).join(" · ")} (반 정답률이 높은 순)`
      : "틀린 문항이 없습니다.",
    a.priority.length
      ? `다시 볼 유형: ${a.reviewSections
          .slice(0, 2)
          .map((x) => `${x.name} ${x.count}문항`)
          .join(" · ")}`
      : "",
  ].filter(Boolean);
  const blocks = [
    MM.head +
      (linesOf(report.publication.title, PER_LINE.title) - 1) * MM.titleLine,
    linesOf(a.summary.map((p) => p.text).join(""), PER_LINE.fact) * MM.factLine,
    MM.numbers,
    ...(a.level ? [MM.level] : []),
    ...(a.band ? [MM.band] : []),
    Math.max(
      barsMm(a.byDifficulty.map((d) => ({ ...d, name: d.key }))),
      barsMm(a.byUnit),
    ),
    MM.heading +
      next.reduce((n, t) => n + linesOf(t, PER_LINE.next), 0) * MM.nextLine,
  ];
  return (
    MM.top + blocks.reduce((s, h) => s + h, 0) + MM.gap * (blocks.length - 1)
  );
}

/** 1쪽에 한마디를 둘 수 있나. */
export function v2NoteFitsSummary(report: StudentExamReport, note: string) {
  return (
    v2SummaryHeightMm(report) +
      MM.gap +
      noteBoxMm(linesOf(note, PER_LINE.note)) <=
    MM.limit
  );
}

/** 옮겼다는 한 줄을 1쪽에 둘 자리가 있나 — 없으면 한마디 쪽의 소제목만으로 둔다. */
export function v2NotePointerFits(report: StudentExamReport) {
  return v2SummaryHeightMm(report) + MM.gap + MM.pointer <= MM.limit;
}

/** 옮긴 한마디를 쪽마다 나눈다 — 문단(줄바꿈) 단위로, 한 문단이 한 쪽보다 길면 글자 수로 자른다. 글자는 버리지 않는다. */
export function planNotePages(note: string) {
  const capacity = Math.floor(
    (MM.limit - MM.top - MM.headSmall - MM.gap - MM.heading - MM.notePad) /
      MM.noteLine,
  );
  const pieces = note.split("\n").flatMap((p) => {
    const max = capacity * PER_LINE.note;
    if (p.length <= max) return [p];
    const out: string[] = [];
    for (let i = 0; i < p.length; i += max) out.push(p.slice(i, i + max));
    return out;
  });
  const pages: string[][] = [];
  let page: string[] = [];
  let used = 0;
  for (const p of pieces) {
    const lines = wrappedLines(p, PER_LINE.note);
    if (page.length && used + lines > capacity) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(p);
    used += lines;
  }
  if (page.length) pages.push(page);
  return pages.map((lines) => lines.join("\n"));
}

/** v2 의 모든 쪽. 분석이 없으면(채점 전 · 결시) 빈 배열 — 호출자가 기존 지면으로 돌아간다. */
export function reportV2Pages(
  report: StudentExamReport,
  options: ExamReportV2Options = {},
) {
  const a = report.analysis;
  if (!a || report.status !== "graded") return [];
  const score100 = scoreTo100(report.score.value, report.score.maximum);
  const unitTitle =
    new Set(a.items.map((q) => q.chapter)).size > 1
      ? "단원별 맞힌 수"
      : "소단원별 맞힌 수";
  const note =
    options.note !== false && report.teacherNote.trim()
      ? report.teacherNote
      : "";
  const noteMoved = Boolean(note) && !v2NoteFitsSummary(report, note);
  const notePages = noteMoved ? planNotePages(note) : [];
  const pointerFits = noteMoved && v2NotePointerFits(report);
  // 옮긴 한마디는 1 요약 · (2 추세) 다음, 문항별 결과 앞에 선다.
  const noteFrom = 2 + (a.trend ? 1 : 0);
  const notePageRange =
    notePages.length > 1
      ? `${noteFrom} ~ ${noteFrom + notePages.length - 1}`
      : `${noteFrom}`;
  const bodies: { label: string; body: ReactNode }[] = [];
  bodies.push({
    label: "요약",
    body: (
      <>
        <Head report={report} />
        <p className="v2-fact" data-v2-block="summary">
          {a.summary.map((p, i) =>
            p.strong ? <b key={i}>{p.text}</b> : <span key={i}>{p.text}</span>,
          )}
        </p>
        <div className="v2-nums" data-v2-block="numbers">
          <div>
            <p className="v2-k">이번 시험</p>
            <p className="v2-v">
              {score100 ?? "—"}
              <small>점 / 100점 만점</small>
            </p>
          </div>
          <div>
            <p className="v2-k">맞힌 문항</p>
            <p className="v2-v">
              {report.correctCount}
              <small>/ {report.questionCount}문항</small>
            </p>
          </div>
          {options.average && a.classAverage100 !== null && (
            <div>
              <p className="v2-k">반 평균 · 채점 {a.classGraded}명</p>
              <p className="v2-v">
                {fmt(a.classAverage100)}
                <small>점</small>
              </p>
            </div>
          )}
        </div>
        {a.level && <Level level={a.level} />}
        {a.band && <Band band={a.band} graded={a.classGraded} />}
        <div className="v2-two">
          <Bars
            title="난이도별 맞힌 수"
            rows={a.byDifficulty.map((d) => ({ ...d, name: d.key }))}
          />
          <Bars title={unitTitle} rows={a.byUnit} />
        </div>
        <NextSteps a={a} />
        {note && !noteMoved && (
          <div data-v2-block="note">
            <h4 className="v2-sh">원장님 한마디</h4>
            <p className="v2-note">{report.teacherNote}</p>
          </div>
        )}
        {noteMoved && pointerFits && (
          <div data-v2-block="note-moved">
            <h4 className="v2-sh">원장님 한마디</h4>
            <p>글이 길어 {notePageRange}쪽에 실었습니다.</p>
          </div>
        )}
      </>
    ),
  });
  if (a.trend) {
    const t = a.trend;
    bodies.push({
      label: "추세",
      body: (
        <>
          <Head report={report} small />
          <ScoreTrend trend={t} />
          {t.delta && <Delta delta={t.delta} />}
          {t.difficulty.length > 0 && <DifficultyTrend trend={t} />}
          <div className="v2-two">
            {t.semester ? <Semester semester={t.semester} /> : <div />}
            <Repeats repeats={t.repeats} />
          </div>
        </>
      ),
    });
  }
  notePages.forEach((text, i) =>
    bodies.push({
      label: "원장님 한마디",
      body: (
        <>
          <Head report={report} small />
          <div data-v2-block="note">
            <h4 className="v2-sh">원장님 한마디{i ? " (이어서)" : ""}</h4>
            <p className="v2-note">{text}</p>
          </div>
        </>
      ),
    }),
  );
  for (let from = 0; from < a.items.length; from += V2_ITEM_ROWS_PER_PAGE)
    bodies.push({
      label: "문항별 결과",
      body: (
        <>
          <Head report={report} small />
          <ItemTable
            a={a}
            from={from}
            to={from + V2_ITEM_ROWS_PER_PAGE}
            continued={from > 0}
          />
        </>
      ),
    });
  if (options.replay && a.priority.length) {
    const byNo = new Map(report.questions.map((q) => [q.no, q]));
    const ordered = a.priority.flatMap((n) => byNo.get(n) ?? []);
    const items = new Map(a.items.map((q) => [q.no, q]));
    planReplayPages(ordered).forEach((page, i) =>
      bodies.push({
        label: "틀린 문항 다시 보기",
        body: (
          <>
            <Head report={report} small />
            <h4 className="v2-sh">
              틀린 문항 다시 보기{i ? " (이어서)" : ""}
              <small>
                {a.priorityByClassRate
                  ? "반 정답률이 높은 문항부터"
                  : "문항 번호 순"}{" "}
                · 낸 그대로의 문제와 풀이
              </small>
            </h4>
            {page.map((q) => (
              <Replay key={q.problemId} q={q} item={items.get(q.no)} />
            ))}
          </>
        ),
      }),
    );
  }
  return bodies.map(({ label, body }, index) => (
    <Page key={`v2-${index}`} index={index} total={bodies.length} label={label}>
      {body}
    </Page>
  ));
}
