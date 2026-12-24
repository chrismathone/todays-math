"use client";

/**
 * «AI 판정 제안» 켜고 끄기 — 과제 목록 아래 한 줄. 바꿀 수 있는 계정(최고관리자)에게만 보인다.
 * 꺼져 있으면 어느 교사의 화면에도 «AI 제안 받기»가 없고, 학생의 답이 밖으로 나가지 않는다.
 */
import { useState } from "react";

import s from "@/components/check-sheet/checkSheet.module.css";

import { Switch } from "../listening/practice-teacher/parts";
import t from "./readingTask.module.css";
import { readingErrorText, type ReadingTaskSource } from "./source";
import { useReading } from "./useReading";

export function SuggestionSwitch({
  source,
  active,
}: {
  source: ReadingTaskSource;
  active: boolean;
}) {
  const reading = useReading(
    "suggestion-switch",
    (signal) => source.suggestionSwitch(signal),
    { active },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const now = reading.value;
  if (!now?.canChange) return null;

  async function change(on: boolean) {
    setBusy(true);
    setError("");
    try {
      reading.put(await source.setSuggestionSwitch(on));
    } catch (e) {
      setError(readingErrorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={t.suggestSwitch}>
      <Switch
        title="AI 판정 제안"
        detail={
          now.monthlyUsd === null
            ? "서버에 AI 설정이 없어 켤 수 없습니다."
            : `켜면 «AI 제안 받기»를 누를 때 학생의 주관식 답을 외부 AI로 보냅니다. 요금은 모든 지점을 더해 한 달 ${now.monthlyUsd}달러까지입니다.`
        }
        checked={now.on}
        disabled={busy || now.monthlyUsd === null}
        onChange={(on) => void change(on)}
      />
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
