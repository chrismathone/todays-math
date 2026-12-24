"use client";

/**
 * 영어 과제 내기 — 대상 칸 아래의 안내(원장님 2026-12-24 «안내도 추가하고»). 고른 학생 가운데 영어 메뉴가 닫힌 학생이 있으면 과제를 내도
 * 학생 화면에 보이지 않는다고 알리고, 권한이 있으면 그 자리에서 연다. 지문 과제와 듣기 과제가 같이 쓴다.
 *
 * 과제 내기를 막지 않는다 — 메뉴는 나중에 열어도 그때부터 과제가 보인다. 모양은 교사 화면의 뿌리(`check-sheet` 의 `.root`)를 따른다.
 */
import { useEffect, useState } from "react";

import s from "@/components/check-sheet/checkSheet.module.css";
import {
  ENGLISH_MENU_OPEN_MAX,
  type EnglishStudentMenus,
} from "@/contracts/englishStudentMenus.contract";

import type { StudentMenuSource } from "./source";
import n from "./closedMenuNotice.module.css";

/** 이름을 적는 학생 수 — 넘으면 «외 n명» */
const NAMES_SHOWN = 6;

export function ClosedMenuNotice({
  menus,
  students,
}: {
  /** 없으면 안내하지 않는다 */
  menus: StudentMenuSource | undefined;
  /** 고른 학생 — 두 반에 다니는 학생이 두 번 있어도 된다 */
  students: readonly { id: string; name: string }[];
}) {
  const [now, setNow] = useState<EnglishStudentMenus | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  /** 이 화면에서 연 학생 */
  const [opened, setOpened] = useState<readonly string[]>([]);
  const [error, setError] = useState("");

  // 다른 탭(학생 관리)에서 열고 돌아올 수 있다 — 창에 돌아오면 다시 읽는다
  useEffect(() => {
    if (!menus) return;
    const abort = new AbortController();
    const load = () =>
      menus.read(abort.signal).then(
        (value) => {
          if (abort.signal.aborted) return;
          setNow(value);
          setFailed(false);
        },
        () => {
          if (!abort.signal.aborted) setFailed(true);
        },
      );
    void load();
    const again = () => void load();
    window.addEventListener("focus", again);
    return () => {
      abort.abort();
      window.removeEventListener("focus", again);
    };
  }, [menus]);

  const chosen = [...new Map(students.map((one) => [one.id, one])).values()];
  if (!menus || !chosen.length) return null;
  if (!now)
    return failed ? (
      <p className={n.quiet}>
        학생의 영어 메뉴가 열려 있는지 확인하지 못했습니다.
      </p>
    ) : null;

  const isOpen = new Set([...now.open, ...opened]);
  const closed = chosen.filter(({ id }) => !isOpen.has(id));
  const justOpened = chosen.filter(({ id }) => opened.includes(id)).length;
  const done = justOpened ? (
    <p role="status" className={n.quiet}>
      {justOpened}명의 영어 메뉴를 열었습니다.
    </p>
  ) : null;
  if (!closed.length) return done;

  async function open() {
    if (!menus || busy) return;
    setBusy(true);
    setError("");
    const ids = closed.map(({ id }) => id);
    let left = ids.length;
    try {
      for (let at = 0; at < ids.length; at += ENGLISH_MENU_OPEN_MAX) {
        const some = await menus.open(
          ids.slice(at, at + ENGLISH_MENU_OPEN_MAX),
        );
        left -= some.length;
        setOpened((before) => [...before, ...some]);
      }
      if (left) setError(`${left}명은 이 계정으로 열 수 없습니다.`);
    } catch {
      setError("메뉴를 열지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  const more = closed.length - NAMES_SHOWN;
  return (
    <>
      {done}
      <div role="group" aria-label="학생의 영어 메뉴" className={n.notice}>
        <div>
          <p>
            <b>영어 메뉴가 닫힌 학생 {closed.length}명</b> — 과제를 내도 학생
            화면에 보이지 않습니다.
          </p>
          <p className={n.names}>
            {closed
              .slice(0, NAMES_SHOWN)
              .map(({ name }) => name)
              .join(" · ")}
            {more > 0 ? ` 외 ${more}명` : ""}
          </p>
          {now.canOpen ? null : (
            <p className={n.names}>메뉴는 지점 관리자가 열 수 있습니다.</p>
          )}
          {error ? (
            <p role="alert" className={n.error}>
              {error}
            </p>
          ) : null}
        </div>
        {now.canOpen ? (
          <button
            type="button"
            className={`${s.btn} ${s.sm}`}
            disabled={busy}
            onClick={() => void open()}
          >
            {busy ? "여는 중" : `${closed.length}명 메뉴 열기`}
          </button>
        ) : null}
      </div>
    </>
  );
}
