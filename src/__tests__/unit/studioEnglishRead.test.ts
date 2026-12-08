/**
 * 오늘 영어 «문제 추출» ③ 문항 검토의 읽기(2026-12-08 · 원장님 «수학하고 같은 디자인하면되잖아»).
 *  ⑴ 읽기 묶음 — 머리는 한 번(그 머리 조각만), 문항은 본문 조각만 이어 붙여 읽는다. ② 의 미리보기 그림(머리 + 본문)과 다르다.
 *  ⑵ 읽은 지문 — 읽은 조각 묶음의 지문을 칸과 같이 둔다. ② 에서 조각을 고쳐 지문이 달라지면 «다시 읽기 필요».
 *  ⑶ 같이 쓰는 머리 — 머리 열쇠마다 한 벌. 고치면 그 머리를 쓰는 문항 모두에 보인다.
 *  ⑷ 세션 보존 — 문항 칸은 크롭의 `english.read`, 머리 칸은 영어 작업의 `heads` 에 남는다.
 *  ⑸ 요청 — `POST /api/english/extract/read` 계약 꼴 · 본문 상한(수학과 같은 그림 예산 · 413 이면 절반으로 한 번 더).
 * 실제 AI 는 부르지 않는다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  EnglishExtractGroupFields,
  EnglishExtractPageRegions,
  EnglishExtractQuestionFields,
} from "@/contracts/englishExtract.contract";
import { studioPageKey } from "@/components/unified/studioPageOrder";
import type { StudioCrop } from "@/components/unified/studioHelpers";
import {
  studioEnglishCrops,
  studioEnglishExam,
  studioEnglishHeadAsQuestion,
  studioEnglishHeadIsQuestion,
  studioEnglishMoveRegion,
  studioEnglishPartsSignature,
  studioEnglishQuestions,
  studioEnglishWithIds,
  type StudioEnglishRegion,
  type StudioEnglishWork,
} from "@/components/unified/studioEnglishExtract";

const budget = vi.hoisted(() => ({ calls: [] as number[] }));
vi.mock("@/components/unified/aiImageBudget", async (original) => {
  const actual =
    await original<typeof import("@/components/unified/aiImageBudget")>();
  return {
    ...actual,
    fitAiImageDataUrl: vi.fn(async (dataUrl: string, limit: number) => {
      budget.calls.push(limit);
      return {
        dataUrl:
          limit < dataUrl.length ? "data:image/webp;base64,c21hbGw=" : dataUrl,
      };
    }),
  };
});

import { AI_IMAGE_BUDGET } from "@/components/unified/aiImageBudget";
import {
  ENGLISH_EXTRACT_READ_ENDPOINT,
  requestStudioEnglishRead,
  studioEnglishCropHeads,
  studioEnglishCropReadState,
  studioEnglishHeadDraft,
  studioEnglishHeadEdited,
  studioEnglishHeadFromDraft,
  studioEnglishOptionCells,
  studioEnglishPartImages,
  studioEnglishPartsSettled,
  studioEnglishBoxesFromText,
  studioEnglishBoxesText,
  studioEnglishQuestionDraft,
  studioEnglishQuestionFromDraft,
  studioEnglishReadBundle,
  studioEnglishHeadTextChanged,
  studioEnglishNeedsRead,
  studioEnglishReadKey,
  studioEnglishReadPatch,
  studioEnglishReadState,
  studioEnglishReadTargets,
  studioEnglishSaveHead,
  StudioEnglishSharedReads,
} from "@/components/unified/studioEnglishRead";

const fixture = JSON.parse(
  readFileSync(
    path.resolve(
      __dirname,
      "../fixtures/english-extract/yeongjin-g1-regions.json",
    ),
    "utf8",
  ),
) as { pages: EnglishExtractPageRegions[] };

const live = fixture.pages.map((item) => ({
  sourceId: "yj",
  page: Number(item.pageKey.split(":")[1]),
}));
const allPages = (): StudioEnglishWork["pages"] =>
  Object.fromEntries(
    fixture.pages.map((item, index) => [
      studioPageKey(live[index]),
      item.regions.map((region, order): StudioEnglishRegion => ({
        ...region,
        id: `r${live[index].page}-${order}`,
        image: `data:image/png;base64,${live[index].page}-${order}`,
      })),
    ]),
  );
const source = () => ({
  name: "영진고.pdf",
  grade: "고1",
  level: "secondary" as const,
});
function cropsOf(
  pages: StudioEnglishWork["pages"],
  previous: StudioCrop[] = [],
) {
  return studioEnglishCrops(
    previous,
    studioEnglishQuestions(studioEnglishExam(live, pages), pages, []),
    source,
  ).crops;
}
const byLabel = (crops: readonly StudioCrop[], label: string) =>
  crops.find((crop) => crop.english?.label === label)!;

const questionFields = (
  patch: Partial<EnglishExtractQuestionFields> = {},
): EnglishExtractQuestionFields => ({
  prompt: "다음 글의 주제로 가장 적절한 것은?",
  points: 2.7,
  given: "",
  passage: "Some passage.",
  notes: [],
  options: ["a", "b", "c", "d", "e"],
  optionHeader: null,
  figure: null,
  warnings: [],
  ...patch,
});
const headFields = (
  patch: Partial<EnglishExtractGroupFields> = {},
): EnglishExtractGroupFields => ({
  instruction: "[3~4] 다음 글을 읽고 물음에 답하시오.",
  passage: "Shared passage.",
  notes: ["*foothold 발판, 기반"],
  warnings: [],
  ...patch,
});
/** 문항 본문을 지금 조각으로 읽은 크롭 */
const readNow = (crop: StudioCrop, fields = questionFields()): StudioCrop => ({
  ...crop,
  english: {
    ...crop.english!,
    read: {
      fields,
      parts: studioEnglishPartsSignature(
        studioEnglishReadBundle(crop.english!).own,
      ),
    },
  },
});
/** 문항에 붙은 머리를 지금 조각으로 모두 읽은 영어 작업 */
const headsRead = (crops: readonly StudioCrop[]) => {
  let work: StudioEnglishWork = { pages: allPages(), removed: [] };
  for (const crop of crops)
    for (const head of studioEnglishReadBundle(crop.english!).heads)
      work = studioEnglishSaveHead(work, head.key, headFields(), head.parts);
  return work.heads!;
};

describe("읽기 묶음 — 머리는 한 번, 문항은 본문 조각만", () => {
  it("6번: 머리 [5~8] 조각과 본문 조각 둘을 가른다 — ② 의 이어 붙인 그림(머리 + 본문)과 다르다", () => {
    const pages = allPages();
    const six = byLabel(cropsOf(pages), "6");
    const bundle = studioEnglishReadBundle(six.english!);
    expect(bundle.heads).toEqual([
      {
        key: six.english!.groupKeys[0],
        parts: six.english!.parts.filter((part) => part.role === "group"),
      },
    ]);
    expect(bundle.own.map((part) => part.role)).toEqual(["own", "own"]);
    // 읽기 그림의 재료는 본문 조각의 잘라 둔 그림뿐 — 머리 그림이 섞이지 않는다
    expect(studioEnglishPartImages(bundle.own, pages, "fallback")).toEqual([
      "data:image/png;base64,2-2",
      "data:image/png;base64,2-3",
    ]);
    expect(
      studioEnglishPartImages(bundle.heads[0].parts, pages, "fallback"),
    ).toEqual(["data:image/png;base64,2-0"]);
  });

  it("손으로 그린 문항은 머리 없이 크롭 그림 하나를 읽는다", () => {
    const manual = {
      key: "crop-1",
      sourceId: "yj",
      page: 2,
      rect: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 },
      role: "own" as const,
    };
    const bundle = studioEnglishReadBundle({
      label: "",
      groupKeys: [],
      parts: [manual],
    });
    expect(bundle).toEqual({ heads: [], own: [manual] });
    expect(
      studioEnglishPartImages(bundle.own, allPages(), "crop-image"),
    ).toEqual(["crop-image"]);
  });

  it("읽을 문항 — 영진고 29문항 · 머리 8개(머리는 처음 쓰는 문항 하나에만 세지 않고 열쇠로 한 번)", () => {
    const crops = cropsOf(allPages());
    const targets = studioEnglishReadTargets(crops, undefined);
    expect(targets).toHaveLength(29);
    const heads = new Set(
      targets.flatMap((crop) =>
        studioEnglishReadBundle(crop.english!).heads.map((head) => head.key),
      ),
    );
    expect(heads.size).toBe(8);
    // 다 읽으면 읽을 것이 없다
    const done = crops.map((crop) => readNow(crop));
    expect(studioEnglishReadTargets(done, headsRead(done))).toEqual([]);
    // 머리만 안 읽은 문항(3 · 4)은 «다시 읽기 필요»로 다시 읽는다
    const work = headsRead(done);
    const threeHead = done.find((crop) => crop.english?.label === "3")!.english!
      .groupKeys[0];
    const rest = Object.fromEntries(
      Object.entries(work).filter(([key]) => key !== threeHead),
    );
    expect(
      studioEnglishReadTargets(done, rest).map((crop) => crop.english!.label),
    ).toEqual(["3", "4"]);
  });
});

describe("조각이 다 섰나 — 쪽 인식이 끝난 쪽부터 바로 읽는다(2026-12-08 «수학과 같은 진행»)", () => {
  const next = (key: string) => {
    const index = live.findIndex((page) => studioPageKey(page) === key);
    return live[index + 1] ? studioPageKey(live[index + 1]) : undefined;
  };
  const page = (n: number) => studioPageKey({ sourceId: "yj", page: n });

  it("조각이 있는 쪽이 인식 중이면 아니다 — 다른 쪽이 도는 것은 상관없다", () => {
    const pages = allPages();
    const three = byLabel(cropsOf(pages), "3").english!;
    expect(studioEnglishPartsSettled(three, pages, new Set(), next)).toBe(true);
    expect(
      studioEnglishPartsSettled(three, pages, new Set([page(1)]), next),
    ).toBe(false);
    // 다른 쪽(2쪽)이 인식 중이어도 1쪽에서 끝나는 3번은 읽는다
    expect(
      studioEnglishPartsSettled(three, pages, new Set([page(2)]), next),
    ).toBe(true);
  });

  it("마지막 본문 조각이 다음 쪽으로 이어지면 그 쪽이 끝날 때까지 기다린다", () => {
    const pages = allPages();
    const crops = cropsOf(pages);
    const last = crops.filter((crop) => crop.page === 1).at(-1)!.english!;
    const lastOwn = last.parts.filter((part) => part.role === "own").at(-1)!;
    const id = lastOwn.key.split("#")[1];
    const continued = {
      ...pages,
      [page(1)]: pages[page(1)].map((region) =>
        region.id === id ? { ...region, continues: true } : region,
      ),
    };
    expect(studioEnglishPartsSettled(last, continued, new Set(), next)).toBe(
      true,
    );
    expect(
      studioEnglishPartsSettled(last, continued, new Set([page(2)]), next),
    ).toBe(false);
    // 이어지지 않으면 다음 쪽이 돌아도 읽는다
    expect(
      studioEnglishPartsSettled(last, pages, new Set([page(2)]), next),
    ).toBe(true);
  });
});

describe("읽기의 뜻 — 자동 · 누른 읽기 · 처음부터(리드 검토 2026-12-08)", () => {
  it("자동 읽기는 손으로 고친 칸을 조각이 바뀌어도 덮지 않는다 — 누른 읽기는 덮고, 처음부터는 다 읽은 것도 읽는다", () => {
    const pages = allPages();
    const three = byLabel(cropsOf(pages), "3");
    const own = studioEnglishReadBundle(three.english!).own;
    const now = studioEnglishPartsSignature(own);
    const read = { fields: questionFields(), parts: now };
    const edited = { ...read, edited: true as const };
    const staleRead = { ...read, parts: "옛 조각" };
    const staleEdited = { ...edited, parts: "옛 조각" };
    const table = (mode: "auto" | "explicit" | "force") =>
      [undefined, read, edited, staleRead, staleEdited].map((item) =>
        studioEnglishNeedsRead(item, own, mode),
      );
    expect(table("auto")).toEqual([true, false, false, true, false]);
    expect(table("explicit")).toEqual([true, false, false, true, true]);
    expect(table("force")).toEqual([true, true, true, true, true]);
  });

  it("읽을 문항(자동 · «전체 문자 인식») — 검수 완료 문항은 빼고(수학 검수 잠금), 손으로 고친 칸만 바뀐 문항도 뺀다", () => {
    const pages = allPages();
    const done = cropsOf(pages).map((crop) => readNow(crop));
    const work = headsRead(done);
    const key = byLabel(done, "3").english!.groupKeys[0];
    // 머리 [3~4] 를 손으로 고친 뒤 ② 에서 조각이 바뀌었다 — 3 · 4 는 «다시 읽기 필요»지만 자동으로는 읽지 않는다
    const heads = {
      ...work,
      [key]: { ...work[key], parts: "옛 조각", edited: true as const },
    };
    expect(studioEnglishCropReadState(byLabel(done, "3").english!, heads)).toBe(
      "stale",
    );
    expect(studioEnglishReadTargets(done, heads)).toEqual([]);
    // 손으로 고치지 않은 머리면 읽는다 — 검수 완료인 4번은 빼고
    const plain = { ...work, [key]: { ...work[key], parts: "옛 조각" } };
    const reviewed = done.map((crop) =>
      crop.english?.label === "4" ? { ...crop, reviewed: true } : crop,
    );
    expect(
      studioEnglishReadTargets(reviewed, plain).map(
        (crop) => crop.english!.label,
      ),
    ).toEqual(["3"]);
    // 본문을 손으로 고친 뒤 조각이 바뀐 문항도 자동으로는 읽지 않는다
    const five = byLabel(done, "5");
    const bodyEdited = done.map((crop) =>
      crop === five
        ? {
            ...crop,
            english: {
              ...crop.english!,
              read: {
                ...crop.english!.read!,
                parts: "옛",
                edited: true as const,
              },
            },
          }
        : crop,
    );
    expect(studioEnglishReadTargets(bodyEdited, work)).toEqual([]);
  });

  it("손으로 고친 머리는 «고친 것»으로 적는다 — 읽은 머리는 적지 않는다", () => {
    const pages = allPages();
    const head = studioEnglishReadBundle(byLabel(cropsOf(pages), "3").english!)
      .heads[0];
    const work: StudioEnglishWork = { pages, removed: [] };
    expect(
      studioEnglishSaveHead(work, head.key, headFields(), head.parts).heads![
        head.key
      ],
    ).not.toHaveProperty("edited");
    expect(
      studioEnglishSaveHead(work, head.key, headFields(), head.parts, true)
        .heads![head.key].edited,
    ).toBe(true);
  });

  it("머리 글이 바뀌었나 — 발문 줄 · 공통 지문 · 각주만 본다(모델 경고만 바뀐 것은 같다)", () => {
    expect(studioEnglishHeadTextChanged(headFields(), headFields())).toBe(
      false,
    );
    expect(
      studioEnglishHeadTextChanged(
        headFields(),
        headFields({ warnings: ["흐립니다."] }),
      ),
    ).toBe(false);
    for (const patch of [
      { instruction: "다른 발문 줄" },
      { passage: "Other." },
      { notes: [] },
    ])
      expect(
        studioEnglishHeadTextChanged(headFields(), headFields(patch)),
      ).toBe(true);
    expect(studioEnglishHeadTextChanged(undefined, headFields())).toBe(true);
  });

  it("읽은 칸은 그때의 문항에 넣는다 — 판만 오른 고침(이름 · 출력 방식 · 검수 표시)은 버릴 까닭이 아니다. 본문 조각이 바뀌었거나 손으로 고쳤으면 버린다(null)", () => {
    const three = byLabel(cropsOf(allPages()), "3");
    const own = studioEnglishReadBundle(three.english!).own;
    const read = {
      fields: questionFields({ prompt: "읽음" }),
      parts: studioEnglishPartsSignature(own),
    };
    const patch = studioEnglishReadPatch(three.english!, read);
    const renamed = {
      ...three,
      mode: "image" as const,
      modeManual: true,
      reviewed: true,
      revision: 7,
      english: { ...three.english!, label: "3-1" },
    };
    expect(patch(renamed)).toEqual({
      english: { ...renamed.english, read },
    });
    // ② 에서 본문 조각을 옮겼다 — 읽은 조각과 지문이 다르다
    const moved = {
      ...three,
      english: {
        ...three.english!,
        parts: three.english!.parts.map((part) =>
          part.role === "own"
            ? {
                ...part,
                rect: { ...part.rect, height: part.rect.height + 0.01 },
              }
            : part,
        ),
      },
    };
    expect(patch(moved)).toBeNull();
    const handEdited = {
      ...three,
      english: {
        ...three.english!,
        read: { ...read, fields: questionFields(), edited: true as const },
      },
    };
    expect(patch(handEdited)).toBeNull();
  });
});

describe("읽은 지문 — 조각이 바뀌면 «다시 읽기 필요»", () => {
  it("본문 조각을 옮기면 stale, 머리 조각을 옮기면 그 머리를 쓰는 문항 모두 stale", () => {
    const pages = allPages();
    const crops = cropsOf(pages).map((crop) => readNow(crop));
    const heads = headsRead(crops);
    const three = byLabel(crops, "3");
    expect(studioEnglishCropReadState(three.english!, heads)).toBe("read");
    expect(studioEnglishReadState(undefined, [])).toBe("unread");

    // ② 에서 3번 본문 조각을 끌어 고쳤다 — 다시 묶으면 3번만 «다시 읽기 필요»
    const own = three.english!.parts.find((part) => part.role === "own")!;
    const moved = studioEnglishMoveRegion(
      { pages, removed: [] },
      own.key,
      { ...own.rect, height: own.rect.height + 0.01 },
      "data:image/png;base64,moved",
    );
    const after = cropsOf(moved.pages, crops);
    expect(
      studioEnglishCropReadState(byLabel(after, "3").english!, heads),
    ).toBe("stale");
    expect(
      studioEnglishCropReadState(byLabel(after, "4").english!, heads),
    ).toBe("read");
    // 읽은 칸은 지우지 않는다 — 다시 읽기 전까지 옛 칸이 보인다
    expect(byLabel(after, "3").english!.read?.fields.prompt).toBe(
      questionFields().prompt,
    );

    // 머리 [3~4] 조각을 고치면 3 · 4 모두
    const head = three.english!.parts.find((part) => part.role === "group")!;
    const headMoved = studioEnglishMoveRegion(
      { pages, removed: [] },
      head.key,
      { ...head.rect, y: head.rect.y + 0.002 },
      "data:image/png;base64,head",
    );
    const regrouped = cropsOf(headMoved.pages, crops);
    expect(
      ["3", "4", "5"].map((label) =>
        studioEnglishCropReadState(byLabel(regrouped, label).english!, heads),
      ),
    ).toEqual(["stale", "stale", "read"]);
  });

  it("읽기 지문은 본문과 머리 조각을 다 담는다 — 자동 읽기가 같은 묶음을 두 번 시도하지 않는 열쇠", () => {
    const pages = allPages();
    const crops = cropsOf(pages);
    const three = byLabel(crops, "3");
    const key = studioEnglishReadKey(three.english!);
    expect(studioEnglishReadKey(readNow(three).english!)).toBe(key);
    const head = three.english!.parts.find((part) => part.role === "group")!;
    const moved = studioEnglishMoveRegion(
      { pages, removed: [] },
      head.key,
      { ...head.rect, y: head.rect.y + 0.002 },
      "x",
    );
    expect(
      studioEnglishReadKey(byLabel(cropsOf(moved.pages, crops), "3").english!),
    ).not.toBe(key);
  });
});

describe("같이 쓰는 머리 — 고치면 붙은 문항 모두에", () => {
  it("3 · 4번은 같은 머리 칸을 보고, 고친 머리도 둘 다 본다 — 검수 완료였던 다른 문항은 검수를 푼다", () => {
    const pages = allPages();
    let crops = cropsOf(pages).map((crop) => readNow(crop));
    let work: StudioEnglishWork = {
      pages,
      removed: [],
      heads: headsRead(crops),
    };
    const key = byLabel(crops, "3").english!.groupKeys[0];
    expect(
      studioEnglishCropHeads(byLabel(crops, "3").english!, work.heads),
    ).toEqual(studioEnglishCropHeads(byLabel(crops, "4").english!, work.heads));
    crops = crops.map((crop) =>
      crop.english?.label === "4" || crop.english?.label === "5"
        ? { ...crop, reviewed: true }
        : crop,
    );
    const head = studioEnglishReadBundle(byLabel(crops, "3").english!).heads[0];
    const fixed = headFields({ instruction: "[3~4] 고친 발문 줄" });
    work = studioEnglishSaveHead(work, key, fixed, head.parts);
    const edited = studioEnglishHeadEdited(crops, key);
    for (const label of ["3", "4"])
      expect(
        studioEnglishCropHeads(byLabel(edited, label).english!, work.heads)[0]
          .read?.fields.instruction,
      ).toBe("[3~4] 고친 발문 줄");
    // 고친 머리는 지금 조각의 지문을 적어 둔다 — 자동 읽기가 덮지 않는다
    expect(
      studioEnglishCropReadState(byLabel(edited, "4").english!, work.heads),
    ).toBe("read");
    expect(byLabel(edited, "4").reviewed).toBe(false);
    // 그 머리를 안 쓰는 문항은 그대로(같은 객체)
    expect(byLabel(edited, "5")).toBe(byLabel(crops, "5"));
  });

  it("고치기 칸 — 머리 각주는 줄마다 하나", () => {
    const draft = studioEnglishHeadDraft(
      headFields({ notes: ["*a 가", "**b 나"] }),
    );
    expect(draft.notes).toBe("*a 가\n**b 나");
    expect(
      studioEnglishHeadFromDraft(
        { ...draft, notes: "*a 가\n\n  **c 다  \n" },
        headFields(),
      ),
    ).toEqual(headFields({ notes: ["*a 가", "**c 다"] }));
    expect(studioEnglishHeadDraft(undefined)).toEqual({
      instruction: "",
      passage: "",
      notes: "",
    });
  });
});

describe("〈보기〉·〈조건〉 상자 · 답 줄 고치기 칸", () => {
  it("상자는 «<보기>» 머리 줄 + 항목 줄, 상자 사이는 빈 줄 — 글로 바꾸고 되돌리면 같다", () => {
    const boxes = [
      { label: "보기", text: "need / express / important" },
      { label: "조건", text: "1. 'recommend that' 구조\n2. 열 낱말" },
    ];
    const text = studioEnglishBoxesText(boxes);
    expect(text).toBe(
      "<보기>\nneed / express / important\n\n<조건>\n1. 'recommend that' 구조\n2. 열 낱말",
    );
    expect(studioEnglishBoxesFromText(text)).toEqual(boxes);
    // 〈조건〉 · [조건] 머리도 읽고, 머리 없이 쓴 첫 글은 이름 없는 상자, 항목 없는 머리는 버린다
    expect(
      studioEnglishBoxesFromText("a / b\n〈조건〉\n1. x\n\n[보기]\n<빈 상자>"),
    ).toEqual([
      { label: "", text: "a / b" },
      { label: "조건", text: "1. x" },
    ]);
    expect(studioEnglishBoxesText(undefined)).toBe("");
  });

  it("고치기 칸에 상자 · 답 줄이 오가고, 이 칸이 없던 읽기는 빈 칸이다", () => {
    const draft = studioEnglishQuestionDraft(
      questionFields({
        boxes: [{ label: "보기", text: "need / express" }],
        answerLines: ["➡ You _____.", "_____."],
      }),
    );
    expect(draft.boxes).toBe("<보기>\nneed / express");
    expect(draft.answerLines).toBe("➡ You _____.\n_____.");
    const saved = studioEnglishQuestionFromDraft(
      { ...draft, answerLines: "➡ You _____.\n\n  _____.  " },
      questionFields(),
    );
    expect(saved?.boxes).toEqual([{ label: "보기", text: "need / express" }]);
    expect(saved?.answerLines).toEqual(["➡ You _____.", "_____."]);
    const old = studioEnglishQuestionDraft(questionFields());
    expect(old.boxes).toBe("");
    expect(old.answerLines).toBe("");
  });
});

describe("문항 고치기 칸", () => {
  it("보기는 다섯 칸, 각주는 줄마다 하나, 배점은 숫자 — 빈 뒤쪽 보기는 걷는다", () => {
    const draft = studioEnglishQuestionDraft(
      questionFields({ options: ["a", "b"], notes: ["*x 엑스"] }),
    );
    expect(draft.options).toEqual(["a", "b", "", "", ""]);
    expect(draft.points).toBe("2.7");
    expect(draft.notes).toBe("*x 엑스");
    expect(
      studioEnglishQuestionFromDraft(
        { ...draft, options: ["a", "b", "c", "", ""], points: "3" },
        questionFields(),
      ),
    ).toEqual(
      questionFields({
        options: ["a", "b", "c"],
        points: 3,
        notes: ["*x 엑스"],
        boxes: [],
        answerLines: [],
      }),
    );
    expect(
      studioEnglishQuestionFromDraft({ ...draft, points: "" }, questionFields())
        ?.points,
    ).toBeNull();
    // 배점이 숫자가 아니면 저장하지 않는다
    expect(
      studioEnglishQuestionFromDraft(
        { ...draft, points: "abc" },
        questionFields(),
      ),
    ).toBeNull();
    expect(
      studioEnglishQuestionFromDraft(
        { ...draft, points: "101" },
        questionFields(),
      ),
    ).toBeNull();
    // 읽기 전에 손으로 적은 문항 — 표 머리 · 경고는 비어 있다
    expect(
      studioEnglishQuestionFromDraft(
        studioEnglishQuestionDraft(undefined),
        undefined,
      ),
    ).toEqual({
      prompt: "",
      points: null,
      given: "",
      passage: "",
      notes: [],
      boxes: [],
      options: [],
      optionHeader: null,
      answerLines: [],
      figure: null,
      warnings: [],
    });
  });

  it("표 보기 — 머리줄 수만큼 « … » 로 가른 칸, 맞지 않으면 글 그대로", () => {
    expect(
      studioEnglishOptionCells("sensitive … conservation", ["(A)", "(B)"]),
    ).toEqual(["sensitive", "conservation"]);
    expect(studioEnglishOptionCells("a … b … c", ["(A)", "(B)"])).toBeNull();
    expect(studioEnglishOptionCells("a … b", null)).toBeNull();
  });
});

describe("세션 보존", () => {
  it("다시 묶어도 읽은 칸을 잇고(이름만 바뀐 문항 포함), 머리 칸은 열쇠 붙이기를 거쳐도 남는다", () => {
    const pages = allPages();
    const crops = cropsOf(pages).map((crop) => readNow(crop));
    const heads = headsRead(crops);
    // 저장 → 되살리기(IndexedDB 는 구조 복제)
    const restored = structuredClone({
      crops,
      english: { pages, removed: [], heads },
    });
    expect(studioEnglishWithIds(restored.english).heads).toEqual(heads);
    const again = cropsOf(pages, restored.crops);
    expect(again.map((crop) => crop.english!.read)).toEqual(
      crops.map((crop) => crop.english!.read),
    );
    // 3쪽 «8» 이 이어지는 조각으로 다시 인식돼 이름이 바뀌어도 읽은 칸은 남는다
    const renamed = {
      ...pages,
      [studioPageKey(live[2])]: pages[studioPageKey(live[2])].map((region) =>
        region.label === "11" ? { ...region, label: "11번" } : region,
      ),
    };
    const eleven = cropsOf(renamed, crops).find(
      (crop) => crop.id === byLabel(crops, "11").id,
    )!;
    expect(eleven.english!.label).toBe("11번");
    expect(eleven.english!.read).toEqual(byLabel(crops, "11").english!.read);
  });
});

describe("읽기 요청 — POST /api/english/extract/read", () => {
  afterEach(() => {
    budget.calls = [];
    vi.unstubAllGlobals();
  });

  it("그림 · kind · label 만 보내고 계약대로 읽는다 — 그림은 수학과 같은 예산으로 맞춘다", async () => {
    const body = { kind: "question", fields: questionFields() };
    const fetch = vi.fn(async () => Response.json(body));
    vi.stubGlobal("fetch", fetch);
    const signal = new AbortController().signal;
    await expect(
      requestStudioEnglishRead(
        {
          imageDataUrl: "data:image/png;base64,cXVlc3Rpb24=",
          kind: "question",
          label: "6",
        },
        signal,
      ),
    ).resolves.toEqual(body);
    expect(ENGLISH_EXTRACT_READ_ENDPOINT).toBe("/api/english/extract/read");
    expect(budget.calls).toEqual([AI_IMAGE_BUDGET]);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/english/extract/read");
    expect(init).toMatchObject({ method: "POST", signal });
    expect(JSON.parse(init.body as string)).toEqual({
      imageDataUrl: "data:image/png;base64,cXVlc3Rpb24=",
      kind: "question",
      label: "6",
    });
  });

  it("413 이면 절반 예산으로 한 번 더 보낸다", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("Request Entity Too Large", { status: 413 }),
      )
      .mockResolvedValueOnce(
        Response.json({ kind: "group", fields: headFields() }),
      );
    vi.stubGlobal("fetch", fetch);
    const image = "data:image/png;base64,aGVhZA==";
    await requestStudioEnglishRead(
      { imageDataUrl: image, kind: "group", label: null },
      new AbortController().signal,
    );
    expect(budget.calls).toEqual([
      AI_IMAGE_BUDGET,
      Math.floor(image.length / 2),
    ]);
    expect(
      JSON.parse(
        (fetch.mock.calls[1] as [string, RequestInit])[1].body as string,
      ).imageDataUrl,
    ).toBe("data:image/webp;base64,c21hbGw=");
  });

  it("서버 실패 문구는 그대로, 계약과 다르거나 kind 가 다른 답은 읽기 실패", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { error: "글을 읽지 못했습니다. 다시 시도해 주세요." },
          { status: 502 },
        ),
      ),
    );
    const request = {
      imageDataUrl: "data:image/png;base64,eA==",
      kind: "question" as const,
      label: "1",
    };
    await expect(
      requestStudioEnglishRead(request, new AbortController().signal),
    ).rejects.toThrow("글을 읽지 못했습니다. 다시 시도해 주세요.");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ kind: "group", fields: headFields() })),
    );
    await expect(
      requestStudioEnglishRead(request, new AbortController().signal),
    ).rejects.toThrow("읽은 결과를 확인하지 못했습니다.");
  });
});

describe("같이 쓰는 머리 읽기 — 한 번만", () => {
  it("같은 머리를 둘이 기다리면 한 번만 부르고 같은 답을 받는다 — 끝난 뒤에는 새로 부른다", async () => {
    const shared = new StudioEnglishSharedReads();
    let finish!: (value: string) => void;
    const run = vi.fn(
      () => new Promise<string>((resolve) => (finish = resolve)),
    );
    const a = shared.read("h1", run, new AbortController().signal);
    const b = shared.read("h1", run, new AbortController().signal);
    expect(run).toHaveBeenCalledTimes(1);
    finish("fields");
    await expect(a).resolves.toBe("fields");
    await expect(b).resolves.toBe("fields");
    const again = vi.fn(async () => "again");
    await expect(
      shared.read("h1", again, new AbortController().signal),
    ).resolves.toBe("again");
  });

  it("하나가 취소해도 남은 쪽이 기다리면 요청은 이어 가고, 모두 취소하면 끊는다", async () => {
    const shared = new StudioEnglishSharedReads();
    let signalSeen!: AbortSignal;
    let finish!: (value: string) => void;
    const run = vi.fn((signal: AbortSignal) => {
      signalSeen = signal;
      return new Promise<string>((resolve) => (finish = resolve));
    });
    const first = new AbortController();
    const second = new AbortController();
    const a = shared.read("h", run, first.signal);
    const b = shared.read("h", run, second.signal);
    first.abort();
    await expect(a).rejects.toMatchObject({ name: "AbortError" });
    expect(signalSeen.aborted).toBe(false);
    finish("ok");
    await expect(b).resolves.toBe("ok");

    const third = new AbortController();
    const c = shared.read("h", run, third.signal);
    third.abort();
    await expect(c).rejects.toMatchObject({ name: "AbortError" });
    expect(signalSeen.aborted).toBe(true);
  });

  it("실패는 기다리던 쪽 모두에 — 다시 부르면 새로 읽는다", async () => {
    const shared = new StudioEnglishSharedReads();
    const run = vi.fn(async () => {
      throw new Error("글을 읽지 못했습니다.");
    });
    await expect(
      Promise.all([
        shared.read("h", run, new AbortController().signal),
        shared.read("h", run, new AbortController().signal),
      ]),
    ).rejects.toThrow("글을 읽지 못했습니다.");
    expect(run).toHaveBeenCalledTimes(1);
    await expect(
      shared.read("h", async () => "ok", new AbortController().signal),
    ).resolves.toBe("ok");
  });
});

describe("머리로 잘못 잡힌 서술형 번호 발문 — 읽어 보니 문항 번호 줄이면 문항으로 되돌린다(경명여고 1-1 기말 2026-12-08)", () => {
  const key = studioPageKey({ sourceId: "km", page: 8 });
  const pages8 = [{ sourceId: "km", page: 8 }];
  const region = (
    id: string,
    patch: Partial<StudioEnglishRegion>,
    top: number,
  ): StudioEnglishRegion => ({
    kind: "question",
    label: "",
    from: null,
    to: null,
    continues: false,
    box: { left: 50, top, width: 400, height: 50 },
    lines: null,
    attachedLines: 0,
    id,
    image: `data:image/png;base64,${id}`,
    ...patch,
  });
  // 쪽 인식이 낸 잘못된 꼴 — «서술형1.» 발문 + 지문을 머리(범위 없음)로, 1) 2) 3) 답 줄을 «서술형 1» 문항으로
  const work = (): StudioEnglishWork => ({
    pages: {
      [key]: [
        region("h", { kind: "group", from: "서술형 1", to: null }, 100),
        region("a", { label: "서술형 1" }, 200),
        region("b", { label: "서술형 2" }, 300),
        region("c", { label: "서술형 3" }, 400),
      ],
    },
    removed: [],
    heads: {
      [`${key}#h`]: {
        fields: {
          instruction: "서술형1. 다음 글을 읽고 …",
          passage: "After our application …",
          notes: [],
          warnings: [],
        },
        parts: "x",
      },
    },
  });
  const crops = (pages: StudioEnglishWork["pages"]) =>
    studioEnglishCrops(
      [],
      studioEnglishQuestions(studioEnglishExam(pages8, pages), pages, []),
      source,
    ).crops;

  it("문항 번호 줄로 시작하는 머리 글만 문항이다 — [n~m] · ※ · <서술형> 머리는 아니다", () => {
    expect(
      studioEnglishHeadIsQuestion(
        "서술형1. 다음 글을 읽고, 밑줄 친 'the video'에 담긴 …",
      ),
    ).toBe("서술형 1");
    expect(studioEnglishHeadIsQuestion("서술형 12. 다음 글을")).toBe(
      "서술형 12",
    );
    expect(studioEnglishHeadIsQuestion("5. 다음 글의 주제로")).toBe("5");
    for (const head of [
      "[16~17] 글의 흐름으로 보아 …",
      "※ 다음 글을 읽고 물음에 답하시오.",
      "<서술형 1~2> 다음 글을 읽고",
      "3~4 다음 글을 읽고",
      "1) What do the writer's grandparents do?",
      "",
    ])
      expect(studioEnglishHeadIsQuestion(head), head).toBeNull();
  });

  it("되돌리면 그 영역이 문항이 되고, 바로 뒤 같은 번호 조각(답 줄)이 붙고, 뒤 서술형에서 머리가 떨어진다", () => {
    const before = crops(work().pages);
    expect(before.map((crop) => crop.english!.label)).toEqual([
      "서술형 1",
      "서술형 2",
      "서술형 3",
    ]);
    // 고치기 전: 범위 없는 머리가 뒤따르는 서술형 모두에 붙었다(원장님이 본 «같이 쓰는 머리 [서술형 1~]»)
    expect(before.every((crop) => crop.english!.groupKeys.length === 1)).toBe(
      true,
    );

    const fixed = studioEnglishHeadAsQuestion(work(), `${key}#h`, "서술형 1");
    expect(fixed.heads).toEqual({});
    const after = crops(fixed.pages);
    expect(after.map((crop) => crop.english!.label)).toEqual([
      "서술형 1",
      "서술형 2",
      "서술형 3",
    ]);
    expect(after.every((crop) => crop.english!.groupKeys.length === 0)).toBe(
      true,
    );
    // 서술형 1 = 번호 발문 + 지문 조각 · 답 줄 조각
    expect(
      after[0].english!.parts.map((part) => [
        part.key.split("#")[1],
        part.role,
      ]),
    ).toEqual([
      ["h", "own"],
      ["a", "own"],
    ]);
  });

  it("없는 열쇠 · 이미 문항인 영역이면 그대로 돌려준다", () => {
    const same = work();
    expect(studioEnglishHeadAsQuestion(same, `${key}#zz`, "서술형 1")).toBe(
      same,
    );
    expect(studioEnglishHeadAsQuestion(same, `${key}#a`, "서술형 1")).toBe(
      same,
    );
    expect(studioEnglishHeadAsQuestion(same, "열쇠", "서술형 1")).toBe(same);
  });
});
