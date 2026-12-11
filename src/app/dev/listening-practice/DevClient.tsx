"use client";

/** `/dev/listening-practice` 의 손 — 메모리 원천을 짓고 학생 화면을 띄운다(학생 앱의 판 · 토큰 안에서). */
import { useCallback, useState } from "react";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import { kstDateOf } from "@/lib/kstDate";
import learn from "@/components/learn/learn.module.css";

const MEDIA = "/dev/listening-practice/media";
const encodeKey = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");

export function ListeningPracticeDevClient({
  sets,
  labels,
  grade,
  originNote,
  skipped,
  startSetId,
  startNo,
  fake = false,
}: {
  sets: ListeningPracticeSet[];
  labels: Record<string, string>;
  grade: ListeningPracticeGrade;
  originNote: string;
  skipped: string[];
  startSetId: string | null;
  startNo: number | null;
  /** `?fake=1` 로 열었다 — 바로 열기 · 목록이 지어낸 세트를 지킨다(검토 S11 — 실제 세트의 글로 바뀌지 않게) */
  fake?: boolean;
}) {
  // 바로 열 자리는 처음 그릴 때 «지금 주소»에서 읽는다 — 문항을 옮길 때마다 주소를 갱신하니,
  // 개발 서버가 화면을 다시 그려도(빠른 새로 고침) 주소의 첫 번호(1번)로 돌아가지 않고 지금 문항에서 연다.
  const [startAt] = useState(() => {
    const query =
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search);
    const setId = query ? query.get("set") : startSetId;
    const no = query ? Number(query.get("no")) : startNo;
    return setId && no ? { setId, number: no } : undefined;
  });
  const onPosition = useCallback(
    (at: { setId: string; number: number } | null) => {
      const url = new URL(window.location.href);
      if (at) {
        url.searchParams.set("set", at.setId);
        url.searchParams.set("no", String(at.number));
      } else {
        url.searchParams.delete("set");
        url.searchParams.delete("no");
      }
      window.history.replaceState(window.history.state, "", url);
    },
    [],
  );
  // 원천은 한 번만 짓는다 — 서버가 세트를 다시 읽어 배열이 새로 와도 푸는 중인 기록(메모리)을 잃지 않는다
  const [source] = useState(() =>
    createLocalPracticeSource({
      sets,
      grade,
      homework: demoHomework(sets, grade),
      setAudioUrl: (_setId, assetId) =>
        `${MEDIA}/audio/${encodeURIComponent(assetId)}`,
      imageUrl: (_setId, _version, key) => `${MEDIA}/image/${encodeKey(key)}`,
    }),
  );
  return (
    <div className={learn.page} data-dev-listening-practice="true">
      <StudentAppShell
        student={{ name: "시연 학생" }}
        enabled={["english-listening"]}
        preview
        previewPath="/learn/english-listening/practice"
      >
        <ListeningPracticeApp
          source={source}
          originNote={originNote}
          startAt={startAt}
          onPosition={onPosition}
        />
      </StudentAppShell>
      <DevJump
        sets={sets}
        labels={labels}
        grade={grade}
        skipped={skipped}
        setId={startSetId}
        no={startNo}
        fake={fake}
      />
    </div>
  );
}

/** 개발 전용 — 세트 · 번호를 골라 주소 꼬리로 다시 연다(학생 화면 밖 · 아래). */
function DevJump({
  sets,
  labels,
  grade,
  skipped,
  setId,
  no,
  fake,
}: {
  sets: ListeningPracticeSet[];
  labels: Record<string, string>;
  grade: ListeningPracticeGrade;
  skipped: string[];
  setId: string | null;
  no: number | null;
  fake: boolean;
}) {
  const ordered = [...sets].sort((a, b) =>
    (labels[a.setId] ?? "").localeCompare(labels[b.setId] ?? "", "ko"),
  );
  return (
    <form
      method="get"
      action="/dev/listening-practice"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center",
        maxWidth: 760,
        margin: "0 auto",
        padding: "16px 12px 32px",
        fontSize: 13,
      }}
    >
      <b>개발 · 문항 바로 열기</b>
      <input type="hidden" name="grade" value={grade} />
      {fake ? <input type="hidden" name="fake" value="1" /> : null}
      <select name="set" defaultValue={setId ?? ordered[0]?.setId}>
        {ordered.map((set) => (
          <option key={set.setId} value={set.setId}>
            {labels[set.setId] ?? set.setId} · {set.items.length}문항
          </option>
        ))}
      </select>
      <input
        type="number"
        name="no"
        min={1}
        max={20}
        defaultValue={no ?? 1}
        style={{ width: 64 }}
        aria-label="번호"
      />
      <button type="submit">열기</button>
      <a
        href={`/dev/listening-practice?grade=${grade}${fake ? "&fake=1" : ""}`}
      >
        목록
      </a>
      {skipped.length ? (
        <details style={{ flexBasis: "100%" }}>
          <summary>건너뛴 세트 {skipped.length}개</summary>
          <ul>
            {skipped.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </form>
  );
}

/**
 * 시연의 «오늘 숙제» 하나 — 그 학년의 첫 변형(없으면 첫 세트) 앞 다섯 문항 · 받아쓰기 심화형 · 틀린 문항만 · 70 미만 다시.
 * 숙제 칸(final-1)을 보이려는 것이다 — 교사가 낸 숙제가 아니다.
 */
function demoHomework(
  sets: ListeningPracticeSet[],
  grade: ListeningPracticeGrade,
) {
  const own = sets.filter((s) => s.grade === grade);
  const set = own.find((s) => s.kind !== "original") ?? own[0];
  if (!set) return null;
  return {
    homeworkId: "6e2d9c1b-0a3f-4b5e-8d7c-1f2e3a4b5c6d",
    date: kstDateOf(new Date()),
    setId: set.setId,
    itemIds: [...set.items]
      .sort((a, b) => a.number - b.number)
      .slice(0, 5)
      .map((i) => i.itemId),
    policy: {
      dictationScope: "wrongOnly" as const,
      dictationForm: "advanced" as const,
      passMark: 70,
      retryBelowPass: true,
    },
  };
}
