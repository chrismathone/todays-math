"use client";

import { useMemo } from "react";
import { TextbookStudioView } from "@/components/textbook/TextbookStudioView";
import type { TextbookStudioApi } from "@/lib/textbook/client";
import type { QuickCreateApi } from "@/lib/textbook/quickCreateClient";
import type {
  BookSummary,
  EditionDetail,
  PublishJob,
  SectionDetail,
} from "@/components/textbook/model";

const UNITS = [
  ["유리수와 순환소수", "유리수와 소수"],
  ["유리수와 순환소수", "순환소수"],
  ["식의 계산", "지수법칙"],
  ["식의 계산", "다항식의 계산"],
  ["일차부등식", "부등식의 성질"],
  ["일차부등식", "일차부등식의 풀이"],
].map(([chapter, section], index) => ({
  id: `00000000-0000-4000-8000-00000000000${index + 1}`,
  label: section!,
  chapter: chapter!,
  section: section!,
  problemCount: 40,
  conceptCount: 3,
  availability: {
    basic: { total: 30, written: 6 },
    standard: { total: 24, written: 5 },
    challenge: { total: 12, written: 3 },
  },
}));

const overview = (first: string, last: string, count: number) => ({
  schoolLevel: "middle" as const,
  grade: 2,
  semester: 1,
  firstSection: first,
  lastSection: last,
  sectionUnitCount: count,
  problemCount: count * 8,
  sectionCount: count * 12,
  mode: "integrated" as const,
  pageTarget: count * 6,
});

function edition(
  id: string,
  title: string,
  status: "draft" | "published",
): EditionDetail {
  return {
    editionId: id,
    bookId: `book-${id}`,
    title,
    structureRevision: 1,
    aggregateRevision: 1,
    config: {
      paper: "A4",
      workLineMm: 7,
      answerPolicy: "never",
      volumeCode: "2-1-1",
      videoPolicy: "optional",
      studentSolutionPolicy: "never",
    },
    structureSource: {
      config: {
        title,
        displayCode: "2-1-1",
        videoPolicy: "optional",
        studentSolutionPolicy: "never",
        pageBudget: { target: 32, tolerance: 0, strict: false },
      },
      ...(status === "published"
        ? {
            edition: {
              editionId: id,
              label: "1",
              status: "published",
              revision: 1,
              publishedAt: "2026-12-08T00:00:00Z",
              manifestHash: null,
            },
          }
        : {}),
      outline: [],
    } as unknown as NonNullable<EditionDetail["structureSource"]>,
    units: [
      {
        unitKey: "unit-1",
        title: "유리수와 순환소수",
        sections: [
          {
            sectionId: `${id}-s1`,
            title: "개념 설명",
            status: "draft",
            parity: "even-left",
          },
          {
            sectionId: `${id}-s2`,
            title: "유형·실전 문제",
            status: "draft",
            parity: "continue",
          },
        ],
      },
    ],
  };
}

function section(editionId: string, sectionId: string): SectionDetail {
  return {
    sectionId,
    editionId,
    unitKey: "unit-1",
    sectionKey: "dialogue",
    templateKey: "template.dialogue",
    title: "개념 설명",
    revision: 1,
    aggregateRevision: 1,
    status: "draft",
    parity: "even-left",
    parityMessage: null,
    blocks: [
      {
        id: "block-1",
        kind: "dialogue",
        turns: [
          {
            id: "turn-1",
            speaker: "선생님",
            speakerId: "speaker.teacher",
            expression: "평온",
            side: "왼쪽",
            text: "분모의 소인수가 2와 5뿐이면 유한소수로 나타낼 수 있어요.",
            portraitAssetId: "portrait.teacher",
            mirror: false,
          },
        ],
      },
    ],
    answer: "",
    portraits: [],
    picks: [],
    items: [],
    concept: null,
  } as unknown as SectionDetail;
}

const now = "2026-12-09T01:20:00.000Z";

export function TextbookCreateFlowDev() {
  const { api, quickApi } = useMemo(() => {
    const books: BookSummary[] = [
      {
        bookId: "b1",
        title: "중2 1학기 유리수와 식의 계산",
        shared: false,
        archived: false,
        activeEditionId: "e1",
        status: "draft",
        ownerName: "박원장",
        isOwner: true,
        createdAt: "2026-12-08T09:10:00.000Z",
        overview: overview("유리수와 소수", "다항식의 계산", 4),
      },
      {
        bookId: "b2",
        title: "중2 1학기 부등식 특강",
        shared: false,
        archived: false,
        activeEditionId: "e2",
        status: "publishing",
        ownerName: "박원장",
        isOwner: true,
        createdAt: "2026-12-07T14:30:00.000Z",
        overview: overview("부등식의 성질", "일차부등식의 풀이", 2),
      },
      {
        bookId: "b3",
        title: "중2 1학기 순환소수 완성",
        shared: true,
        archived: false,
        activeEditionId: "e3",
        status: "published",
        ownerName: "김강사",
        isOwner: false,
        createdAt: "2026-12-04T10:50:00.000Z",
        overview: overview("순환소수", "순환소수", 1),
      },
    ];
    const titles: Record<string, string> = {
      e1: books[0]!.title,
      e2: books[1]!.title,
      e3: books[2]!.title,
    };
    const refuse = async () => {
      throw new Error("개발 화면에서는 쓰지 않는 기능입니다.");
    };
    const run: { job: PublishJob } = {
      job: {
        jobId: "job-1",
        status: "reserved",
        issues: [],
        completedSteps: 3,
        totalSteps: 8,
      } as PublishJob,
    };
    const fake = new Proxy({} as TextbookStudioApi, {
      get(_target, prop: string) {
        switch (prop) {
          case "listBooks":
            return async () => books.map((book) => ({ ...book }));
          case "deleteBook":
            return async () => undefined;
          case "openEdition":
            return async (id: string) =>
              edition(
                id,
                titles[id] ?? "새 교재",
                id === "e3" ? "published" : "draft",
              );
          case "getSection":
            return async (editionId: string, sectionId: string) =>
              section(editionId, sectionId);
          case "preflight":
            return async () => ({ ok: true, issues: [] });
          case "reserve":
            return async () => run.job;
          case "readOpenJob":
            // «이어서 만들기» — 조판 중인 e2 에만 열린 요청이 있다
            return async (id: string) => (id === "e2" ? run.job : null);
          case "stepPublish":
            // 진행 화면을 보이도록 한 걸음 나아간 뒤 멈춘다
            return async () => {
              const done = run.job.completedSteps ?? 0;
              if (done < 5) {
                run.job = {
                  ...run.job,
                  status: "running",
                  completedSteps: done + 1,
                } as PublishJob;
                return run.job;
              }
              return new Promise<PublishJob>(() => {});
            };
          default:
            return refuse;
        }
      },
    });
    const quick: QuickCreateApi = {
      listUnits: async () => ({ units: UNITS }),
      create: async (input) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const title = input.title ?? "중2 1학기 · 유리수와 소수 ~ 지수법칙";
        titles.e9 = title;
        books.unshift({
          bookId: "b9",
          title,
          shared: false,
          archived: false,
          activeEditionId: "e9",
          status: "draft",
          ownerName: "박원장",
          isOwner: true,
          createdAt: now,
          overview: overview("유리수와 소수", "지수법칙", 3),
        });
        return {
          conceptFormat: "dialogue",
          book: {
            id: "b9",
            ownerId: "u1",
            ownerName: "박원장",
            isOwner: true,
            title,
            visibility: "private",
            sharedBranchId: null,
            archivedAt: null,
            createdAt: now,
            updatedAt: now,
            draftEditionId: "e9",
            latestPublishedEditionId: null,
          },
          problemCount: 24,
          conceptCount: 9,
          warnings: [],
        };
      },
    };
    return { api: fake, quickApi: quick };
  }, []);
  return (
    <main
      style={{
        width: "100%",
        maxWidth: 1280,
        margin: "0 auto",
        padding: 24,
        boxSizing: "border-box",
      }}
    >
      <TextbookStudioView api={api} quickApi={quickApi} />
    </main>
  );
}
