/**
 * 듣기 문항 은행의 배정표를 채운다 — 학년마다 900줄의 상황표 «상황 · 관계 · 답에 이르는 길 · 정답»(구독 CLI).
 *
 *   npx tsx scripts/listening-practice/variants/bank-plan.ts --grades 중1,중2,중3,고1,고2,고3 [--groups 1,2] [--types location] [--jobs 6]
 *   npx tsx scripts/listening-practice/variants/bank-plan.ts --grades 중2 --assets   # 그림 자산표 — 상황표보다 먼저
 *   npx tsx scripts/listening-practice/variants/bank-plan.ts --grades 중2 --adopt   # 처음 배정표로 쓴 문항을 새 칸으로(한 번)
 *
 * 칸의 유형 · 기능 · 소재 · 정답 자리는 `lib/bankPlan.ts` 가 정한다. 유형 하나를 세 묶음씩 여섯 학년에 걸쳐 차례로 채우며, 같은 유형에서
 * 이미 쓴 문제(다른 학년 것도)를 모두 보여 준다. 닮은 상황은 두 번까지 다시 받는다. 끊겨도 빈칸부터 이어서 한다. 값은 들지 않는다.
 */
import path from "node:path";
import { z } from "zod";
import {
  BANK_TYPES,
  GROUP,
  GROUPS,
  nearScenarios,
  type BankScenario,
  type BankSlot,
} from "./lib/bankPlan";
import { SCENARIO_SYSTEM, scenarioPrompt } from "./lib/bankPrompt";
import {
  adoptFirstPlan,
  loadAssets,
  loadPlan,
  newAsset,
  saveAssets,
  mergeScenarios,
  writeJson,
} from "./lib/bankStore";
import {
  ASSET_SYSTEM,
  USES,
  assetPrompt,
  assetSchema,
  assetSortOf,
  assignAssets,
  pictureCount,
  pictureId,
  type Asset,
} from "./lib/bankAssets";
import { STYLE_WORDS, WEATHER_IDS, WEATHER_PICTURES } from "./lib/bankItem";
import { CliPool, UsageLimitError, jsonFrom } from "./lib/cliPool";
import { BANK_SHARED_DIR, GRADES, argValue, type GradeKo } from "./lib/paths";

export function gradesFromArgs(argv = process.argv): GradeKo[] {
  const grades = (argValue("--grades", argv) ?? "")
    .normalize("NFC")
    .split(",")
    .filter(Boolean);
  if (!grades.length || grades.some((g) => !GRADES.includes(g as GradeKo)))
    throw new Error("--grades 중2,중1 처럼 학년을 주세요.");
  return grades as GradeKo[];
}

/** 여섯 학년의 배정표 — 같은 유형의 줄은 학년을 가리지 않고 견준다. */
export type Plans = Map<GradeKo, ReturnType<typeof loadPlan>>;
export const loadPlans = (): Plans =>
  new Map(GRADES.map((grade) => [grade, loadPlan(grade)]));
export const typeScenarios = (plans: Plans, type: BankSlot["type"]) =>
  [...plans.values()].flatMap(({ slots, scenarios }) =>
    slots
      .filter((s) => s.type === type)
      .flatMap((s) => scenarios.get(s.id) ?? []),
  );
const allScenarios = (plans: Plans) =>
  [...plans.values()].flatMap(({ scenarios }) => [...scenarios.values()]);

/** 한 유형의 칸 여럿의 상황 — 빠진 칸 · 닮은 칸은 다시 받는다. 그래도 닮으면 받은 것을 쓴다(겹치는 문제는 `bank-dedupe.ts` 가 본다). */
export async function askScenarios(
  pool: CliPool,
  slots: BankSlot[],
  plans: Plans,
  avoid: string[] = [],
): Promise<BankScenario[]> {
  const done = new Map<string, BankScenario>();
  const assets = assetsFor(slots);
  const own = new Set(slots.map((s) => s.id));
  for (let attempt = 0; attempt < 4; attempt++) {
    const left = slots.filter((s) => !done.has(s.id));
    if (!left.length) break;
    const others = (list: BankScenario[]) => list.filter((s) => !own.has(s.id));
    let answer: BankScenario[];
    try {
      answer = jsonFrom(
        await pool.claude(
          SCENARIO_SYSTEM,
          scenarioPrompt(
            left,
            [...others(typeScenarios(plans, slots[0].type)), ...done.values()],
            avoid,
            assets,
          ),
        ),
      ) as BankScenario[];
    } catch (error) {
      if (error instanceof UsageLimitError) throw error;
      console.warn(
        `  다시 함: ${error instanceof Error ? error.message : error}`,
      );
      continue;
    }
    const ids = new Set(left.map((s) => s.id));
    const fresh = answer.filter(
      (s) => ids.has(s?.id) && s.situation && s.relation && s.pivot && s.key,
    );
    const near = new Map(
      nearScenarios(fresh, [
        ...others(allScenarios(plans)),
        ...done.values(),
      ]).map((n) => [n.id, n] as const),
    );
    for (const s of fresh) {
      if (attempt < 2 && near.has(s.id))
        avoid = [...avoid, `- ${s.id}: ${s.situation}`];
      else
        done.set(s.id, {
          id: s.id,
          situation: s.situation.trim(),
          relation: s.relation.trim(),
          pivot: s.pivot.trim(),
          key: s.key.trim(),
          ...(assets.has(s.id) ? { asset: assets.get(s.id)!.id } : {}),
        });
    }
  }
  const missing = slots.filter((s) => !done.has(s.id));
  if (missing.length)
    throw new Error(
      `상황을 못 받은 칸: ${missing.map((s) => s.id).join(", ")}`,
    );
  return slots.map((s) => done.get(s.id)!);
}

/** 칸 → 쓸 자산. 그림이 필요한데 자산이 없으면 멈춘다(`--assets` 를 먼저). */
export function assetsFor(
  slots: BankSlot[],
  table = loadAssets(),
): Map<string, Asset> {
  const byId = new Map(table.assets.map((a) => [a.id, a]));
  return new Map(
    slots
      .filter((s) => assetSortOf(s))
      .map((s) => {
        const asset = byId.get(table.use[s.id]);
        if (!asset)
          throw new Error(
            `${s.id} 의 그림 자산이 없습니다 — --assets 를 먼저.`,
          );
        return [s.id, asset] as const;
      }),
  );
}

/** 그림 자산표 — 모자란 만큼 짜고 모든 그림 칸에 나눈다. */
async function planAssets(pool: CliPool, plans: Plans) {
  const table = loadAssets();
  const slots = [...plans.values()].flatMap((p) => p.slots);
  for (let round = 0; round < 12; round++) {
    const trial = structuredClone(table);
    const short = assignAssets(slots, trial);
    const sorts = (Object.keys(short) as Asset["sort"][]).filter(
      (sort) => short[sort],
    );
    if (!sorts.length) {
      saveAssets(trial);
      break;
    }
    const known = structuredClone(table.assets);
    await Promise.all(
      sorts.map(async (sort) => {
        const want = Math.min(20, Math.ceil(short[sort] / USES[sort]) + 1);
        const answer = z
          .array(assetSchema.pick({ pictures: true, ideas: true }))
          .safeParse(
            jsonFrom(
              await pool.claude(
                ASSET_SYSTEM,
                assetPrompt(
                  sort,
                  want,
                  known.filter((a) => a.sort === sort),
                ),
              ),
            ),
          );
        if (!answer.success) return console.warn(`  다시 함: ${sort} 의 꼴`);
        for (const { pictures, ideas } of answer.data) {
          const words = pictures.map((p) => p.alt);
          if (
            pictures.length !== (sort === "scene" ? 1 : 5) ||
            new Set(words).size !== words.length ||
            pictures.some((p) => STYLE_WORDS.test(p.draw))
          )
            continue;
          newAsset(table, sort, pictures, ideas);
        }
      }),
    );
    saveAssets(table);
    console.log(
      `자산 ${table.assets.length} · 모자란 칸 ${JSON.stringify(short)}`,
    );
  }
  const final = loadAssets();
  console.log(
    `자산 ${final.assets.length} · 그림 문항 ${Object.keys(final.use).length} · 그림 장수 ${JSON.stringify(pictureCount(final))} + 날씨 한 벌 ${Object.keys(WEATHER_PICTURES).length}`,
  );
  console.log(pool.summary());
}

/** 그릴 그림 목록 — 세 묶음씩 처음 쓰이는 차례로 `_shared/pictures-{n}.json`. 앞 목록에 든 그림은 다시 적지 않는다. */
function listPictures(plans: Plans) {
  const { assets, use } = loadAssets();
  const byId = new Map(assets.map((a) => [a.id, a]));
  const slots = [...plans.values()].flatMap((p) => p.slots);
  const listed = new Set<string>();
  for (let group = 1; group <= GROUPS; group++) {
    const own = slots.filter((s) => Math.ceil(s.bundle / GROUP) === group);
    const users = new Map<string, string[]>();
    for (const s of own)
      if (use[s.id])
        users.set(use[s.id], [...(users.get(use[s.id]) ?? []), s.id]);
    const pictures = [...users].flatMap(([id, usedBy]) => {
      const asset = byId.get(id)!;
      return asset.pictures.map((p, i) => ({
        file: `${pictureId(asset, i)}.png`,
        set: asset.kind === "set" ? asset.id : null,
        shape: asset.kind === "set" ? "보기(정사각형)" : "장면(8:5)",
        alt: p.alt,
        draw: p.draw,
        usedBy,
      }));
    });
    if (group === 1)
      for (const [name, p] of Object.entries(WEATHER_PICTURES))
        pictures.push({
          file: `weather-${WEATHER_IDS[name]}.png`,
          set: "weather",
          shape: "보기(정사각형)",
          alt: p.alt,
          draw: p.draw,
          usedBy: [],
        });
    const fresh = pictures.filter((p) => !listed.has(p.file));
    for (const p of fresh) listed.add(p.file);
    const file = path.join(BANK_SHARED_DIR, `pictures-${group}.json`);
    writeJson(file, fresh);
    console.log(
      `${file} · 그림 ${fresh.length}(장면 ${fresh.filter((p) => !p.set).length} · 보기 ${fresh.filter((p) => p.set).length})`,
    );
  }
}

const CHUNK = 30;

async function main() {
  const grades = gradesFromArgs();
  if (process.argv.includes("--adopt")) {
    const table = loadAssets();
    for (const grade of grades) {
      console.log(
        `[${grade}] 새 칸으로 옮긴 문항 ${adoptFirstPlan(grade, table) ?? "없음(이미 옮김)"}`,
      );
      saveAssets(table);
    }
    return;
  }
  const pool = new CliPool(Number(argValue("--jobs") ?? 6));
  const plans = loadPlans();
  if (process.argv.includes("--assets")) return planAssets(pool, plans);
  if (process.argv.includes("--pictures")) return listPictures(plans);
  const groups = (argValue("--groups") ?? "1,2,3,4,5").split(",").map(Number);
  const only = argValue("--types")?.split(",");
  const { use } = loadAssets();
  // 유형 하나를 세 묶음씩 · 여섯 학년에 걸쳐 차례로 — 앞 줄을 모두 보고 짠다. 유형끼리는 같이 돈다.
  const results = await Promise.allSettled(
    BANK_TYPES.filter((type) => !only || only.includes(type)).map(
      async (type) => {
        for (const group of groups) {
          const open = grades.flatMap((grade) => {
            const { slots, scenarios } = plans.get(grade)!;
            return slots.filter(
              (s) =>
                s.type === type &&
                Math.ceil(s.bundle / GROUP) === group &&
                // 그림 배정이 바뀐 칸은 새 그림으로 다시 짠다.
                (!scenarios.has(s.id) ||
                  (assetSortOf(s) !== null &&
                    scenarios.get(s.id)!.asset !== use[s.id])),
            );
          });
          for (let i = 0; i < open.length; i += CHUNK) {
            const chunk = open.slice(i, i + CHUNK);
            const made = await askScenarios(pool, chunk, plans);
            for (const s of made)
              plans.get(s.id.split("-")[0] as GradeKo)!.scenarios.set(s.id, s);
            mergeScenarios(made);
          }
          console.log(
            `[${type}] ${group}째 세 묶음 · 줄 ${typeScenarios(plans, type).length}`,
          );
        }
      },
    ),
  );
  console.log(pool.summary());
  const failed = results.filter((r) => r.status === "rejected");
  for (const f of failed) console.error(String(f.reason?.message ?? f.reason));
  if (failed.length)
    process.exit(
      failed.some((f) => f.reason instanceof UsageLimitError) ? 3 : 1,
    );
}

if (process.argv[1]?.endsWith("bank-plan.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
