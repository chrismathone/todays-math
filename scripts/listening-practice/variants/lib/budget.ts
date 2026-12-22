/**
 * 예산 문(검토 B1) — 값이 드는 명령 넷(`synthesize` · `qa-clips` · `check-transcripts` · `measure-original`)이
 * `--yes` 로 돈을 쓰기 **전에** «이 회차 지금까지 든 값 + 이번 계획 어림»과 «전체 든 값 + 이번 계획 어림»을
 * 상한과 견준다. 넘으면 거절한다 — 덮으려면 `--over-cap-ok "<까닭>"`(장부 `_shared/budget-overrides.jsonl` 에 남는다).
 *
 * 상한은 한 곳 `listening-variants/_shared/budget.json` 에서 읽는다(리드가 바꾼다). 명령줄 `--round-cap` · `--total-cap`
 * 은 그 한 번만 덮는다. 파일이 없으면 기본값(전체 $50 — 시범 개발비 포함 · 회차 $2.0, 원장님 2026-12-11 «OpenAI 월
 * $100 크레딧 안에서»).
 *
 * 든 값은 `lib/cost.ts` 가 캐시 · 장부에서 센 값(공식 어림)이다 — 실제 청구와 다를 수 있다.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  BANK_SHARED_DIR,
  SHARED_DIR,
  argValue,
  isBank,
  roundLabel,
  type RoundRef,
  type SetRef,
} from "./paths";
import { allBankCosts, allRoundCosts, bankCost, roundCost } from "./cost";

export const BUDGET_FILE = path.join(SHARED_DIR, "budget.json");
export const BUDGET_OVERRIDES = path.join(SHARED_DIR, "budget-overrides.jsonl");

export interface Budget {
  /** 회차 하나(세 세트 + 원본 재기)의 상한(달러). */
  roundCapUsd: number;
  /** 만든 회차 모두의 합 상한(달러) — 시범 개발비 포함. */
  totalCapUsd: number;
}

export const DEFAULT_BUDGET: Budget = { roundCapUsd: 2.0, totalCapUsd: 50 };

/** 은행 예산(원장님께 말씀드린 값 — 전체 $20). 파일이 없으면 사지 않는다 · 덮기(`--over-cap-ok`)도 받지 않는다. */
export const BANK_BUDGET_FILE = path.join(BANK_SHARED_DIR, "budget.json");
export function readBankBudget(file = BANK_BUDGET_FILE): Budget {
  if (!existsSync(file)) throw new Error(`은행 예산 파일이 없습니다: ${file}`);
  return parseBudget(readFileSync(file, "utf8"));
}

/** `budget.json` 글을 읽는다 — 모르는 칸은 무시, 숫자가 아닌 상한은 거절. */
export function parseBudget(text: string | null): Budget {
  if (text === null) return { ...DEFAULT_BUDGET };
  const raw = JSON.parse(text) as Partial<Record<keyof Budget, unknown>>;
  const pick = (name: keyof Budget): number => {
    const value = raw[name];
    if (value === undefined) return DEFAULT_BUDGET[name];
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
      throw new Error(`budget.json 의 ${name} 이(가) 달러 수가 아닙니다.`);
    return value;
  };
  return { roundCapUsd: pick("roundCapUsd"), totalCapUsd: pick("totalCapUsd") };
}

export function readBudget(file = BUDGET_FILE): Budget {
  return parseBudget(existsSync(file) ? readFileSync(file, "utf8") : null);
}

function capArg(flag: string, argv: string[]): number | null {
  const text = argValue(flag, argv);
  if (text === null) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0)
    throw new Error(`${flag} 는 달러 수여야 합니다: «${text}»`);
  return value;
}

/** 명령줄이 덮은 상한(없으면 `budget.json` 의 것). */
export function capsFor(argv: string[], budget: Budget): Budget {
  return {
    roundCapUsd: capArg("--round-cap", argv) ?? budget.roundCapUsd,
    totalCapUsd: capArg("--total-cap", argv) ?? budget.totalCapUsd,
  };
}

export interface BudgetCheck {
  roundSpentUsd: number;
  totalSpentUsd: number;
  planUsd: number;
  caps: Budget;
}

/** 셀 수 없는 값(NaN · 무한 · 음수) — 문은 «넘음»(닫힌 쪽)으로 읽는다(2차 검토 2F3 b). */
const unreadable = (value: number) => !Number.isFinite(value) || value < 0;

/**
 * 판정(순수) — 계획이 0 이면 넘을 것이 없다(이미 넘었어도 쓰지 않으니 막지 않는다).
 * 든 값 · 계획 · 상한 가운데 하나라도 셀 수 없으면(NaN · 무한 · 음수 — 장부 한 줄에 칸이 빠진 때 등)
 * 계획과 상관없이 «넘음»이다.
 */
export function budgetVerdict(check: BudgetCheck): {
  over: string[];
  summary: string;
} {
  const usd = (n: number) => `US$${n.toFixed(3)}`;
  const roundAfter = check.roundSpentUsd + check.planUsd;
  const totalAfter = check.totalSpentUsd + check.planUsd;
  const over: string[] = [];
  const broken = (
    [
      ["회차 든 값", check.roundSpentUsd],
      ["전체 든 값", check.totalSpentUsd],
      ["계획", check.planUsd],
      ["회차 상한", check.caps.roundCapUsd],
      ["전체 상한", check.caps.totalCapUsd],
    ] as const
  ).filter(([, value]) => unreadable(value));
  if (broken.length)
    over.push(
      `셀 수 없는 값 — ${broken.map(([name, value]) => `${name} ${value}`).join(" · ")}` +
        " (장부 · 캐시 기록을 고치세요)",
    );
  if (check.planUsd > 0 && roundAfter > check.caps.roundCapUsd)
    over.push(
      `회차 ${usd(check.roundSpentUsd)} + 계획 ${usd(check.planUsd)} = ${usd(roundAfter)} > 회차 상한 US$${check.caps.roundCapUsd}`,
    );
  if (check.planUsd > 0 && totalAfter > check.caps.totalCapUsd)
    over.push(
      `전체 ${usd(check.totalSpentUsd)} + 계획 ${usd(check.planUsd)} = ${usd(totalAfter)} > 전체 상한 US$${check.caps.totalCapUsd}`,
    );
  return {
    over,
    summary: `예산: 회차 ${usd(check.roundSpentUsd)} + 계획 ${usd(check.planUsd)} / 상한 US$${check.caps.roundCapUsd} · 전체 ${usd(check.totalSpentUsd)} + 계획 ${usd(check.planUsd)} / 상한 US$${check.caps.totalCapUsd}`,
  };
}

/** 전체 든 값을 다시 세는 간격 — 회차 하나는 30ms 남짓이지만 전체는 1 ~ 6초 걸린다. */
export const TOTAL_RECHECK_MS = 30_000;

/**
 * 사는 도중의 문(2차 검토 2S1). 계획 어림은 평균이라 실제 구매가 넘칠 수 있고, 갈래 넷이 같이 돌면 전체 상한이 겹친다.
 * 새 구매(다시 녹음)를 열기 직전마다 부른다 — 지금 든 값이 상한에 닿았거나 셀 수 없으면 `open: false`(새 구매를 열지 않는다).
 * 회차 든 값은 부를 때마다, 전체 든 값은 `TOTAL_RECHECK_MS` 마다 다시 센다.
 * `--over-cap-ok` 로 덮은 명령이면 닿아도 열린다 — 그때 처음 한 번 장부(`budget-overrides.jsonl`)에 «사는 도중» 줄을
 * 남긴다. 시작 문이 상한 안이라 장부에 아무것도 안 적힌 채 습관처럼 붙인 덮기가 도중의 넘침을 소리 없이 열지 않게(3차 검토 3S5).
 */
export function spendingGuard(options: {
  ref: RoundRef;
  argv?: string[];
  budget?: Budget;
  /** 장부에 적을 명령 이름(덮기가 도중의 문을 열 때). */
  command?: string;
  overridesFile?: string;
  /** 시험용 — 주면 캐시를 세지 않는다. */
  roundSpent?: () => number;
  totalSpent?: () => number;
  now?: () => number;
}): () => { open: boolean; why: string | null } {
  const argv = options.argv ?? process.argv;
  const override = overCapReason(argv);
  let logged = false;
  const caps = capsFor(argv, options.budget ?? readBudget());
  const roundSpent =
    options.roundSpent ?? (() => roundCost(options.ref).spent.totalUsd);
  const totalSpent = options.totalSpent ?? (() => allRoundCosts().totalUsd);
  const now = options.now ?? Date.now;
  let total: { at: number; usd: number } | null = null;
  return () => {
    const round = roundSpent();
    if (!total || now() - total.at >= TOTAL_RECHECK_MS)
      total = { at: now(), usd: totalSpent() };
    const why = [
      unreadable(round) || round >= caps.roundCapUsd
        ? `회차 든 값 US$${round.toFixed(3)} ≥ 상한 US$${caps.roundCapUsd}`
        : null,
      unreadable(total.usd) || total.usd >= caps.totalCapUsd
        ? `전체 든 값 US$${total.usd.toFixed(3)} ≥ 상한 US$${caps.totalCapUsd}`
        : null,
    ].filter((line): line is string => line !== null);
    if (!why.length) return { open: true, why: null };
    if (!override) return { open: false, why: why.join(" · ") };
    if (!logged) {
      logged = true;
      const file = options.overridesFile ?? BUDGET_OVERRIDES;
      mkdirSync(path.dirname(file), { recursive: true });
      appendFileSync(
        file,
        `${JSON.stringify({
          at: new Date().toISOString(),
          round: roundLabel(options.ref),
          command: `${options.command ?? "?"} — 사는 도중`,
          during: true,
          roundSpentUsd: Number.isFinite(round)
            ? Number(round.toFixed(4))
            : null,
          totalSpentUsd: Number.isFinite(total.usd)
            ? Number(total.usd.toFixed(4))
            : null,
          caps,
          over: why,
          reason: override,
        })}\n`,
      );
      console.log(
        `사는 도중에 상한에 닿았으나 덮습니다(장부에 남김): ${why.join(" · ")} — ${override}`,
      );
    }
    return { open: true, why: null };
  };
}

/** `--over-cap-ok "<까닭>"` — 까닭이 없으면 거절. 없으면 null. */
export function overCapReason(argv: string[]): string | null {
  if (!argv.includes("--over-cap-ok")) return null;
  const reason = argValue("--over-cap-ok", argv)?.trim();
  if (!reason)
    throw new Error(
      '--over-cap-ok 에는 까닭 글을 주세요(예: --over-cap-ok "리드 승인 …").',
    );
  return reason;
}

/**
 * 값이 드는 명령이 `--yes` 로 사기 직전에 부른다. 넘으면 던진다(아무것도 사지 않은 채).
 * `--yes` 가 없을 때(계획만)도 불러 판정을 찍는다 — 그때는 던지지 않는다.
 */
export function budgetGate(options: {
  ref: SetRef;
  command: string;
  planUsd: number;
  yes: boolean;
  argv?: string[];
  /** 시험용 — 주면 캐시를 세지 않는다. */
  spent?: { roundUsd: number; totalUsd: number };
  budget?: Budget;
  overridesFile?: string;
}): void {
  const argv = options.argv ?? process.argv;
  const { ref } = options;
  const budget =
    options.budget ?? (isBank(ref) ? readBankBudget() : readBudget());
  const caps = capsFor(argv, budget);
  if (isBank(ref)) {
    // 은행의 상한은 명령줄로 낮출 수만 있다.
    caps.roundCapUsd = Math.min(caps.roundCapUsd, budget.roundCapUsd);
    caps.totalCapUsd = Math.min(caps.totalCapUsd, budget.totalCapUsd);
    if (argv.includes("--over-cap-ok"))
      throw new Error("은행에는 --over-cap-ok 를 쓰지 않습니다.");
  }
  const spent =
    options.spent ??
    (isBank(ref)
      ? { roundUsd: bankCost(ref), totalUsd: allBankCosts() }
      : {
          roundUsd: roundCost(ref).spent.totalUsd,
          totalUsd: allRoundCosts().totalUsd,
        });
  const verdict = budgetVerdict({
    roundSpentUsd: spent.roundUsd,
    totalSpentUsd: spent.totalUsd,
    planUsd: options.planUsd,
    caps,
  });
  console.log(verdict.summary);
  if (!verdict.over.length) return;
  console.log(`상한을 넘는 계획입니다 — ${verdict.over.join(" · ")}`);
  if (!options.yes) return;
  const reason = overCapReason(argv);
  if (!reason)
    throw new Error(
      `예산 문에서 멈췄습니다(아무것도 사지 않았습니다): ${verdict.over.join(" · ")} — 리드에게 묻고, 덮으려면 --over-cap-ok "<까닭>"`,
    );
  const file = options.overridesFile ?? BUDGET_OVERRIDES;
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(
    file,
    `${JSON.stringify({
      at: new Date().toISOString(),
      round: roundLabel(options.ref),
      command: options.command,
      planUsd: Number(options.planUsd.toFixed(4)),
      roundSpentUsd: Number(spent.roundUsd.toFixed(4)),
      totalSpentUsd: Number(spent.totalUsd.toFixed(4)),
      caps,
      over: verdict.over,
      reason,
    })}\n`,
  );
  console.log(`상한을 덮습니다(장부에 남김): ${reason}`);
}
