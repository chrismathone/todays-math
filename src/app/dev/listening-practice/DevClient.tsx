"use client";

/** `/dev/listening-practice` 의 손 — 메모리 원천을 짓고 학생 화면을 띄운다(학생 앱의 판 · 토큰 안에서). */
import { useMemo } from "react";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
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
}: {
  sets: ListeningPracticeSet[];
  labels: Record<string, string>;
  grade: ListeningPracticeGrade;
  originNote: string;
  skipped: string[];
  startSetId: string | null;
  startNo: number | null;
}) {
  const startAt = useMemo(
    () =>
      startSetId && startNo
        ? { setId: startSetId, number: startNo }
        : undefined,
    [startSetId, startNo],
  );
  const source = useMemo(
    () =>
      createLocalPracticeSource({
        sets,
        grade,
        audioUrl: (assetId) => `${MEDIA}/audio/${encodeURIComponent(assetId)}`,
        imageUrl: (key) => `${MEDIA}/image/${encodeKey(key)}`,
      }),
    [sets, grade],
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
        />
      </StudentAppShell>
      <DevJump
        sets={sets}
        labels={labels}
        grade={grade}
        skipped={skipped}
        setId={startSetId}
        no={startNo}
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
}: {
  sets: ListeningPracticeSet[];
  labels: Record<string, string>;
  grade: ListeningPracticeGrade;
  skipped: string[];
  setId: string | null;
  no: number | null;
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
      <a href={`/dev/listening-practice?grade=${grade}`}>목록</a>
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
