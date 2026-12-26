"use client";

/**
 * 학생 «내 학습» — 영어 듣기와 지문 풀이의 기록(원장님 2026-12-24 «내 학습에서도 영어 듣기와 지문 풀이 학습을 볼 수 있나?»).
 *
 * 맨 위의 두 칸이 과목마다 한 번에 맞힌 비율을 나란히 보이고, 누르면 그 과목의 기록이 아래에 선다. 둘을 따로 읽는다 — 하나를 못
 * 읽어도 다른 하나는 선다. 한쪽 기능이 꺼져 있으면 칸 없이 남은 쪽만이다.
 */
import { useState } from "react";

import {
  strongestFailure,
  type Read,
  useRead,
  useReturnRefresh,
} from "../useReturnRefresh";

import { TabIcon } from "../StudentMobileNav";
import { ListeningMe, type ListeningMeData } from "./ListeningMe";
import {
  ReadingMe,
  type ReadingMeData,
  type ReadingMeHrefs,
} from "./ReadingMe";
import m from "./EnglishMe.module.css";

export type MeSide = "listening" | "reading";

export interface EnglishMeSources {
  /** 기록을 읽는다 — 실패는 화면에 그대로 보일 말로 던진다. 그 기능이 꺼져 있으면 null */
  listening: (() => Promise<ListeningMeData>) | null;
  reading: (() => Promise<ReadingMeData>) | null;
  hrefs: ReadingMeHrefs;
  /** 운영에서는 각각 조회한다. 시연 등 한꺼번에 주는 경우에는 본문에 든 값을 쓴다. */
  calendar?: () => Promise<ListeningMeData["calendar"]>;
  tasks?: () => Promise<ReadingMeData["tasks"]>;
  wrong?: () => Promise<ReadingMeData["wrongLeft"]>;
}

const NAMES = { listening: "영어 듣기", reading: "지문 풀이" } as const;

type Loaded<T> = { data: T | null; error: string; again: () => void };

/** 일부만 늦어도 새로 온 과제와 오답은 바로 반영한다. */
export function EnglishMe({
  calendar,
  tasks,
  wrong,
  listening,
  reading,
  hrefs,
  initial = "listening",
  onSide,
}: EnglishMeSources & {
  initial?: MeSide;
  /** 고른 과목이 바뀌었다 — 운영은 주소에 적는다(새로 고쳐도 그 과목이게) */
  onSide?: (side: MeSide) => void;
}) {
  const group = useReturnRefresh();
  const heardRecord = useRead(listening, group);
  const readRecord = useRead(reading, group);
  const month = useRead(calendar ?? null, group);
  const recent = useRead(tasks ?? null, group);
  const weekly = useRead(wrong ?? null, group);
  const heard: Loaded<ListeningMeData> = {
    data: heardRecord.data && {
      ...heardRecord.data,
      calendar: calendar ? month.data : heardRecord.data.calendar,
    },
    error: recordError(heardRecord, month),
    again: group.again,
  };
  const read: Loaded<ReadingMeData> = {
    data: readRecord.data && {
      ...readRecord.data,
      tasks: tasks ? (recent.data ?? []) : readRecord.data.tasks,
      wrongLeft: wrong ? weekly.data : readRecord.data.wrongLeft,
    },
    error: recordError(readRecord, recent, weekly),
    again: group.again,
  };
  const [picked, setPicked] = useState<MeSide>(initial);
  const side: MeSide = !reading ? "listening" : !listening ? "reading" : picked;
  const other = side === "listening" ? read : heard;
  const choose = (next: MeSide) => {
    setPicked(next);
    onSide?.(next);
  };
  return (
    <main className={m.page} data-product="english">
      <h1 className={m.srOnly}>내 학습</h1>
      {group.login ? (
        <ReadError error="로그인 확인이 필요합니다." again={group.again} />
      ) : (
        <>
          {listening && reading ? (
            <div className={m.tabs} role="group" aria-label="과목">
              <SideTab
                side="listening"
                on={side === "listening"}
                loaded={heard}
                count={(data) => `끝낸 문항 ${data.analysis.done}개`}
                onPick={choose}
              />
              <SideTab
                side="reading"
                on={side === "reading"}
                loaded={read}
                count={(data) =>
                  `낸 과제 ${data.analysis.tasks}개 · 푼 문항 ${data.analysis.done}개`
                }
                onPick={choose}
              />
            </div>
          ) : null}
          {other.data && other.error ? (
            <ReadError error={other.error} again={group.again} />
          ) : null}
          {side === "listening" ? (
            <Body
              loaded={heard}
              partial={
                month.data && (
                  <ListeningMe analysis={null} calendar={month.data} />
                )
              }
            >
              {(data) => <ListeningMe {...data} />}
            </Body>
          ) : (
            <Body
              loaded={read}
              partial={
                recent.data || weekly.data ? (
                  <ReadingMe
                    analysis={null}
                    tasks={recent.data}
                    wrongLeft={weekly.data}
                    hrefs={hrefs}
                  />
                ) : null
              }
            >
              {(data) => (
                <ReadingMe
                  {...data}
                  tasks={tasks ? recent.data : data.tasks}
                  hrefs={hrefs}
                />
              )}
            </Body>
          )}
        </>
      )}
    </main>
  );
}

function SideTab<T extends { analysis: { rate: number | null } }>({
  side,
  on,
  loaded: { data, error },
  count,
  onPick,
}: {
  side: MeSide;
  on: boolean;
  loaded: Loaded<T>;
  count: (data: T) => string;
  onPick: (side: MeSide) => void;
}) {
  return (
    <button
      type="button"
      className={m.tab}
      aria-pressed={on}
      onClick={() => onPick(side)}
    >
      <span className={m.tabName}>
        <TabIcon name={side === "listening" ? "headphones" : "passage"} />
        {NAMES[side]}
      </span>
      {data ? (
        <>
          <span className={m.tabRate}>
            한 번에 맞힘{" "}
            <strong>
              {data.analysis.rate === null ? "—" : `${data.analysis.rate}%`}
            </strong>
          </span>
          <span className={m.tabCount}>{count(data)}</span>
        </>
      ) : (
        <span className={m.tabCount}>
          {error ? "불러오지 못했습니다" : "불러오는 중"}
        </span>
      )}
    </button>
  );
}

function Body<T>({
  loaded: { data, error, again },
  children,
  partial,
}: {
  partial?: React.ReactNode;
  loaded: Loaded<T>;
  children: (data: T) => React.ReactNode;
}) {
  const content = data ? children(data) : partial;
  if (content && !error) return content;
  if (!error)
    return (
      <p role="status" className={m.notice}>
        기록을 불러오는 중입니다…
      </p>
    );
  return (
    <>
      <ReadError error={error} again={again} />
      {content}
    </>
  );
}
function ReadError({ error, again }: { error: string; again: () => void }) {
  return (
    <div className={m.notice} role="alert">
      <p>{error}</p>
      <button type="button" className={m.button} onClick={again}>
        다시 불러오기
      </button>
    </div>
  );
}

function recordError(...parts: Read<unknown>[]) {
  const reason = strongestFailure(...parts);
  if (!reason) return "";
  const message =
    reason.error instanceof Error && reason.error.message
      ? reason.error.message
      : "기록을 불러오지 못했습니다.";
  return parts.some((part) => part.state === "failed" && part.data !== null)
    ? message + " 이전 기록입니다."
    : message;
}
