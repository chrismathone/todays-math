"use client";

/**
 * 학생 «내 학습» — 영어 듣기와 지문 풀이의 기록(원장님 2026-12-24 «내 학습에서도 영어 듣기와 지문 풀이 학습을 볼 수 있나?»).
 *
 * 맨 위의 두 칸이 과목마다 한 번에 맞힌 비율을 나란히 보이고, 누르면 그 과목의 기록이 아래에 선다. 둘을 따로 읽는다 — 하나를 못
 * 읽어도 다른 하나는 선다. 한쪽 기능이 꺼져 있으면 칸 없이 남은 쪽만이다.
 */
import { useEffect, useState } from "react";
import { readFailure } from "../../readFailure";
import { useListRefresh } from "../useReturnRefresh";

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
}

const NAMES = { listening: "영어 듣기", reading: "지문 풀이" } as const;

type Loaded<T> = { data: T | null; error: string; again: () => void };

/** 창에 돌아오면 다시 읽는다. 다시 읽다 실패하면 보던 기록을 그대로 둔다 */
function useRecord<T>(read: (() => Promise<T>) | null): Loaded<T> {
  const [data, setData] = useState<T | null>(null);
  const { turn, again, error, setFailure } = useListRefresh(Boolean(read));
  useEffect(() => {
    if (!read) return;
    let live = true;
    read().then(
      (next) => {
        if (!live) return;
        setData(next);
        setFailure(null);
      },
      (reason: unknown) => {
        if (!live) return;
        if (readFailure(reason) !== "temporary") setData(null);
        setFailure({
          reason,
          message:
            reason instanceof Error
              ? reason.message
              : "기록을 불러오지 못했습니다.",
        });
      },
    );
    return () => {
      live = false;
    };
  }, [read, turn, setFailure]);
  return { data, error: data ? "" : error, again };
}

export function EnglishMe({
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
  const heard = useRecord(listening);
  const read = useRecord(reading);
  const [picked, setPicked] = useState<MeSide>(initial);
  const side: MeSide = !reading ? "listening" : !listening ? "reading" : picked;
  const choose = (next: MeSide) => {
    setPicked(next);
    onSide?.(next);
  };
  return (
    <main className={m.page} data-product="english">
      <h1 className={m.srOnly}>내 학습</h1>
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
      {side === "listening" ? (
        <Body loaded={heard}>{(data) => <ListeningMe {...data} />}</Body>
      ) : (
        <Body loaded={read}>
          {(data) => <ReadingMe {...data} hrefs={hrefs} />}
        </Body>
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
}: {
  loaded: Loaded<T>;
  children: (data: T) => React.ReactNode;
}) {
  if (data) return children(data);
  if (!error)
    return (
      <p role="status" className={m.notice}>
        기록을 불러오는 중입니다…
      </p>
    );
  return (
    <div className={m.notice} role="alert">
      <p>{error}</p>
      <button type="button" className={m.button} onClick={again}>
        다시 불러오기
      </button>
    </div>
  );
}
