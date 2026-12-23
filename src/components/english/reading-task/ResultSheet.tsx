/**
 * 지문 과제 반별 결과 지면 — 세로 A4 한 장(시안 «가. 학생 줄»). 교사만 본다: 학생 이름과 점수가 함께 실린다.
 * 장을 나누고 세는 일은 `resultSheetPages.ts` 가 끝내고, 여기는 받은 한 장을 그리기만 한다. 상태는 낱말과 테두리로
 * 가른다(색은 덤).
 */
import { periodText, type ReadingScore } from "./model";
import r from "./resultSheet.module.css";
import { goalAxis, type ResultSheetPage } from "./resultSheetPages";
import type { ReadingTaskDetail } from "./source";

const TONE: Record<string, string | undefined> = {
  "목표 도달": r.ok,
  "목표 미달": r.low,
  미제출: r.none,
};

const Score = ({ value }: { value: ReadingScore | null }) =>
  value ? (
    <>
      {value.provisional ? <small>잠정 </small> : null}
      {value.score}
    </>
  ) : (
    "—"
  );

/** 1차(빈 점)에서 최근(찬 점)까지 — 숫자는 같은 줄에 있어 읽어 주지 않는다 */
function Band({
  dots,
  goal,
}: {
  dots: ResultSheetPage["rows"][number]["dots"];
  goal: number | null;
}) {
  return (
    <span className={r.band} aria-hidden="true">
      {goal === null ? null : (
        <i className={r.cut} style={{ left: `${goal}%` }} />
      )}
      {dots && dots.first !== dots.last ? (
        <>
          <i
            className={r.move}
            style={{
              left: `${Math.min(dots.first, dots.last)}%`,
              width: `${Math.abs(dots.last - dots.first)}%`,
            }}
          />
          <i className={r.dot} style={{ left: `${dots.first}%` }} />
        </>
      ) : null}
      {dots ? (
        <i
          className={`${r.dot} ${r.recent}`}
          style={{ left: `${dots.last}%` }}
        />
      ) : null}
    </span>
  );
}

function Numbers({
  value,
}: {
  value: NonNullable<ResultSheetPage["numbers"]>;
}) {
  return (
    <div className={r.nums}>
      <div>
        <p>제출</p>
        <strong>
          {value.submitted}
          <small>/ {value.live}명</small>
        </strong>
        <span>
          미제출 {value.untouched} · 푸는 중 {value.solving}
        </span>
      </div>
      <div>
        <p>평균</p>
        <strong>
          {value.average === null ? (
            "—"
          ) : (
            <>
              {value.average}
              <small>점</small>
            </>
          )}
        </strong>
        <span>최근 점수{value.provisional ? " · 잠정 포함" : ""}</span>
      </div>
      <div>
        <p>목표 도달</p>
        <strong>
          {value.reached === null ? (
            "—"
          ) : (
            <>
              {value.reached}
              <small>명</small>
            </>
          )}
        </strong>
        <span>
          {value.reached === null
            ? "목표 점수 없음"
            : `제출한 ${value.submitted}명 중`}
        </span>
      </div>
      <div>
        <p>판정 대기</p>
        <strong>
          {value.pending}
          <small>문항</small>
        </strong>
        <span>학생 {value.pendingStudents}명</span>
      </div>
    </div>
  );
}

export function ResultSheet({
  page,
  task,
  academyName,
  printedOn,
}: {
  page: ResultSheetPage;
  task: Pick<
    ReadingTaskDetail,
    "title" | "startDate" | "endDate" | "rules" | "snapshot"
  >;
  /** 머리 왼쪽의 학원 이름 — 없으면 «오늘의 영어»(듣기 학생 A4 와 같다) */
  academyName?: string | null;
  /** 뽑은 날(YYYY-MM-DD) */
  printedOn: string;
}) {
  const goal = task.rules.passMark;
  const axis = goalAxis(goal);
  const { sets } = task.snapshot;
  const { closing } = page;
  return (
    <article
      className={r.a4}
      aria-label={`${page.title} 반별 결과 ${page.no} / ${page.of}`}
    >
      <header className={r.head}>
        <p className={r.kind}>
          <span>{academyName || "오늘의 영어"}</span>
          <span>지문 과제 반별 결과</span>
        </p>
        <h3>
          {page.title}
          {page.part > 1 ? <small> (이어서)</small> : null}
        </h3>
        <p className={r.title}>{task.title}</p>
        <p className={r.meta}>
          <span>
            <b>기간</b>
            {periodText(task)}
          </span>
          <span>
            <b>목표</b>
            {goal === null ? "없음" : `${goal}점`}
          </span>
          <span>
            <b>문항</b>
            지문 {sets.length} ·{" "}
            {sets.reduce((sum, set) => sum + set.questions.length, 0)}문항
          </span>
          <span>
            <b>응시</b>
            {task.rules.maxAttempts}번까지
          </span>
          <span>
            <b>대상</b>
            {page.people}
          </span>
        </p>
      </header>

      {page.numbers ? <Numbers value={page.numbers} /> : null}

      <div>
        <table className={r.students} aria-label="학생별 점수">
          <colgroup>
            <col style={{ width: 74 }} />
            <col style={{ width: 58 }} />
            <col style={{ width: 66 }} />
            <col style={{ width: 70 }} />
            <col style={{ width: 44 }} />
            <col />
            <col style={{ width: 176 }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">학생</th>
              <th scope="col">1차 점수</th>
              <th scope="col">최고 점수</th>
              <th scope="col">최근 점수</th>
              <th scope="col">응시</th>
              <th scope="col" className={r.track}>
                <span className={r.axis}>
                  {axis.zero ? <b style={{ left: 0 }}>0</b> : null}
                  {goal === null ? null : (
                    <b style={{ left: `${goal}%` }}>목표 {goal}</b>
                  )}
                  {axis.hundred ? <b style={{ left: "100%" }}>100</b> : null}
                </span>
              </th>
              <th scope="col">상태</th>
            </tr>
          </thead>
          <tbody>
            {page.rows.map(
              ({ key, name, nameLines, removed, result, dots }) => (
                <tr key={key} className={removed ? r.gone : undefined}>
                  <td className={nameLines > 1 ? r.longName : undefined}>
                    {name}
                  </td>
                  <td>
                    <Score value={result.first} />
                  </td>
                  <td>
                    <Score value={result.best} />
                  </td>
                  <td className={r.last}>
                    <Score value={result.last} />
                  </td>
                  <td>{result.tries}번</td>
                  <td className={r.track}>
                    <Band dots={dots} goal={goal} />
                  </td>
                  <td>
                    {result.state ? (
                      <span
                        className={`${r.state} ${TONE[result.state] ?? r.plain}`}
                      >
                        {result.state}
                      </span>
                    ) : null}
                    {result.pending ? (
                      <span className={`${r.state} ${r.wait}`}>
                        판정 대기 {result.pending}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ),
            )}
            {closing ? (
              <tr className={r.average}>
                <td>반 평균</td>
                {[closing.first, closing.best, closing.last].map(
                  (value, index) => (
                    <td key={index}>
                      <Score value={value} />
                    </td>
                  ),
                )}
                <td colSpan={3} />
              </tr>
            ) : null}
          </tbody>
        </table>
        <p className={r.key}>
          ○ 1차 점수 · ● 최근 점수{goal === null ? "" : " · 점선 = 목표 점수"}
        </p>
      </div>

      {closing ? (
        <section className={r.memo}>
          <h4>메모</h4>
          <div>
            {Array.from({ length: closing.memoLines }, (_, line) => (
              <i key={line} />
            ))}
          </div>
        </section>
      ) : null}

      <footer className={r.foot}>
        <span>
          평균은 제출한 학생만, 뺀 학생은 세지 않음 · 잠정 = 판정 대기 문항이
          남아 점수가 오를 수 있음
        </span>
        <span>
          {printedOn} · {page.no} / {page.of}
        </span>
      </footer>
    </article>
  );
}
