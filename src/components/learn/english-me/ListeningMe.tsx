/**
 * «내 학습»의 영어 듣기 쪽(원장님 2026-12-23 «내 영역별로 어떻게 되어 있고 · 와 이건 잘했네 이건 못했네 · 메타데이터별로 모아 보기»).
 *
 * 위: 숫자 넷 한 줄 → 잘하는 영역 · 더 연습할 영역 → 영역별 카드(듣기 능력 · 문제 유형 · 말의 형식 · 빠르기 · 답을 찾는 길 ·
 * 까다로운 점 · 난이도 · 소재 · 말의 쓰임). 오른쪽: 이번 달 과제 · 최근 회차. 숫자는 서버 분석(`GET analysis`)과
 * 달력(`GET calendar`) 그대로다.
 */
import type {
  PracticeAnalysisRound,
  PracticeStudentAnalysis,
  PracticeStudentCalendar,
} from "@/contracts/listeningPracticeHttp.contract";

import { monthTally } from "../english-listening/home/calendarView";
import { meGrade, meRoundTitle, studyTime } from "./meView";
import { Areas, Picks, Recent, Stats, type RecentRow } from "./parts";
import m from "./EnglishMe.module.css";

export interface ListeningMeData {
  analysis: PracticeStudentAnalysis;
  /** 이번 달 — 과제가 없거나 못 읽었으면 null(그 칸만 빠진다) */
  calendar: PracticeStudentCalendar | null;
}

export function ListeningMe({
  analysis: a,
  calendar,
}: {
  analysis: ListeningMeData["analysis"] | null;
  calendar: ListeningMeData["calendar"];
}) {
  const tally = calendar ? monthTally(calendar.days, calendar.today) : null;
  return (
    <div className={m.columns}>
      {a && (
        <div className={m.main}>
          <Stats
            items={[
              { label: "끝낸 문항", value: a.done, unit: "문항" },
              { label: "한 번에 맞힘", value: a.rate, unit: "%" },
              { label: "받아쓰기 평균", value: a.dictation, unit: "점" },
              { label: "공부한 시간", value: studyTime(a.studyMs) },
            ]}
          />
          {a.done === 0 ? (
            <p className={m.notice}>
              아직 끝낸 문항이 없습니다. 과제를 풀면 듣기 능력 · 문제 유형 ·
              말의 빠르기처럼 영역마다 잘하는 것과 더 연습할 것이 여기에
              모입니다.
            </p>
          ) : (
            <>
              <Picks
                noun="영역"
                strengths={a.strengths}
                weaknesses={a.weaknesses}
                minCount={a.minCount}
              />
              <Areas
                title="영역별"
                groups={a.groups}
                average={a.rate ?? 0}
                minCount={a.minCount}
              >
                {a.unknown ? (
                  <p className={m.meta}>
                    분류가 아직 없는 문항 {a.unknown}개는 영역별에서 빠졌습니다.
                  </p>
                ) : null}
              </Areas>
            </>
          )}
        </div>
      )}
      <aside className={m.side}>
        {tally && tally.due + tally.ahead > 0 ? (
          <section className={m.section} aria-labelledby="me-month">
            <h2 id="me-month">이번 달 과제</h2>
            <div className={m.card}>
              <p className={m.monthBig}>
                <strong>{tally.done}</strong>
                <span> / {tally.due}일 다 함</span>
              </p>
              {tally.ahead ? (
                <p className={m.meta}>남은 과제 날 {tally.ahead}일</p>
              ) : null}
            </div>
          </section>
        ) : null}
        {a && (
          <Recent
            title="최근 회차"
            unit="회차"
            rows={a.rounds.map(roundRow)}
            empty="아직 푼 회차가 없습니다."
          />
        )}
      </aside>
    </div>
  );
}

function roundRow(round: PracticeAnalysisRound): RecentRow {
  const rate = round.done
    ? Math.round((round.firstTry / round.done) * 100)
    : null;
  return {
    key: round.setId,
    title: meRoundTitle(round),
    sub: meGrade(round.grade),
    count: `${round.done}/${round.total}`,
    bar: round.total ? Math.round((round.done / round.total) * 100) : 0,
    barLabel: `${round.total}문항 중 ${round.done}문항 끝냄`,
    meta:
      rate === null
        ? "시작함"
        : [
            `한 번에 ${rate}%`,
            round.dictation === null ? null : `받아쓰기 ${round.dictation}점`,
          ]
            .filter(Boolean)
            .join(" · "),
  };
}
