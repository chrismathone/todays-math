"use client";

/** 지어낸 과제에 «반별 결과 A4» · «주간 오답 A4» 창을 붙여 작업실의 영어 색 안에 띄운다 — 단추가 창을 여는 것까지 제품과 같다. */
import { useMemo, useRef, useState } from "react";

import { ResultSheetDialog } from "@/components/english/reading-task/ResultSheetDialog";
import { WeeklySheetDialog } from "@/components/english/reading-task/WeeklySheetDialog";
import workroom from "@/components/unified/Workroom.module.css";

import {
  RESULT_SHEET_SCENES,
  resultSheetTask,
  type ResultSheetScene,
} from "./fixture";
import {
  WEEKLY_SHEET_SCENES,
  weeklySheetWeek,
  type WeeklySheetScene,
} from "./weeklyFixture";

export type PaperScene = ResultSheetScene | WeeklySheetScene;
const isWeekly = (scene: PaperScene): scene is WeeklySheetScene =>
  WEEKLY_SHEET_SCENES.some(([key]) => key === scene);

export function ResultSheetDevClient({
  initialScene,
  today,
}: {
  initialScene: PaperScene;
  today: string;
}) {
  const [scene, setScene] = useState(initialScene);
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const shown = useMemo(
    () =>
      isWeekly(scene)
        ? { week: weeklySheetWeek(scene) }
        : { task: resultSheetTask(scene) },
    [scene],
  );
  return (
    <div className={workroom.workspace} data-product="english">
      <main style={{ display: "grid", gap: 16, padding: 24 }}>
        <p style={{ margin: 0 }}>
          시연 화면 — 반, 학생, 점수, 답은 모두 지어낸 것입니다.
        </p>
        <label>
          장면{" "}
          <select
            value={scene}
            onChange={(event) => setScene(event.target.value as PaperScene)}
          >
            {[...RESULT_SHEET_SCENES, ...WEEKLY_SHEET_SCENES].map(
              ([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ),
            )}
          </select>
        </label>
        <div>
          <button type="button" ref={opener} onClick={() => setOpen(true)}>
            {shown.week ? "주간 오답 A4" : "반별 결과 A4"}
          </button>
        </div>
      </main>
      {!open ? null : shown.week ? (
        <WeeklySheetDialog
          name="김가온"
          week={shown.week}
          returnFocus={opener}
          onClose={() => setOpen(false)}
        />
      ) : (
        <ResultSheetDialog
          task={shown.task}
          today={today}
          academyName="지어낸 영어학원"
          returnFocus={opener}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
