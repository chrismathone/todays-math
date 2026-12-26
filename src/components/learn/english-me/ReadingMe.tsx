/**
 * «내 학습»의 지문 풀이 쪽(원장님 2026-12-24 «내 학습에서도 영어 듣기와 지문 풀이 학습을 볼 수 있나?») — 듣기 쪽과 같은 짜임이다.
 *
 * 위: 숫자 넷 한 줄 → 잘하는 유형 · 더 연습할 유형 → 유형별 카드. 오른쪽: 다시 풀 오답 · 최근 과제. 숫자는 서버의 셈(`GET analysis`)
 * 그대로다 — 정답이 아직 열리지 않은 과제는 유형별에 들지 않고, 그 사실을 적는다.
 */
import Link from "next/link";

import type { EnglishReadingAnalysis } from "@/contracts/englishReadingAnalysis.contract";
import type { EnglishReadingStudentTask } from "@/contracts/englishReadingStudent.contract";

import { dayLabel } from "../english-reading/labels";
import { Areas, Picks, Recent, Stats, type RecentRow } from "./parts";
import m from "./EnglishMe.module.css";

export interface ReadingMeData {
  analysis: EnglishReadingAnalysis;
  tasks: readonly EnglishReadingStudentTask[];
  /** 최근 네 주의 오답 가운데 아직 다시 맞히지 못한 문항 — 못 읽었으면 null(그 칸만 빠진다) */
  wrongLeft: number | null;
}
export interface ReadingMeHrefs {
  task: (taskId: string) => string;
  weekly: string;
}

export function ReadingMe({
  analysis: a,
  tasks,
  wrongLeft,
  hrefs,
}: {
  analysis: ReadingMeData["analysis"] | null;
  tasks: ReadingMeData["tasks"] | null;
  wrongLeft: ReadingMeData["wrongLeft"];
  hrefs: ReadingMeHrefs;
}) {
  const uncounted = a
    ? [
        a.hidden
          ? `정답이 아직 열리지 않은 과제 ${a.hidden}개는 유형별에서 빠졌습니다.`
          : null,
        a.pending
          ? `선생님 확인을 기다리는 문항 ${a.pending}개는 아직 세지 않았습니다.`
          : null,
      ].filter((line) => line !== null)
    : [];
  return (
    <div className={m.columns}>
      {a && (
        <div className={m.main}>
          <Stats
            items={[
              { label: "낸 과제", value: a.tasks, unit: "개" },
              { label: "푼 문항", value: a.done, unit: "문항" },
              { label: "한 번에 맞힘", value: a.rate, unit: "%" },
              { label: "최고 점수 평균", value: a.best, unit: "점" },
            ]}
          />
          {a.done === 0 ? (
            <div className={m.notice}>
              <p>
                {a.tasks === 0
                  ? "아직 낸 과제가 없습니다. 지문 과제를 풀면 문제 유형마다 잘하는 것과 더 연습할 것이 여기에 모입니다."
                  : "아직 셀 수 있는 문항이 없습니다."}
              </p>
              {uncounted.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          ) : (
            <>
              <Picks
                noun="유형"
                strengths={a.strengths}
                weaknesses={a.weaknesses}
                minCount={a.minCount}
              />
              <Areas
                title="유형별"
                groups={a.groups}
                average={a.rate ?? 0}
                minCount={a.minCount}
              >
                {uncounted.map((line) => (
                  <p key={line} className={m.meta}>
                    {line}
                  </p>
                ))}
              </Areas>
            </>
          )}
        </div>
      )}
      <aside className={m.side}>
        {wrongLeft ? (
          <section className={m.section} aria-labelledby="me-wrong">
            <h2 id="me-wrong">다시 풀 오답</h2>
            <div className={`${m.card} ${m.wrong}`}>
              <p className={m.wrongBig}>
                <strong>{wrongLeft}</strong>
                <span> 문항</span>
              </p>
              <Link
                href={hrefs.weekly}
                prefetch={false}
                className={m.button}
                aria-label="오답 다시 풀기"
              >
                다시 풀기
              </Link>
              <p className={m.meta}>
                최근 네 주에 틀리고 아직 맞히지 못한 문항
              </p>
            </div>
          </section>
        ) : null}
        {tasks && (
          <Recent
            title="최근 과제"
            unit="개"
            rows={tasks
              .filter((task) => task.submittedOn !== null)
              .sort((x, y) => y.submittedOn!.localeCompare(x.submittedOn!))
              .map((task) => taskRow(task, hrefs))}
            empty="아직 낸 과제가 없습니다."
          />
        )}
      </aside>
    </div>
  );
}

function taskRow(
  task: EnglishReadingStudentTask,
  hrefs: ReadingMeHrefs,
): RecentRow {
  const best = task.best ?? 0;
  // 다시 푸는 중이면 그 차수는 아직 낸 것이 아니다
  const again = task.status === "open";
  const times = again ? task.attempts - 1 : task.attempts;
  return {
    key: task.taskId,
    title: task.title,
    count: `${best}점`,
    bar: best,
    barLabel: `100점 중 ${best}점`,
    meta: [
      `${dayLabel(task.submittedOn!)} 제출`,
      times > 1 ? `${times}번 풀어 가장 높은 점수` : null,
      again ? "다시 푸는 중" : null,
    ]
      .filter(Boolean)
      .join(" · "),
    link: {
      href: hrefs.task(task.taskId),
      label: again ? "이어서 풀기" : "결과 보기",
    },
  };
}
