"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ComponentProps } from "react";
import { LearningSoundsProvider } from "@/components/math-srs/LearningSounds";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { ArcadeChapter } from "@/lib/math-arcade/pool";
import { ArcadeApp } from "./ArcadeApp";
import s from "./arcade.module.css";

/**
 * 학생의 학습실 화면. 학생 틀은 창에 돌아올 때마다 서버 화면을 다시 읽는데(`StudentAppShell`), 그때 재료가 새로 뽑혀 온다 —
 * 놀던 판의 재료가 바뀌지 않게 처음 받은 것으로 끝까지 논다. 학생 · 단원 · 과제가 바뀌면 화면이 `key` 로 새로 선다.
 * 잠금은 없다 — 자유 연습은 늘 열려 있다(원장님 2026-12-23). `homework` 가 있으면 그날 과제의 단원으로 고정한다(단원 바꾸기 없음).
 */
export function StudentArcade({
  chapters,
  ...props
}: Omit<
  ComponentProps<typeof ArcadeApp>,
  "onHome" | "start" | "lobbyAction"
> & {
  studentId: string;
  chapters: { grade: string; chapters: ArcadeChapter[] }[];
}) {
  const router = useRouter();
  const [first] = useState(props);
  const [picking, setPicking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const pick = (key: string) => {
    setPicking(false);
    if (key !== first.pool.chapterKey)
      router.replace(`/learn/arcade?${new URLSearchParams({ chapter: key })}`);
  };
  return (
    <main>
      <LearningSoundsProvider arcade>
        <ArcadeApp
          {...first}
          onHome={() => router.push("/learn")}
          lobbyAction={
            first.homework ? undefined : (
              <button
                ref={opener}
                type="button"
                className={s.back}
                onClick={() => setPicking(true)}
              >
                단원 바꾸기
              </button>
            )
          }
        />
      </LearningSoundsProvider>
      {picking ? (
        <PickerDialog
          title="단원 고르기"
          size="fit"
          onClose={() => setPicking(false)}
          returnFocus={opener}
        >
          <div className={s.chapterPicker}>
            {chapters.map((each) => (
              <section key={each.grade} className={s.chapterGroup}>
                <h3>{each.grade}</h3>
                <div>
                  {each.chapters.map((chapter) => (
                    <button
                      key={chapter.key}
                      type="button"
                      className={s.chapter}
                      aria-pressed={chapter.key === first.pool.chapterKey}
                      onClick={() => pick(chapter.key)}
                    >
                      {chapter.title}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </PickerDialog>
      ) : null}
    </main>
  );
}
