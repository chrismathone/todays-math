import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ConceptView from "@/components/unified/ConceptView";
import { hifiBoard } from "@/app/dev/concept-hifi/fixture";
import { ConceptWatchEvidencePanel } from "@/components/unified/ConceptWatchEvidence";
import type {
  TeacherWatchEvidence,
  TeacherWatchLecture,
  TeacherWatchStudent,
} from "@/contracts/teacherWatchEvidence.contract";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();

const classId = "00000000-0000-4000-8000-000000000001";
const classes = [{ classId, className: "초5 A반" }];
const now = "2026-12-17T11:00:00Z";
const late = "2026-12-17T08:10:00+09:00";
const revision = {
  id: "00000000-0000-4000-8000-000000000002",
  number: 2,
  durationMs: 340_000,
};
const current = {
  startedAt: now,
  lastWatchedAt: now,
  completedAt: null,
  coveredMs: 168_000,
  unverifiedMs: 172_000,
  playMs: 160_000,
  percent: 49,
  timeline: [
    { kind: "confirmed", startMs: 0, endMs: 132_000 },
    { kind: "unverified", startMs: 132_000, endMs: 304_000 },
    { kind: "confirmed", startMs: 304_000, endMs: 340_000 },
  ],
} satisfies NonNullable<TeacherWatchStudent["current"]>;
function student(
  name: string,
  status: TeacherWatchStudent["status"],
  patch: Partial<TeacherWatchStudent> = {},
) {
  return {
    studentId:
      "00000000-0000-4000-8000-" + String(name.charCodeAt(0)).padStart(12, "0"),
    name,
    status,
    deadlineStatus: "overdue",
    current: null,
    previous: [],
    legacy: null,
    ...patch,
  } satisfies TeacherWatchStudent;
}
const watch = {
  id: "00000000-0000-4000-8000-000000000003",
  title: "가능성을 수로 표현하기",
  published: true,
  revision,
  counts: { followUp: 6, withoutCurrent: 3 },
  students: [
    student("김완료", "on-time", {
      current: { ...current, completedAt: now },
      deadlineStatus: "on-time",
    }),
    student("이늦음", "late", {
      current: { ...current, completedAt: late },
      deadlineStatus: "late",
    }),
    student("박일부", "partial", { current, deadlineStatus: "before" }),
    student("최없음", "no-record"),
    student("조이전", "previous-complete", {
      previous: [
        {
          revision: {
            ...revision,
            id: "00000000-0000-4000-8000-000000000008",
            number: 1,
          },
          startedAt: now,
          lastWatchedAt: now,
          completedAt: now,
          coveredMs: 330_000,
          unverifiedMs: 0,
          playMs: 170_000,
          percent: 97,
        },
      ],
    }),
    student("한옛날", "legacy-only", {
      legacy: {
        percent: 96,
        maxSeconds: 320,
        displayedComplete: true,
        savedAt: now,
      },
    }),
    student("윤완료", "complete-undetermined", {
      current: { ...current, completedAt: now },
      deadlineStatus: "undetermined",
    }),
    student("신일부", "partial", { current: { ...current, timeline: null } }),
  ],
} satisfies TeacherWatchLecture;
const lesson = {
  progressId: "00000000-0000-4000-8000-000000000004",
  unitId: "00000000-0000-4000-8000-000000000005",
  title: watch.title,
  recordedDate: "2026-12-15",
  deadline: {
    date: "2026-12-16",
    source: "plan",
    sourceId: "00000000-0000-4000-8000-000000000006",
  },
  withoutCurrent: 3,
  lectures: [watch],
} satisfies TeacherWatchEvidence["lessons"][number];
const data = {
  classId,
  className: classes[0]!.className,
  asOf: now,
  today: "2026-12-17",
  studentCount: 8,
  lessons: [
    lesson,
    {
      ...lesson,
      progressId: "00000000-0000-4000-8000-000000000007",
      deadline: { ...lesson.deadline, date: "2026-12-17" },
      recordedDate: "2026-12-14",
      title: "평균의 의미",
    },
  ],
} satisfies TeacherWatchEvidence;

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(Response.json({ data }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const panel = async () => {
  render(
    <ConceptWatchEvidencePanel classes={classes} initialClassId={classId} />,
  );
  await screen.findByRole("heading", { name: watch.title });
};
const detail = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name: name + " 상세" }));

it("오늘 개념 시청 증빙 탭에서만 반 범위 읽기를 요청한다", async () => {
  const board = hifiBoard();
  fetchMock.mockImplementation(async (url: string) => {
    if (url === "/api/concept") return Response.json({ data: board });
    return Response.json({
      data: {
        ...data,
        classId: new URL(url, "https://example.test").searchParams.get(
          "classId",
        ),
      },
    });
  });
  render(<ConceptView videoEmbed={false} />);
  const tab = await screen.findByRole("tab", { name: "시청 증빙" });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fireEvent.click(tab);
  await screen.findByRole("heading", { name: watch.title });
  expect(String(fetchMock.mock.calls[1]?.[0])).toMatch(
    /^\/api\/concept\/watch-evidence\?classId=/,
  );
  expect(tab).toHaveAttribute("aria-selected", "true");
});

it("후속 확인을 정해진 차례로 배치하고 완료 순서와 별도 집계를 유지한다", async () => {
  await panel();
  expect(
    screen.getByRole("button", { name: "현재 증빙 없음 3" }),
  ).toBeVisible();
  const follow = within(screen.getByRole("region", { name: "후속 확인" }));
  const complete = within(screen.getByRole("region", { name: "완료" }));
  expect(
    follow
      .getAllByRole("button", { name: / 상세$/ })
      .map((item) => item.getAttribute("aria-label")),
  ).toEqual([
    "최없음 상세",
    "조이전 상세",
    "한옛날 상세",
    "박일부 상세",
    "신일부 상세",
    "이늦음 상세",
  ]);
  expect(follow.getByRole("heading", { name: "후속 확인 6명" })).toBeVisible();
  expect(
    complete
      .getAllByRole("button", { name: / 상세$/ })
      .map((item) => item.getAttribute("aria-label")),
  ).toEqual(["김완료 상세", "윤완료 상세"]);
  expect(screen.getByText("기한 전")).toBeVisible();
  const lateGroup = follow.getByText("기한 뒤 완료 1명");
  expect(lateGroup.closest("details")).not.toHaveAttribute("open");
  fireEvent.click(lateGroup);
  expect(lateGroup.closest("details")).toHaveAttribute("open");
  expect(follow.getByText("12/17 08:10").parentElement).toHaveTextContent(
    "기한 뒤 완료 · 12/17 08:10",
  );
});

it("차시 고르기를 열어 오늘 기한인 차시로 이동하면 늦은 완료 묶음이 펼쳐진다", async () => {
  await panel();
  fireEvent.click(screen.getByRole("button", { name: "차시 고르기" }));
  const dialog = within(
    screen.getByRole("dialog", { name: "최근 진도 차시 고르기" }),
  );
  fireEvent.click(dialog.getByRole("button", { name: /평균의 의미/ }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    screen.getByText("기한 뒤 완료 1명").closest("details"),
  ).toHaveAttribute("open");
});

it("이전 차시에서 게시 내린 강의를 골라도 다음 차시는 첫 게시 강의로 연다", async () => {
  const archived = {
    ...watch,
    id: "00000000-0000-4000-8000-000000000009",
    title: "이전 강의",
    published: false,
    revision: null,
  };
  fetchMock.mockResolvedValue(
    Response.json({
      data: {
        ...data,
        lessons: data.lessons.map((entry) => ({
          ...entry,
          lectures: [watch, archived],
        })),
      },
    }),
  );
  await panel();
  fireEvent.click(screen.getByRole("button", { name: "강의 고르기" }));
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "이전 강의 · 게시 내림",
    }),
  );
  expect(screen.getByText("이전 강의", { exact: true })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "차시 고르기" }));
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: /평균의 의미/,
    }),
  );
  expect(
    screen.getByRole("button", { name: "현재 증빙 없음 3" }),
  ).toBeVisible();
  expect(
    screen.queryByText("이전 강의", { exact: true }),
  ).not.toBeInTheDocument();
});

it("교사 확인 면에 띠와 미확인 범위를 두고 판본 이력과 구간 없음도 읽을 수 있다", async () => {
  await panel();
  detail("박일부");
  const row = within(screen.getByRole("region", { name: "박일부 시청 상세" }));
  expect(row.getByRole("heading", { name: "교사 확인" })).toBeVisible();
  expect(row.getByText("2:12–5:04")).toBeVisible();
  expect(row.getByRole("list", { name: "영상 구간 범례" })).toBeVisible();
  detail("신일부");
  expect(screen.getByText("구간 자료 없음")).toBeVisible();
  detail("조이전");
  expect(screen.getByText("이전 판본 1판")).toBeVisible();
  detail("한옛날");
  expect(screen.getByText("옛 방식 시청 기록")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: /확인함|발행/ }),
  ).not.toBeInTheDocument();
});

it("명단 필터가 잡혀도 선택한 반·차시의 전체 현재 값만 CSV로 내린다", async () => {
  const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:fixture");
  vi.stubGlobal(
    "URL",
    Object.assign(class extends URL {}, {
      createObjectURL,
      revokeObjectURL: vi.fn(),
    }),
  );
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  try {
    await panel();
    fireEvent.click(screen.getByRole("button", { name: "현재 증빙 없음 3" }));
    fireEvent.click(screen.getByRole("button", { name: "CSV 내보내기" }));
    const csv = await createObjectURL.mock.calls[0]![0].text();
    expect(csv.trimEnd().split("\r\n")).toHaveLength(9);
    expect(csv.split("\r\n")[0]).toContain('"기한 (KST, 이 시각 전)"');
    expect(csv).toContain('"김완료"');
    expect(csv).toMatch(/"최없음","시청 기록 없음","","","","","",""/);
    expect(csv).not.toContain("평균의 의미");
  } finally {
    click.mockRestore();
  }
});
