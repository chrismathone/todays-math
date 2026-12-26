"use client";

/**
 * 주간 오답 A4 — 한 학생의 한 주를 학생용 · 교사용 종이로 뽑는 창. 모양과 인쇄는 «반별 결과 A4»(`ResultSheetDialog`)와 같고,
 * 지면은 기존 영어 지면(`EnglishPaper`)이다. 묶음마다 따로 재서 한 번에 찍는다.
 *
 * 재는 틀은 몸(body) 바로 아래에 둔다 — 인쇄 뿌리와 같은 자리라 작업실의 글자 속성을 물려받지 않는다.
 */
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type RefObject,
} from "react";
import { WorkspaceMasked } from "@/components/unified/WorkspaceMasked";
import { createPortal } from "react-dom";

import s from "@/components/check-sheet/checkSheet.module.css";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { A4Page } from "@/components/print/A4Page";

import { Icon, Seg } from "../listening/practice-teacher/parts";
import { usePrinter } from "../listening/practice-teacher/print";
import { EnglishPaper, type EnglishPaperView } from "../print/EnglishPaper";
import {
  useEnglishPages,
  type EnglishPagesState,
} from "../print/useEnglishPages";
import r from "./resultSheet.module.css";
import type { ReadingWeeklyRecord } from "./source";
import w from "./weeklySheet.module.css";
import { weeklySheet, type WeeklySheetPaper } from "./weeklySheetPapers";

/** 잰 쪽 나눔 — `pages` 가 없으면 재지 못했거나 이어 실을 자리를 못 찾은 것이다 */
type Pages = Pick<EnglishPagesState, "pages" | "cuts">;

export function WeeklySheetDialog({
  name,
  week,
  returnFocus,
  onClose,
}: {
  /** 학생 이름 — 못 읽으면 null */
  name: string | null;
  week: ReadingWeeklyRecord["weeks"][number];
  /** 이 창을 연 단추 — 닫으면 초점이 돌아간다 */
  returnFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const masked = useContext(WorkspaceMasked);
  const { print, portal, printing } = usePrinter();
  const [view, setView] = useState<EnglishPaperView>("student");
  const [all, setAll] = useState(false);
  const [duplex, setDuplex] = useState(false);
  const sheet = useMemo(
    () => weeklySheet({ name, week, view, all }),
    [name, week, view, all],
  );
  // 지면 자료를 열쇠로 둔다 — 고르기를 바꾼 직후에 앞 지면의 쪽 나눔을 쓰지 않는다
  const [measured, setMeasured] = useState<
    ReadonlyMap<WeeklySheetPaper, Pages>
  >(new Map());
  const report = useCallback((paper: WeeklySheetPaper, pages: Pages) => {
    setMeasured((before) => {
      const same = before.get(paper);
      return same && same.pages === pages.pages
        ? before
        : new Map(before).set(paper, pages);
    });
  }, []);

  const results = sheet.papers.map(({ paper }) => measured.get(paper));
  const ready = results.every(Boolean);
  const broken = results.some((result) => result && !result.pages);
  const handing = view === "student" && sheet.papers.length > 1;
  const sheets =
    ready && !broken
      ? sheet.papers.flatMap(({ key, label, paper }, order) => {
          const { pages = [], cuts } = results[order]!;
          const shown = pages.map((_, index) => ({
            key: `${key}-${index + 1}`,
            label: index ? `${label} 이어서` : label,
            node: (
              <EnglishPaper
                {...paper}
                pages={pages}
                cuts={cuts}
                only={index + 1}
              />
            ),
          }));
          // 묶음은 걷은 뒤에 다음을 준다 — 양면이면 홀수 쪽으로 끝난 묶음의 뒷면을 비워야 다음 묶음이 새 장에서 시작한다
          const blank =
            handing &&
            duplex &&
            pages.length % 2 === 1 &&
            order < sheet.papers.length - 1;
          return blank
            ? [
                ...shown,
                { key: `${key}-blank`, label: "빈 쪽", node: <BlankPage /> },
              ]
            : shown;
        })
      : [];
  const count = `${sheets.length}${handing && duplex ? "쪽" : "장"}`;

  if (masked) return null;
  return (
    <div className={s.root}>
      <div className={`${s.classA4} ${w.window}`}>
        <PickerDialog
          title="주간 오답 A4"
          titleAside={
            <span className={w.choices}>
              <Seg
                label="지면 종류"
                value={view}
                options={[
                  ["student", "학생용"],
                  ["teacher", "교사용"],
                ]}
                onChange={setView}
              />
              <Seg
                label="실을 문항"
                value={all ? "all" : "left"}
                options={[
                  ["left", `남은 문항 ${week.count - week.solvedLater}`],
                  ["all", `전부 ${week.count}`],
                ]}
                onChange={(value) => setAll(value === "all")}
              />
            </span>
          }
          cancelLabel="닫기"
          doneLabel={
            <>
              <Icon name="print" size={16} />
              {broken
                ? "인쇄할 수 없음"
                : !ready
                  ? "지면 준비 중"
                  : sheets.length
                    ? `${count} 인쇄하기`
                    : "인쇄하기"}
            </>
          }
          doneDisabled={printing || !sheets.length}
          onClose={() => print(sheets.map(({ node }) => node))}
          onCancel={onClose}
          returnFocus={returnFocus}
          footer={
            <span className={s.pickerFoot}>
              {sheets.length ? `${count} · ` : ""}A4 세로 · 묶음마다 새 장
            </span>
          }
        >
          <div className={r.strip}>
            <div className={w.notices}>
              {broken ? (
                <p role="alert" className={s.error}>
                  지면 크기를 재지 못했습니다. 창을 새로 고친 뒤 다시 시도해
                  주세요.
                </p>
              ) : null}
              {sheet.skipped ? (
                <p className={s.note}>
                  은행 지문의 문항 {sheet.skipped}개는 종이에 싣지 않습니다.
                  «주간 오답» 화면에서 봅니다.
                </p>
              ) : null}
              {!sheet.papers.length && !sheet.skipped ? (
                <p className={s.note}>
                  남은 문항이 없습니다. «전부»를 고르면 다시 맞힌 문항까지
                  뽑습니다.
                </p>
              ) : null}
              {sheet.underline ? (
                <p className={s.note}>
                  밑줄 표기를 확인할 문항 — {sheet.underline}
                </p>
              ) : null}
              {handing ? (
                <div className={`${s.note} ${w.handout}`}>
                  {sheet.handout ? <p>{sheet.handout}</p> : null}
                  <label>
                    <input
                      type="checkbox"
                      checked={duplex}
                      onChange={(event) => setDuplex(event.target.checked)}
                    />
                    양면 인쇄 — 묶음 사이에 빈 쪽 넣기
                  </label>
                </div>
              ) : null}
            </div>
            <PaperStrip
              label="주간 오답 지면"
              fill
              busy={!ready}
              hint={
                view === "student"
                  ? "정답과 학생이 낸 답은 싣지 않습니다. 쪽을 누르면 크게 봅니다."
                  : "정답, 학생 답, 해설이 함께 실린 선생님용 지면입니다. 쪽을 누르면 크게 봅니다."
              }
              pages={sheets.map(({ key, label, node }, index) => ({
                key,
                node: <div className={s.thumb}>{node}</div>,
                caption: (
                  <span className={`${s.thumbCap} ${r.caption}`}>
                    <b>{index + 1}</b>
                    {label}
                  </span>
                ),
                enlargeLabel: `${index + 1}쪽 ${label} 크게 보기`,
              }))}
            />
          </div>
        </PickerDialog>
      </div>
      {portal}
      {createPortal(
        sheet.papers.map(({ key, paper }) => (
          <Measure key={key} paper={paper} onMeasured={report} />
        )),
        document.body,
      )}
    </div>
  );
}

/** 묶음 하나의 쪽 나눔을 화면 밖에서 잰다 */
function Measure({
  paper,
  onMeasured,
}: {
  paper: WeeklySheetPaper;
  onMeasured: (paper: WeeklySheetPaper, pages: Pages) => void;
}) {
  const { pages, cuts, ready, oversized, measureNode } = useEnglishPages(
    paper,
    { split: true },
  );
  const cut = oversized.length > 0;
  useEffect(() => {
    if (ready)
      onMeasured(paper, cut ? { pages: undefined, cuts } : { pages, cuts });
  }, [paper, pages, cuts, ready, cut, onMeasured]);
  return measureNode;
}

function BlankPage() {
  return (
    <div data-blank-page="">
      <A4Page kind="questions" pageNumber={0} ariaLabel="빈 쪽">
        {null}
      </A4Page>
    </div>
  );
}
