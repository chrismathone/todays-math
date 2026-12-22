/**
 * 받아쓰기나 다시 듣기가 없는 단계로 낸 과제 — 과제 목록 · 그날 기록 · 학생 리포트(A4)가 없는 칸을 0 으로 보이지 않는다
 * (원장님 2026-12-22). 단계가 없는(이 기능 전) 과제는 지금 표시 그대로다.
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DayPopover } from "@/components/english/listening/practice-teacher/DayPopover";
import { ReportPaper } from "@/components/english/listening/practice-teacher/ReportPaper";
import { homeworkHeadline } from "@/components/english/listening/practice-teacher/model";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";
import type {
  DayRecord,
  StudentReport,
} from "@/components/english/listening/practice-teacher/source";
import {
  DEMO_CLASSES,
  demoStudentId,
} from "@/components/english/listening/practice-teacher/demoData";

afterEach(() => cleanup());

async function report(
  change: (r: StudentReport) => StudentReport,
): Promise<StudentReport> {
  const source = createLocalTeacherSource();
  return change(
    await source.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    }),
  );
}
const paper = (r: StudentReport) =>
  render(
    <ReportPaper
      report={r}
      className="중2 화목반"
      note=""
      sets={[]}
      printedOn="2026-12-10"
    />,
  );

describe("학생 리포트 — 없는 칸", () => {
  it("다시 듣기 없는 과제만 있으면 «다시 들음»은 — 이고 그렇다고 적는다", async () => {
    const r = await report((x) => ({
      ...x,
      homeworks: x.homeworks.map((h) => ({ ...h, relisten: false })),
      rounds: x.rounds.map((round) => ({ ...round, sentencePlays: 0 })),
      replayed: [],
    }));
    paper(r);
    const table = screen.getByRole("columnheader", { name: "다시 들음" });
    const rows = within(table.closest("table")!).getAllByRole("row").slice(1);
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows)
      expect(within(row).getAllByRole("cell")[3]).toHaveTextContent("—");
    expect(screen.getByText("다시 듣기 없는 과제입니다.")).toBeInTheDocument();
  });

  it("받아쓰기 없는 과제만 있으면 점수 그래프 · 합격선 대신 그렇다고 적는다", async () => {
    const r = await report((x) => ({
      ...x,
      homeworks: x.homeworks.map((h) => ({
        ...h,
        dictationScope: "none" as const,
      })),
      days: x.days.map((d) => ({ ...d, dictationScore: null, pass: null })),
    }));
    const { container } = paper(r);
    expect(container.querySelector("[data-pass-mark]")).toBeNull();
    expect(screen.getByText("받아쓰기 없는 과제입니다.")).toBeInTheDocument();
    expect(container).not.toHaveTextContent("점선 = 합격선");
  });

  it("단계가 없는 과제(모름)는 지금 그대로 — 0 도 그대로 센다", async () => {
    const r = await report((x) => ({
      ...x,
      homeworks: x.homeworks.map((h) => ({ ...h, relisten: null })),
      replayed: [],
    }));
    paper(r);
    expect(
      screen.getByText("이 기간에 다시 들은 문장이 없습니다."),
    ).toBeInTheDocument();
  });
});

describe("그날 기록", () => {
  const record = {
    date: "2026-12-07",
    setId: null,
    mark: "done",
    lateOn: null,
    dictation: null,
    items: [
      {
        itemId: "i1",
        setId: null,
        number: 1,
        type: "detail",
        done: true,
        firstChoice: 2,
        answer: 2,
        correct: true,
        replays: 0,
        earlier: null,
      },
    ],
  } as unknown as DayRecord;
  const open = (props: { relisten: boolean; scope: "none" | "wrongOnly" }) =>
    render(
      <DayPopover
        name="김도현"
        date="2026-12-07"
        record={record}
        loading={false}
        error=""
        sets={[]}
        cellGlyph="done"
        passMark={70}
        dictationScope={props.scope}
        relisten={props.relisten}
        today="2026-12-10"
        position={{ left: 0, top: 0 }}
        onClose={() => {}}
      />,
    );

  it("다시 듣기 칸이 없는 과제는 — · 받아쓰기가 없는 과제는 받아쓰기 줄이 없다", () => {
    open({ relisten: false, scope: "none" });
    const cells = screen.getAllByRole("cell");
    expect(cells.at(-1)).toHaveTextContent("—");
    expect(screen.queryByText(/받아쓰기/)).toBeNull();
  });
  it("있는 과제는 지금 그대로", () => {
    open({ relisten: true, scope: "wrongOnly" });
    expect(screen.getAllByRole("cell").at(-1)).toHaveTextContent("0회");
    expect(screen.getByText(/없음 — 처음에 다 맞힘/)).toBeInTheDocument();
  });
});

it("검사표 머리 — 담은 문항으로 낸 과제는 옛 판을 위한 범위 칸을 읽지 않는다", async () => {
  const [h] = await createLocalTeacherSource().homeworks();
  expect(homeworkHeadline({ ...h!, picked: 12 }, [])).toMatch(
    /^담은 문항 12개 · /,
  );
  expect(DEMO_CLASSES.length).toBeGreaterThan(0);
});
