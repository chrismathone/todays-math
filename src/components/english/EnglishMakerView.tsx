"use client";

/**
 * 오늘 영어 — «문제 제작»의 만들기 · 지문 (D-148 · Hi-fi H3 2026-12-22).
 *
 * 이 파일은 **배치만** 정한다. 상태와 요청은 `maker/useEnglishMaker`, 칸은 `maker/` 의 부품이다 —
 * 다른 배치 안으로 바꿀 때는 이 파일과 `maker/maker.module.css` 만 고친다.
 *
 *   만들기 전: 머리 / 원문 | 조건
 *   만든 뒤:   머리(저장 단추) / 조건 한 줄 / 원문 | 문항
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type {
  EnglishExam,
  EnglishMaterial,
} from "@/contracts/english.contract";
import type { EnglishBankMakerSeed } from "@/contracts/englishBank.contract";

import MakerConditions from "./maker/MakerConditions";
import MakerHead from "./maker/MakerHead";
import MakerResult from "./maker/MakerResult";
import MakerSaveBar from "./maker/MakerSaveBar";
import MakerSource from "./maker/MakerSource";
import MakerSummary from "./maker/MakerSummary";
import { useEnglishMaker } from "./maker/useEnglishMaker";
import s from "./maker/maker.module.css";

export interface EnglishMakerViewProps {
  /** 저장할 시험 — 없어도 만들 수 있다(학년으로) */
  exam: EnglishExam | null;
  exams?: readonly EnglishExam[];
  onSelectExam?: (examId: string) => void;
  onNewExam?: () => void;
  materials: EnglishMaterial[];
  canBank?: boolean;
  canPhoto?: boolean;
  onMaterialAdded?: (material: EnglishMaterial) => void;
  /** 머리의 탭 */
  nav?: ReactNode;
  onSaved: (setId: string) => void;
  onNotice: (message: string, tone: "status" | "alert") => void;
  bankSeed?: EnglishBankMakerSeed;
  onBankSeedAccepted?: (examId?: string) => void;
  onBankSeedHandled?: (requestId: string) => void;
}

/** 본문 칸이 화면 바닥까지 차게, 칸이 시작하는 자리를 CSS 에 알린다(위에 알림 줄이 서면 그만큼 준다). */
function useBoardTop() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const board = ref.current;
    if (!board) return;
    const measure = () => {
      if (!board.getClientRects().length) return;
      const top = Math.round(
        board.getBoundingClientRect().top + window.scrollY,
      );
      board.style.setProperty("--maker-top", `${top}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(document.body);
    if (board.parentElement) observer?.observe(board.parentElement);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, []);
  return ref;
}

export default function EnglishMakerView({
  exam,
  exams = [],
  onSelectExam,
  onNewExam,
  materials,
  canBank = false,
  canPhoto = false,
  onMaterialAdded,
  nav,
  onSaved,
  onNotice,
  bankSeed,
  onBankSeedAccepted,
  onBankSeedHandled,
}: EnglishMakerViewProps) {
  const maker = useEnglishMaker({
    exam,
    onSaved,
    onNotice,
    bankSeed,
    onBankSeedAccepted,
    onBankSeedHandled,
  });
  const [editing, setEditing] = useState(false);
  const board = useBoardTop();
  const { bundle, verdict, saveFailure } = maker;
  // 결과가 사라지면(저장 · 버리기) 다음 결과는 보기부터 연다
  if (!bundle && editing) setEditing(false);
  // 칸을 쌓는 좁은 화면에서는 [만들기]가 아래에 있다 — 결과가 서면 머리부터 보인다(넓은 화면은 움직일 것이 없다).
  const root = useRef<HTMLDivElement>(null);
  const { showResult } = maker;
  useEffect(() => {
    if (showResult && root.current?.getClientRects().length)
      root.current.scrollIntoView?.({ block: "start" });
  }, [showResult]);
  const stranded = exams.find((item) => item.id === maker.strandedExamId);

  return (
    <div ref={root} className={s.maker}>
      <MakerHead nav={nav}>
        {bundle ? (
          <MakerSaveBar
            maker={maker}
            exams={exams}
            editing={editing}
            onEditing={setEditing}
            onSelectExam={onSelectExam}
            onNewExam={onNewExam}
          />
        ) : null}
      </MakerHead>
      {stranded && onSelectExam ? (
        <div role="status" className={s.strip}>
          <span>
            «{stranded.school} · {stranded.title}»에 저장하다 멈춘 초안이
            있습니다.
          </span>
          <button
            type="button"
            className={s.outline}
            disabled={maker.busy !== null}
            onClick={() => onSelectExam(stranded.id)}
          >
            그 시험으로
          </button>
        </div>
      ) : null}
      {bundle && saveFailure ? (
        <div role="alert" className={s.strip} data-tone="danger">
          <span>
            {saveFailure.message}{" "}
            {!bundle.meta.passageRef
              ? "결과는 보존했습니다."
              : saveFailure.reason === "RIGHTS_REQUIRED"
                ? "자료함에서 이용 근거를 확인한 뒤 다시 저장해 주세요."
                : "자료함의 원문을 확인한 뒤 다시 저장하거나, 연결을 해제해 저장할 수 있습니다."}
          </span>
          {bundle.meta.passageRef ? (
            <button
              type="button"
              className={s.outline}
              disabled={maker.busy !== null}
              onClick={() => void maker.unlinkAndSave()}
            >
              은행 연결 해제 후 새 사본 저장
            </button>
          ) : null}
        </div>
      ) : null}
      {maker.showResult && bundle ? (
        <MakerSummary maker={maker} bundle={bundle} />
      ) : null}
      <div ref={board} className={s.board} aria-busy={maker.busy === "make"}>
        {maker.showResult && bundle && verdict ? (
          <MakerResult
            maker={maker}
            bundle={bundle}
            verdict={verdict}
            editing={editing}
          />
        ) : (
          <div className={s.compose}>
            <MakerSource
              maker={maker}
              materials={materials}
              canBank={canBank}
              canPhoto={canPhoto}
              onMaterialAdded={onMaterialAdded}
            />
            <MakerConditions maker={maker} />
          </div>
        )}
      </div>
    </div>
  );
}
