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
import type { TextbookSemantic } from "@/contracts/textbookSemantic.contract";
import navigation from "@/__tests__/fixtures/textbookProductionNavigation.json";
import openings from "@/lib/textbook/scripts/unit-openings.json";

const now = "2026-12-09T01:20:00.000Z";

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

/**
 * 판본 — 실제 자동 구성의 차례(운영에서 받아 둔 목차 · 구획 이름 — 시험 자료 `textbookProductionNavigation.json`) 위에
 * 고칠 원고 둘(단원 도입 · 개념 대화)을 얹는다. 세부 편집 화면(2026-12-10)의 스크린숏이 실제 이름표 · 실제 단원 도입을 보이게.
 */
const NAV_UNITS = navigation.units;
const OPENING = openings.openings.find((row) => row.id === "m2-01")!;
const sectionIds = {
  intro: NAV_UNITS[1]!.sections[0]!.id,
  dialogue: NAV_UNITS[1]!.sections[1]!.id,
};

function edition(
  id: string,
  title: string,
  status: "draft" | "published",
  removed: ReadonlySet<string> = new Set(),
): EditionDetail {
  const bookId = `book-${id}`;
  return {
    editionId: id,
    bookId,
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
      book: {
        id: bookId,
        ownerId: "u1",
        ownerName: "박원장",
        isOwner: true,
        title,
        visibility: "private",
        sharedBranchId: null,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
        draftEditionId: status === "draft" ? id : null,
        latestPublishedEditionId: status === "published" ? id : null,
      },
      edition: {
        editionId: id,
        label: "1",
        status,
        revision: 1,
        publishedAt: status === "published" ? "2026-12-08T00:00:00Z" : null,
        manifestHash: null,
      },
      structureRevision: 1,
      config: {
        bookId,
        schoolLevel: "middle",
        grade: 2,
        semester: 1,
        volume: 1,
        volumeCount: 1,
        title,
        displayCode: "2-1-1",
        curriculumVersion: "2022",
        mode: "integrated",
        pageBudget: { target: 32, tolerance: 0, strict: false },
        print: {
          paper: "A4",
          innerMarginMm: 15,
          outerMarginMm: 15,
          sectionStart: "even-left",
          coverMode: "included",
          firstPhysicalPageIndex: 1,
        },
        videoPolicy: "optional",
        studentSolutionPolicy: "never",
      },
      outline: NAV_UNITS.map((unit) => ({
        unitKey: unit.unitKey,
        title: unit.title,
        sourceUnitIds: [],
        prerequisites: [],
        goals: [],
        conceptLectureRefs: [],
        sections: unit.sections
          .filter((row) => !removed.has(row.id))
          .map((row) => ({
            id: row.id,
            sectionKey: row.sectionKey,
            title: row.title,
            revision: 1,
          })),
      })),
      issues: [],
    },
    units: NAV_UNITS.map((unit) => ({
      unitKey: unit.unitKey,
      title: unit.title,
      sections: unit.sections
        .filter((row) => !removed.has(row.id))
        .map((row) => ({
          sectionId: row.id,
          title: row.title,
          status: "draft" as const,
          parity: row.startPolicy as SectionDetail["parity"],
        })),
    })),
  };
}

const turn = (
  id: string,
  character: string,
  speaker: "선생님" | "민서" | "지호",
  text: string,
  mirror = false,
) => ({
  id,
  speaker,
  speakerId: `tb-portrait-${character}`,
  expression: "평온" as const,
  side: speaker === "선생님" ? ("왼쪽" as const) : ("오른쪽" as const),
  text,
  portraitAssetId: `portrait.${character}`,
  mirror,
});

/** 구획 원고 — 단원 도입은 실제 원고(중2 «1. 수와 식»), 개념 대화는 화면 확인용으로 지은 문장이다 */
function section(editionId: string, sectionId: string): SectionDetail {
  const unit = NAV_UNITS.find((row) =>
    row.sections.some((item) => item.id === sectionId),
  )!;
  const row = unit.sections.find((item) => item.id === sectionId)!;
  let blocks: SectionDetail["blocks"] = row.blocks.map((block) => ({
    id: block.blockId,
    kind: "text" as const,
    text: block.markdown,
    semantic: block.semantic as TextbookSemantic,
  }));
  if (sectionId === sectionIds.intro)
    blocks = [
      {
        id: "intro-1",
        kind: "text",
        text: `### ${OPENING.title}\n\n${OPENING.question}\n\n${OPENING.explanation}`,
        semantic: {
          activity: "unitIntro",
          title: OPENING.title,
          node: {
            kind: "unitIntro",
            question: OPENING.question,
            explanation: OPENING.explanation,
            keyPhrase: OPENING.keyPhrase,
            goals: OPENING.sections.map((item) => item.goal),
            path: OPENING.sections.map((item) => item.title),
            check: OPENING.check.map((item) => item.text),
            dateLabel: "공부를 시작한 날",
          },
        } as TextbookSemantic,
      },
    ];
  if (sectionId === sectionIds.dialogue)
    blocks = [
      {
        id: "d1",
        kind: "dialogue",
        turns: [
          turn(
            "t1",
            "teacher-f1",
            "선생님",
            "분수 $\\frac{3}{8}$ 을 소수로 나타내 볼까요? 분모 8을 소인수분해하면 무엇이 남나요?",
          ),
        ],
      },
      {
        id: "d2",
        kind: "dialogue",
        turns: [
          turn("t2", "student-f1", "민서", "$8 = 2^3$ 이니까 2만 남아요."),
        ],
      },
      {
        id: "d3",
        kind: "dialogue",
        turns: [
          turn(
            "t3",
            "student-m1",
            "지호",
            "그럼 $0.375$ 처럼 끝나는 소수가 되겠네요.",
            true,
          ),
        ],
      },
      {
        id: "d4",
        kind: "text",
        text: "유한소수가 되는 조건",
        semantic: {
          activity: "dialogue",
          title: "유한소수가 되는 조건",
          node: {
            kind: "board",
            title: "유한소수가 되는 조건",
            tex: "\\frac{a}{2^m \\times 5^n}",
          },
        } as TextbookSemantic,
      },
    ];
  return {
    sectionId,
    editionId,
    unitKey: unit.unitKey,
    sectionKey: row.sectionKey,
    templateKey: row.templateKey,
    title: row.title,
    revision: 1,
    aggregateRevision: 1,
    status: "draft",
    parity: row.startPolicy as SectionDetail["parity"],
    parityMessage: null,
    blocks,
    answer: "",
    portraits: [],
    picks: [],
    items: [],
    concept: null,
  };
}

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
    const removed = new Set<string>();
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
                removed,
              );
          case "getSection":
            return async (editionId: string, sectionId: string) =>
              section(editionId, sectionId);
          case "readPreviewMaterial":
            return async () => ({
              items: [],
              snapshots: [],
              assets: [],
              concepts: [],
              qrTargets: [],
              conceptQrTargets: [],
            });
          case "patchEdition":
            // «제목 바꾸기» — 보낸 설정의 제목으로 판본을 돌려준다(저장하지 않는다)
            return async (input: {
              editionId: string;
              source: { config: { title: string } };
            }) => {
              titles[input.editionId] = input.source.config.title;
              return edition(
                input.editionId,
                input.source.config.title,
                input.editionId === "e3" ? "published" : "draft",
                removed,
              );
            };
          case "deleteSection":
            // «이 구획 빼기» — 화면 안에서만 뺀다
            return async (_editionId: string, sectionId: string) => {
              removed.add(sectionId);
            };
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
