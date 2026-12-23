"use client";

/**
 * 반별 결과 A4 — 과제 한 벌의 결과를 종이로 뽑는 창. 공용 고르기 창(PickerDialog) 안에 공용 지면 띠(PaperStrip)로 보이고
 * [N장 인쇄하기]로 한 번에 찍는다. 인쇄의 방법 · 글꼴 · 쪽(`practice-a4`)은 듣기 A4 의 것(`usePrinter`)을 그대로 쓴다.
 * 인쇄 뿌리를 이 창이 들고 있으므로, 인쇄 창을 닫아도 이 창은 남는다 — 닫는 것은 [닫기] · Esc.
 */
import type { RefObject } from "react";

import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";

import { Icon } from "../listening/practice-teacher/parts";
import s from "../listening/practice-teacher/practiceTeacher.module.css";
import { usePrinter } from "../listening/practice-teacher/print";
import { ResultSheet } from "./ResultSheet";
import r from "./resultSheet.module.css";
import { resultSheets } from "./resultSheetPages";
import type { ReadingTaskDetail } from "./source";

export function ResultSheetDialog({
  task,
  today,
  academyName,
  returnFocus,
  onClose,
}: {
  task: ReadingTaskDetail;
  /** 학원 날짜 오늘(YYYY-MM-DD) — 꼬리말의 뽑은 날. `source.today()` */
  today: string;
  /** 머리의 학원 이름 — 모르면 비운다(«오늘의 영어») */
  academyName?: string | null;
  /** 이 창을 연 단추 — 닫으면 초점이 돌아간다 */
  returnFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const { print, portal, printing } = usePrinter();
  const pages = resultSheets(task);
  const papers = pages.map((page) => (
    <ResultSheet
      key={page.key}
      page={page}
      task={task}
      academyName={academyName}
      printedOn={today}
    />
  ));

  return (
    // `.root .classA4` — 창의 폭, 띠의 배율, 지면을 덮는 «크게 보기» 단추의 표면을 듣기 «반 전체 A4»와 같이 쓴다
    <div className={s.root}>
      <div className={s.classA4}>
        <PickerDialog
          title="반별 결과 A4"
          cancelLabel="닫기"
          doneLabel={
            <>
              <Icon name="print" size={16} />
              {pages.length}장 인쇄하기
            </>
          }
          doneDisabled={printing || !pages.length}
          onClose={() => print(papers)}
          onCancel={onClose}
          returnFocus={returnFocus}
          footer={
            <span className={s.pickerFoot}>
              {pages.length}장 · A4 세로 · 반마다 새 장
            </span>
          }
        >
          <div className={r.strip}>
            <PaperStrip
              label="반별 결과 지면"
              fill
              hint="학생 이름과 점수가 함께 실린 선생님용 지면입니다. 쪽을 누르면 크게 봅니다."
              pages={pages.map((page, index) => ({
                key: page.key,
                node: <div className={s.thumb}>{papers[index]}</div>,
                caption: (
                  <span className={`${s.thumbCap} ${r.caption}`}>
                    <b>{page.no}</b>
                    {page.title}{" "}
                    <span>
                      {page.part > 1 ? "이어서 · " : ""}
                      {page.rows.length}명
                    </span>
                  </span>
                ),
                enlargeLabel: `${page.no}쪽 ${page.title} 크게 보기`,
              }))}
            />
          </div>
        </PickerDialog>
      </div>
      {portal}
    </div>
  );
}
