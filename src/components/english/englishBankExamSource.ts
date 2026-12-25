/** «시험지 만들기»의 출처 — 지문 문항 은행. 공용 화면(`ExamBuilder`)의 요청을 은행 시험지 API 로 옮긴다. */
import type { ExamTerms } from "@/components/exam-builder/terms";
import type {
  ExamBuilderSource,
  ExamScope,
} from "@/components/exam-builder/types";
import {
  bankScopeId,
  bankScopeOf,
  bankSheetKey,
  bankSheetRef,
  ENGLISH_BANK_RECENT_DAYS,
  ENGLISH_BANK_SCOPE_GROUPS,
  ENGLISH_BANK_SHEET_GRADES,
  ENGLISH_BANK_SHEET_PATHS,
  ENGLISH_BANK_SHEET_TIERS,
  englishBankSheetItemsResponseSchema,
  englishBankSheetScopesResponseSchema,
  type EnglishBankSheetItem,
  type EnglishBankSheetItems,
  type EnglishBankSheetRef,
} from "@/contracts/englishBankSheet.contract";
import { bankPassageKey } from "@/lib/english/reading-bank/unit";

import {
  bankQuestionFacts,
  bankSheetQuestions,
  type EnglishBankSheetQuestion,
} from "./englishBankSheet";
import { jsonInit, requestEnglish } from "./englishClient";

export const ENGLISH_BANK_EXAM_TERMS: ExamTerms = {
  group: "학년",
  detail: "갈래",
  lesson: "유형",
  lessonCounter: "개 유형",
  itemHeading: "유형",
  order: "유형",
  family: "지문",
  sibling: "문항",
};

async function post(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<EnglishBankSheetItems> {
  const response = await requestEnglish(path, {
    ...jsonInit("POST", body),
    signal,
  });
  return englishBankSheetItemsResponseSchema.parse(response).data;
}

const refOf = ({
  unitId,
  version,
  q,
}: EnglishBankSheetRef): EnglishBankSheetRef => ({ unitId, version, q });

/** 저장한 문항을 고른 때의 글로 되읽는다. 범위는 저장한 것을 따른다 */
export async function openBankSheet(
  items: readonly EnglishBankSheetItem[],
  signal?: AbortSignal,
): Promise<EnglishBankSheetQuestion[]> {
  if (!items.length) return [];
  const found = bankSheetQuestions(
    await post(
      ENGLISH_BANK_SHEET_PATHS.resolve,
      { items: items.map(refOf) },
      signal,
    ),
  );
  if (found.length !== items.length)
    throw new Error("시험지의 문항 가운데 은행에서 읽지 못한 것이 있습니다.");
  return found.map((one, i) => ({ ...one, scopeId: items[i]!.scopeId }));
}

/** 고친 판이 나온 문항을 지금 판으로 바꾼다. 자리와 범위는 그대로다 */
export async function renewBankSheet(
  items: readonly EnglishBankSheetQuestion[],
  signal?: AbortSignal,
): Promise<EnglishBankSheetQuestion[]> {
  const old = items.filter(({ source }) => source.state === "updated");
  if (!old.length) return [...items];
  const found = bankSheetQuestions(
    await post(
      ENGLISH_BANK_SHEET_PATHS.resolve,
      { items: old.map(refOf), current: true },
      signal,
    ),
  );
  if (found.length !== old.length)
    throw new Error(
      "고친 판에 없는 문항이 있습니다. 다른 문항으로 바꿔 주세요.",
    );
  const renewed = new Map(
    old.map((one, i) => [
      bankSheetKey(one),
      { ...found[i]!, scopeId: one.scopeId },
    ]),
  );
  return items.map((one) => renewed.get(bankSheetKey(one)) ?? one);
}

/** `sheetId` 는 지금 시험지 — «최근 출제 빼기»가 지금 담은 문항을 최근 것으로 치지 않게 */
export function createEnglishBankExamSource(
  sheetId: string,
): ExamBuilderSource<EnglishBankSheetQuestion> {
  const refs = (keys: readonly string[] = []) => keys.map(bankSheetRef);
  return {
    terms: ENGLISH_BANK_EXAM_TERMS,
    requireScopeCounts: true,
    compareReplace: true,
    conditions: {
      ladder: ENGLISH_BANK_SHEET_TIERS,
      recentDays: ENGLISH_BANK_RECENT_DAYS,
    },
    async loadScopes(signal, options) {
      const query = options?.excludeRecent
        ? `?${new URLSearchParams({ recent: "1", sheetId })}`
        : "";
      const response = await requestEnglish(
        `${ENGLISH_BANK_SHEET_PATHS.scopes}${query}`,
        { signal },
      );
      const counts = new Map(
        englishBankSheetScopesResponseSchema
          .parse(response)
          .data.items.map(({ id, count }) => [id, count]),
      );
      return ENGLISH_BANK_SHEET_GRADES.flatMap((grade) =>
        ENGLISH_BANK_SCOPE_GROUPS.flatMap(([detail, types]) =>
          types.map((type): ExamScope => {
            const id = bankScopeId(grade, type);
            return {
              id,
              // 여러 학년을 섞어도 배정표와 검토 화면에서 갈리게
              label: `${grade} ${type}`,
              group: grade,
              detail,
              count: counts.get(id) ?? 0,
            };
          }),
        ),
      );
    },
    async list(request, signal) {
      if (!request.scopeIds.length) return { items: [], total: 0 };
      const data = await post(
        ENGLISH_BANK_SHEET_PATHS.candidates,
        {
          scopeIds: request.scopeIds,
          difficulty: request.difficulty || null,
          query: request.query,
          page: request.page,
          pageSize: request.pageSize,
          exclude: refs(request.excludeIds),
          // 같은 지문의 문항끼리는 함께 담을 수 있다 — 그 지문을 묻는 요청에서는 빼지 않는다
          excludePassagesOf: request.familyOf
            ? []
            : refs(request.excludeFamiliesOf),
          samePassageAs: request.familyOf
            ? bankSheetRef(request.familyOf)
            : null,
          recent: !!request.excludeRecent,
          sheetId,
        },
        signal,
      );
      return { items: bankSheetQuestions(data), total: data.total ?? 0 };
    },
    async compose(allocations, signal, options) {
      const data = await post(
        ENGLISH_BANK_SHEET_PATHS.compose,
        {
          allocations: allocations.map(({ scopeId, count }) => ({
            scopeId,
            count,
          })),
          difficulty: options?.difficulty ?? {},
          formats: options?.formats ?? {},
          exclude: refs(options?.excludeIds),
          recent: !!options?.excludeRecent,
          sheetId,
        },
        signal,
      );
      return { items: bankSheetQuestions(data), notes: data.notes };
    },
    info(item) {
      const { type, tier, format, code } = bankQuestionFacts(item);
      const { grade, type: scope } = bankScopeOf(item.scopeId)!;
      const { slot, title } = item.source.unit;
      return {
        id: bankSheetKey(item),
        scopeId: item.scopeId,
        scopeLabel: `${grade} ${scope}`,
        difficulty: tier,
        format,
        // 범위의 이름과 다른 유형일 때만 유형을 덧붙인다(장문 · 같은 지문에서 더 담은 문항)
        detail: [
          item.whole ? `문항 ${slot.questions.length}개` : "",
          !item.whole && type !== scope ? type : "",
          title,
          code,
        ]
          .filter(Boolean)
          .join(" · "),
        familyId: bankPassageKey(item.source.unit),
        bundleId: `${item.unitId}:${item.version}`,
      };
    },
    // 판마다 글이 굳어 있어 출력 전에 다시 볼 것은 «그 사이 고친 판이 나왔나 · 거뒀나»뿐이다
    async prepareOutput(items, signal) {
      const now = await openBankSheet(items, signal);
      return now.every(
        ({ source }, i) => source.state === items[i]!.source.state,
      )
        ? items
        : now;
    },
  };
}
