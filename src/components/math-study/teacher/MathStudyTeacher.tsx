"use client";

/**
 * 교사 «수학 학습실» 탭 — 듣기 교사 화면(`PracticeTeacher`)과 같은 밑줄 탭 «과제 · 검사표»(원장님 2026-12-23 «영어듣기처럼 사전에
 * 원하는 세팅으로 학생들에게 배정»). 검사표는 지금의 학습실 검사표(`ArcadeCheckSheet`)를 부르는 쪽이 그대로 넘긴다.
 * «과제»는 출제한 과제 목록과 «과제 출제» 폼. 원천(`MathStudyTeacherSource`)만 알고 서버 꼴은 `source.ts` 한 곳.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  MathStudyClassOption,
  MathStudyHomework,
} from "@/contracts/mathStudyHomework.contract";
import { md } from "@/lib/calendarMonth";
import { ARCADE_GAMES } from "@/lib/math-arcade/types";
import {
  MathStudyHomeworkForm,
  useChapterTitles,
  weekdaysText,
} from "./MathStudyHomeworkForm";
import { MathStudyRequestError, type MathStudyTeacherSource } from "./source";
import s from "@/components/check-sheet/checkSheet.module.css";

type Tab = "homework" | "check";
const TABS: readonly (readonly [Tab, string])[] = [
  ["homework", "과제"],
  ["check", "검사표"],
];

const errorText = (e: unknown) =>
  e instanceof MathStudyRequestError
    ? e.message
    : "과제를 읽지 못했습니다. 잠시 뒤 다시 열어 주세요.";

/** 지금 걸린 과제 — 취소하지 않았고 끝나지 않은 것(시작 전 포함) */
const isLive = (h: MathStudyHomework, today: string) =>
  !h.cancelledAt && h.endDate >= today;

export function MathStudyTeacher({
  source,
  check,
}: {
  source: MathStudyTeacherSource;
  /** «검사표» 탭 안 — 학습실 검사표 그대로 */
  check: ReactNode;
}) {
  const today = source.today();
  const [tab, setTab] = useState<Tab>("homework");
  const [view, setView] = useState<"list" | "form">("list");
  const [formKey, setFormKey] = useState(0);
  const [classes, setClasses] = useState<MathStudyClassOption[]>([]);
  const [homeworks, setHomeworks] = useState<MathStudyHomework[] | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const started = useRef(false);

  const loadHomeworks = useCallback(async () => {
    const list = await source.homeworks();
    setHomeworks(list);
    return list;
  }, [source]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      try {
        const [cls] = await Promise.all([source.classes(), loadHomeworks()]);
        setClasses(cls);
      } catch (e) {
        setError(errorText(e));
        setHomeworks((now) => now ?? []);
      }
    })();
  }, [source, loadHomeworks]);

  async function cancel(homework: MathStudyHomework) {
    if (
      !window.confirm(
        "이 과제를 취소할까요? 학생 홈에서 과제가 사라지고 이미 한 판의 기록은 보존됩니다.",
      )
    )
      return;
    setStatus("");
    setError("");
    try {
      await source.cancel(homework.id);
      await loadHomeworks();
      setStatus("과제를 취소했습니다.");
    } catch (e) {
      setError(errorText(e));
      await loadHomeworks().catch(() => {});
    }
  }

  const live = (homeworks ?? []).filter((h) => isLive(h, today));

  return (
    <div className={s.root}>
      <nav className={s.utabs} role="tablist" aria-label="수학 학습실">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={s.ut}
            onClick={() => {
              setTab(key);
              setStatus("");
              if (key === "homework" && tab !== "homework")
                void loadHomeworks().catch((e: unknown) =>
                  setError(errorText(e)),
                );
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "check" ? check : null}

      {tab === "homework" && error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      {tab === "homework" && status ? (
        <p role="status" className={s.status}>
          {status}
        </p>
      ) : null}
      {tab === "homework" && homeworks === null ? (
        <p className={s.loading}>과제를 읽는 중입니다.</p>
      ) : null}

      {tab === "homework" && homeworks && view === "list" ? (
        <HomeworkList
          homeworks={homeworks}
          live={live.length}
          today={today}
          onNew={() => {
            setFormKey((k) => k + 1);
            setStatus("");
            setView("form");
          }}
          onCancel={(h) => void cancel(h)}
        />
      ) : null}
      {tab === "homework" && homeworks && view === "form" ? (
        <MathStudyHomeworkForm
          key={formKey}
          source={source}
          classes={classes}
          live={live}
          backLabel={`출제한 과제 ${live.length}개`}
          onBack={() => setView("list")}
          onCreated={async () => {
            await loadHomeworks().catch((e: unknown) => setError(errorText(e)));
            setView("list");
            setStatus("과제를 출제했습니다.");
          }}
        />
      ) : null}
    </div>
  );
}

/** 대상 — «중1 화목반» · 여러 반이면 «중1 화목반 외 1반», 반 없는 학생은 «개별 학생» */
function targetOf(homework: MathStudyHomework) {
  const active = homework.targets.filter((t) => !t.revoked);
  const names = [...new Set(active.map((t) => t.className ?? "개별 학생"))];
  return {
    name: names.length
      ? `${names[0]}${names.length > 1 ? ` 외 ${names.length - 1}반` : ""}`
      : "대상 없음",
    count: active.length,
  };
}

/** 출제한 과제 목록 — 듣기 과제 목록과 같은 작업실 표 꼴 */
function HomeworkList({
  homeworks,
  live,
  today,
  onNew,
  onCancel,
}: {
  homeworks: readonly MathStudyHomework[];
  live: number;
  today: string;
  onNew: () => void;
  /** 아직 취소하지 않았고 끝나지 않은 과제만 */
  onCancel: (homework: MathStudyHomework) => void;
}) {
  const titles = useChapterTitles();
  const ordered = [...homeworks].sort(
    (a, b) =>
      Number(isLive(b, today)) - Number(isLive(a, today)) ||
      a.startDate.localeCompare(b.startDate),
  );
  return (
    <>
      <div className={s.listHead}>
        <h2>출제한 과제 {live}개</h2>
        <button type="button" className={`${s.btn} ${s.pri}`} onClick={onNew}>
          새 과제
        </button>
      </div>
      {ordered.length ? (
        <div className={s.card} style={{ overflow: "hidden" }}>
          <table className={`${s.tb} ${s.listTable}`}>
            <thead>
              <tr>
                <th>대상</th>
                <th>단원</th>
                <th>게임</th>
                <th>언제</th>
                <th>상태</th>
                <th>
                  <span className="sr-only">취소</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((h) => {
                const t = targetOf(h);
                const keys = h.settings.chapterKeys;
                const state = h.cancelledAt
                  ? "취소함"
                  : h.endDate < today
                    ? "끝남"
                    : h.startDate > today
                      ? "시작 전"
                      : "진행 중";
                return (
                  <tr key={h.id}>
                    <td>
                      <b>{t.name}</b>
                      <span className={s.sub}>{t.count}명</span>
                    </td>
                    <td>
                      {titles.get(keys[0]!) ?? keys[0]}
                      {keys.length > 1 ? (
                        <span className={s.sub}>외 {keys.length - 1}단원</span>
                      ) : null}
                    </td>
                    <td>
                      {h.settings.games
                        .map((g) => ARCADE_GAMES[g].name)
                        .join(" · ")}
                    </td>
                    <td>
                      {weekdaysText(h.settings.weekdays)} · 하루{" "}
                      {h.settings.roundsPerGame}판
                      <span className={s.sub} style={{ display: "block" }}>
                        {md(h.startDate)} ~ {md(h.endDate)}
                      </span>
                    </td>
                    <td>{state}</td>
                    <td className={s.r}>
                      {state === "진행 중" || state === "시작 전" ? (
                        <span className={s.rowActions}>
                          <button
                            type="button"
                            className={`${s.btn} ${s.sm}`}
                            onClick={() => onCancel(h)}
                          >
                            과제 취소
                          </button>
                        </span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={s.note}>출제한 과제가 없습니다. «새 과제»를 누르세요.</p>
      )}
    </>
  );
}
