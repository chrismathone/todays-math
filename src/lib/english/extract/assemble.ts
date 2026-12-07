/**
 * 오늘 영어 «문제 추출» — 쪽마다 찾은 영역을 시험지 전체에서 문항으로 묶는다(계약 `englishExtract.contract.ts`).
 *
 * 쪽을 차례대로, 쪽 안은 읽는 차례(왼쪽 단 위→아래, 오른쪽 단 위→아래)로 훑는다.
 *  - «이어지는» 영역(continues)은 바로 앞의 문항이나 머리에 조각으로 붙는다 — 단 · 쪽을 넘는 6번 · 공통 지문.
 *  - 머리([n~m] 발문 · 공통 지문 · ※ 안내)는 범위의 문항마다 붙는다. 범위가 안 인쇄된 머리(to = null)는
 *    뒤따르는 같은 칸(객관식 / 서술형)의 문항에 다음 머리 전까지 붙는다. 서술형은 번호가 다시 1부터라
 *    «서술형 n» 끼리만 맞춘다.
 * 화면이 부르는 순수 함수다(DB · 모델 · 그림 없음). 시험대 `assemble.mts`(2026-12-07)를 옮겼다.
 */
import type {
  EnglishExtractExam,
  EnglishExtractGroup,
  EnglishExtractPageRegions,
  EnglishExtractPart,
  EnglishExtractQuestion,
  EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";

/** 단 — 상자 가운데가 쪽의 왼쪽 반이면 0. 한 단 지면은 모두 0 이다. */
export const englishExtractColumn = (box: EnglishExtractRegion["box"]) =>
  box.left + box.width / 2 < 500 ? 0 : 1;

/** "5" → 객관식 5 · "서술형 1" → 서술형 1. 번호가 아니면 null. */
export function parseEnglishExtractLabel(
  label: string | null | undefined,
): { section: "" | "서술형"; n: number } | null {
  const match = /^\s*(서술형)?\s*(\d+)\s*$/.exec(label ?? "");
  return match
    ? { section: match[1] ? "서술형" : "", n: Number(match[2]) }
    : null;
}

type Ordered<T> = T & { order: number };

export function assembleEnglishExam(
  pages: readonly EnglishExtractPageRegions[],
): EnglishExtractExam {
  const groups: Ordered<EnglishExtractGroup>[] = [];
  const questions: Ordered<EnglishExtractQuestion>[] = [];
  let last:
    | { kind: "group"; entity: EnglishExtractGroup }
    | { kind: "question"; entity: EnglishExtractQuestion }
    | null = null;
  let order = 0;

  for (const page of pages) {
    const items = page.regions
      .map((region, index) => ({ region, index }))
      .sort(
        (a, b) =>
          englishExtractColumn(a.region.box) -
            englishExtractColumn(b.region.box) ||
          a.region.box.top - b.region.box.top,
      );
    for (const { region, index } of items) {
      order += 1;
      const key = `${page.pageKey}#${index}`;
      if (region.continues && last) {
        last.entity.parts.push({
          pageKey: page.pageKey,
          box: region.box,
          role: last.kind === "group" ? "group" : "own",
        });
        continue;
      }
      if (region.kind === "group") {
        const group: Ordered<EnglishExtractGroup> = {
          key,
          from: region.from,
          to: region.to,
          parts: [part(page.pageKey, region, "group")],
          order,
        };
        groups.push(group);
        last = { kind: "group", entity: group };
      } else {
        const question: Ordered<EnglishExtractQuestion> = {
          key,
          label: region.label.trim(),
          groupKeys: [],
          parts: [part(page.pageKey, region, "own")],
          order,
        };
        questions.push(question);
        last = { kind: "question", entity: question };
      }
    }
  }

  groups.forEach((group, index) => {
    const from = parseEnglishExtractLabel(group.from);
    if (!from) return;
    const to = parseEnglishExtractLabel(group.to);
    const nextGroup = groups[index + 1]?.order ?? Infinity;
    for (const question of questions) {
      const label = parseEnglishExtractLabel(question.label);
      if (!label || label.section !== from.section) continue;
      const covered = to
        ? to.section === from.section && label.n >= from.n && label.n <= to.n
        : question.order > group.order &&
          question.order < nextGroup &&
          label.n >= from.n;
      if (covered) question.groupKeys.push(group.key);
    }
  });

  return {
    groups: groups.map(({ order: _order, ...group }) => group),
    questions: questions.map(({ order: _order, ...question }) => question),
  };
}

function part(
  pageKey: string,
  region: EnglishExtractRegion,
  role: EnglishExtractPart["role"],
): EnglishExtractPart {
  return { pageKey, box: region.box, role };
}
