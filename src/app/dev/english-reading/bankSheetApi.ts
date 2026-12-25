/**
 * 은행 시험지 API 넷의 메모리판 — 시연 화면과 화면 시험이 같이 쓴다. 뽑기는 제품의 순수 함수 그대로이고, 고르기(SQL)만 여기서
 * 대신한다. 실제 처리기는 `englishBankSheet.test.ts` 가 본다.
 */
import {
  bankScopeId,
  bankScopeOf,
  bankSheetKey,
  ENGLISH_BANK_SET_SCOPE,
  ENGLISH_BANK_SHEET_PATHS,
  englishBankSheetCandidatesSchema,
  englishBankSheetComposeSchema,
  englishBankSheetResolveSchema,
  type EnglishBankSheetItem,
  type EnglishBankSheetTier,
  type EnglishBankSheetUnit,
} from "@/contracts/englishBankSheet.contract";
import { ENGLISH_ITEM_DIFFICULTY_LABELS } from "@/contracts/englishItem.contract";
import type { EnglishBankType } from "@/contracts/englishReadingBank.contract";
import { seeded } from "@/lib/english/passage-engine/random";
import { typeSpec } from "@/lib/english/passage-engine/types";
import {
  composeBankSheet,
  type SheetCandidate,
} from "@/lib/english/reading-bank/sheetCompose";
import {
  bankPassageKey,
  type ReadingBankUnit,
} from "@/lib/english/reading-bank/unit";

import { READING_DEV_UNITS } from "./bankUnits";

type Source = { id: string; version: number; unit: ReadingBankUnit };
interface Row extends SheetCandidate {
  key: string;
  /** 장문 범위의 줄 */
  set: boolean;
}

export function createBankSheetDevApi(
  units: readonly Source[] = READING_DEV_UNITS,
) {
  /** 고친 판 · 거둔 지문을 흉내 낸다 — 지문 번호 → 지금 판(없으면 거둠) */
  const current = new Map<string, number>(
    units.map(({ id, version }) => [id, version]),
  );
  const rows = units.flatMap(({ id, version, unit }) =>
    unit.slot.questions.flatMap(({ q, type, level }): Row[] => {
      const { grade, grouping } = unit.slot;
      const label = typeSpec(type).ko as EnglishBankType;
      const row = {
        key: bankSheetKey({ unitId: id, version, q }),
        unitId: id,
        version,
        q,
        type: label,
        tier: ENGLISH_ITEM_DIFFICULTY_LABELS[level] as EnglishBankSheetTier,
        passage: bankPassageKey(unit),
        grouping,
      };
      return [
        ...(grouping !== "together"
          ? [{ ...row, set: false, scopeId: bankScopeId(grade, label) }]
          : []),
        ...(grouping !== "single"
          ? [
              {
                ...row,
                set: true,
                scopeId: bankScopeId(grade, ENGLISH_BANK_SET_SCOPE),
              },
            ]
          : []),
      ];
    }),
  );
  const answer = (items: EnglishBankSheetItem[]) => ({
    items,
    units: [...new Set(items.map(({ unitId }) => unitId))].flatMap(
      (unitId): EnglishBankSheetUnit[] => {
        const found = units.find(({ id }) => id === unitId);
        if (!found) return [];
        const version = items.find((one) => one.unitId === unitId)!.version;
        const now = current.get(unitId);
        return [
          {
            id: unitId,
            version,
            state:
              now === undefined
                ? "retired"
                : now === version
                  ? "current"
                  : "updated",
            codes: Object.fromEntries(
              found.unit.slot.questions.map(({ q }) => [
                q,
                `DEV-${unitId.slice(-2)}${q}`,
              ]),
            ),
            unit: found.unit,
          },
        ];
      },
    ),
  });
  const itemOf = ({ unitId, version, q, scopeId, set }: Row) => ({
    unitId,
    version,
    q,
    scopeId,
    ...(set ? { whole: true } : {}),
  });
  /** 요청 하나 — 은행 시험지 API 가 아니면 undefined */
  function handle(path: string, body?: unknown): unknown {
    const [name] = path.split("?");
    switch (name) {
      case ENGLISH_BANK_SHEET_PATHS.scopes: {
        const counts = new Map<string, Set<string>>();
        for (const row of rows)
          counts.set(
            row.scopeId,
            (counts.get(row.scopeId) ?? new Set()).add(
              row.set ? row.key : row.passage,
            ),
          );
        return {
          data: {
            items: [...counts].map(([id, set]) => ({ id, count: set.size })),
          },
        };
      }
      case ENGLISH_BANK_SHEET_PATHS.candidates: {
        const ask = englishBankSheetCandidatesSchema.parse(body);
        const passagesOf = (refs: { unitId: string }[]) =>
          new Set(
            refs.flatMap(({ unitId }) =>
              rows.filter((row) => row.unitId === unitId).map((r) => r.passage),
            ),
          );
        const without = passagesOf(ask.excludePassagesOf);
        const same = ask.samePassageAs && passagesOf([ask.samePassageAs]);
        const taken = new Set(ask.exclude.map(bankSheetKey));
        const seen = new Set<string>();
        const matched = rows.filter((row) => {
          if (same ? row.set || !same.has(row.passage) : false) return false;
          if (!same && !ask.scopeIds.includes(row.scopeId)) return false;
          if (ask.difficulty && row.tier !== ask.difficulty) return false;
          if (taken.has(row.key) || without.has(row.passage)) return false;
          if (!row.set) return true;
          return !seen.has(row.unitId) && !!seen.add(row.unitId);
        });
        const from = (ask.page - 1) * ask.pageSize;
        return {
          data: {
            ...answer(matched.slice(from, from + ask.pageSize).map(itemOf)),
            total: matched.length,
          },
        };
      }
      case ENGLISH_BANK_SHEET_PATHS.compose: {
        const ask = englishBankSheetComposeSchema.parse(body);
        const without = new Set(ask.exclude.map(({ unitId }) => unitId));
        const { picks, notes } = composeBankSheet({
          candidates: rows.filter(
            (row) =>
              !without.has(row.unitId) &&
              ask.allocations.some(({ scopeId }) => scopeId === row.scopeId),
          ),
          allocations: ask.allocations,
          difficulty: ask.difficulty,
          formats: ask.formats,
          random: seeded(1),
        });
        return {
          data: {
            ...answer(
              picks.map(({ unitId, version, q, scopeId }) => ({
                unitId,
                version,
                q,
                scopeId,
              })),
            ),
            notes,
          },
        };
      }
      case ENGLISH_BANK_SHEET_PATHS.resolve: {
        const ask = englishBankSheetResolveSchema.parse(body);
        return {
          data: answer(
            ask.items.map(({ unitId, version, q }) => {
              const { slot } = units.find(({ id }) => id === unitId)!.unit;
              const { type } = slot.questions.find((one) => one.q === q)!;
              return {
                unitId,
                version: ask.current
                  ? (current.get(unitId) ?? version)
                  : version,
                q,
                scopeId: bankScopeId(
                  slot.grade,
                  bankScopeOf(
                    bankScopeId(
                      slot.grade,
                      typeSpec(type).ko as EnglishBankType,
                    ),
                  ) && slot.grouping !== "together"
                    ? (typeSpec(type).ko as EnglishBankType)
                    : ENGLISH_BANK_SET_SCOPE,
                ),
              };
            }),
          ),
        };
      }
      default:
        return undefined;
    }
  }
  return {
    handle,
    /** 이 지문의 고친 판이 나왔다 */
    update: (unitId: string) => current.set(unitId, current.get(unitId)! + 1),
    /** 이 지문을 거뒀다 */
    retire: (unitId: string) => void current.delete(unitId),
  };
}
